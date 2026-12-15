import sys
import io

# Ensure UTF-8 output on Windows consoles
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

from app import create_app
from app.config import PORT, HOST

app = create_app()

if __name__ == '__main__':
    print("=" * 60)
    print("  [PharmaPulse India] Pharmacy Management Python Backend")
    print(f"  * Server running at: http://localhost:{PORT}")
    print(f"  * Health check API: http://localhost:{PORT}/api/health")
    print("  * Currency: Indian Rupee (INR) | Tax: 5% GST")
    print("  * RBAC: Single Admin (Dr. Rajesh Sharma) | Cashier (Priya Patel)")
    print("=" * 60)
    app.run(host=HOST, port=PORT, debug=True)
