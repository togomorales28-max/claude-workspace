# ¿Qué pasaría si plantaras una sandía en la Luna?

Video vertical 1080×1920, 60 fps, 45 s. Remotion + React + Three.js (@react-three/fiber).
Narración con tu voz clonada (Chatterbox), música y efectos sintetizados (libres de derechos).

Resultado: `out/sandia_luna.mp4`

## Rehacer todo
```bash
npm install
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python -r requirements.txt scipy
# 1. Voz (frases con tiempos en guiones/sandia_luna.txt)
.venv/bin/python guion_video.py --guion guiones/sandia_luna.txt --salida voz/narracion --duracion 45 --exageracion 0.45 --max-velocidad 1.2
# 2. Subtítulos palabra a palabra  -> src/captions.json
.venv/bin/python subtitulos.py
# 3. Música + efectos + voz (ducking, -14 LUFS) -> public/mezcla.wav
.venv/bin/python audio_mix.py
# 4. Render
npx remotion render SandiaLuna out/sandia_luna.mp4
```
¿Una frase no te gusta? `guion_video.py ... --rehacer 6` y repite los pasos 2-4.

## Archivos
- `src/World.tsx` — escena 3D: terreno lunar, Tierra, corte transversal, guante, agua (gotas con gravedad lunar 1,62 m/s², ebullición, hielo), invernadero geodésico, planta (raíces, guías, hojas, flores, polinización), sandía y cámara.
- `src/HUD.tsx` — interfaz de simulador (lecturas, alertas, lista, contador de días, costo, título y cierre).
- `src/Subtitles.tsx` — subtítulos dinámicos sincronizados.
- `audio_mix.py` — música de misterio progresiva y efectos de sonido.
