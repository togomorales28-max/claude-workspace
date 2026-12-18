@echo off
cd /d "%~dp0"
call venv\Scripts\activate
python clonar_voz.py %*
pause
