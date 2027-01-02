# Baltimore terminó el año de la peor manera posible

Video vertical para Curiosidades NFL: 1080x1920, 60 FPS, H.264 + AAC. Todo está animado por código (Remotion, React, Three.js, GSAP), con modelos de casco hechos en Blender.

Salen tres versiones del mismo proyecto:

| Archivo | Contenido |
|---|---|
| `out/BALTIMORE_TERMINO_EL_ANO_ligera.mp4` | La recomendada para TikTok: 74 segundos y unos 56 MB |
| `out/BALTIMORE_TERMINO_EL_ANO_corta.mp4` | 65-75 segundos, sin cinco frases del guion |
| `out/BALTIMORE_TERMINO_EL_ANO.mp4` | Guion completo, palabra por palabra |

La voz, las tomas y los videos no se suben al repositorio (es público). Están en `.gitignore`.

## Dónde se cambia cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Texto, pronunciación, exageración, pausas | `scripts/lineas.py` |
| Qué palabra dispara cada plano o golpe; qué se quita en la versión corta | `scripts/plan.py` |
| Música, ambiente y efectos | `scripts/mezcla.py`, `scripts/sintetizador.py` |
| Escenas 1-2 (contador, cascos) | `src/escenas/a_apertura.tsx` |
| Escenas 3-4 (partido, Chase) | `src/escenas/b_partido.tsx` |
| Escenas 5-7 (tiempo extra, touchdown, capturas) | `src/escenas/c_extra.tsx` |
| Escena 8 (escritorio y azotea) | `src/escenas/d_remate.tsx` |
| Subtítulos, titular, fichas de datos | `src/ui.tsx` |
| Colores y tipografías | `src/lib.ts` |
| Estadio, jugadas, cámara y posproceso | `src/motor/` |

## Cómo se genera

```bash
npm install
# voz: necesita chatterbox-tts, faster-whisper, librosa, soundfile y scipy en .venv, y tu audio en mi_voz/referencia.wav
.venv/bin/python scripts/voz.py --tomas 3              # tomas + revisión con Whisper
.venv/bin/python scripts/tiempos.py --objetivo 60 --max 1.245 --fijar k3=301,k2=711   # elige tomas y calcula la sincronía
.venv/bin/python scripts/mezcla.py && .venv/bin/python scripts/mezcla.py --corta
npx remotion studio                                    # vista previa interactiva
node scripts/prueba.mjs --hoja captura2:0.5 dexter:0.9 # fotogramas sueltos
node scripts/render.mjs --previa                       # borrador rápido
node scripts/render.mjs                                # las versiones completa y corta
.venv/bin/python scripts/mezcla.py --mini && node scripts/render.mjs --mini   # la ligera, con lo ya dibujado
```

Los cascos se regeneran con Blender (`scripts/casco_blender.py`, `scripts/casco_ligero.py`).

## Derechos

- Sin fotos, videos ni logotipos oficiales. Los cascos llevan letras genéricas (CIN, BAL).
- Música y efectos originales, sintetizados en `scripts/`; no hay muestras de terceros.
- Tipografías libres: Anton, Barlow Condensed y Caveat (OFL); Permanent Marker (Apache 2.0).

## Datos usados

Cincinnati 37, Baltimore 30 en tiempo extra, 31 de diciembre de 2026.

- Ja'Marr Chase: 12 recepciones, 185 yardas, 3 touchdowns (13, 7 y 5 yardas). El tercero, con 3:00 en el último cuarto, empató a 30.
- Andrei Iosivas: touchdown de 8 yardas con 7:07 en el tiempo extra.
- Dexter Lawrence: capturas de 9 y 12 yardas en las dos últimas jugadas de Baltimore (3.ª y 6, 4.ª y 15).

## Inicio y final nuevos
El inicio usa los cascos peleando por el último taco y el final, el cartel de SE BUSCA en la azotea (escenas `taco`, `cartel`, `sebusca`, `ultimavez`, `recompensa` y `sorpresa`). `scripts/reusar.mjs` arma la versión ligera dibujando solo lo que cambió y tomando el resto de un render anterior.
Con `--todo`, `reusar.mjs` dibuja la versión ligera completa desde cero.
