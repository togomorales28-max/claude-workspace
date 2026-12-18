#!/bin/bash
cd "$(dirname "$0")"
source venv/bin/activate
python clonar_voz.py "$@"
