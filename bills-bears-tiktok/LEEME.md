# Bills vs Bears (19 dic 2026): vídeo para TikTok

- `Bills_vs_Bears_TikTok.mp4`: el vídeo final (1080x1920, 60 s, tu voz clonada, -16 LUFS).
- `datos_partido.json`: **marcador y jugada decisiva**. Rellénalos con los datos oficiales y vuelve a renderizar:
  `PYTHON=python3 ./montar.sh` (necesita node + playwright + ffmpeg; tarda unos 2–3 min).
  No hace falta regenerar la voz: la narración de la escena 3 no menciona el marcador.
- `guion_bills.txt`: guion con tiempos para `guion_video.py` de tu paquete de voz. Las frases ya generadas están en `voz/bills_frases/`.
- `escena.html`: todas las animaciones (canvas). `sfx.py`: música y efectos sintetizados.
