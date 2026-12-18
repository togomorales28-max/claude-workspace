# Video promocional TikTok — Jese Morales | Desarrollo digital

Video vertical 1080×1920, 30 fps, 35 s, hecho con Remotion (animación programática).

## Archivos finales
- `out/promo-tiktok-mi-voz.mp4` — **con tu voz clonada (versión principal)**
- `out/promo-tiktok-voz-masculina.mp4` — voz neuronal es-MX masculina
- `out/promo-tiktok-voz-femenina.mp4` — voz neuronal es-MX femenina

H.264 High + AAC 192 kbps, `faststart`, sin marcas de agua, audio a ~-15 LUFS.

## Estructura
- `src/scenes/` — escenas: gancho, problema, solución, 4 demos interactivas, cierre
- `src/components/` — teléfono, laptop, indicador de toque, subtítulos, grano de película
- `audio-src/build_voice.py` — narración con Piper TTS + marcas de tiempo por palabra (faster-whisper)
- `audio-src/build_music.py` — música instrumental original y efectos sintetizados, mezcla con ducking
- `public/fonts/` — Instrument Serif, Geist, Geist Mono y Caveat (Google Fonts, licencia OFL)

## Re-generar
```bash
npm install
pip install piper-tts faster-whisper scipy
# voces: es_MX-ald-medium / es_MX-claude-high desde huggingface.co/rhasspy/piper-voices
python3 audio-src/build_voice.py es_MX-ald-medium <carpeta_voces> audio-src/out_es_MX-ald-medium
cp audio-src/out_es_MX-ald-medium/captions.json src/captions-ald.json
(cd audio-src && python3 build_music.py)   # genera public/mix-*.wav
npx remotion render src/index.ts Promo out/video-ald.mp4 --props='{"voice":"ald","audio":false}' --muted
ffmpeg -i out/video-ald.mp4 -i public/mix-ald.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 \
  -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/promo-tiktok-voz-masculina.mp4
```
Para cambiar textos de la narración, edita `LINES` en `build_voice.py`; los subtítulos se re-sincronizan solos.

## Con tu voz clonada
`audio-src/build_myvoice.py` usa tu paquete `mi-voz-clonada` (Chatterbox multilingüe). Cada frase tiene su
propia energía según el guion (gancho 0.60, problema 0.45, solución 0.55, demos 0.60, cierre 0.65), se generan
hasta 5 tomas, se revisan con Whisper y se elige la mejor que cabe en su escena.
```bash
python audio-src/build_myvoice.py <ruta>/mi-voz-clonada      # desde audio-src/, con el entorno de Chatterbox
cp audio-src/out_mivoz/captions.json src/captions-mivoz.json
(cd audio-src && python3 build_music.py mivoz)
npx remotion render src/index.ts Promo out/video-mivoz.mp4 --props='{"voice":"mivoz","audio":false}' --muted
```
