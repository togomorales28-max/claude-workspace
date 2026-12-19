# Todos en Nogales son NPC excepto yo

Corto animado 3D vertical (1080x1920, 9:16, 30 fps, ~75 s, MP4 H.264) para TikTok / Reels.
Estética de videojuego de bloques, personajes originales y escenarios inspirados en Nogales, Sonora.
Todo se genera con código: **Remotion + React + Three.js (react-three-fiber)** para la imagen,
**Piper TTS** para las voces y **numpy** para la música y los efectos.

Video final: `out/nogales-npc-final.mp4` (render crudo en `out/nogales-npc.mp4` + masterizado con `npm run master`: loudness -14 LUFS, yuv420p, faststart)

## Historia (guion original)

| Escena | Tiempo aprox. | Qué pasa |
|---|---|---|
| `hook` | 0–8 s | Beto mira a cámara mientras un vaquero NPC choca en loop contra un poste. Título en pantalla. |
| `street` | 8–14 s | Grúa sobre la calle en subida, casas de colores, tinacos y cerros llenos de casitas. Fila de NPC con el mismo idle. |
| `tienda` | 14–27 s | Don Chuy tiene un solo diálogo: lo repite 3 veces (mismo audio y misma animación). Pausa incómoda con grillos. |
| `dogos` | 27–36 s | El de los dogos sigue su ruta (marcadores de videojuego); Beto le esconde el carrito, sigue empujando la nada… y le cobra. |
| `subida` | 36–43 s | Carros atorados en la subida, pitando “desde el 2009” (conductor con barba y telarañas). |
| `tia` | 43–53 s | “¡Mijo! ¿Ya comiste?” La tía se teletransporta y aparecen clones con misiones infinitas. |
| `cerro` | 53–61 s | Hora dorada en la cima del cerro: “¡¿Alguien más aquí es REAL?!” + pull-back gigante sobre la ciudad. |
| `freeze` | 61–67 s | Todo Nogales se congela, los NPC voltean con ojos rojos: “JUGADOR DETECTADO”. |
| `reveal` | 67–72 s | Beto descubre que tiene un número de NPC sobre la cabeza. “Reiniciando Nogales…” |
| `loop` | 72–74 s | Reinicio: volvemos exactamente al primer plano. “Neta, les juro que…” → engancha con “Llevo tres días…”. |

Los glitches (shader de post-proceso: separación RGB, franjas, bloques corruptos, scanlines,
pixelado, inversión) aumentan de forma progresiva a lo largo del video y desaparecen en el final
para que el loop sea limpio.

## Estructura

```
nogales-npc/
├── scripts/
│   ├── script.json          # GUION: líneas, personaje, subtítulo (*palabras clave*), texto TTS y pausas
│   ├── gen_voices.py        # Piper TTS -> public/audio/vo/*.wav + src/data/timeline.json
│   ├── gen_audio.py         # música original (cumbia chiptune) y 25 SFX sintetizados con numpy
│   ├── download_voices.sh   # descarga los modelos de voz Piper
│   └── stills.mjs           # renderiza fotogramas sueltos para revisión
├── public/
│   ├── audio/vo|sfx|music   # audio generado
│   └── fonts/               # Luckiest Guy (Apache 2.0), Press Start 2P (OFL)
└── src/
    ├── Root.tsx / Video.tsx # composición: escenas, voces, música, subtítulos
    ├── data/timeline.json   # tiempos generados (la edición se adapta sola a las voces)
    ├── lib/                 # timeline, easing/cámara, texturas procedurales, glitch, SFX, fuentes
    ├── three/               # Stage (luces, sombras, cielo, post-proceso), personajes, sets y props
    ├── scenes/              # 10 escenas con sus planos y efectos de sonido sincronizados
    └── overlays/            # subtítulos, onomatopeyas, UI de videojuego
```

### Cómo funciona la sincronía
`gen_voices.py` genera cada línea, mide su duración y escribe `timeline.json`. Las escenas
usan `at('id')`/`end('id')` para colocar cortes de plano, gestos, SFX y subtítulos relativos
a cada línea de diálogo, así que si cambias el guion o una voz, toda la edición se reacomoda.
`gen_audio.py` lee la misma línea de tiempo para cortar la música en las pausas incómodas,
silenciarla tras el grito, cambiarla a un drone oscuro en el clímax y reiniciarla en el loop
(con ducking automático bajo la voz).

## Requisitos

- Node 18+ y npm
- Python 3.10+ con `pip install piper-tts numpy scipy soundfile`
- ffmpeg (con filtros `rubberband` y `acrusher`)
- Chrome/Chromium (Remotion lo descarga solo si no le indicas uno)

## Comandos

```bash
cd nogales-npc
npm install
bash scripts/download_voices.sh     # modelos de voz (~270 MB)
npm run voices                      # voces + timeline
npm run audio                       # música + efectos
npm run studio                      # previsualizar en el navegador
npm run render                      # -> out/nogales-npc.mp4
npm run master                      # -> out/nogales-npc-final.mp4 (audio -14 LUFS, listo para TikTok/Reels)
```

Render local equivalente (todo explícito):

```bash
npx remotion render src/index.ts NogalesNPC out/nogales-npc.mp4 \
  --codec=h264 --crf=18 --pixel-format=yuv420p --gl=angle --concurrency=4
```

`--gl=angle` funciona sin GPU (SwiftShader). Con GPU puedes probar `--gl=angle-egl` o `--gl=vulkan`
para renderizar más rápido. Para revisar fotogramas sueltos:
`node scripts/stills.mjs /tmp/revision 0 300 900 1800`.

## Personajes

- **Beto** (protagonista, voz `es_MX-ald` +5 % de tono): sudadera turquesa, gorra roja al revés.
  Es el único con cejas, pupilas, brillo en los ojos, parpadeo y boca expresiva.
- **Don Chuy** (voz grave): calvo, bigote canoso, mandil. NPC.
- **El de los dogos**: gorro de papel, camisa roja, mandil. NPC.
- **La tía** (voz `es_MX-claude`): chongo, lentes, vestido morado, mandil amarillo. NPC.
- **El vaquero**, **el conductor de 2009** y NPC genéricos deterministas.

Los NPC tienen ojos de punto sin parpadeo, boca de línea y animación robótica/repetitiva a propósito.
Ningún personaje, recurso o marca de videojuegos existentes se usa: todo está modelado con cajas en código.

## Créditos y licencias

- Código, guion, modelos 3D, música y efectos: originales de este proyecto (generados por código).
- Voces sintetizadas con [Piper](https://github.com/OHF-Voice/piper1-gpl) usando modelos de
  [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices):
  - `es_MX-ald-medium` — dataset Unlicense
  - `es_MX-claude-high` — Apache 2.0
  - `es_ES-davefx-medium` — CC0
  - `es_ES-sharvard-medium` — CC BY 3.0 (Sharvard corpus, Univ. of Edinburgh). Requiere atribución:
    incluye “Voces: Sharvard corpus (CC BY 3.0)” en la descripción si publicas el video.
- Fuentes: Luckiest Guy (Apache 2.0), Press Start 2P (SIL OFL 1.1). Licencias en `public/fonts/`.
