#!/bin/bash
cd "$(dirname "$0")"
echo "Instalando (puede tardar varios minutos)..."
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
echo "Listo. Pon tu grabación en mi_voz/ y ejecuta ./clonar_mac_linux.sh"
