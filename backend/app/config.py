import os
from pathlib import Path

# Base paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

# Auto-load backend/.env if present (no external dotenv package needed)
_env_file = BASE_DIR / ".env"
if _env_file.exists():
    for _raw_line in _env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
        _line = _raw_line.strip()
        if not _line or _line.startswith("#") or "=" not in _line:
            continue
        _k, _v = _line.split("=", 1)
        _k = _k.strip()
        _v = _v.strip().strip('"').strip("'")
        if _k and _k not in os.environ:
            os.environ[_k] = _v

# ── Database Configuration ──────────────────────────────────────────────
# Set USE_MYSQL=true in environment to use MySQL, else falls back to SQLite
USE_MYSQL = os.environ.get("USE_MYSQL", "false").lower() == "true"

# MySQL settings (set via environment variables or edit defaults below)
MYSQL_HOST     = os.environ.get("MYSQL_HOST",     "localhost")
MYSQL_PORT     = int(os.environ.get("MYSQL_PORT", "3306"))
MYSQL_USER     = os.environ.get("MYSQL_USER",     "root")
MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "")
MYSQL_DB       = os.environ.get("MYSQL_DB",       "pharmapulse")

# SQLite fallback path
SQLITE_PATH = DATA_DIR / "pharmacy.db"
DB_PATH     = SQLITE_PATH  # kept for legacy references

# ── Server ──────────────────────────────────────────────────────────────
SECRET_KEY = os.environ.get("SECRET_KEY", "pharmapulse-secret-key-inr-2026")
PORT = int(os.environ.get("PORT", 5000))
HOST = "0.0.0.0"

# ── Indian Pharmacy ─────────────────────────────────────────────────────
CURRENCY_CODE    = "INR"
CURRENCY_SYMBOL  = "₹"
DEFAULT_GST_RATE = 0.05  # 5% (2.5% CGST + 2.5% SGST)
PHARMACY_NAME    = os.environ.get("PHARMACY_NAME", "PharmaPulse Chemist")
