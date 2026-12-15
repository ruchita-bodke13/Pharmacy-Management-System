import base64
import difflib
import io
import json
import os
import re
import subprocess
import tempfile
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

WIN_OCR_SCRIPT = Path(__file__).resolve().parent / "win_ocr.ps1"

# Common Indian generic and brand medicine names for OCR spell-correction only
# (Used strictly to fix minor OCR character misreads on words already detected in the image)
INDIAN_MEDICINE_DICTIONARY = [
    "Paracetamol", "Dolo 650", "Crocin", "Calpol", "Cetirizine", "Levocetirizine",
    "Cetzine", "Okacet", "Allegra", "Fexofenadine", "Montair LC", "Montelukast",
    "Calamine", "Calamine Lotion", "Lacto Calamine", "Caladryl",
    "Amoxicillin", "Mox 500", "Augmentin", "Clavulanic Acid", "Azithromycin", "Azithral",
    "Pantoprazole", "Pan 40", "Pan D", "Pantocid", "Omeprazole", "Omez", "Rabeprazole", "Rantac",
    "Domperidone", "Ondansetron", "Emeset", "Metformin", "Glycomet", "Glimepiride",
    "Telmisartan", "Telma", "Amlodipine", "Amlong", "Atorvastatin", "Atorva", "Rosuvastatin",
    "Ecosprin", "Aspirin", "Clopidogrel", "Salbutamol", "Asthalin", "Budecort", "Budesonide",
    "Cefixime", "Zifi", "Cefpodoxime", "Cefuroxime", "Ciprofloxacin", "Ciplox", "Ofloxacin",
    "Metronidazole", "Flagyl", "Doxycycline", "Albendazole", "Ivermectin",
    "Ibuprofen", "Brufen", "Combiflam", "Diclofenac", "Voveran", "Volini", "Aceclofenac", "Zerodol",
    "Mefenamic Acid", "Meftal", "Cyclopam", "Drotaverine", "Drotin",
    "Fluconazole", "Itraconazole", "Ketoconazole", "Clotrimazole", "Candid", "Terbinafine",
    "Mupirocin", "T-Bact", "Fusidic Acid", "Fucidin", "Soframycin", "Betadine", "Povidone Iodine",
    "Betamethasone", "Clobetasol", "Mometasone", "Hydrocortisone", "Permethrin",
    "Benzoyl Peroxide", "Salicylic Acid", "Adapalene", "Tretinoin", "Isotretinoin",
    "Shelcal", "Calcium", "Vitamin D3", "Neurobion", "Becosules", "Zincovit", "Limcee",
    "Ascoril", "Benadryl", "Grilinctus", "Corex", "Sinarest", "Cheston Cold", "Wikoryl",
    "Gelusil", "Digene", "Electral", "ORS", "Otrivin", "Nasivion", "Refresh Tears",
    "Azopt", "Brinzolamide", "Combigan", "Brimonidine", "Xalatan", "Latanoprost", "Timolol"
]

MED_PREFIX_RE = re.compile(
    r'^(?:\d+[\.\)\-:]\s*)?'
    r'(?:rx\b[:\.]?\s*)?'
    r'(?:(tab\.?|tablet|cap\.?|capsule|syp\.?|syrup|inj\.?|injection|oint\.?|ointment|'
    r'gel|cream|lotion|drops?|susp\.?|suspension|inhaler|powder|spray|soln\.?)\b|'
    r'[TCG]\.\s+(?=[A-Za-z]{3,}))',
    re.IGNORECASE
)

DOSAGE_RE = re.compile(
    r'\b(\d+(?:\.\d+)?\s*(?:mg|mcg|ug|ml|gm|g|iu|%|w/v|v/v))\b',
    re.IGNORECASE
)

FREQ_KEYWORDS_RE = re.compile(
    r'\b(OD|BD|BID|TDS|TID|QID|HS|SOS|STAT|MANE|NOCTE|'
    r'once\s+a?\s*day|twice\s+a?\s*day|thrice\s+a?\s*day|'
    r'[1-4]x\s+a?\s*day|once\s+daily|twice\s+daily|thrice\s+daily|three\s+times|two\s+times|'
    r'at\s+night|at\s+bedtime|after\s+meals?|before\s+meals?|before\s+breakfast|'
    r'after\s+food|before\s+food|empty\s+stomach|apply\s+\w+(?:\s+\w+){0,3})\b',
    re.IGNORECASE
)

