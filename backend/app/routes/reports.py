from flask import Blueprint, request, jsonify, Response
from ..database import get_connection
import json
import io
import csv

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/dashboard', methods=['GET'])
def get_dashboard_metrics():
    user_role = request.headers.get('X-User-Role', '').upper()
    user_id = request.headers.get('X-User-Id', '')
    is_admin = (user_role == 'ADMIN')

    conn = get_connection()
    sales_rows = conn.execute("SELECT * FROM sales ORDER BY timestamp DESC").fetchall()
    med_rows = conn.execute("SELECT * FROM medicines").fetchall()
    conn.close()

    total_sales_count = len(sales_rows)
    all_revenue = sum(r['total_amount'] for r in sales_rows)
    all_profit = sum(r['total_profit'] for r in sales_rows)

    # Cashier shift performance map
    staff_map = {}
    for r in sales_rows:
        cid = r['cashier_id']
        cname = r['cashier_name']
        crole = r['cashier_role']
        if cid not in staff_map:
            staff_map[cid] = {'id': cid, 'name': cname, 'role': crole, 'count': 0, 'revenue': 0.0, 'profit': 0.0}
        staff_map[cid]['count'] += 1
        staff_map[cid]['revenue'] += r['total_amount']
        staff_map[cid]['profit'] += r['total_profit']

    staff_performance = list(staff_map.values())

    # Fast-moving medicines calculation
    medicine_sales_count = {}
    for r in sales_rows:
        items = json.loads(r['items_json'] or '[]')
        for itm in items:
            mid = itm.get('medicineId')
            mname = itm.get('medicineName', 'Medicine')
            mqty = itm.get('quantity', 0)
            if mid not in medicine_sales_count:
                medicine_sales_count[mid] = {'name': mname, 'unitsSold': 0, 'revenue': 0.0}
            medicine_sales_count[mid]['unitsSold'] += mqty
            medicine_sales_count[mid]['revenue'] += itm.get('total', 0.0)

    top_medicines = sorted(medicine_sales_count.values(), key=lambda x: x['unitsSold'], reverse=True)[:5]

    if is_admin:
        return jsonify({
            'totalRevenue': all_revenue,
            'totalProfit': all_profit,
            'profitMargin': round((all_profit / all_revenue * 100), 1) if all_revenue > 0 else 0.0,
            'totalSalesCount': total_sales_count,
            'staffPerformance': staff_performance,
            'topSellingMedicines': top_medicines,
            'currency': 'INR'
        })
    else:
        # Cashier role: show only their own shift statistics
        my_stats = staff_map.get(user_id, {'count': 0, 'revenue': 0.0})
        return jsonify({
            'shiftSalesCount': my_stats['count'],
            'shiftRevenue': my_stats['revenue'],
            'averageOrderValue': round(my_stats['revenue'] / my_stats['count'], 2) if my_stats['count'] > 0 else 0.0,
            'topSellingMedicines': top_medicines,
            'currency': 'INR'
        })

@reports_bp.route('/export-csv', methods=['GET'])
def export_sales_csv():
    user_role = request.headers.get('X-User-Role', '').upper()
    if user_role != 'ADMIN':
        return jsonify({'error': 'Unauthorized. CSV financial exports are restricted to Admin.'}), 403

    conn = get_connection()
    rows = conn.execute("SELECT * FROM sales ORDER BY timestamp DESC").fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        'Invoice Number',
        'Date & Time',
        'Cashier Name',
        'Customer Name',
        'Customer Phone',
        'Subtotal (INR)',
        'GST (5% INR)',
        'Total Amount (INR)',
        'Total Cost (INR)',
        'Net Profit (INR)',
        'Payment Mode',
        'Items Purchased'
    ])

    for r in rows:
        items = json.loads(r['items_json'] or '[]')
        items_summary = "; ".join([f"{i.get('medicineName')} (x{i.get('quantity')})" for i in items])
        writer.writerow([
            r['invoice_number'],
            r['timestamp'],
            r['cashier_name'],
            r['customer_name'],
            r['customer_phone'],
            f"₹{r['subtotal']:.2f}",
            f"₹{r['gst']:.2f}",
            f"₹{r['total_amount']:.2f}",
            f"₹{r['total_cost']:.2f}",
            f"₹{r['total_profit']:.2f}",
            r['payment_method'],
            items_summary
        ])

    csv_data = output.getvalue()
    return Response(
        csv_data,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment;filename=PharmaPulse_Sales_Report.csv"}
    )
