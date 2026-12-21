"""Linea de tiempo comun a video y audio: cuando empieza cada frase/escena."""
import json
from pathlib import Path

RAIZ = Path(__file__).parent
FPS = 30
W, H = 1080, 1920
INICIO = 0.25          # la voz entra tras el primer golpe
PAUSA = 0.06           # entre frases de la misma escena
PAUSA_ESCENA = 0.12    # cuando cambia la escena (transicion)
COLA = 1.4             # final con musica


def cargar():
    frases = json.loads((RAIZ / "build" / "narracion.json").read_text(encoding="utf-8"))
    t = INICIO
    for i, f in enumerate(frases):
        f["inicio"] = round(t, 3)
        f["fin_voz"] = round(t + f["dur"], 3)
        sig = frases[i + 1] if i + 1 < len(frases) else None
        cambia = sig is None or sig["escena"] != f["escena"] or f["escena"] == "jugada"
        t = f["fin_voz"] + (PAUSA_ESCENA if cambia else PAUSA)
        f["nueva_escena"] = i == 0 or frases[i - 1]["escena"] != f["escena"] or f["escena"] == "jugada"
    # cada segmento visual empieza en su frase (el primero en 0)
    for i, f in enumerate(frases):
        f["seg_ini"] = 0.0 if i == 0 else round(f["inicio"] - (0.12 if f["nueva_escena"] else 0.0), 3)
    for i, f in enumerate(frases):
        f["seg_fin"] = frases[i + 1]["seg_ini"] if i + 1 < len(frases) else round(f["fin_voz"] + COLA, 3)
    total = frases[-1]["seg_fin"]
    return frases, total
