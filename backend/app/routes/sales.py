from flask import Blueprint, request, jsonify
from ..database import get_connection
from datetime import datetime, date
import uuid
import json

sales_bp = Blueprint('sales', __name__)

@sales_bp.route('', methods=['GET'])
def get_sales():
    user_role = request.headers.get('X-User-Role', '').upper()
    user_id = request.headers.get('X-User-Id', '')

    conn = get_connection()
    if user_role == 'ADMIN':
        rows = conn.execute("SELECT * FROM sales ORDER BY timestamp DESC").fetchall()
    else:
        # Cashier sees their own sales session history
        rows = conn.execute("SELECT * FROM sales WHERE cashier_id = ? ORDER BY timestamp DESC", (user_id,)).fetchall()
    conn.close()

    sales = []
    for r in rows:
        d = dict(r)
        d['invoiceNumber'] = d.pop('invoice_number', '')
        d['cashierId'] = d.pop('cashier_id', '')
        d['cashierName'] = d.pop('cashier_name', '')
        d['cashierRole'] = d.pop('cashier_role', '')
        d['customerName'] = d.pop('customer_name', '')
        d['customerPhone'] = d.pop('customer_phone', '')
        d['items'] = json.loads(d.pop('items_json', '[]'))
        d['subtotal'] = d.pop('subtotal', 0.0)
        d['gst'] = d.pop('gst', 0.0)
        d['totalAmount'] = d.pop('total_amount', 0.0)
        d['totalCost'] = d.pop('total_cost', 0.0)
        d['totalProfit'] = d.pop('total_profit', 0.0)
        d['paymentMethod'] = d.pop('payment_method', 'UPI')
        sales.append(d)

    return jsonify(sales)

@sales_bp.route('', methods=['POST'])
def create_sale():
    data = request.get_json() or {}
    cart_items = data.get('items', [])
    customer_name = data.get('customerName', 'Walk-in Customer')
    customer_phone = data.get('customerPhone', '+91 99999 00000')
    payment_method = data.get('paymentMethod', 'UPI')
    cashier_id = request.headers.get('X-User-Id') or data.get('cashierId', 'usr_cashier_1')
    cashier_name = data.get('cashierName', 'Priya Patel')
    cashier_role = request.headers.get('X-User-Role') or data.get('cashierRole', 'CASHIER')

    if not cart_items:
        return jsonify({'error': 'Cannot checkout an empty cart'}), 400

    conn = get_connection()
    cursor = conn.cursor()

    # Step 1: Pre-validation of stock availability
    for item in cart_items:
        med_id = item.get('medicineId')
        req_qty = int(item.get('quantity', 1))

        med = cursor.execute("SELECT name, total_stock FROM medicines WHERE id = ?", (med_id,)).fetchone()
        if not med:
            conn.close()
            return jsonify({'error': f"Medicine ID {med_id} not found in inventory catalog"}), 404

        if med['total_stock'] < req_qty:
            conn.close()
            return jsonify({
                'error': f"⚠️ OUT OF STOCK ALERT: '{med['name']}' has only {med['total_stock']} units available. Requested: {req_qty} units."
            }), 400

    # Step 2: FIFO Stock Deduction from Batches & Medicines
    today_str = date.today().isoformat()
    processed_items = []
    subtotal = 0.0
    total_cost = 0.0

    for item in cart_items:
        med_id = item.get('medicineId')
        req_qty = int(item.get('quantity', 1))
        unit_price = float(item.get('price', 0.0))
        item_name = item.get('name', 'Medicine')

        remaining_to_deduct = req_qty
        # Fetch non-expired batches for this medicine ordered by expiry date (FIFO)
        batches = cursor.execute("""
            SELECT id, batch_number, quantity, purchase_cost
            FROM batches
            WHERE medicine_id = ? AND quantity > 0 AND expiry_date >= ?
            ORDER BY expiry_date ASC
        """, (med_id, today_str)).fetchall()

        used_batch_numbers = []
        item_purchase_cost = 0.0

        for b in batches:
            b_id = b['id']
            b_num = b['batch_number']
            b_qty = b['quantity']
            b_cost = b['purchase_cost']

            if remaining_to_deduct <= 0:
                break

            deduct = min(b_qty, remaining_to_deduct)
            new_batch_qty = b_qty - deduct
            remaining_to_deduct -= deduct

            cursor.execute("UPDATE batches SET quantity = ? WHERE id = ?", (new_batch_qty, b_id))
            used_batch_numbers.append(b_num)
            item_purchase_cost += (deduct * b_cost)

        # Update total_stock in medicines table
        cursor.execute("UPDATE medicines SET total_stock = total_stock - ? WHERE id = ?", (req_qty, med_id))

        item_total = req_qty * unit_price
        subtotal += item_total
        total_cost += item_purchase_cost

        processed_items.append({
            'medicineId': med_id,
            'medicineName': item_name,
            'batchNumber': ', '.join(used_batch_numbers) if used_batch_numbers else 'BTH-GEN',
            'quantity': req_qty,
            'unitPrice': unit_price,
            'total': item_total,
            'purchaseCost': item_purchase_cost
        })

    # Calculations (5% GST: 2.5% CGST + 2.5% SGST)
    gst = round(subtotal * 0.05, 2)
    total_amount = round(subtotal + gst, 2)
    total_profit = round(subtotal - total_cost, 2)

    sale_id = f"sale_{uuid.uuid4().hex[:8]}"
    invoice_number = f"INV-2026-{uuid.uuid4().hex[:5].upper()}"
    timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    cursor.execute("""
        INSERT INTO sales (id, invoice_number, timestamp, cashier_id, cashier_name, cashier_role, customer_name, customer_phone, items_json, subtotal, gst, total_amount, total_cost, total_profit, payment_method)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        sale_id,
        invoice_number,
        timestamp_str,
        cashier_id,
        cashier_name,
        cashier_role,
        customer_name,
        customer_phone,
        json.dumps(processed_items),
        subtotal,
        gst,
        total_amount,
        total_cost,
        total_profit,
        payment_method
    ))

    conn.commit()
    conn.close()

    created_sale = {
        'id': sale_id,
        'invoiceNumber': invoice_number,
        'timestamp': timestamp_str,
        'cashierId': cashier_id,
        'cashierName': cashier_name,
        'cashierRole': cashier_role,
        'customerName': customer_name,
        'customerPhone': customer_phone,
        'items': processed_items,
        'subtotal': subtotal,
        'gst': gst,
        'totalAmount': total_amount,
        'totalCost': total_cost,
        'totalProfit': total_profit,
        'paymentMethod': payment_method
    }

    return jsonify({
        'message': 'Sale completed and batch stock updated via FIFO',
        'sale': created_sale
    }), 201
