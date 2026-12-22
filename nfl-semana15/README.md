# La Semana 15 de la NFL en tres minutos · Curiosidades NFL

Video vertical 1080x1920 a 60 fps con Remotion, React, Three.js y GSAP. Un componente por partido.

| Pieza | Dónde |
|---|---|
| Guion (voz y subtítulos) | `guion/guion.py` |
| Marcadores y datos | `src/data/episodio.ts` |
| Escenas | `src/escenas/` |
| Lunes por la noche | `src/escenas/MondayNightFootball.tsx` (**pendiente**) |
| Casco 3D | `src/componentes/Casco.tsx` |
| Música y efectos (sintetizados, originales) | `scripts/sintetizador.py`, `scripts/mezcla.py` |

## Producir

```bash
npm install                     # Python 3.11: pip install chatterbox-tts faster-whisper "setuptools<81"
python scripts/voz.py --voz referencia.wav --ecapa ecapa/# voz clonada, línea por línea
python scripts/tiempos.py --cps 19             # ritmo y tiempo exacto de cada palabra
python scripts/mezcla.py                       # voz + música + efectos
node scripts/render.mjs                        # solo renderiza lo que falta y une
npm run studio                                 # vista previa
node scripts/fotos.mjs hoja.png det_min        # hoja de contacto
```

Para completar el lunes por la noche, seguir los pasos de `MondayNightFootball.tsx`; los tres scripts de Python aceptan `--solo ne_kc`.

La voz, la referencia y los videos no se suben: este repositorio es público.
Los cascos llevan iniciales, no logotipos oficiales. Tipografías: Anton y Barlow Condensed (OFL).
