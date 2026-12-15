from app import create_app

def run_tests():
    app = create_app()
    client = app.test_client()

    # 1. Health check
    res = client.get('/api/health')
    assert res.status_code == 200, f'Health check failed: {res.status_code}'
    print('PASS 1: Health Check (200 OK)')

    # 2. Login test
    login_res = client.post('/api/auth/login', json={'email': 'cashier@pharmapulse.in', 'password': 'cashier'})
    assert login_res.status_code == 200, f'Login failed: {login_res.status_code}'
    cashier_user = login_res.get_json()['user']
    assert cashier_user['role'] == 'CASHIER', 'Role should be CASHIER'
    print(f'PASS 2: Auth Login (Cashier {cashier_user["name"]} authenticated)')

    # 3. Suppliers access for Cashier (MUST BE 403 FORBIDDEN)
    sup_res = client.get('/api/suppliers', headers={'X-User-Role': 'CASHIER', 'X-User-Id': 'usr_cashier_1'})
    assert sup_res.status_code == 403, f'Expected 403 for cashier accessing suppliers, got {sup_res.status_code}'
    print('PASS 3: Cashier Supplier Access (403 Forbidden strictly enforced)')

    # 4. Suppliers access for Admin (MUST BE 200 OK)
    admin_sup_res = client.get('/api/suppliers', headers={'X-User-Role': 'ADMIN', 'X-User-Id': 'usr_admin'})
    assert admin_sup_res.status_code == 200, f'Expected 200 for admin, got {admin_sup_res.status_code}'
    print(f'PASS 4: Admin Supplier Access (200 OK - {len(admin_sup_res.get_json())} suppliers returned)')

    # 5. Batches privacy check for Cashier
    batch_res = client.get('/api/batches', headers={'X-User-Role': 'CASHIER', 'X-User-Id': 'usr_cashier_1'})
    batches = batch_res.get_json()
    assert batches[0]['purchaseCost'] is None, 'Purchase cost must be masked for cashier'
    assert 'Confidential' in batches[0]['supplierName'], 'Supplier name must be masked for cashier'
    print('PASS 5: Cashier Batches (Wholesale purchase costs and suppliers masked)')

    # 6. Out of stock alert check
    alert_res = client.get('/api/alerts')
    alerts = alert_res.get_json()
    assert len(alerts['outOfStock']) > 0, 'Should have out of stock items'
    print(f'PASS 6: Safety Alerts ({len(alerts["outOfStock"])} out of stock, {len(alerts["lowStock"])} low stock)')

    # 7. Prescription Scanner (No doctor name check)
    scan_res = client.post('/api/prescriptions/scan', json={'sampleId': 'sample_1'})
    scan_data = scan_res.get_json()
    assert 'doctorName' not in scan_data, 'Doctor name must not be present in prescription OCR'
    print('PASS 7: Prescription Scanner (OCR completed with zero doctor metadata)')

    # 8. POS Sale with FIFO stock deduction
    med_before = client.get('/api/medicines/med_1').get_json()
    stock_before = med_before['totalStock']
    sale_res = client.post('/api/sales', json={
        'items': [{'medicineId': 'med_1', 'name': 'Dolo 650 Tablet', 'quantity': 2, 'price': 32.50}],
        'customerName': 'Test Customer',
        'customerPhone': '+91 98765 43210',
        'paymentMethod': 'UPI',
        'cashierId': 'usr_cashier_1',
        'cashierName': 'Priya Patel'
    })
    assert sale_res.status_code == 201, f'Sale failed: {sale_res.status_code}'
    med_after = client.get('/api/medicines/med_1').get_json()
    assert med_after['totalStock'] == stock_before - 2, f'Expected {stock_before - 2}, got {med_after["totalStock"]}'
    print(f'PASS 8: POS Checkout & FIFO Deduction (Stock updated: {stock_before} -> {med_after["totalStock"]})')

    print('\n========================================')
    print('  ALL 8 SYSTEM VERIFICATION TESTS PASSED!')
    print('========================================')

if __name__ == '__main__':
    run_tests()
