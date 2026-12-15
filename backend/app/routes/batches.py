from flask import Blueprint, request, jsonify
from ..database import get_connection
import uuid

batches_bp = Blueprint('batches', __name__)

@batches_bp.route('', methods=['GET'])
def get_batches():
    user_role = request.headers.get('X-User-Role', '').upper()
    is_admin = (user_role == 'ADMIN')

    conn = get_connection()
    rows = conn.execute("SELECT * FROM batches ORDER BY expiry_date ASC").fetchall()
    conn.close()

    batches = []
    for r in rows:
        d = dict(r)
        d['medicineId'] = d.pop('medicine_id', '')
        d['batchNumber'] = d.pop('batch_number', '')
        d['purchaseCost'] = d.pop('purchase_cost', 0.0)
        d['sellingPrice'] = d.pop('selling_price', 0.0)
        d['expiryDate'] = d.pop('expiry_date', '')
        d['supplierId'] = d.pop('supplier_id', '')
        d['supplierName'] = d.pop('supplier_name', '')
        d['receivedDate'] = d.pop('received_date', '')

        # STRICT PRIVACY ENFORCEMENT:
        # Cashiers must NOT see supplier identities or wholesale purchase costs
        if not is_admin:
            d['supplierId'] = None
            d['supplierName'] = 'Confidential (Admin Exclusive)'
            d['purchaseCost'] = None

        batches.append(d)

    return jsonify(batches)

@batches_bp.route('', methods=['POST'])
def add_batch():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Unauthorized. Only Admin can add stock batches.'}), 403

    data = request.get_json() or {}
    batch_id = f"bat_{uuid.uuid4().hex[:8]}"
    med_id = data.get('medicineId')
    batch_num = data.get('batchNumber')
    qty = int(data.get('quantity', 0))
    cost = float(data.get('purchaseCost', 0.0))
    price = float(data.get('sellingPrice', 0.0))
    expiry = data.get('expiryDate')
    sup_id = data.get('supplierId', 'sup_1')
    sup_name = data.get('supplierName', 'General Supplier')
    received = data.get('receivedDate', '')

    if not med_id or not batch_num or qty <= 0:
        return jsonify({'error': 'Medicine, batch number, and positive quantity required'}), 400

    conn = get_connection()
    conn.execute("""
        INSERT INTO batches (id, medicine_id, batch_number, quantity, purchase_cost, selling_price, expiry_date, supplier_id, supplier_name, received_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (batch_id, med_id, batch_num, qty, cost, price, expiry, sup_id, sup_name, received))

    # Increment total stock in medicines table
    conn.execute("UPDATE medicines SET total_stock = total_stock + ? WHERE id = ?", (qty, med_id))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Batch added successfully', 'id': batch_id}), 201
