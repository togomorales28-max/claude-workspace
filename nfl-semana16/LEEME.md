# La NFL perdió la cabeza · Semana 16 · Curiosidades NFL
Video vertical 1080x1920 a 60 fps. Remotion, React, Three.js y GSAP. Todo se sincroniza con la voz, palabra por palabra.

## Rehacer
```bash
npm install
uv venv -p 3.11 .venv && uv pip install -p .venv/bin/python -r requirements.txt
# pon tu grabación en mi_voz/referencia.wav (si la cambias, borra voz/tomas/)
.venv/bin/python scripts/voz.py --tomas 3          # tomas de Chatterbox revisadas con Whisper
.venv/bin/python scripts/tiempos.py --max 1.12     # elige la mejor toma y sincroniza (--fijar k1=1042 para elegir a mano)
.venv/bin/python scripts/mezcla.py                 # voz + música + efectos, -14 LUFS
node scripts/render.mjs --forzar                   # out/NFL_PERDIO_LA_CABEZA_S16.mp4
```
- `scripts/lineas.py`: texto, pronunciación, exageración (.50 / .65 / .35), CFG .45 y pausas.
- `scripts/plan.py`: qué palabra dispara cada plano y cada golpe. `src/planos.tsx`: los 64 planos. `src/equipos.ts`: los 32 equipos.
- `npm run studio`: vista previa editable.

## Datos (ESPN, 30/12/2026)
| Partido | Final | | Partido | Final |
|---|---|---|---|---|
| HOU-PHI (jue) | 17-13 | | NO-ARI | 41-16 |
| CHI-GB (vie) | 21-19 | | NYJ-NE | 34-0 |
| BUF-DEN (vie) | 24-20 | | LV-TEN | 16-10 |
| SEA-LAR (vie) | 20-13 | | KC-SF | 20-9 |
| CIN-IND (sáb) | 41-23 | | JAX-DAL | 30-24 |
| WSH-MIN (sáb) | 17-10 | | DET-NYG (lun) | 17-10 |
| TB-ATL | 26-9 | | BAL-CLE | 23-20 |
| CAR-PIT | 16-6 | | LAC-MIA | 22-20 |

- Buffalo recibió el balón con 1:30 por jugar y anotó con 1:10 (pase de 46 yardas de Josh Allen a DJ Moore).
- Detroit y Chicago están 12-3 y juegan el domingo 3 de enero en Chicago. Rams-Seahawks se repite en la semana 18.

## Notas
- La voz sale de `mi_voz/referencia.wav`, armada con la narración ya clonada del episodio de la semana 15. La grabación original no está en el repositorio.
- Música y efectos sintetizados por código, sin muestras de terceros. Tipografías Anton y Barlow Condensed (OFL).
- Cascos con iniciales, sin logotipos oficiales. Sin fotos ni video de la NFL.
- La voz, las tomas y el video no se suben: el repositorio es público.
