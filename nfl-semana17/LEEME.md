# La semana 17 de la NFL se va a salir de control · Curiosidades NFL
Video vertical 1080x1920 a 60 fps. Remotion, React, Three.js y GSAP. Todo se sincroniza con la voz, palabra por palabra.

## Rehacer
```bash
npm install
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python -r requirements.txt
# pon tu grabación en mi_voz/referencia.wav (si la cambias, borra voz/tomas/)
.venv/bin/python scripts/voz.py --tomas 2          # tomas de Chatterbox revisadas con Whisper
.venv/bin/python scripts/tiempos.py                # elige la mejor toma y sincroniza, sin acelerar (usé --fijar f2=4042,g3=4042,c3=5042,a3=942,l8=11,m6=11,a1=11,l6=11,b1=77,b2=1077)
.venv/bin/python scripts/mezcla.py                 # voz + música + efectos, -14 LUFS
node scripts/render.mjs --forzar                   # out/SEMANA_17_FUERA_DE_CONTROL.mp4
.venv/bin/python scripts/corta.py                  # out/SEMANA_17_CORTA.mp4 (menos de 140 s, quitando líneas)
```
- `scripts/lineas.py`: texto, pronunciación, exageración (.45 / .60 / .35), CFG .45 y pausas.
- `scripts/plan.py`: qué palabra dispara cada plano. `src/planos.tsx`: los planos. `src/equipos.ts`: los 32 equipos.
- `scripts/corta.py`: la lista `SI` dice qué líneas se quedan en la versión corta.
- `scripts/voz.py --arranque "Bueno, mira."` genera una entrada y la corta: evita que se pierda la primera consonante. `scripts/recorta.py` la quita a mano.
- `node scripts/parche.mjs <video anterior> <tiempos.json anterior>`: tras cambiar líneas o planos, dibuja solo lo que cambió.
- `npm run studio`: vista previa editable.

## Datos (ESPN y NFL.com, 31/12/2026, antes del Ravens-Bengals)
| Centro de México | Partido | Récords |
|---|---|---|
| Jue 31, 7:15 PM | Baltimore en Cincinnati | 5-9-1 / 10-5 |
| Sáb 2, 3:30 PM | Washington en Jacksonville | 7-7-1 / 11-4 |
| Sáb 2, 7:00 PM | Kansas City en Chargers | 10-5 / 3-12 |
| Dom 3, 12:00 PM | Rams en Tampa Bay | 8-7 / 6-9 |
| Dom 3, 12:00 PM | New Orleans en Atlanta | 5-10 / 4-11 |
| Dom 3, 12:00 PM | Seattle en Carolina | 10-5 / 9-6 |
| Dom 3, 12:00 PM | Indianapolis en Cleveland | 4-11 / 8-7 |
| Dom 3, 12:00 PM | Giants en Dallas | 8-6-1 / 5-10 |
| Dom 3, 12:00 PM | Buffalo en Miami | 13-2 / 1-14 |
| Dom 3, 12:00 PM | Minnesota en Jets | 10-5 / 6-9 |
| Dom 3, 12:00 PM | Pittsburgh en Tennessee | 8-6-1 / 3-12 |
| Dom 3, 3:05 PM | Las Vegas en Arizona | 6-9 / 4-11 |
| Dom 3, 3:25 PM | Detroit en Chicago | 12-3 / 12-3 |
| Dom 3, 3:25 PM | Philadelphia en San Francisco | 4-11 / 13-2 |
| Dom 3, 7:20 PM | Denver en New England | 11-4 / 8-7 |
| Lun 4, 7:15 PM | Houston en Green Bay | 6-9 / 8-7 |

## Notas
- La voz sale de `mi_voz/referencia.wav`, armada con la narración ya clonada de la semana 15. La grabación original no está en el repositorio.
- Música y efectos sintetizados por código, sin muestras de terceros. Tipografías Anton y Barlow Condensed (OFL).
- Cascos modelados en Blender (`scripts/casco_blender.py` → `public/modelos/casco.glb`), con iniciales y sin logotipos oficiales. Sin fotos ni video de la NFL.
- Para rehacer el casco: `uv venv -p 3.11 .blender && uv pip install -p .blender/bin/python "bpy==4.5.18" "numpy<2" && .blender/bin/python scripts/casco_blender.py`
- `public/fotos`: imágenes generadas con IA (RealVisXL V5 Lightning, licencia OpenRAIL++ que permite uso comercial) y su mapa de profundidad (Depth Anything V2 Small, Apache 2.0). No muestran personas reales.
- La voz, las tomas y el video no se suben: el repositorio es público.
