from flask import Blueprint, request, jsonify
from ..database import get_connection
import uuid
import json

suppliers_bp = Blueprint('suppliers', __name__)

@suppliers_bp.route('', methods=['GET'])
def get_suppliers():
    user_role = request.headers.get('X-User-Role', '').upper()
    # STRICT PERMISSION: Cashiers cannot see suppliers
    if user_role != 'ADMIN':
        return jsonify({
            'error': 'Access Denied. Suppliers catalog and purchase agreements are strictly restricted to Admin (Owner).'
        }), 403

    conn = get_connection()
    rows = conn.execute("SELECT * FROM suppliers ORDER BY name ASC").fetchall()
    conn.close()

    suppliers = []
    for r in rows:
        d = dict(r)
        d['contactPerson'] = d.pop('contact_person', '')
        d['drugLicense'] = d.pop('drug_license', '')
        suppliers.append(d)

    return jsonify(suppliers)

@suppliers_bp.route('', methods=['POST'])
def add_supplier():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Unauthorized. Admin access required.'}), 403

    data = request.get_json() or {}
    sup_id = f"sup_{uuid.uuid4().hex[:6]}"
    name = data.get('name')
    contact_person = data.get('contactPerson', '')
    phone = data.get('phone', '')
    email = data.get('email', '')
    address = data.get('address', '')
    gstin = data.get('gstin', '')
    drug_license = data.get('drugLicense', '')

    if not name or not phone:
        return jsonify({'error': 'Supplier name and contact phone are required'}), 400

    conn = get_connection()
    conn.execute("""
        INSERT INTO suppliers (id, name, contact_person, phone, email, address, gstin, drug_license)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (sup_id, name, contact_person, phone, email, address, gstin, drug_license))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Supplier onboarded successfully', 'id': sup_id}), 201

@suppliers_bp.route('/purchases', methods=['GET'])
def get_purchases():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Access Denied. Purchase orders are Admin exclusive.'}), 403

    conn = get_connection()
    rows = conn.execute("SELECT * FROM purchase_orders ORDER BY order_date DESC").fetchall()
    conn.close()

    orders = []
    for r in rows:
        d = dict(r)
        d['poNumber'] = d.pop('po_number', '')
        d['supplierId'] = d.pop('supplier_id', '')
        d['supplierName'] = d.pop('supplier_name', '')
        d['orderDate'] = d.pop('order_date', '')
        d['totalCost'] = d.pop('total_cost', 0.0)
        d['items'] = json.loads(d.pop('items_json', '[]'))
        orders.append(d)

    return jsonify(orders)

@suppliers_bp.route('/purchases', methods=['POST'])
def create_purchase_order():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Access Denied. Admin access required.'}), 403

    data = request.get_json() or {}
    po_id = f"po_{uuid.uuid4().hex[:8]}"
    po_number = f"PO-{uuid.uuid4().hex[:6].upper()}"
    supplier_id = data.get('supplierId')
    supplier_name = data.get('supplierName', 'Wholesaler')
    order_date = data.get('orderDate', '')
    items = data.get('items', [])
    total_cost = float(data.get('totalCost', 0.0))
    status = data.get('status', 'RECEIVED')

    conn = get_connection()
    conn.execute("""
        INSERT INTO purchase_orders (id, po_number, supplier_id, supplier_name, order_date, status, items_json, total_cost)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (po_id, po_number, supplier_id, supplier_name, order_date, status, json.dumps(items), total_cost))

    # If received, create batches and update stock
    if status == 'RECEIVED':
        for item in items:
            batch_id = f"bat_{uuid.uuid4().hex[:8]}"
            conn.execute("""
                INSERT INTO batches (id, medicine_id, batch_number, quantity, purchase_cost, selling_price, expiry_date, supplier_id, supplier_name, received_date)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                batch_id,
                item.get('medicineId'),
                item.get('batchNumber', f"BTH-{uuid.uuid4().hex[:5].upper()}"),
                int(item.get('quantity', 0)),
                float(item.get('unitCost', 0.0)),
                float(item.get('sellingPrice', 0.0)),
                item.get('expiryDate', '2027-12-31'),
                supplier_id,
                supplier_name,
                order_date
            ))
            conn.execute("UPDATE medicines SET total_stock = total_stock + ? WHERE id = ?", (int(item.get('quantity', 0)), item.get('medicineId')))

    conn.commit()
    conn.close()

    return jsonify({'message': 'Purchase order recorded & stock updated', 'id': po_id, 'poNumber': po_number}), 201