DURATION_RE = re.compile(
    r'(?:[x×\*]\s*|\bfor\s+)(\d+\s*(?:d|day|days|wk|wks|week|weeks|mo|month|months))\b|'
    r'\b(\d+\s*(?:days?|weeks?|months?))\b',
    re.IGNORECASE
)

SKIP_HEADER_RE = re.compile(
    r'(?:\bdr\.?\b|\bmbbs\b|\bmd\b|\bms\b|\bbds\b|\bbams\b|\bbhms\b|'
    r'\bclinic\b|\bhospital\b|\bwellness\b|\bdermatolog|\bcardiolog|\bphysician|'
    r'\breg\.?\s*no\b|\baddress\b|\btel\b|\bphone\b|\bkeep\s+the\s+area\b|\bfollow\s+up\b|'
    r'\bsignature\b|\badvice\b)',
    re.IGNORECASE
)


def decode_base64_image(image_base64: str) -> bytes:
    if "," in image_base64 and image_base64.strip().startswith("data:"):
        image_base64 = image_base64.split(",", 1)[1]
    return base64.b64decode(image_base64)


def _prepare_variants(image_bytes: bytes, temp_dir: str) -> list[str]:
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")

    # Scale so OCR gets crisp text (ideal width 1400..2400px)
    w, h = img.size
    target_w = w
    if w < 1400:
        scale = min(4.0, 1600.0 / max(1, w))
        target_w = int(w * scale)
    elif w > 2600:
        scale = 2400.0 / w
        target_w = int(w * scale)

    if target_w != w:
        target_h = int(h * (target_w / max(1, w)))
        img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)

    paths = []

    # Variant 1: Clean grayscale autocontrast + sharpen
    v1 = ImageOps.grayscale(img)
    v1 = ImageOps.autocontrast(v1, cutoff=1)
    v1 = v1.filter(ImageFilter.SHARPEN)
    p1 = os.path.join(temp_dir, "v1_gray.png")
    v1.save(p1)
    paths.append(p1)

    # Variant 2: Blue/colored pen ink enhancement (min of R & G turns blue ink black)
    r, g, _b = img.split()
    ink_arr = np.minimum(np.array(r), np.array(g))
    v2 = Image.fromarray(ink_arr)
    v2 = ImageOps.autocontrast(v2, cutoff=2)
    v2 = ImageEnhance.Contrast(v2).enhance(2.1)
    v2 = v2.filter(ImageFilter.SHARPEN)
    p2 = os.path.join(temp_dir, "v2_ink.png")
    v2.save(p2)
    paths.append(p2)

    # Variant 3: Illumination / shadow normalization only when background is uneven
    gray_arr = np.array(ImageOps.grayscale(img), dtype=np.float32)
    bg_std = float(np.std(gray_arr))
    if bg_std > 28.0:
        bg_img = Image.fromarray(gray_arr.astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=35))
        bg_arr = np.maximum(np.array(bg_img, dtype=np.float32), 20.0)
        norm_arr = np.clip((gray_arr / bg_arr) * 245.0, 0, 255).astype(np.uint8)
        # Keep already bright white pixels clean
        norm_arr = np.where(gray_arr > 220, 255, norm_arr).astype(np.uint8)
        v3 = Image.fromarray(norm_arr)
        v3 = ImageOps.autocontrast(v3, cutoff=1)
        p3 = os.path.join(temp_dir, "v3_norm.png")
        v3.save(p3)
        paths.append(p3)

    # Variant 4: Middle Rx-band isolation with background shading removal
    # Prevents printed header/footer lines from suppressing fainter handwritten Rx ink
    iw, ih = img.size
    mid = img.crop((0, int(ih * 0.18), iw, int(ih * 0.82)))
    mid_up = ImageOps.grayscale(mid.resize((min(2600, mid.width * 2), min(2600, mid.height * 2)), Image.Resampling.LANCZOS))
    mid_arr = np.array(mid_up, dtype=np.float32)
    mid_bg = np.array(mid_up.filter(ImageFilter.GaussianBlur(radius=45)), dtype=np.float32)
    v4_arr = np.clip(255.0 - np.maximum(0.0, mid_bg - mid_arr) * 4.0, 0, 255).astype(np.uint8)
    v4 = Image.fromarray(v4_arr)
    p4 = os.path.join(temp_dir, "v4_rx_band.png")
    v4.save(p4)
    paths.append(p4)

    return paths


