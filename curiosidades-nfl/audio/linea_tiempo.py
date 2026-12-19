"""Une las frases de voz en una sola pista y crea src/timeline.json
(escenas, frases y tiempos por palabra para los subtítulos).

Uso: python linea_tiempo.py <carpeta_frases> <public/> <src/timeline.json> [--tempo 1.08]
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

p = argparse.ArgumentParser()
p.add_argument("frases")
p.add_argument("public")
p.add_argument("timeline")
p.add_argument("--tempo", type=float, default=1.08, help="aceleración sin cambiar tono")
p.add_argument("--inicio", type=float, default=0.35, help="silencio antes de la primera frase")
p.add_argument("--pausa", type=float, default=0.22)
p.add_argument("--pausa-escena", type=float, default=0.55)
p.add_argument("--extra", default="6:3.6", help="silencio extra antes de una escena (tabla), p. ej. 6:3.6")
p.add_argument("--cola", type=float, default=4.6, help="segundos tras la última frase (rugido + cuerno)")
a = p.parse_args()

guion = json.loads(Path(__file__).with_name("narracion.json").read_text(encoding="utf-8"))
frases_dir = Path(a.frases)
pub = Path(a.public)
(pub / "audio").mkdir(parents=True, exist_ok=True)
tmp = frases_dir / "_tempo"
tmp.mkdir(exist_ok=True)

wh = WhisperModel("small", device="cpu", compute_type="int8")
SR = 48000

CLAVES = {
    "mañana", "nfl", "división", "jacksonville", "jaguars", "nueve", "cuatro", "houston", "campeones",
    "denver", "boleto", "playoffs", "raiders", "patriots", "pierdan", "empaten", "interesante", "miami",
    "dolphins", "una", "victoria", "doce", "derrotas", "mejores", "amigos", "detroit", "green", "bay", "lions",
    "misma", "noche", "minnesota", "diez", "tres", "partidazo", "empatar", "vencer", "oficialmente",
    "clasificación", "millones", "apoyar", "victorias", "gana", "pierde", "empata", "explicar",
}


def es_clave(w):
    return re.sub(r"[^\wñáéíóú]", "", w.lower()) in CLAVES


pista = []
cursor = a.inicio
frases, palabras = [], []
pista.append(np.zeros(int(a.inicio * SR)))
escena_prev = None
for n, l in enumerate(guion, 1):
    src = frases_dir / f"{n:02d}.wav"
    dst = tmp / f"{n:02d}.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", f"atempo={a.tempo}", "-ar", str(SR), "-ac", "1",
                    str(dst)], check=True)
    if escena_prev is not None:
        gap = a.pausa_escena if l["escena"] != escena_prev else a.pausa
        if l["escena"] != escena_prev:
            gap += dict((int(k), float(v)) for k, v in (x.split(":") for x in a.extra.split(",") if x)).get(l["escena"], 0)
        pista.append(np.zeros(int(gap * SR)))
        cursor += gap
    x, _ = sf.read(str(dst))
    dur = len(x) / SR
    from scipy.signal import resample_poly
    segs, _ = wh.transcribe(resample_poly(x, 1, 3).astype(np.float32), language="es", word_timestamps=True, beam_size=5)
    ww = [w for s in segs for w in (s.words or [])]
    texto = l["texto"].split()
    if len(ww) == len(texto):
        tiempos = [(w.start, w.end) for w in ww]
    else:  # reparto proporcional por letras dentro del tramo hablado
        ini = ww[0].start if ww else 0.0
        fin = ww[-1].end if ww else dur
        pesos = np.array([len(w) + 2 for w in texto], float)
        bordes = ini + np.concatenate([[0], np.cumsum(pesos)]) / pesos.sum() * (fin - ini)
        tiempos = list(zip(bordes[:-1], bordes[1:]))
    for w, (s, e) in zip(texto, tiempos):
        palabras.append({"w": w, "ini": round(cursor + s, 3), "fin": round(cursor + e, 3), "clave": es_clave(w),
                         "frase": n - 1})
    frases.append({"n": n, "escena": l["escena"], "texto": l["texto"], "ini": round(cursor, 3), "fin": round(cursor + dur, 3)})
    print(f"[{n}] {cursor:6.2f}-{cursor + dur:6.2f} ({len(ww)}/{len(texto)} palabras) {l['texto']}")
    pista.append(x)
    cursor += dur
    escena_prev = l["escena"]

duracion = cursor + a.cola
pista.append(np.zeros(int(a.cola * SR)))
voz = np.concatenate(pista)
sf.write(str(tmp / "voz_bruta.wav"), voz, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp / "voz_bruta.wav"), "-af",
                "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-15:TP=-1.5:LRA=9",
                "-ar", str(SR), "-ac", "2", str(pub / "audio" / "voz.wav")], check=True)

escenas = []
ids = sorted({f["escena"] for f in frases})
for i, e in enumerate(ids):
    fs = [f for f in frases if f["escena"] == e]
    ini = 0.0 if i == 0 else round(fs[0]["ini"] - 0.3, 3)
    escenas.append({"id": e, "inicio": ini})
for i, e in enumerate(escenas):
    e["fin"] = escenas[i + 1]["inicio"] if i + 1 < len(escenas) else round(duracion, 3)

Path(a.timeline).write_text(json.dumps({"duracion": round(duracion, 3), "escenas": escenas, "frases": frases,
                                        "palabras": palabras}, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"Duración total: {duracion:.2f}s")
for e in escenas:
    print(f"  escena {e['id']}: {e['inicio']:.2f} - {e['fin']:.2f}")
