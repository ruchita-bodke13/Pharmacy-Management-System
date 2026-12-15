import io
import json
import os
import re
from datetime import date
from pathlib import Path
import requests
from PIL import Image

from .ocr_engine import (
    decode_base64_image,
    extract_text_from_image_bytes,
    parse_prescription_text,
    reconcile_medicines_with_inventory,
)


def _load_env_gemini_key() -> str:
    """Read GEMINI_API_KEY from environment or dynamically from backend/.env."""
    env_key = (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or "").strip()
    if env_key:
        return env_key
    env_path = Path(__file__).resolve().parent.parent.parent / ".env"
    if env_path.exists():
        for raw_line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
                val = v.strip().strip('"').strip("'")
                if val:
                    return val
    return ""


def _detect_mime_type(image_bytes: bytes) -> str:
    try:
        fmt = (Image.open(io.BytesIO(image_bytes)).format or "").upper()
        if fmt == "PNG":
            return "image/png"
        if fmt == "WEBP":
            return "image/webp"
    except Exception:
        pass
    return "image/jpeg"


def analyze_prescription(
    image_base64=None,
    api_key=None,
    sample_id=None,
    all_medicines=None,
    raw_text_override=None,
):
    """
    Extracts real text & prescribed medicines from an uploaded prescription image.
    1. If raw_text_override is given (pharmacist edited OCR text), parses that directly.
    2. If GEMINI_API_KEY is provided (via UI or backend/.env), runs Gemini Vision AI
       (supports cursive/handwritten doctor prescriptions).
    3. Otherwise runs local Windows OCR (with multi-variant ink & Rx-band preprocessing).
    Never returns hardcoded fake profiles.
    """
    if all_medicines is None:
        all_medicines = []

    if raw_text_override and raw_text_override.strip():
        parsed = parse_prescription_text(raw_text_override, all_medicines)
        reconciled = reconcile_medicines_with_inventory(parsed["medicines"], all_medicines)
        if not reconciled:
            return {
                "error": "no_medicines_detected",
                "message": "No medicine lines were recognized from the edited text. Try prefixing lines with 'Tab.' or 'Cap.' (e.g. '1. Tab. Cetirizine 10mg - 1 OD').",
                "patientName": parsed["patientName"],
                "prescriptionDate": parsed["prescriptionDate"],
                "rawText": parsed["rawText"],
                "extractedMedicines": [],
            }
        return {
            "patientName": parsed["patientName"],
            "prescriptionDate": parsed["prescriptionDate"],
            "rawText": parsed["rawText"],
            "extractedMedicines": reconciled,
            "notes": "Parsed from verified prescription text.",
        }

    if not image_base64:
        return {
            "error": "no_image",
            "message": "No prescription image received. Please upload a prescription photo.",
            "rawText": "",
            "extractedMedicines": [],
        }

    try:
        image_bytes = decode_base64_image(image_base64)
    except Exception:
        return {
            "error": "invalid_image",
            "message": "Invalid image data. Please upload a valid JPG, PNG, or WebP prescription photo.",
            "rawText": "",
            "extractedMedicines": [],
        }

    # 1. Gemini Vision API (best for cursive doctor handwriting) if API key is provided
    active_key = (api_key or _load_env_gemini_key() or "").strip()
    vision_error = None
    if len(active_key) > 10:
        try:
            raw_b64 = image_base64.split(",", 1)[1] if "," in image_base64 and image_base64.strip().startswith("data:") else image_base64
            mime_type = _detect_mime_type(image_bytes)
            gemini_result = call_gemini_vision_api(raw_b64, active_key, mime_type=mime_type)
            if gemini_result and gemini_result.get("medicines"):
                reconciled = reconcile_medicines_with_inventory(gemini_result["medicines"], all_medicines)
                return {
                    "patientName": gemini_result.get("patientName") or "Not detected in prescription",
                    "prescriptionDate": gemini_result.get("prescriptionDate") or date.today().isoformat(),
                    "rawText": "\n".join(m.get("extractedText", "") for m in gemini_result["medicines"]),
                    "extractedMedicines": reconciled,
                    "notes": "Handwritten prescription digitized via Gemini Vision AI.",
                }
            vision_error = "Gemini Vision returned no readable medicines for this image."
        except Exception as e:
            vision_error = str(e)

    # 2. Local Real Image OCR (Zero API key required)
    ocr_output = extract_text_from_image_bytes(image_bytes)
    raw_text = ocr_output.get("rawText", "").strip()

    if not raw_text:
        return {
            "error": "no_text_detected",
            "message": (
                f"Gemini Vision notice: {vision_error}. Local OCR also found no readable text."
                if vision_error
                else "No readable text could be extracted from this image. For cursive doctor handwriting, add an optional Gemini Vision API key above or upload a clearer photo."
            ),
            "rawText": "",
            "extractedMedicines": [],
        }

    parsed = parse_prescription_text(raw_text, all_medicines)
    reconciled = reconcile_medicines_with_inventory(parsed["medicines"], all_medicines)

    if not reconciled:
        hint = (
            f"Gemini Vision error ({vision_error}). Local OCR extracted printed labels, "
            "but cursive doctor handwriting could not be decoded automatically."
            if vision_error
            else "Printed text was extracted, but the doctor's cursive handwriting could not be decoded automatically by local OCR. You can configure a Gemini Vision AI Key above for handwriting recognition, or type/select the medicines below."
        )
        return {
            "error": "no_medicines_detected",
            "message": hint,
            "patientName": parsed["patientName"],
            "prescriptionDate": parsed["prescriptionDate"],
            "rawText": parsed["rawText"],
            "extractedMedicines": [],
        }

    return {
        "patientName": parsed["patientName"],
        "prescriptionDate": parsed["prescriptionDate"],
        "rawText": parsed["rawText"],
        "extractedMedicines": reconciled,
        "notes": "Text extracted directly from uploaded image via OCR and matched with pharmacy inventory.",
    }


