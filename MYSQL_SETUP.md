# MediCare Pharmacy Management System - MySQL Setup Guide

MediCare supports **dual database engines**:
1. **SQLite (Default)**: Zero configuration, ready out-of-the-box (`backend/data/pharmacy.db`).
2. **MySQL (Production)**: High-performance relational database engine for multi-counter pharmacy operations.

---

## 1. Quick Switch to MySQL

### Step 1: Install MySQL Driver
Ensure `pymysql` is installed in your Python environment:
```bash
pip install pymysql
```
*(Already added to `backend/requirements.txt`)*

### Step 2: Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` (or set environment variables in your terminal/system):

```ini
# Toggle MySQL mode on
USE_MYSQL=true

# MySQL Credentials
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DB=pharmapulse

# Pharmacy Name
PHARMACY_NAME=MediCare Chemist
```

### Step 3: Run Backend
```bash
cd backend
python run.py
```
> **Automatic Schema Migration**: MediCare automatically connects to your MySQL server, creates the database (`pharmapulse` or your custom name) if it doesn't already exist, initializes all InnoDB tables with utf8mb4 encoding, and seeds the initial catalog, suppliers, and staff accounts!

---

## 2. Default Login Accounts

| Role | Name | Email | Password | Access Level |
|---|---|---|---|---|
| **Owner / Admin** | Dr. Rajesh Sharma | `admin@pharmapulse.in` | `admin` | Full Access (Inventory, Purchases, Reports, Manage Staff) |
| **Counter Cashier** | Priya Patel | `priya@pharmapulse.in` | `cashier` | POS Billing & AI Prescription Scanner |

---

## 3. Registering New Cashiers

1. Sign in as **Admin**.
2. Click **Manage Staff** in the left sidebar.
3. Click **Add Cashier**, enter their full name, email, shift, and password, and submit.
4. The cashier account is instantly stored in MySQL/database and ready for login!
