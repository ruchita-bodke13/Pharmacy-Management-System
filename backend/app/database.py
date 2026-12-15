"""
database.py - Dual-mode database layer: MySQL (production) or SQLite (development fallback)

To switch to MySQL:
  1. pip install pymysql
  2. Set environment variable USE_MYSQL=true
  3. Set MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DB as needed
"""

import json
from datetime import datetime, timedelta
from .config import (
    USE_MYSQL, MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DB,
    SQLITE_PATH
)

# -- Connection factory --------------------------------------------------

def get_connection():
    if USE_MYSQL:
        return _get_mysql_connection()
    return _get_sqlite_connection()

def _get_sqlite_connection():
    import sqlite3
    conn = sqlite3.connect(str(SQLITE_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def _get_mysql_connection():
    try:
        import pymysql
        import pymysql.cursors
        # First ensure database exists if user has privileges
        try:
            temp_conn = pymysql.connect(
                host=MYSQL_HOST,
                port=MYSQL_PORT,
                user=MYSQL_USER,
                password=MYSQL_PASSWORD,
                charset='utf8mb4'
            )
            with temp_conn.cursor() as cur:
                cur.execute(f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DB}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            temp_conn.commit()
            temp_conn.close()
        except Exception:
            pass

        conn = pymysql.connect(
            host=MYSQL_HOST,
            port=MYSQL_PORT,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD,
            database=MYSQL_DB,
            charset='utf8mb4',
            cursorclass=pymysql.cursors.DictCursor,
            autocommit=False
        )
        return MySQLConnectionWrapper(conn)
    except ImportError:
        raise RuntimeError(
            "pymysql not installed. Run: pip install pymysql\n"
            "Or set USE_MYSQL=false to use SQLite (default)."
        )
    except Exception as e:
        raise RuntimeError(
            f"MySQL connection failed: {e}\n"
            "Check MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DB environment variables."
        )


class MySQLConnectionWrapper:
    """Wraps a pymysql connection to match the sqlite3 interface used throughout the app."""
    def __init__(self, conn):
        self._conn = conn
        self._cursor = conn.cursor()

    def execute(self, sql, params=()):
        # Convert SQLite ? placeholders to MySQL %s
        mysql_sql = sql.replace("?", "%s")
        self._cursor.execute(mysql_sql, params)
        return self._cursor

    def executemany(self, sql, param_list):
        mysql_sql = sql.replace("?", "%s")
        self._cursor.executemany(mysql_sql, param_list)
        return self._cursor

    def fetchone(self):
        return self._cursor.fetchone()

    def fetchall(self):
        return self._cursor.fetchall()

    def commit(self):
        self._conn.commit()

    def close(self):
        self._cursor.close()
        self._conn.close()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


# -- Schema creation -----------------------------------------------------

def _placeholder():
    """Return correct placeholder for current DB engine."""
    return "%s" if USE_MYSQL else "?"

def _auto_inc():
    return "AUTO_INCREMENT" if USE_MYSQL else "AUTOINCREMENT"

def _text_primary():
    """VARCHAR(64) for MySQL, TEXT for SQLite."""
    return "VARCHAR(64)" if USE_MYSQL else "TEXT"

def init_db():
    conn = get_connection()
    PH = "TEXT" if not USE_MYSQL else "VARCHAR(64)"

    if USE_MYSQL:
        _init_mysql_schema(conn)
    else:
        _init_sqlite_schema(conn)

    seed_initial_data(conn)
    conn.close()


def _init_sqlite_schema(conn):
    import sqlite3
    conn.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL,
        avatar TEXT,
        shift TEXT,
        password TEXT NOT NULL
    )""")

    conn.execute("""
    CREATE TABLE IF NOT EXISTS medicines (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        generic_name TEXT NOT NULL,
        category TEXT NOT NULL,
        dosage_form TEXT NOT NULL,
        strength TEXT NOT NULL,
        manufacturer TEXT NOT NULL,
        price REAL NOT NULL,
        barcode TEXT UNIQUE,
        total_stock INTEGER NOT NULL DEFAULT 0,
        reorder_level INTEGER NOT NULL DEFAULT 20,
        location_rack TEXT NOT NULL,
        requires_prescription INTEGER NOT NULL DEFAULT 0
    )""")

    conn.execute("""
    CREATE TABLE IF NOT EXISTS batches (
        id TEXT PRIMARY KEY,
        medicine_id TEXT NOT NULL,
        batch_number TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        purchase_cost REAL NOT NULL,
        selling_price REAL NOT NULL,
        expiry_date TEXT NOT NULL,
        supplier_id TEXT NOT NULL,
        supplier_name TEXT NOT NULL,
        received_date TEXT NOT NULL,
        FOREIGN KEY (medicine_id) REFERENCES medicines (id)
    )""")

    conn.execute("""
    CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        contact_person TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        address TEXT NOT NULL,
        gstin TEXT NOT NULL,
        drug_license TEXT NOT NULL
    )""")

    conn.execute("""
    CREATE TABLE IF NOT EXISTS purchase_orders (
        id TEXT PRIMARY KEY,
        po_number TEXT NOT NULL,
        supplier_id TEXT NOT NULL,
        supplier_name TEXT NOT NULL,
        order_date TEXT NOT NULL,
        status TEXT NOT NULL,
        items_json TEXT NOT NULL,
        total_cost REAL NOT NULL
    )""")

    conn.execute("""
    CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY,
        invoice_number TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        cashier_id TEXT NOT NULL,
        cashier_name TEXT NOT NULL,
        cashier_role TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT,
        items_json TEXT NOT NULL,
        subtotal REAL NOT NULL,
        gst REAL NOT NULL,
        total_amount REAL NOT NULL,
        total_cost REAL NOT NULL,
        total_profit REAL NOT NULL,
        payment_method TEXT NOT NULL
    )""")

    conn.commit()


def _init_mysql_schema(conn):
    """Create MySQL tables (uses VARCHAR / InnoDB)."""
    tables = [
        """CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            email VARCHAR(200) UNIQUE NOT NULL,
            role VARCHAR(20) NOT NULL,
            avatar TEXT,
            shift VARCHAR(200),
            password VARCHAR(200) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",

        """CREATE TABLE IF NOT EXISTS medicines (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            generic_name VARCHAR(200) NOT NULL,
            category VARCHAR(100) NOT NULL,
            dosage_form VARCHAR(50) NOT NULL,
            strength VARCHAR(50) NOT NULL,
            manufacturer VARCHAR(200) NOT NULL,
            price DECIMAL(10,2) NOT NULL,
            barcode VARCHAR(100) UNIQUE,
            total_stock INT NOT NULL DEFAULT 0,
            reorder_level INT NOT NULL DEFAULT 20,
            location_rack VARCHAR(50) NOT NULL,
            requires_prescription TINYINT NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",

        """CREATE TABLE IF NOT EXISTS batches (
            id VARCHAR(64) PRIMARY KEY,
            medicine_id VARCHAR(64) NOT NULL,
            batch_number VARCHAR(100) NOT NULL,
            quantity INT NOT NULL,
            purchase_cost DECIMAL(10,2) NOT NULL,
            selling_price DECIMAL(10,2) NOT NULL,
            expiry_date VARCHAR(20) NOT NULL,
            supplier_id VARCHAR(64) NOT NULL,
            supplier_name VARCHAR(200) NOT NULL,
            received_date VARCHAR(20) NOT NULL,
            FOREIGN KEY (medicine_id) REFERENCES medicines(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",

        """CREATE TABLE IF NOT EXISTS suppliers (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            contact_person VARCHAR(200) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            email VARCHAR(200) NOT NULL,
            address TEXT NOT NULL,
            gstin VARCHAR(20) NOT NULL,
            drug_license VARCHAR(50) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",

        """CREATE TABLE IF NOT EXISTS purchase_orders (
            id VARCHAR(64) PRIMARY KEY,
            po_number VARCHAR(50) NOT NULL,
            supplier_id VARCHAR(64) NOT NULL,
            supplier_name VARCHAR(200) NOT NULL,
            order_date VARCHAR(30) NOT NULL,
            status VARCHAR(20) NOT NULL,
            items_json LONGTEXT NOT NULL,
            total_cost DECIMAL(10,2) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",

        """CREATE TABLE IF NOT EXISTS sales (
            id VARCHAR(64) PRIMARY KEY,
            invoice_number VARCHAR(50) NOT NULL,
            timestamp VARCHAR(30) NOT NULL,
            cashier_id VARCHAR(64) NOT NULL,
            cashier_name VARCHAR(200) NOT NULL,
            cashier_role VARCHAR(20) NOT NULL,
            customer_name VARCHAR(200) NOT NULL,
            customer_phone VARCHAR(20),
            items_json LONGTEXT NOT NULL,
            subtotal DECIMAL(10,2) NOT NULL,
            gst DECIMAL(10,2) NOT NULL,
            total_amount DECIMAL(10,2) NOT NULL,
            total_cost DECIMAL(10,2) NOT NULL,
            total_profit DECIMAL(10,2) NOT NULL,
            payment_method VARCHAR(20) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    ]

    for sql in tables:
        conn.execute(sql)
    conn.commit()


# -- Seed data -----------------------------------------------------------

def seed_initial_data(conn):
    P = "?" if not USE_MYSQL else "%s"

    def _val(r):
        if not r:
            return 0
        if isinstance(r, dict):
            return next(iter(r.values()), 0)
        return r[0]

    # Users
    row = conn.execute("SELECT COUNT(*) FROM users").fetchone()
    count = _val(row)
    if count == 0:
        users = [
            ('usr_admin',     'Dr. Rajesh Sharma', 'admin@pharmapulse.in',   'ADMIN',   None, 'Owner / General Management', 'admin'),
            ('usr_cashier_1', 'Priya Patel',        'priya@pharmapulse.in',   'CASHIER', None, 'Morning (08:00-16:00)',      'cashier'),
        ]
        conn.executemany(
            f"INSERT INTO users (id,name,email,role,avatar,shift,password) VALUES ({P},{P},{P},{P},{P},{P},{P})",
            users
        )

    # Suppliers
    row = conn.execute("SELECT COUNT(*) FROM suppliers").fetchone()
    count = _val(row)
    if count == 0:
        suppliers = [
            ('sup_1', 'Sun Pharma Distributors Ltd.', 'Suresh Singhania', '+91 98201 44521', 'orders@sunpharmadist.in', 'Plot 42, MIDC, Andheri East, Mumbai 400093', '27AAACS1429B1ZB', 'MH-TZ2-104928'),
            ('sup_2', 'Cipla Healthcare Logistics',   'Meenakshi Sundaram', '+91 98402 33110', 'supply@ciplalogistics.co.in', '14/B Peenya Industrial, Bengaluru 560058', '29AABCC1234D1ZE', 'KA-B1-209841'),
            ('sup_3', "Dr. Reddy's Labs Agency",      'Kavita Deshmukh', '+91 98110 55829', 'institutional@drreddysdist.com', '7-2-A2 Sanath Nagar, Hyderabad 500018', '36AABCD9876E1ZT', 'TG-HYD-551042'),
        ]
        conn.executemany(
            f"INSERT INTO suppliers (id,name,contact_person,phone,email,address,gstin,drug_license) VALUES ({P},{P},{P},{P},{P},{P},{P},{P})",
            suppliers
        )

    # Medicines (seed missing starter formulations safely by ID)
    starter_medicines = [
        ('med_1',  'Dolo 650 Tablet',        'Paracetamol',                 'Analgesics',   'Tablet',  '650mg',         'Micro Labs Ltd',              32.50,  '8901117001015', 380, 50, 'Rack A-01', 0),
        ('med_2',  'Mox 500 Capsule',        'Amoxicillin',                 'Antibiotics',  'Capsule', '500mg',         'Ranbaxy / Sun Pharma',        85.00,  '8901117001022', 120, 30, 'Rack B-03', 1),
        ('med_3',  'Pan 40 Tablet',          'Pantoprazole Sodium',         'Antacids',     'Tablet',  '40mg',          'Alkem Laboratories',          98.00,  '8901117001039', 240, 40, 'Rack A-04', 0),
        ('med_4',  'Glycomet 500 SR',        'Metformin Hydrochloride',     'Antidiabetic', 'Tablet',  '500mg',         'USV Ltd',                     42.00,  '8901117001046', 190, 45, 'Rack C-02', 1),
        ('med_5',  'Asthalin Inhaler',       'Salbutamol Sulphate',         'Respiratory',  'Inhaler', '100mcg',        'Cipla Ltd',                  195.00,  '8901117001053',  35, 15, 'Rack D-01', 1),
        ('med_6',  'Azithral 500 Tablet',    'Azithromycin',                'Antibiotics',  'Tablet',  '500mg',         'Alembic Pharmaceuticals',    118.00,  '8901117001060',  75, 25, 'Rack B-04', 1),
        ('med_7',  'Telma 40 Tablet',        'Telmisartan',                 'Cardiology',   'Tablet',  '40mg',          'Glenmark Pharmaceuticals',   145.00,  '8901117001077', 110, 30, 'Rack C-05', 1),
        ('med_8',  'Allegra 120mg Tablet',   'Fexofenadine HCl',            'Analgesics',   'Tablet',  '120mg',         'Sanofi India',               215.00,  '8901117001084',   0, 20, 'Rack A-08', 0),
        ('med_9',  'Augmentin 625 Duo',      'Amoxicillin+Clavulanic Acid', 'Antibiotics',  'Tablet',  '500mg+125mg',   'GlaxoSmithKline (GSK)',       223.50,  '8901117001091',  14, 25, 'Rack B-01', 1),
        ('med_10', 'Shelcal 500 Tablet',     'Calcium + Vitamin D3',        'Vitamins',     'Tablet',  '500mg+250IU',   'Torrent Pharmaceuticals',    131.00,  '8901117001107', 290, 50, 'Rack E-02', 0),
        ('med_11', 'Montair LC Tablet',      'Montelukast+Levocetirizine',  'Respiratory',  'Tablet',  '10mg+5mg',      'Cipla Ltd',                  188.00,  '8901117001114',  85, 30, 'Rack D-03', 1),
        ('med_12', 'Volini Pain Relief Gel', 'Diclofenac Diethylamine',     'Analgesics',   'Gel',     '50g',           'Sun Pharma Consumer',        165.00,  '8901117001121',  65, 20, 'Rack G-01', 0),
        ('med_13', 'Cetirizine 10mg Tablet', 'Cetirizine Hydrochloride',    'Respiratory',  'Tablet',  '10mg',          'Dr. Reddy Labs',              28.00,  '8901117001138', 140, 30, 'Rack D-02', 0),
        ('med_14', 'Calamine Lotion',        'Calamine',                    'Dermatology',  'Lotion',  '100ml',         'Piramal Pharma',              95.00,  '8901117001145',  60, 15, 'Rack F-01', 0),
        ('med_15', 'Paracetamol 500mg Tablet','Paracetamol',                'Analgesics',   'Tablet',  '500mg',         'GSK / Calpol',                22.00,  '8901117001152', 250, 50, 'Rack A-02', 0),
        ('med_16', 'Atorva 10mg Tablet',     'Atorvastatin',                'Cardiology',   'Tablet',  '10mg',          'Zydus Cadila',                89.00,  '8901117001169', 100, 25, 'Rack C-08', 1),
        ('med_17', 'Ecosprin 75mg Tablet',   'Aspirin',                     'Cardiology',   'Tablet',  '75mg',          'USV Ltd',                     18.00,  '8901117001176', 300, 50, 'Rack C-09', 0),
        ('med_18', 'Combiflam Tablet',       'Ibuprofen+Paracetamol',       'Analgesics',   'Tablet',  '400mg+325mg',   'Sanofi India',                45.00,  '8901117001183', 180, 40, 'Rack A-03', 0),
        ('med_19', 'Candid Cream 30g',       'Clotrimazole',                'Dermatology',  'Cream',   '1% w/w',        'Glenmark Pharmaceuticals',   112.00,  '8901117001190',  45, 15, 'Rack F-02', 0),
        ('med_20', 'Betadine Ointment 20g',  'Povidone Iodine',             'Dermatology',  'Ointment','5% w/w',        'Win-Medicare',               128.00,  '8901117001206',  55, 15, 'Rack F-03', 0),
    ]
    for med in starter_medicines:
        exists = _val(conn.execute(f"SELECT COUNT(*) FROM medicines WHERE id = {P}", (med[0],)).fetchone())
        if exists == 0:
            conn.execute(
                f"INSERT INTO medicines (id,name,generic_name,category,dosage_form,strength,manufacturer,price,barcode,total_stock,reorder_level,location_rack,requires_prescription) VALUES ({P},{P},{P},{P},{P},{P},{P},{P},{P},{P},{P},{P},{P})",
                med
            )

    # Batches (seed missing starter batches safely by ID)
    starter_batches = [
        ('bat_001','med_1','DL65-24A',200,21.00,32.50,'2027-08-31','sup_1','Sun Pharma Distributors Ltd.','2026-08-10'),
        ('bat_002','med_1','DL65-24B',180,21.50,32.50,'2027-11-30','sup_1','Sun Pharma Distributors Ltd.','2026-09-15'),
        ('bat_003','med_2','MX50-23K',120,58.00,85.00,'2026-11-20','sup_1','Sun Pharma Distributors Ltd.','2026-06-01'),
        ('bat_004','med_3','PN40-99E',240,64.00,98.00,'2027-05-15','sup_2','Cipla Healthcare Logistics','2026-07-22'),
        ('bat_005','med_4','GL50-88R',190,27.00,42.00,'2027-10-31','sup_3',"Dr. Reddy's Labs Agency",'2026-08-18'),
        ('bat_006','med_5','AS10-14W',35,132.00,195.00,'2027-04-30','sup_2','Cipla Healthcare Logistics','2026-09-02'),
        ('bat_007','med_6','AZ50-01X',75,78.00,118.00,'2026-12-10','sup_3',"Dr. Reddy's Labs Agency",'2026-07-11'),
        ('bat_008','med_7','TL40-77C',110,96.00,145.00,'2027-09-30','sup_1','Sun Pharma Distributors Ltd.','2026-08-25'),
        ('bat_009','med_9','AG62-44M',14,155.00,223.50,'2027-03-31','sup_2','Cipla Healthcare Logistics','2026-06-20'),
        ('bat_010','med_10','SH50-12J',290,86.00,131.00,'2028-01-31','sup_3',"Dr. Reddy's Labs Agency",'2026-09-12'),
        ('bat_011','med_11','MT10-91B',85,124.00,188.00,'2027-07-31','sup_2','Cipla Healthcare Logistics','2026-08-05'),
        ('bat_012','med_12','VL50-33P',65,110.00,165.00,'2027-08-31','sup_1','Sun Pharma Distributors Ltd.','2026-09-10'),
        ('bat_013','med_13','CET-10-A1',140,12.00,28.00,'2028-01-31','sup_3',"Dr. Reddy's Labs Agency",'2026-10-10'),
        ('bat_014','med_14','CAL-100-B',60,48.00,95.00,'2028-03-31','sup_1','Sun Pharma Distributors Ltd.','2026-10-12'),
        ('bat_015','med_15','PCM-500-C',250,11.00,22.00,'2028-02-28','sup_2','Cipla Healthcare Logistics','2026-10-15'),
        ('bat_016','med_16','ATV-10-D',100,45.00,89.00,'2028-04-30','sup_3',"Dr. Reddy's Labs Agency",'2026-10-18'),
        ('bat_017','med_17','ECO-75-E',300,8.00,18.00,'2028-05-31','sup_1','Sun Pharma Distributors Ltd.','2026-10-20'),
        ('bat_018','med_18','CMB-400-F',180,22.00,45.00,'2028-01-31','sup_2','Cipla Healthcare Logistics','2026-10-22'),
        ('bat_019','med_19','CND-30-G',45,58.00,112.00,'2028-06-30','sup_2','Cipla Healthcare Logistics','2026-10-25'),
        ('bat_020','med_20','BTD-20-H',55,64.00,128.00,'2028-04-30','sup_1','Sun Pharma Distributors Ltd.','2026-10-28'),
    ]
    for bat in starter_batches:
        exists = _val(conn.execute(f"SELECT COUNT(*) FROM batches WHERE id = {P}", (bat[0],)).fetchone())
        if exists == 0:
            conn.execute(
                f"INSERT INTO batches (id,medicine_id,batch_number,quantity,purchase_cost,selling_price,expiry_date,supplier_id,supplier_name,received_date) VALUES ({P},{P},{P},{P},{P},{P},{P},{P},{P},{P})",
                bat
            )

    conn.commit()
