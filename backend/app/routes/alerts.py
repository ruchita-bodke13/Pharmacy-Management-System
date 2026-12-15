from flask import Blueprint, jsonify
from ..database import get_connection
from datetime import date, timedelta

alerts_bp = Blueprint('alerts', __name__)

@alerts_bp.route('', methods=['GET'])
def get_alerts():
    conn = get_connection()
    today = date.today()
    ninety_days_later = today + timedelta(days=90)

    today_str = today.isoformat()
    ninety_str = ninety_days_later.isoformat()

    # Out of stock
    out_of_stock = conn.execute("SELECT * FROM medicines WHERE total_stock = 0").fetchall()

    # Low stock
    low_stock = conn.execute("SELECT * FROM medicines WHERE total_stock > 0 AND total_stock <= reorder_level").fetchall()

    # Expiring batches (< 90 days)
    expiring = conn.execute("""
        SELECT b.*, m.name as medicine_name
        FROM batches b
        JOIN medicines m ON b.medicine_id = m.id
        WHERE b.quantity > 0 AND b.expiry_date >= ? AND b.expiry_date <= ?
        ORDER BY b.expiry_date ASC
    """, (today_str, ninety_str)).fetchall()

    # Expired batches
    expired = conn.execute("""
        SELECT b.*, m.name as medicine_name
        FROM batches b
        JOIN medicines m ON b.medicine_id = m.id
        WHERE b.quantity > 0 AND b.expiry_date < ?
        ORDER BY b.expiry_date ASC
    """, (today_str,)).fetchall()

    conn.close()

    def format_med(r):
        d = dict(r)
        d['genericName'] = d.pop('generic_name', '')
        d['dosageForm'] = d.pop('dosage_form', '')
        d['totalStock'] = d.pop('total_stock', 0)
        d['reorderLevel'] = d.pop('reorder_level', 0)
        d['locationRack'] = d.pop('location_rack', '')
        return d

    def format_batch(r):
        d = dict(r)
        d['medicineName'] = d.pop('medicine_name', '')
        d['batchNumber'] = d.pop('batch_number', '')
        d['purchaseCost'] = d.pop('purchase_cost', 0.0)
        d['sellingPrice'] = d.pop('selling_price', 0.0)
        d['expiryDate'] = d.pop('expiry_date', '')
        return d

    return jsonify({
        'outOfStock': [format_med(m) for m in out_of_stock],
        'lowStock': [format_med(m) for m in low_stock],
        'expiringBatches': [format_batch(b) for b in expiring],
        'expiredBatches': [format_batch(b) for b in expired]
    })
