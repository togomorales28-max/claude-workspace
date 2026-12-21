#!/usr/bin/env bash
# Genera el video completo: voz clonada -> musica/efectos/mezcla -> animacion -> MP4 final.
# Uso: ./hacer_video.sh [ruta/a/mi-voz-clonada]
set -euo pipefail
cd "$(dirname "$0")"
VOZ_DIR="${1:-../mi-voz-clonada}"
PY="$VOZ_DIR/.venv/bin/python"

echo "1/4 Narracion con tu voz clonada..."
"$PY" voz.py "$VOZ_DIR"
echo "2/4 Musica, efectos y mezcla..."
"$PY" audio.py
echo "3/4 Animacion 1080x1920..."
"$PY" render.py
echo "4/4 Montaje final..."
mkdir -p salida
ffmpeg -y -v error -i build/video_mudo.mp4 -i build/mezcla_bruta.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -af "loudnorm=I=-14:TP=-1:LRA=9" -c:a aac -b:a 256k -ar 48000 \
  -movflags +faststart -shortest salida/detroit_manda_un_mensaje.mp4
"$PY" -c "
from render import preparar_subs; from linea_tiempo import cargar
fr,_=cargar(); s=preparar_subs(fr)
ts=lambda x:'%02d:%02d:%02d,%03d'%(x//3600,x%3600//60,x%60,round(x%1*1000)%1000)
open('salida/detroit_manda_un_mensaje.srt','w').write(''.join(f'{i}\n{ts(t[\"a\"])} --> {ts(t[\"b\"])}\n{\" \".join(w for w,_ in t[\"pal\"])}\n\n' for i,t in enumerate(s,1)))
"
ffprobe -v error -show_entries format=duration:stream=width,height -of default=nw=1 salida/detroit_manda_un_mensaje.mp4
echo "Listo: salida/detroit_manda_un_mensaje.mp4"
