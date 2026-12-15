@echo off
title MediCare Pharmacy - Full Stack Launcher
echo ========================================================
echo   Launching MediCare Pharmacy Management System
echo   Backend: Python Flask (Port 5000)
echo   Frontend: React Vite (Port 5173)
echo ========================================================
start "MediCare Backend (Python)" cmd /c "%~dp0run_backend.bat"
timeout /t 2 >nul
start "MediCare Frontend (Vite)" cmd /c "%~dp0run_frontend.bat"
echo Both servers have been launched in separate terminal windows.
echo Open http://localhost:5173 in your browser.
pause
