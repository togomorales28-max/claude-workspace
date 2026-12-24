# LA MALDICIÓN DE HOUSTON · Curiosidades NFL
Video vertical 1080x1920, 60 fps, ~68 s. Remotion + React + Three.js. Todo se sincroniza con la voz palabra por palabra.

## Rehacer con tu voz original
```bash
npm install
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python -r requirements.txt scipy soundfile
# 1. pon tu archivo en mi_voz/referencia_15s.wav y borra voz/tomas/
.venv/bin/python scripts/voz.py --voz mi_voz/referencia_15s.wav --tomas 2   # tomas revisadas con Whisper
.venv/bin/python scripts/tiempos.py --max 1.17    # elige la mejor toma y sincroniza (--fijar 4c=1042 para elegir a mano)
.venv/bin/python scripts/mezcla.py                # voz + música + efectos, -14 LUFS
node scripts/render.mjs --forzar                  # out/LA_MALDICION_DE_HOUSTON.mp4
```
- `scripts/lineas.py`: guion en pantalla, pronunciación, exageración, cfg y pausa de cada frase.
- `src/planos.tsx`: los 30 planos. `src/three/`: casco, estadio, humo, cadena.
- `guion.py`, `guion_video.py`: tus scripts originales (el flujo parte de ellos).

## Notas
- Este corte usa una referencia **provisional** (`mi_voz/provisional_15s.wav`, fragmentos de tu voz ya clonada en videos anteriores) porque `referencia_15s.wav` no llegó adjunto.
- Música y efectos sintetizados por código, sin muestras de terceros. Tipografías Anton y Barlow Condensed (OFL).
- Cascos con iniciales, sin logotipos oficiales.
- Datos verificados en ESPN el 24/12/2026: seis partidos (2002, 2006, 2010, 2014, 2018, 2022), 32-30 con gol de campo de 35 yd en 0:00, récords 4-10 y 5-9, McKee titular, Barkley en la lista de lesionados.
- La voz, las tomas y el video no se suben: el repositorio es público.
