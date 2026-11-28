# Video educativo de ajedrez para TikTok

"Cómo jugar ajedrez desde cero": vertical 1080×1920, 30 fps, 65 s, H.264 + AAC, en español latino.

## Contenido de esta carpeta

| Archivo | Qué es |
|---|---|
| `ajedrez-tiktok.mp4` | Video final con narración, subtítulos, música y efectos |
| `guion-narracion.md` | Guion de voz por escenas, con tiempos, duración máxima y nombre de archivo de cada toma |
| `subtitulos.srt` | Una línea por frase (para TikTok, CapCut o Premiere) |
| `subtitulos-tiktok.srt` | Frases cortas, idénticas a los subtítulos grabados en el video |
| `portada.jpg` | Fotograma sugerido como portada |

## Estructura

| Escena | Tiempo | Qué muestra |
|---|---|---|
| 1. Introducción | 0–5 s | Tablero 3D con luz cenital, acercamiento de cámara y piezas que se colocan |
| 2. Objetivo | 5–12 s | Dama a g7, jaque mate protegido por el rey en f6 |
| 3. Las piezas | 12–32 s | Rey, dama, torre, alfil, caballo (salta sobre peones) y peón (doble avance y captura) |
| 4. Reglas | 32–47 s | Jaque (y cómo salir de él), mate del pasillo, enroque corto y promoción a dama |
| 5. Partida | 47–60 s | 1. e4 e5 2. Cf3 Cc6 3. Ac4, con lista de jugadas y control del centro |
| 6. Final | 60–65 s | "AHORA TE TOCA JUGAR" y "Guarda este video y empieza a practicar." |

Todas las posiciones y jugadas son legales.

## Proyecto Remotion

Todo el video está en `src/ajedrez/`:

- `timeline.ts`: única fuente de tiempos. Las escenas, los efectos y la música se sincronizan desde aquí.
- `data/narration.json`: guion, tiempos de cada frase y palabras destacadas (`*palabra*`).
- `components/`: piezas (`Piece`), tablero con flechas y casillas resaltadas (`Board`), tipografía, subtítulos, atmósfera, audio.
- `scenes/`: una carpeta por escena.

La zona segura de TikTok está en `layout.ts`. El contenido está centrado en x=500 para no quedar bajo los botones de la derecha, y los subtítulos van entre el tablero y la descripción.

## Comandos (desde `remotion-videos/`)

```bash
npm run dev                            # previsualizar en Remotion Studio (composición AjedrezTikTok)
npm run ajedrez:render                 # exportar out/ajedrez-tiktok.mp4
npm run ajedrez:render-sin-subtitulos  # versión limpia, para subir con los subtítulos de TikTok
npm run ajedrez:subtitulos             # regenerar los SRT y el guion desde narration.json
npm run ajedrez:audio                  # regenerar música y efectos (Python 3, numpy, scipy)
npm run ajedrez:voz                    # registrar las tomas de voz (ver abajo)
```

Si Remotion no puede descargar su navegador (red restringida), indícale uno local:
`REMOTION_BROWSER_EXECUTABLE=/ruta/a/chrome-headless-shell npm run ajedrez:render`.

## Narración (voz)

La narración usa **tu propia voz**, clonada a partir de tu grabación de unos 5 s, con dos herramientas libres y gratuitas cuyos modelos están publicados en GitHub:

1. **Kokoro** (Apache-2.0, [thewh1teagle/kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)) genera cada frase en español latino (`es-419`: seseo y yeísmo) con la voz base `em_alex`.
2. **FreeVC** (MIT, publicado en [coqui-ai/TTS](https://github.com/coqui-ai/TTS)) transfiere el timbre de tu grabación a esa narración.

**Emoción y pausas.** Están marcadas en `src/ajedrez/data/narration.json`:
- ` / ` marca una pausa corta y ` // ` una pausa larga.
- El campo `emocion` elige el tono de cada frase: `pregunta`, `cercano`, `explicacion`, `entusiasmo`, `suspenso` o `tension`. Cada tono ajusta el ritmo, la altura y la intensidad.
- Las exclamaciones reciben más energía y los puntos suspensivos, más calma.
- Los subtítulos aparecen sincronizados con cada pausa.

**Parecido con tu voz.** Lo medí con el codificador de hablantes de FreeVC: la voz base tenía una similitud de 0,49 con tu grabación y la narración completa llega a 0,76. El tono medio queda en unos 180 Hz, frente a los 177 Hz de tu grabación. Con una grabación más larga (30–60 s, leyendo con naturalidad y sin ruido) el parecido mejora.

Para regenerarla:

```bash
python3 -m venv .venv-vc && .venv-vc/bin/pip install torch torchaudio "coqui-tts[codec]" kokoro-onnx soundfile librosa
.venv-vc/bin/python scripts/generate_voice.py --clone ruta/a/tu-grabacion.wav   # modelos desde GitHub la primera vez
npm run ajedrez:voz && npm run ajedrez:render
```

Sin `--clone`, el script genera la voz de Kokoro tal cual (`--voice em_alex | ef_dora | em_santa`). Para usar una grabación real, reemplaza los archivos de `public/ajedrez/audio/voz/` con los mismos nombres y ejecuta `npm run ajedrez:voz`.

## Recursos y licencias

- **Piezas, tablero y animaciones:** dibujados en SVG para este proyecto. Son originales.
- **Voz:** tu voz, clonada con Kokoro (Apache-2.0) + FreeVC (MIT), todo generado localmente. Tu grabación original no se sube al repositorio.
- **Música y efectos:** sintetizados con `scripts/generate_audio.py`, sin muestras de terceros, así que no tienen derechos de autor de terceros.
- **Tipografías:** Montserrat y Playfair Display, ambas con licencia SIL Open Font License (ver `public/ajedrez/fonts/`).
