@echo off
cd /d "%~dp0"
echo Instalando (puede tardar varios minutos)...
py -3 -m venv venv || python -m venv venv
call venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
echo.
echo Listo. Ahora pon tu grabacion en la carpeta mi_voz y usa clonar_windows.bat
pause