def _run_windows_ocr(image_paths: list[str]) -> list[dict]:
    # This OCR implementation relies on Windows Runtime APIs and PowerShell.
    # Render's native Python services run on Linux, so skip it there and let
    # the caller return a useful Gemini/no-text response instead of a 500.
    if os.name != "nt" or not WIN_OCR_SCRIPT.exists():
        return []

    cmd = [
        "powershell",
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        str(WIN_OCR_SCRIPT),
        *image_paths,
    ]
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=25,
        )
    except (OSError, subprocess.SubprocessError):
        # The OCR binary may be unavailable even on a Windows host.
        return []
    if proc.returncode != 0 or not proc.stdout.strip():
        return []

    try:
        data = json.loads(proc.stdout.strip())
        if isinstance(data, dict):
            return [data]
        if isinstance(data, list):
            return data
    except json.JSONDecodeError:
        return []
    return []


def _score_ocr_pass(lines: list[str]) -> int:
    score = 0
    for ln in lines:
        score += len(re.findall(r'[A-Za-z0-9]{2,}', ln))
        if MED_PREFIX_RE.search(ln):
            score += 6
        if DOSAGE_RE.search(ln):
            score += 4
        if FREQ_KEYWORDS_RE.search(ln):
            score += 3
    return score


def _merge_ocr_passes(passes: list[dict]) -> list[str]:
    valid_passes = [p.get("lines", []) for p in passes if p.get("lines")]
    if not valid_passes:
        return []

    # Sort passes best-first
    valid_passes.sort(key=_score_ocr_pass, reverse=True)
    primary = [ln.strip() for ln in valid_passes[0] if ln and ln.strip()]
    primary_score = _score_ocr_pass(primary)
    primary_blob = " ".join(primary).lower()

    # Merge any clean medicine/patient lines from secondary passes that primary missed
    merged = list(primary)
    for secondary in valid_passes[1:]:
        sec_score = _score_ocr_pass(secondary)
        if primary_score > 0 and sec_score < primary_score * 0.72:
            continue
        for ln in secondary:
            clean = ln.strip()
            if not clean or len(clean) < 4:
                continue
            alpha_words = re.findall(r'[A-Za-z]{3,}', clean)
            if not alpha_words:
                continue
            vowel_words = [w for w in alpha_words if re.search(r'[aeiouAEIOU]', w)]
            if len(vowel_words) < max(1, len(alpha_words) // 2):
                continue

            # Ignore garbled lines with unrealistic >5000 dosage artifacts or excessive uppercase-lowercase mixing
            dos_m = DOSAGE_RE.search(clean)
            if dos_m:
                num_val = float(re.match(r'\d+(?:\.\d+)?', dos_m.group(1)).group(0))
                if num_val > 5000:
                    continue

            best_sim = max(
                (difflib.SequenceMatcher(None, clean.lower(), existing.lower()).ratio() for existing in merged),
                default=0.0
            )
            words_covered = sum(1 for w in alpha_words if w.lower() in primary_blob) / len(alpha_words)
            if best_sim < 0.60 and words_covered < 0.60:
                if MED_PREFIX_RE.search(clean) or re.search(r'(?i)(patient\s*name|age\s*[\/1I]\s*sex|date\s*:)', clean):
                    merged.append(clean)

    return merged


def extract_text_from_image_bytes(image_bytes: bytes) -> dict:
    """Run local Windows OCR with multi-variant preprocessing when available."""
    with tempfile.TemporaryDirectory() as tmpdir:
        variant_paths = _prepare_variants(image_bytes, tmpdir)
        passes = _run_windows_ocr(variant_paths)

    lines = _merge_ocr_passes(passes)
    return {
        "lines": lines,
        "rawText": "\n".join(lines),
    }


def _clean_ocr_medicine_name(raw_line: str, all_medicines: list[dict]) -> tuple[str, int]:
    """Extract & lightly spell-correct the medicine name from a prescription line."""
    # Remove leading numbering like "1.", "2)", and dosage form prefix (incl. C. / G. / T.)
    text = re.sub(r'^\s*\d+[\.\)\-:]\s*', '', raw_line).strip()
    text = re.sub(
        r'^(?:rx\b[:\.]?\s*)?(?:(?:tab\.?|tablet|cap\.?|capsule|syp\.?|syrup|inj\.?|injection|'
        r'oint\.?|ointment|gel|cream|drops?|susp\.?|suspension|powder|spray|soln\.?)\s+|'
        r'[TCG]\.\s+)',
        '',
        text,
        flags=re.IGNORECASE
    ).strip()

    # Stop before dosage or frequency markers like "- 1 OD", "1 tab", "500 mg", etc.
    cut_patterns = [
        r'\s+[-–—]\s+.*$',
        r'\s+\d+\s*(?:tab|cap|puff|drop|tsp|ml)\b.*$',
        r'\s+(?:OD|BD|BID|TDS|TID|QID|HS|SOS|STAT|Apply)\b.*$',
        r'\s+\d+\s*(?:mg|mcg|ug|ml|gm|g|iu|%)\b.*$',
    ]
    name_part = text
    for pat in cut_patterns:
        name_part = re.sub(pat, '', name_part, flags=re.IGNORECASE).strip()

    # Keep lotion / inhaler / gel / syrup if part of product name (e.g. "Calamine Lotion", "Asthalin Inhaler")
    name_part = re.sub(r'[^A-Za-z0-9\s\+\-\.]', ' ', name_part)
    name_part = re.sub(r'\s+', ' ', name_part).strip(" .:-")

    stop_forms = {
        "tab", "tablet", "tablets", "cap", "capsule", "capsules",
        "syp", "syrup", "inj", "injection", "oint", "ointment",
        "gel", "cream", "lotion", "drop", "drops", "susp", "suspension",
        "inhaler", "powder", "spray", "soln", "rx", "bill", "total", "name"
    }
    if not name_part or len(re.sub(r'[^A-Za-z]', '', name_part)) < 3 or name_part.lower() in stop_forms:
        return "", 0

    # Build known candidate list (inventory + dictionary)
    candidates = set(INDIAN_MEDICINE_DICTIONARY)
    for m in all_medicines:
        if m.get("name"):
            candidates.add(m["name"])
        if m.get("genericName"):
            for g in re.split(r'[\+,/]', m["genericName"]):
                if g.strip():
                    candidates.add(g.strip())

    # Check exact or high-similarity match against candidates to fix minor OCR typos
    # e.g. "Paracelatnol" -> "Paracetamol", "Cetrizine" -> "Cetirizine"
    name_lower = name_part.lower()
    best_cand = None
    best_ratio = 0.0
    for cand in candidates:
        cand_lower = cand.lower()
        ratio = difflib.SequenceMatcher(None, name_lower, cand_lower).ratio()
        # Also compare first token if candidate has strength suffix like "Dolo 650 Tablet"
        cand_base = cand_lower.split()[0]
        base_ratio = difflib.SequenceMatcher(None, name_lower.split()[0], cand_base).ratio() if len(cand_base) >= 4 else 0.0
        effective = max(ratio, base_ratio * 0.96)
        if effective > best_ratio:
            best_ratio = effective
            best_cand = cand

    if best_cand and best_ratio >= 0.76:
        # Preserve dosage form suffix like "Lotion" or "Gel" if present in original
        if best_cand.lower() not in name_lower:
            # Replace misspelled base word with corrected dictionary term
            return best_cand, int(round(best_ratio * 100))
        return name_part, int(round(best_ratio * 100))

    return name_part, 82


def _extract_frequency_label(line: str) -> str:
    # Prefer parenthetical readable instructions if present, e.g. "(Once daily at night)"
    paren = re.search(r'\(([^)]{3,45})\)', line)
    m = FREQ_KEYWORDS_RE.search(line)
    code_map = {
        "OD": "Once daily (OD)",
        "BD": "Twice daily (BD)",
        "BID": "Twice daily (BID)",
        "TDS": "Three times daily (TDS)",
        "TID": "Three times daily (TID)",
        "QID": "Four times daily (QID)",
        "HS": "At bedtime (HS)",
        "SOS": "As needed (SOS)",
        "STAT": "Immediately (STAT)",
    }
    if m and paren:
        kw = m.group(0).upper()
        if kw in code_map:
            return f"{kw} ({paren.group(1).strip()})"
        return paren.group(1).strip()
    if m:
        kw = m.group(0)
        return code_map.get(kw.upper(), kw.strip())
    if paren:
        return paren.group(1).strip()
    return "As directed"


def _is_continuation_line(line: str) -> bool:
    stripped = line.strip()
    if stripped.startswith(("-", "–", "—", "•", "*")):
        return True
    if not MED_PREFIX_RE.match(stripped) and not re.match(r'^\d+[\.\)]\s*[A-Za-z]', stripped):
        if FREQ_KEYWORDS_RE.search(stripped) or DURATION_RE.search(stripped) or re.match(r'^\d+\s*(?:OD|BD|TDS|SOS|HS|tab|cap|puff)', stripped, re.I):
            return True
    return False


def _is_medicine_candidate(line: str, all_medicines: list[dict]) -> bool:
    stripped = line.strip()
    if len(stripped) < 3:
        return False
    if SKIP_HEADER_RE.search(stripped):
        return False
    if re.match(r'^(?:patient|pt\.?\s*name|name|age|sex|gender|date|rx)\s*[:\-]?$', stripped, re.I):
        return False
    if re.match(r'^(?:patient\s*name|pt\.?\s*name|age\s*[/\\]?\s*sex|date)\s*[:\-]', stripped, re.I):
        return False

    if MED_PREFIX_RE.match(stripped):
        return True
    if re.match(r'^\d+[\.\)]\s+[A-Za-z]{3,}', stripped):
        return True
    if DOSAGE_RE.search(stripped) and re.search(r'[A-Za-z]{3,}', stripped):
        return True

    # Check if any known medicine/dictionary word appears directly in the line
    low = stripped.lower()
    for term in [m["name"].lower().split()[0] for m in all_medicines] + [d.lower() for d in INDIAN_MEDICINE_DICTIONARY]:
        if len(term) >= 4 and re.search(r'\b' + re.escape(term) + r'\b', low):
            return True

    return False


def parse_prescription_text(raw_text: str, all_medicines: list[dict]) -> dict:
    """Parse raw OCR text lines into patient metadata + medicine items."""
    raw_lines = [ln.strip() for ln in raw_text.splitlines() if ln and ln.strip()]

    patient_name = None
    patient_age_sex = None
    prescription_date = None
    clean_non_doctor_lines = []

    for ln in raw_lines:
        # Exclude doctor/clinic lines per privacy requirement
        if re.search(r'(?i)(?:\bdr\.?\b|\bmbbs\b|\bmd\b|\bms\b|\bbds\b|\bclinic\b|\bhospital\b|\breg\.?\s*no)', ln):
            continue
        clean_non_doctor_lines.append(ln)

        # Patient Name
        pm = re.match(r'(?i)^(?:patient\s*name|pt\.?\s*name|name)\s*[:\-]\s*(.+)$', ln)
        if pm and not patient_name:
            val = pm.group(1).strip()
            if val and len(val) >= 2:
                patient_name = val

        # Age / Sex
        am = re.match(r'(?i)^(?:age(?:\s*[\/\\|&1I]?\s*sex|\s*[\/\\|&1I]?\s*gender)?|sex)\s*[:\-]\s*(.+)$', ln)
        if am and not patient_age_sex:
            val = am.group(1).strip()
            val = re.sub(r'\bI([MF])\b', r'/ \1', val)
            if val:
                patient_age_sex = val

        # Date
        dm = re.search(r'(?i)(?:date\s*[:\-]\s*)?(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})', ln)
        if dm and not prescription_date:
            prescription_date = dm.group(1).strip()

    if patient_name and patient_age_sex:
        full_patient = f"{patient_name} ({patient_age_sex})"
    elif patient_name:
        full_patient = patient_name
    else:
        full_patient = "Not detected in prescription"

    # Group medicine lines + their immediate continuation lines (e.g. "- 1 OD (Once daily at night)")
    grouped_lines: list[str] = []
    for ln in clean_non_doctor_lines:
        if _is_medicine_candidate(ln, all_medicines):
            grouped_lines.append(ln)
        elif grouped_lines and _is_continuation_line(ln):
            grouped_lines[-1] = f"{grouped_lines[-1]} {ln.lstrip('-–—•* ').strip()}"

    extracted_items = []
    seen_names = set()
    for g_line in grouped_lines:
        detected_name, conf = _clean_ocr_medicine_name(g_line, all_medicines)
        if not detected_name:
            continue
        norm_key = detected_name.lower()
        if norm_key in seen_names:
            continue
        seen_names.add(norm_key)
        dosage_m = DOSAGE_RE.search(g_line)
        dosage = dosage_m.group(1).replace(" ", "") if dosage_m else "As prescribed"
        frequency = _extract_frequency_label(g_line)
        dur_m = DURATION_RE.search(g_line)
        duration = (dur_m.group(1) or dur_m.group(2)).strip() if dur_m else "As prescribed"

        extracted_items.append({
            "extractedText": g_line,
            "detectedName": detected_name,
            "dosage": dosage,
            "frequency": frequency,
            "duration": duration,
            "matchConfidence": conf,
        })

    return {
        "patientName": full_patient,
        "prescriptionDate": prescription_date or date.today().isoformat(),
        "rawText": "\n".join(clean_non_doctor_lines),
        "medicines": extracted_items,
    }


def reconcile_medicines_with_inventory(extracted_items: list[dict], all_medicines: list[dict]) -> list[dict]:
    reconciled = []
    for item in extracted_items:
        if not isinstance(item, dict):
            continue
        # Gemini can return JSON null for fields it cannot read.
        det_name = str(item.get("detectedName") or item.get("extractedText") or "").strip()
        if not det_name:
            continue
        det_lower = det_name.lower()
        det_tokens = [t for t in re.findall(r'[a-z0-9]+', det_lower) if len(t) >= 3 and not t.isdigit()]

        matched = None
        best_score = 0.0

        for med in all_medicines:
            if not isinstance(med, dict):
                continue
            m_name = str(med.get("name") or "").strip().lower()
            if not m_name:
                continue
            g_name = str(med.get("genericName") or "").strip().lower()

            # Exact or strong containment on brand name or standalone generic name
            g_parts = [p.strip() for p in re.split(r'[\+,/]', g_name) if p.strip()]
            if det_lower == m_name or (len(det_lower) >= 4 and (det_lower in m_name or m_name in det_lower)):
                score = 0.96
            elif det_lower in g_parts or (len(g_parts) == 1 and len(det_lower) >= 5 and (det_lower == g_parts[0] or g_parts[0] in det_lower)):
                score = 0.92
            else:
                # Word boundary token matching against brand first word or single generic
                m_base = m_name.split()[0]
                sim_m = difflib.SequenceMatcher(None, det_tokens[0], m_base).ratio() if det_tokens and len(m_base) >= 3 else 0.0
                sim_g = difflib.SequenceMatcher(None, det_tokens[0], g_parts[0]).ratio() if (det_tokens and len(g_parts) == 1 and len(g_parts[0]) >= 5) else 0.0
                score = max(sim_m, sim_g)

            # Strength bonus so e.g. "Paracetamol 500mg" prefers "Paracetamol 500mg Tablet" over "Dolo 650"
            item_dosage = str(item.get("dosage") or "").lower().replace(" ", "")
            med_strength = str(med.get("strength") or "").lower().replace(" ", "")
            if score >= 0.80 and item_dosage and item_dosage != "asprescribed":
                if item_dosage == med_strength or item_dosage in m_name.replace(" ", ""):
                    score += 0.05

            if score >= 0.80 and score > best_score:
                best_score = score
                matched = med

        is_available = False
        available_stock = 0
        alternatives = []

        if matched:
            available_stock = int(matched.get("totalStock") or 0)
            is_available = available_stock > 0

        if not is_available:
            # Suggest therapeutic alternatives if out of stock or not in catalog
            target_cat = matched.get("category") if matched else None
            if not target_cat:
                if any(k in det_lower for k in ["cetiriz", "allerg", "lorat", "fexo", "histam", "cetzine", "okacet"]):
                    target_cat = "Respiratory"
                elif any(k in det_lower for k in ["cillin", "mycin", "cef", "flox", "biotic"]):
                    target_cat = "Antibiotics"
                elif any(k in det_lower for k in ["prazole", "pan", "acid", "gastric"]):
                    target_cat = "Antacids"
                elif any(k in det_lower for k in ["pain", "para", "dolo", "ibu", "diclo", "gel", "lotion", "calamine"]):
                    target_cat = "Analgesics"
                elif any(k in det_lower for k in ["metform", "glyc", "diab"]):
                    target_cat = "Antidiabetic"

            for alt in all_medicines:
                if alt.get("totalStock", 0) > 0:
                    if matched and alt["id"] == matched["id"]:
                        continue
                    if target_cat and alt.get("category") == target_cat:
                        alternatives.append(alt)
                    elif not target_cat and len(alternatives) < 2:
                        alternatives.append(alt)
                if len(alternatives) >= 2:
                    break

        try:
            confidence = int(item.get("matchConfidence") or 85)
        except (TypeError, ValueError):
            confidence = 85

        reconciled.append({
            "extractedText": str(item.get("extractedText") or det_name),
            "detectedName": det_name,
            "dosage": str(item.get("dosage") or "As prescribed"),
            "frequency": str(item.get("frequency") or "As directed"),
            "duration": str(item.get("duration") or "As prescribed"),
            "matchConfidence": confidence,
            "matchedMedicine": matched,
            "isAvailable": is_available,
            "availableStock": available_stock,
            "suggestedAlternatives": alternatives,
            "selectedForCart": is_available,
        })

    return reconciled
