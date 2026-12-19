# ¿Estamos a punto de ver el Super Bowl dos meses antes?
### Buffalo vs. Chicago · Sábado 19 de diciembre de 2026 · Video vertical para TikTok / Reels / Shorts

Producción 100 % programática: **Remotion + React + Three.js (@react-three/fiber) + GSAP**.
1080×1920 · 60 fps · 50 s · H.264 · audio AAC a −14 LUFS.

## Entregable
- **`out/bills-bears-superbowl_FINAL.mp4`**: listo para publicar (1080×1920, 60 fps, H.264 High, AAC 256 kbps, −14 LUFS, faststart, 74 MB).
- Narración con **tu voz clonada** (Chatterbox, a partir de `referencia_15s.wav`).

## Narración con tu voz
```bash
# requiere: pip install chatterbox-tts faster-whisper "setuptools<81"
# coloca tu referencia en tools/voices/mi_voz/referencia_15s.wav (no se sube al repositorio)
python tools/voz_clonada.py            # o --solo s3,s7 para rehacer escenas concretas
tools/trim.sh && python3 tools/fit_clone.py && python3 tools/align.py
python3 tools/audio.py && ffmpeg -y -i public/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.0:LRA=9" -ar 48000 public/audio/mix.wav
npm run render
```
Las animaciones clave (contadores, fichas, marcador, cuadro de playoffs, textos) y los efectos se disparan con la
palabra exacta que dice la voz (`src/lib/cues.ts` y `cue()` en `tools/audio.py`): si regrabas, todo se resincroniza solo.

## Estructura

```
src/
  Main.tsx            Composición: escenas, subtítulos, look de película, transiciones y audio
  lib/time.ts         Fuente única de tiempos (SCENES), easings, PRNG determinista, vibración de cámara
  lib/gsapTimeline.ts GSAP dirigido por fotograma (timeline en pausa + seek)
  lib/theme.ts        Paleta (Buffalo: azul eléctrico/rojo · Chicago: azul marino/naranja) y tipografías
  three/              Modelos 3D originales: balón, cascos, oso, bisonte, campo, estadio con público,
                      mapa 3D de EE. UU. (us-atlas), trofeo genérico, partículas, haces volumétricos
  scenes/S1..S7       Una escena por bloque del guion
  overlays/           Subtítulos dinámicos (≤4 palabras), grano/viñeta, destellos de corte, textos
  data/captions.json  Tiempos palabra a palabra (generados con Whisper)
tools/
  narration.py        Locución con Piper TTS (voz masculina es_MX)
  trim.sh / fit.py    Recorte de silencios y ajuste de duración por escena (atempo)
  align.py            Alineación palabra a palabra (faster-whisper) → captions.json
  audio.py            Música original + efectos sintetizados + mezcla con ducking
public/
  audio/vo/*.wav      Narración por escena · audio/mix.wav mezcla final
  fonts/              Bebas Neue y Barlow Condensed (licencia OFL)
```

## Cómo editar y volver a renderizar

```bash
npm install
npm run studio                       # vista previa interactiva
# Narración (opcional, si cambias el guion en tools/narration.py)
pip install piper-tts faster-whisper numpy scipy
tools/setup_voice.sh
python3 tools/narration.py '{"s1":0.85,"s2":0.85,"s3":0.85,"s4":0.97,"s5":0.85,"s6":0.85,"s7":0.85}'
tools/trim.sh && python3 tools/fit.py && python3 tools/align.py
# (después de esto, vuelve a insertar la pausa tras "Super Bowl..." si la quieres; ver historial)
python3 tools/audio.py
ffmpeg -y -i public/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.0:LRA=9" -ar 48000 public/audio/mix.wav
npm run render                       # → out/bills-bears-superbowl.mp4
```

Si tu equipo no tiene GPU, usa `--gl=angle` (ya configurado en `remotion.config.ts`).

## Datos verificados (fuentes consultadas el 19/12/2026)

| Dato del guion | Estado | Fuentes |
|---|---|---|
| Buffalo 11-2 y Chicago 11-2 | ✔ | ESPN, AP, Bleacher Report, Covers |
| Chicago: 8 victorias seguidas, racha activa más larga de la NFL | ✔ | Yahoo Sports, NBC Chicago |
| Chicago asegura playoffs con victoria (o empate) | ✔ | Yahoo Sports, NBC Chicago |
| Buffalo asegura el AFC Este con victoria | ✔ | KMJ / AP |
| Buffalo perdía 30-13 (3er cuarto) y ganó 40-37 en Green Bay, semana 14 | ✔ | ESPN, AP (WHEC), Sky Sports, Fox Sports |
| Partido en el nuevo Highmark Stadium | ✔ | Bleacher Report, Covers |
| Conferencias distintas → un nuevo cruce esta temporada solo podría ser en el Super Bowl | ✔ | (AFC vs. NFC) |

NFL.com, BuffaloBills.com y ChicagoBears.com **no pudieron consultarse directamente** porque la red del entorno de producción los bloquea; las cifras se cruzaron en varias fuentes periodísticas independientes. No se incluyen probabilidades, lesiones ni pronósticos; el cuadro de playoffs se rotula como "Escenario hipotético · No es una predicción".

## Derechos y recursos
- Sin logotipos, marcas gráficas, fotos ni metraje de la NFL o de los equipos: cascos, animales y trofeo son modelos 3D originales generados por código. Se usan los nombres de ciudad y los colores de cada equipo como referencia informativa.
- Música y efectos: sintetizados por código en `tools/audio.py` (obra original, sin samples).
- Voz: Piper TTS, modelo `es_MX-ald-medium` (revisa la licencia del modelo antes de un uso comercial).
- Tipografías: Bebas Neue y Barlow Condensed (SIL Open Font License).
- Mapa: us-atlas (datos de dominio público del U.S. Census Bureau).
