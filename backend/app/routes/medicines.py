from flask import Blueprint, request, jsonify
from ..database import get_connection
import uuid

medicines_bp = Blueprint('medicines', __name__)

@medicines_bp.route('', methods=['GET'])
def get_medicines():
    query = request.args.get('q', '').strip().lower()
    barcode = request.args.get('barcode', '').strip()
    category = request.args.get('category', '').strip()

    conn = get_connection()
    sql = "SELECT * FROM medicines WHERE 1=1"
    params = []

    if barcode:
        sql += " AND barcode = ?"
        params.append(barcode)
    elif query:
        sql += " AND (LOWER(name) LIKE ? OR LOWER(generic_name) LIKE ? OR LOWER(manufacturer) LIKE ?)"
        term = f"%{query}%"
        params.extend([term, term, term])

    if category:
        sql += " AND category = ?"
        params.append(category)

    sql += " ORDER BY name ASC"
    rows = conn.execute(sql, params).fetchall()
    conn.close()

    medicines = []
    for r in rows:
        d = dict(r)
        d['requiresPrescription'] = bool(d.pop('requires_prescription', 0))
        d['genericName'] = d.pop('generic_name', '')
        d['dosageForm'] = d.pop('dosage_form', '')
        d['totalStock'] = d.pop('total_stock', 0)
        d['reorderLevel'] = d.pop('reorder_level', 0)
        d['locationRack'] = d.pop('location_rack', '')
        medicines.append(d)

    return jsonify(medicines)

@medicines_bp.route('/<id>', methods=['GET'])
def get_medicine(id):
    conn = get_connection()
    row = conn.execute("SELECT * FROM medicines WHERE id = ?", (id,)).fetchone()
    conn.close()

    if not row:
        return jsonify({'error': 'Medicine formulation not found'}), 404

    d = dict(row)
    d['requiresPrescription'] = bool(d.pop('requires_prescription', 0))
    d['genericName'] = d.pop('generic_name', '')
    d['dosageForm'] = d.pop('dosage_form', '')
    d['totalStock'] = d.pop('total_stock', 0)
    d['reorderLevel'] = d.pop('reorder_level', 0)
    d['locationRack'] = d.pop('location_rack', '')
    return jsonify(d)

@medicines_bp.route('', methods=['POST'])
def add_medicine():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Unauthorized. Only Admin can add medicine formulations.'}), 403

    data = request.get_json() or {}
    med_id = f"med_{uuid.uuid4().hex[:8]}"
    name = data.get('name')
    generic_name = data.get('genericName', '')
    category = data.get('category', 'General')
    dosage_form = data.get('dosageForm', 'Tablet')
    strength = data.get('strength', '')
    manufacturer = data.get('manufacturer', '')
    price = float(data.get('price', 0.0))
    barcode = data.get('barcode', '')
    total_stock = int(data.get('totalStock', 0))
    reorder_level = int(data.get('reorderLevel', 20))
    location_rack = data.get('locationRack', 'Rack A-01')
    requires_prescription = 1 if data.get('requiresPrescription') else 0

    if not name or price <= 0:
        return jsonify({'error': 'Valid medicine name and price in ₹ INR are required'}), 400

    conn = get_connection()
    conn.execute("""
        INSERT INTO medicines (id, name, generic_name, category, dosage_form, strength, manufacturer, price, barcode, total_stock, reorder_level, location_rack, requires_prescription)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (med_id, name, generic_name, category, dosage_form, strength, manufacturer, price, barcode, total_stock, reorder_level, location_rack, requires_prescription))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Medicine formulation added successfully', 'id': med_id}), 201
