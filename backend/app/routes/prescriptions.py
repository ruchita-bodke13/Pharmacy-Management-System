from datetime import date
from flask import Blueprint, request, jsonify
from ..database import get_connection
from ..services.gemini_vision import analyze_prescription

prescriptions_bp = Blueprint('prescriptions', __name__)

@prescriptions_bp.route('/scan', methods=['POST'])
def scan_prescription():
    data = request.get_json() or {}
    image_base64 = data.get('imageBase64')
    api_key = data.get('apiKey')
    sample_id = data.get('sampleId', 'sample_1')
    raw_text_override = data.get('rawTextOverride')

    today_str = date.today().isoformat()

    # Fetch all active medicines and compute real non-expired batch stock
    conn = get_connection()
    rows = conn.execute("SELECT * FROM medicines").fetchall()
    batch_rows = conn.execute(
        "SELECT medicine_id, quantity, expiry_date FROM batches WHERE quantity > 0 AND expiry_date >= ?",
        (today_str,)
    ).fetchall()
    conn.close()

    active_stock_map = {}
    for b in batch_rows:
        b_dict = dict(b)
        mid = b_dict.get('medicine_id')
        qty = int(b_dict.get('quantity') or 0)
        active_stock_map[mid] = active_stock_map.get(mid, 0) + qty

    all_medicines = []
    for r in rows:
        d = dict(r)
        d['genericName'] = d.pop('generic_name', '')
        d['dosageForm'] = d.pop('dosage_form', '')
        d.pop('total_stock', 0)
        d['totalStock'] = active_stock_map.get(d['id'], 0)
        d['reorderLevel'] = d.pop('reorder_level', 0)
        d['locationRack'] = d.pop('location_rack', '')
        d['requiresPrescription'] = bool(d.pop('requires_prescription', 0))
        all_medicines.append(d)

    result = analyze_prescription(
        image_base64=image_base64,
        api_key=api_key,
        sample_id=sample_id,
        all_medicines=all_medicines,
        raw_text_override=raw_text_override
    )

    return jsonify(result)
