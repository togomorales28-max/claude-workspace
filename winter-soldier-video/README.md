# Curiosidades NFL · La historia detrás de "The Winter Soldier"
Minidocumental vertical de 65 s sobre el apodo de Josh Allen.
**Remotion + React + Three.js**, 1080×1920 · 60 fps · H.264 · AAC −14 LUFS. Narración con la voz clonada del autor.

## Escenas
| # | Tiempo | Contenido |
|---|---|---|
| 1 | 0–5 s | Ventisca nocturna en un estadio, casco original con el #17 (sin logotipos) |
| 2 | 5–15 s | Mapa 3D de EE. UU. → Buffalo, NY; termómetro, viento y nieve; balón congelado |
| 3 | 15–26 s | Balón en espiral a cámara lenta en la tormenta; ficha física (1,96 m · 237 lb/108 kg · brazo) |
| 4 | 26–36 s | Transición de archivo → "THE WINTER SOLDIER" en metal congelado 3D con cristales de hielo |
| 5 | 36–52 s | Pizarra táctica 3D: 1ª y gol en la 7, pase a Cooper, lateral y carrera de Allen (recreación ilustrativa) |
| 6 | 52–60 s | Bloques de hielo: PASSING TD · RUSHING TD · RECEIVING TD |
| 7 | 60–65 s | Balón congelado rompe una pared de hielo, aparece el 17; ventisca de vuelta al inicio (bucle) |

## Rehacer la narración / render
```bash
npm install
python tools/voz_clonada.py [--solo s3]          # voz clonada (Chatterbox), con control de Whisper
tools/trim.sh && python3 tools/fit_continuous.py # pista de voz continua con aceleración uniforme mínima
python3 tools/align.py                           # subtítulos palabra a palabra → src/data/captions.json
python3 tools/audio.py && ffmpeg -y -i public/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.0:LRA=9" -ar 48000 public/audio/mix.wav
npm run render
```
Las animaciones clave y los efectos se disparan con palabras concretas de la narración (`src/lib/cues.ts`).

## Verificación de datos
| Dato | Estado | Fuentes |
|---|---|---|
| 6-5 (≈1,96 m) y 237 lb (≈108 kg) | ✔ | Roster oficial BuffaloBills.com (vía búsqueda), ESPN |
| 1/12/2024, Bills 35-10 49ers bajo la nieve; pase a Amari Cooper, lateral y TD de Allen | ✔ | AP, ESPN, Sports Illustrated, NFL.com |
| Primer QB con TD de pase, carrera y recepción en un partido | ✔ (AP/NFL.com); CBS lo precisa "desde la fusión de 1970" | AP, NFL.com, CBS Sports |
| Apodo dado por NFL Films, por su brazo, su físico y el frío de Buffalo; referencia a un personaje de Marvel | ✔ | Wikipedia (List of NFL nicknames) |
| "Video de la NFL del 3 de mayo de 2021 proponiendo el apodo" | ✘ no verificable: **no se usa**; la narración dice "Con el tiempo, NFL Films empezó a llamarlo…" y el archivo no lleva fecha |

## Recursos
- Todo lo visual es original y generado por código: sin logotipos, fotos ni metraje de la NFL/Bills, sin personajes de Marvel ni la imagen de jugadores reales.
- Música y efectos (hielo, viento, impactos, coro sintético) sintetizados en `tools/audio.py`.
- Tipografías OFL (Bebas Neue, Barlow Condensed). Mapa: us-atlas (dominio público).
