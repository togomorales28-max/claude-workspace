# Tres partidazos de NFL · Curiosidades NFL

Video vertical 1080x1920 a 60 fps con Remotion, React, Three.js y GSAP (semana 16, 25/12/2026).

| Pieza | Dónde |
|---|---|
| Guion (voz, pronunciación y subtítulos) | `guion/guion.py` |
| Récords y horarios del Centro de México (ESPN, 24/12/2026) | `src/data/episodio.ts` |
| Escenas | `src/escenas/` |
| Cascos 3D | `src/componentes/Casco.tsx` |
| Música y efectos originales, sintetizados | `scripts/sintetizador.py`, `scripts/mezcla.py` |

```bash
npm install                                    # Python 3.11: pip install chatterbox-tts faster-whisper speechbrain "setuptools<81"
python scripts/voz.py --voz referencia_15s.wav --ecapa ecapa/   # borra voz/ antes si cambia la referencia
python scripts/tiempos.py                      # ritmo y tiempo exacto de cada palabra
python scripts/mezcla.py                       # voz + música + efectos
node scripts/render.mjs                        # render y unión
```

La voz, la referencia y los videos no se suben: este repositorio es público.
Los cascos llevan iniciales, no logotipos oficiales. Tipografías: Anton y Barlow Condensed (OFL).
