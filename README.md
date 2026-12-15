# 💊 PharmaPulse India - Full Stack Pharmacy Management & POS System

A production-ready Pharmacy Management, POS, and Gemini Vision AI Prescription Scanning system designed for Indian pharmacies. Built with a **Python (Flask + SQLite)** backend and a **React + TypeScript + Tailwind CSS (Vite)** frontend.

---

## 🏗️ Project Architecture & Folder Structure

```
pharmacy-management-system/
├── backend/                              # Python Backend API (Flask + SQLite)
│   ├── app/
│   │   ├── __init__.py                   # App factory, CORS setup & route registration
│   │   ├── config.py                     # Config (Secret key, port 5000, DB path)
│   │   ├── database.py                   # SQLite tables & automatic Indian seed data
│   │   ├── routes/
│   │   │   ├── auth.py                   # /api/auth (Login, Me, User roles)
│   │   │   ├── medicines.py              # /api/medicines (Catalog, Barcode lookup, MRP in ₹)
│   │   │   ├── batches.py                # /api/batches (FIFO lot tracking, hidden costs for Cashier)
│   │   │   ├── suppliers.py              # /api/suppliers & /api/purchases (Admin Exclusive - 403 for Cashier)
│   │   │   ├── sales.py                  # /api/sales (POS Checkout, auto FIFO batch deduction, GST in ₹)
│   │   │   ├── alerts.py                 # /api/alerts (Out-of-stock, Low-stock, Expiring batches)
│   │   │   ├── prescriptions.py          # /api/prescriptions/scan (Gemini Vision OCR without doctor name)
│   │   │   └── reports.py                # /api/reports (Financial turnover & Cashier shift audits)
│   │   └── services/
│   │       └── gemini_vision.py          # Gemini Vision handwriting OCR + inventory reconciliation
│   ├── run.py                            # Python server entrypoint (Port 5000)
│   ├── requirements.txt                  # Python dependencies
│   └── data/pharmacy.db                  # Local SQLite database (Auto-created on first run)
│
├── frontend/                             # React + TypeScript + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/                   # Interactive UI Components
│   │   │   ├── UserAvatar.tsx            # Clean avatar with gradient initials fallback (Cashier fix)
│   │   │   ├── LoginPage.tsx             # 1-Click Role Login & credentials form
│   │   │   ├── Header.tsx                # Role-filtered navigation, logout & Indian Rupee tag
│   │   │   ├── DashboardOverview.tsx     # Role-aware revenue metrics in ₹ INR
│   │   │   ├── POSBilling.tsx            # POS cart, barcode scan, out-of-stock prevention, 5% GST
│   │   │   ├── PrescriptionScanner.tsx   # Gemini Vision OCR (Doctor name removed), 1-click cart transfer
│   │   │   ├── MedicineInventory.tsx     # Formulations catalog with ₹ MRP & rack location
│   │   │   ├── BatchTracking.tsx         # FIFO lot tracking (Suppliers & wholesale cost hidden from Cashier)
│   │   │   ├── StockAlerts.tsx           # Out-of-stock & low-stock safety alerts
│   │   │   ├── SuppliersPurchases.tsx    # Suppliers & POs (Admin exclusive)
│   │   │   ├── ReportsActivity.tsx       # Financial audit, cashier shift performance, CSV export
│   │   │   └── ReceiptModal.tsx          # GST thermal printable receipt in ₹
│   │   ├── context/
│   │   │   └── PharmacyContext.tsx       # State management synced with Python API
│   │   ├── services/
│   │   │   └── api.ts                    # Python backend API client
│   │   ├── types.ts                      # Full TypeScript interfaces
│   │   ├── mockData.ts                   # Seed data definitions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.js                    # Vite dev server with proxy to Python port 5000
│
├── .vscode/                              # VS Code Workspace Configuration
│   ├── launch.json                       # F5 Debugging configuration
│   └── tasks.json                        # VS Code build & run tasks
│
├── run_backend.bat                       # One-click Windows script to start Python Backend
├── run_frontend.bat                      # One-click Windows script to start React Frontend
├── run_fullstack.bat                     # One-click Windows script to start both simultaneously
└── README.md                             # Documentation & Setup Guide
```

---

## ⚡ Quick Start in VS Code

### Method 1: Using One-Click Scripts (Easiest)
1. In Windows Explorer, open:
   `C:\Users\Ruchita\.gemini\antigravity\scratch\pharmacy-management-system`
2. Double-click **`run_fullstack.bat`**.
   - This launches the Python backend on **port 5000** and the React frontend on **port 5173** in separate windows.
