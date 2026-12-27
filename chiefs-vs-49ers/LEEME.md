# Chiefs vs. 49ers · Curiosidades NFL
Video vertical 1080x1920 a 60 fps. Remotion, React, Three.js y GSAP. Todo se sincroniza con la voz, palabra por palabra.

## Rehacer con tu voz original
```bash
npm install
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python -r requirements.txt
# 1. pon tu archivo en mi_voz/referencia_15s.wav y borra voz/tomas/
.venv/bin/python scripts/voz.py --voz mi_voz/referencia_15s.wav --tomas 3   # tomas revisadas con Whisper
.venv/bin/python scripts/tiempos.py --max 1.24 --objetivo 98.8  # elige la mejor toma y sincroniza (--fijar 4c=1042 para elegir a mano)
.venv/bin/python scripts/mezcla.py                # voz + música + efectos, -14 LUFS
node scripts/render.mjs --forzar                  # out/CHIEFS_VS_49ERS.mp4
```
- `scripts/lineas.py`: texto, pronunciación, exageración (.55 / .65 / .35), CFG .45 y pausa de cada frase.
- `src/planos.tsx`: los planos. `src/three/`: cascos, trofeo, estadio, caja y cancha táctica.
- `npm run studio`: vista previa editable. `DATOS_Y_GUION.md`: fuentes, humor y cambios al guion.

## Notas
- La voz de este corte sale de una referencia **provisional** (fragmentos de tu voz ya clonada en el episodio de la semana 15), porque `mi-voz-clonada.zip` no llegó a la sesión.
- Música y efectos sintetizados por código, sin muestras de terceros. Tipografías Anton y Barlow Condensed (OFL).
- Sin fotos ni video de la NFL: todo el material visual es original. Cascos con iniciales y trofeo de diseño propio, sin logotipos oficiales.
- La voz, las tomas y el video no se suben: el repositorio es público.
