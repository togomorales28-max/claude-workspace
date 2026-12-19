# Curiosidades NFL · Semana 15 (domingo 20 dic 2026)

Video vertical 1080x1920 a 60 fps hecho con Remotion, React y Three.js (React Three Fiber).

## Cómo se hizo
1. **Voz**: tu voz clonada (Chatterbox multilingüe), frase por frase, con revisión automática en Whisper.
   `audio/narracion.json` tiene el guion. El campo `tts` guarda cómo se pronuncia cada frase: Yáguars, Jiúston, pléiofs…
   ```bash
   python audio/generar_voz.py --voz mi_voz/referencia_15s.wav --salida voz_clips
   python audio/linea_tiempo.py voz_clips public src/timeline.json --tempo 1.25 --inicio 0.2 --pausa 0.12 --pausa-escena 0.35 --extra 6:2.6 --cola 3.8
   ```
   Así se crean `public/audio/voz.wav` y `src/timeline.json`, con los tiempos de cada palabra para los subtítulos.
2. **Música y efectos**: `audio/sintetizar.py` sintetiza todo desde cero con numpy y scipy (suspenso, whooshes, impactos, choque de cascos, silbato, público, rugido y cuerno). No usa muestras de terceros, así que se puede monetizar.
   ```bash
   python audio/sintetizar.py src/timeline.json public/audio
   ```
3. **Video**: `npm run studio` abre la vista previa y `npm run render` exporta `out/curiosidades-nfl-semana15.mp4`.

## Datos (verificados el 19/12/2026)
Están en `src/datos.ts`:
- Récords: JAX 9-4, HOU 5-8, DEN 10-3, LV 5-8, MIA 1-12, GB 7-6, DET 10-3 y MIN 10-3.
- Probabilidades de ganar la NFC Norte: DET 40 % si gana y 5 % si pierde; MIN 53 % si gana y 8 % si pierde. Son proyecciones previas a la jornada, de NFL.com / Next Gen Stats.

## Licencias
- Fuentes: Anton y Barlow Condensed, con licencia SIL OFL 1.1 (en `public/fonts`).
- Modelos 3D: procedurales y originales, sin logos de equipos. Solo se usan los colores y los nombres de las ciudades.
- Remotion: gratis para personas y empresas de hasta 3 empleados. Las más grandes necesitan licencia de empresa.