3. Open your browser and navigate to: **[http://localhost:5173](http://localhost:5173)**.

---

### Method 2: Running Inside VS Code Terminal

1. **Open Folder in VS Code:**
   - Launch VS Code.
   - Go to **File > Open Folder...** (or press <kbd>Ctrl</kbd> + <kbd>K</kbd>, <kbd>Ctrl</kbd> + <kbd>O</kbd>).
   - Select the folder: `C:\Users\Ruchita\.gemini\antigravity\scratch\pharmacy-management-system`.

2. **Start Python Backend:**
   - Open a terminal in VS Code (<kbd>Ctrl</kbd> + <kbd>`</kbd>).
   - Run:
     ```bash
     cd backend
     python run.py
     ```
   - *The backend server will start at `http://localhost:5000` with the SQLite database auto-seeded.*

3. **Start React Frontend:**
   - Open a second terminal tab (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>`</kbd>).
   - Run:
     ```bash
     cd frontend
     npm run dev
     ```
   - *The frontend server will start at `http://localhost:5173`.*

---

## 🔑 User Accounts & Access Control (RBAC)

The system opens with the **Initial Login Screen**. You can click the **1-Click Quick Access Cards** to test both accounts:

| Role | Name | Email | Password | Allowed Features | Hidden / Restricted |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin (Owner)** | Dr. Rajesh Sharma | `admin@pharmapulse.in` | `admin` | Full system control: gross revenue, profit margins, supplier directory, inward purchase orders (GRN), and CSV exports. | None (Master Access) |
| **Cashier / Dispenser** | Priya Patel | `cashier@pharmapulse.in` | `cashier` | POS dispensing cart, barcode scanning, Gemini prescription OCR, stock alerts, and receipt printing. | **Suppliers, wholesale purchase costs, and pharmacy-wide profit margins are completely hidden (403 Forbidden).** |
| **Cashier 2** | Amit Verma | `amit@pharmapulse.in` | `cashier` | Evening shift POS dispensing & prescription processing. | Suppliers & trade margins hidden. |

---

## 🇮🇳 Key Indian Pharmacy Features Implemented

1. **Indian Rupee (`₹` INR) & 5% GST:**
   - All prices, lot costs, sub-totals, and receipts are formatted in `₹`.
   - Automatic 5% GST calculation (2.5% CGST + 2.5% SGST) printed on receipts.

2. **FIFO Batch Tracking & Automatic Stock Deduction:**
   - Real-time lot traceability with automatic stock deduction from the oldest non-expired batch.
   - Suppliers and purchase costs are strictly hidden from Cashier accounts.

3. **Out-of-Stock Prevention:**
   - Depleted items (`totalStock = 0`) trigger a prominent red `OUT OF STOCK` alert and prevent dispensing.
   - Recommended generic in-stock formulations are suggested.

4. **Prescription Scanner (Gemini Vision OCR):**
   - Upload prescription images or select sample handwritten notes.
   - **Doctor's name is completely excluded** from display in compliance with user requirements.
   - 1-click **"Transfer Available Items to POS Cart"** moves all in-stock medicines to checkout.

5. **Cashier Avatar & Image Display Fix:**
   - Dedicated [`UserAvatar.tsx`](file:///C:/Users/Ruchita/.gemini/antigravity/scratch/pharmacy-management-system/frontend/src/components/UserAvatar.tsx) ensures profile avatars render with initials fallback (`PP` for Priya Patel), preventing broken image icons.

---

## 🌐 Python Backend REST API Endpoints

| Endpoint | Method | Role | Description |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | POST | Public | Validates email/password and returns user profile |
| `/api/auth/users` | GET | Authenticated | Lists all staff members |
| `/api/medicines` | GET | All | Lists medicine catalog with search and barcode filter in `₹` |
| `/api/medicines` | POST | Admin | Adds a new medicine formulation |
| `/api/batches` | GET | All | Lists batches (Suppliers & wholesale cost masked for Cashiers) |
| `/api/suppliers` | GET | **Admin Only** | Lists suppliers (Returns **403 Forbidden** for Cashier) |
| `/api/suppliers/purchases` | POST | **Admin Only** | Records inward GRN and automatically updates batch stock |
| `/api/sales` | GET | All | Lists sales (Cashiers see own transactions; Admin sees all) |
| `/api/sales` | POST | Cashier / Admin | Performs POS checkout, deducts FIFO batch stock, calculates 5% GST |
| `/api/alerts` | GET | All | Returns out-of-stock, low-stock, and expiring batches |
| `/api/prescriptions/scan`| POST | All | Gemini Vision OCR without doctor name; reconciles inventory |
| `/api/reports/dashboard`| GET | All | Returns role-tailored financial & shift metrics |
| `/api/reports/export-csv`| GET | **Admin Only** | Exports comprehensive sales report CSV |
