#!/bin/bash
# Renderiza el vídeo final: imágenes + voz + música. Uso: ./montar.sh
set -e; cd "$(dirname "$0")"
${PYTHON:-../venv/bin/python} captions.py
NODE_PATH=$(npm root -g) node render.js video imagen.mp4
ffmpeg -y -v error -i imagen.mp4 -i voz/bills.mp3 -i musica.wav -filter_complex \
 "[2:a]volume=0.55[m];[1:a]asplit=2[v][sc];[m][sc]sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300[md];[v][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 60 -movflags +faststart Bills_vs_Bears_TikTok.mp4
echo "Listo: Bills_vs_Bears_TikTok.mp4"
