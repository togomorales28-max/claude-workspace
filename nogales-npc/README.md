# Nogales NPC — "In This Town / Huss Huss Huss"

Video vertical 1080×1920, 30 fps, 37 s, para TikTok. Personajes y escenarios originales de bloques 3D.

**Entregable:** `out/nogales_npc_tiktok.mp4`

## Pipeline
| Paso | Herramienta | Archivo |
|---|---|---|
| Narración es-MX (voz Piper `es_MX-ald`, tono subido ~2.5 semitonos) | Piper TTS + FFmpeg | `scripts/tts.py` |
| Música phonk original (130 BPM, cencerro, 808, hats) + SFX cómicos sintetizados, ducking bajo la voz, loudnorm −14 LUFS | Python/NumPy + FFmpeg | `scripts/audio.py` |
| Escenas 3D (Three.js vía React Three Fiber) + HUD/subtítulos | Remotion + @remotion/three | `src/` |
| Render + mux AAC, `faststart` | Remotion + FFmpeg | `scripts/render.sh` |

`scripts/timeline.json` es la fuente única de tiempos (escenas, voz, "huss", saltos, pantalla de misión bloqueada).

## Escenas
1. **Intro** – grúa desde los cerros de casas de colores hasta la Av. Obregón; NPCs en bucle (saltan, giran, T-pose…).
2. **Fila** – fila de carros interminable hacia la garita, contador de espera absurdo.
3. **Tiendita** – "ahorita vengo"… 3 horas después (time-lapse día→noche).
4. **Lluvia** – calle inundada, parkour sobre charcos con combos.
5. **Diferente** – close-up dramático con lentes oscuros.
6. **Entreno** – lagartijas, sentadillas con garrafón, escaleras, sombra en la azotea frente a "ARIZONA".
7. **Huss huss huss** – golpes con impacto, zoom, aura.
8. **Frontera** – choca con el campo de fuerza → `MISIÓN BLOQUEADA: necesitas una visa`.

## Re-render
```bash
npm install
pip install piper-tts scipy numpy   # y descargar es_MX-ald-medium.onnx (ver scripts/tts.py)
npm run render
```
