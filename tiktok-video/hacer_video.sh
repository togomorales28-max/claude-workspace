#!/usr/bin/env bash
# Genera el video completo con tu voz.
# Uso:  ./hacer_video.sh /ruta/a/mi_voz/referencia_15s.wav  [opciones de voz.py, p. ej. --rehacer dm]
# Necesita Python con chatterbox-tts y faster-whisper (los de tu kit "mi-voz-clonada"), node con playwright y ffmpeg.
set -euo pipefail
cd "$(dirname "$0")"
VOZ="${1:?Pasa la ruta de tu audio de referencia (.wav)}"; shift
PY="${PYTHON:-python}"
"$PY" voz.py --voz "$VOZ" "$@"
node render.js
echo "Video listo: $(pwd)/tiktok-microapps.mp4"
