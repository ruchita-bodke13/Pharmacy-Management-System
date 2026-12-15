@echo off
title PharmaPulse India - React Frontend (Port 5173)
cd /d "%~dp0frontend"
echo ========================================================
echo   Starting PharmaPulse React + Vite Frontend
echo   Port: 5173 | Connected to Backend: http://127.0.0.1:5000
echo ========================================================
node .\node_modules\vite\bin\vite.js --host
pause