def call_gemini_vision_api(image_base64, api_key, mime_type="image/jpeg"):
    prompt = """
    You are an expert clinical pharmacist in India. Carefully read this doctor's handwritten prescription image.
    Extract the patient details and every prescribed medicine line in valid JSON:
    {
      "patientName": "Patient name or Age/Gender if visible, or null",
      "prescriptionDate": "YYYY-MM-DD or null",
      "medicines": [
        {
          "extractedText": "Exact handwritten medication line",
          "detectedName": "Recognized brand or generic medicine name",
          "dosage": "Strength e.g. 650mg, 500mg, 10mg",
          "frequency": "Frequency e.g. TDS, BD, OD, HS, SOS",
          "duration": "Duration e.g. 3 days, 5 days",
          "matchConfidence": 95
        }
      ]
    }
    IMPORTANT: Do NOT extract or include the doctor's name, clinic name, or registration number anywhere.
    Return ONLY valid JSON with no extra text or markdown.
    """

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": image_base64,
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json"
        }
    }

    last_err = "Gemini request failed"
    # Gemini 2.5 Flash now routes to 3.5 Flash-Lite, while Gemini 2.0 Flash
    # has been shut down. Use current model IDs directly for predictable OCR.
    for model in ("gemini-3.5-flash-lite", "gemini-3.8-flash"):
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        resp = requests.post(
            url,
            headers={"x-goog-api-key": api_key},
            json=payload,
            timeout=45,
        )
        if resp.status_code == 200:
            try:
                data = resp.json()
            except ValueError as exc:
                raise RuntimeError("Gemini returned an invalid JSON response.") from exc
            candidates = data.get("candidates", [])
            if candidates:
                text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                text = re.sub(r"```json\s*", "", text)
                text = re.sub(r"```\s*", "", text).strip()
                if not text:
                    last_err = "Gemini returned an empty response."
                    continue
                try:
                    return json.loads(text)
                except json.JSONDecodeError as exc:
                    raise RuntimeError("Gemini returned text that was not valid JSON.") from exc
            last_err = "Gemini returned no candidates for this image."
        else:
            try:
                err_json = resp.json()
                last_err = err_json.get("error", {}).get("message") or f"HTTP {resp.status_code}"
            except Exception:
                last_err = f"HTTP {resp.status_code}"
            # Do not retry other model if key itself is invalid
            if resp.status_code in (400, 401, 403):
                raise RuntimeError(last_err)

    raise RuntimeError(last_err)
