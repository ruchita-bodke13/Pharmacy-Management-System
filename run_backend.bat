@echo off
title PharmaPulse India - Python Backend (Port 5000)
cd /d "%~dp0backend"
echo ========================================================
echo   Starting PharmaPulse Python Backend API
echo   Port: 5000 | Database: SQLite (Auto-seeded)
echo ========================================================
python run.py
pause
