# Bears en Buffalo · vídeo TikTok (19 dic 2026)

- `bears_bills_tiktok.mp4`: vídeo final 1080x1920, 30 fps, 62 s, con tu voz clonada, música y efectos (-16 LUFS).
- `guion_tiempos.txt`: narración con el segundo en que empieza cada frase.
- `datos_partido.json`: marcador, estadísticas y jugada decisiva. **Ahora están en `null` → el vídeo muestra "POR CONFIRMAR".**
- `render.py`: animación (6 escenas). `musica.py`: banda sonora sintetizada + mezcla con la voz.
- `audio/voz_frases/`: tus frases ya generadas. `audio/mezcla.mp3`: voz + música.

## Cuando termine el partido
1. Rellena `datos_partido.json` con datos oficiales (NFL.com / box score de ESPN).
2. Vuelve a renderizar (1 min, no hace falta regenerar la voz):
   ```bash
   python render.py --frases audio/voz_frases --audio audio/mezcla.mp3 --salida bears_bills_tiktok.mp4
   ```
Requisitos: Python con Pillow, numpy y scipy, y ffmpeg.
