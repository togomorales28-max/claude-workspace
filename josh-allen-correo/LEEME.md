# El correo de un futuro MVP

Mini documental vertical (1080x1920, 60 FPS) para «Curiosidades NFL». Remotion + React + Three.js + GSAP; voz con Chatterbox; música y efectos sintetizados por código.

## Rehacer el video
1. `npm install` y `pip install -r requirements.txt`
2. Pon tu grabación en `mi_voz/referencia_15s.wav` (no se sube: el repositorio es público).
3. `python scripts/voz.py --tomas 3`: genera las frases por separado, las revisa con Whisper y mide el parecido con tu voz.
4. `python scripts/tiempos.py --ritmo 1.09`: elige las mejores tomas y calcula tiempos y cortes. Con `--fijar 2a=2007` impones una toma.
5. `python scripts/mezcla.py`: música, efectos y voz a -14 LUFS.
6. `node scripts/render.mjs --segmentos` en tres terminales a la vez y, al acabar, `node scripts/render.mjs`: deja en `out/` la versión corta y la completa. Para empezar de cero, borra `out/seg`.

- `scripts/lineas.py`: guion, exageración, pausas y qué frases entran en las versiones corta y mínima.
- Versión mínima (69 s, ligera): `tiempos.py --mini --ritmo 1.1`, `mezcla.py mini` y `render.mjs --mini`. `src/tiempos.json` guarda la última versión calculada.
- `src/planos.json` y `src/planos.tsx`: los 41 planos.
- `node scripts/hoja.mjs salida.png mvp:0.8 siete`: fotogramas de prueba.

## Datos
- [Temporada 2024 y MVP](https://www.nfl.com/_amp/bills-qb-josh-allen-wins-2024-ap-nfl-most-valuable-player-award)
- [Canje del Draft 2018 (12, 53 y 56 por 7 y 255)](https://www.buccaneers.com/news/bucs-swing-dramatic-first-round-trade-20586933)
- [Los mil correos](https://www.si.com/high-school/california/josh-allen-says-he-had-zero-scholarship-offers-out-of-high-school-sent-1-000-emails-to-coaches-01m2r72gcjq5)
- Estadísticas de Wyoming y de 2018 a 2020: ESPN.

El correo y su interfaz son una recreación, rotulada en pantalla. Los destinos del mapa son ilustrativos.

## Material
- Paisajes y estadio: [Poly Haven](https://polyhaven.com), CC0.
- Madera del escritorio: ejemplos de three.js, MIT.
- Tipografía Archivo: SIL OFL 1.1. Mapa: us-atlas, ISC.
- Casco, jugador, balón, computadora y trofeos: modelos propios, sin logotipos de la liga ni de los equipos.
