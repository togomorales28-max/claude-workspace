#!/usr/bin/env python3
"""Genera todas las voces con Piper TTS (gratuito, offline) y construye la
linea de tiempo del video (src/data/timeline.json).

Uso:  python3 scripts/gen_voices.py
Requiere: pip install piper-tts soundfile numpy ; ffmpeg ; voces en ./voices
(ver scripts/download_voices.sh)
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
VOICES = ROOT / "voices"
OUT = ROOT / "public" / "audio" / "vo"
CACHE = ROOT / ".cache" / "tts"
DATA = ROOT / "src" / "data"
SR = 48000

# Configuracion de voz por personaje ------------------------------------
# model, piper params y cadena de filtros ffmpeg para darle personalidad.
SPEAKERS = {
    # Narrador / protagonista: joven, relajado, un poco sarcastico.
    "beto": dict(model="es_MX-ald-medium", length=0.84, noise=0.78, noisew=0.95,
                 fx="rubberband=pitch=1.05:formant=preserved,highpass=f=90,"
                    "acompressor=threshold=-18dB:ratio=3:attack=5:release=80,volume=1.6"),
    "beto_shout": dict(model="es_MX-ald-medium", length=0.98, noise=0.9, noisew=1.0,
                       fx="rubberband=pitch=1.16:formant=preserved,highpass=f=120,"
                          "acompressor=threshold=-20dB:ratio=6,volume=2.2,"
                          "apad=pad_dur=2.2,aecho=0.8:0.6:320|640|960:0.45|0.3|0.18"),
    # Don Chuy: senor mayor, voz grave y monotona.
    "chuy": dict(model="es_MX-ald-medium", length=1.05, noise=0.4, noisew=0.5,
                 fx="asetrate=22050*0.9,aresample=22050,"
                    "lowpass=f=6500,acompressor=threshold=-18dB:ratio=3,volume=1.7"),
    # La tia: aguda y con energia.
    "tia": dict(model="es_MX-claude-high", length=0.82, noise=0.8, noisew=0.9,
                fx="rubberband=pitch=1.08:formant=preserved,"
                   "acompressor=threshold=-18dB:ratio=3,volume=1.7"),
    # Sistema del juego: robotico.
    "system": dict(model="es_ES-davefx-medium", length=1.1, noise=0.5, noisew=0.6,
                   fx="rubberband=pitch=0.85,acrusher=bits=8:mix=0.2,"
                      "aecho=0.7:0.4:50:0.3,volume=2.0"),
}
# Coro de NPCs: varias voces diciendo lo mismo al mismo tiempo.
CHORUS = [  # (config, ganancia) - una voz principal clara + coro detras
    (dict(model="es_MX-ald-medium", length=1.1, noise=0.5, noisew=0.6, fx="rubberband=pitch=0.85"), 1.0),
    (dict(model="es_MX-claude-high", length=1.1, noise=0.5, noisew=0.6, fx="rubberband=pitch=0.95"), 0.4),
    (dict(model="es_ES-sharvard-medium", length=1.1, noise=0.5, noisew=0.6, fx="anull"), 0.35),
    (dict(model="es_ES-davefx-medium", length=1.1, noise=0.5, noisew=0.6, fx="rubberband=pitch=0.8"), 0.4),
]
CHORUS_FX = "acrusher=bits=8:mix=0.2,flanger=delay=2:depth=2:speed=0.5,aecho=0.6:0.4:45|90:0.3|0.15,volume=1.6"


def run(cmd, inp=None):
    r = subprocess.run(cmd, input=inp, capture_output=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr.decode(errors="ignore"))
        raise SystemExit(f"fallo: {' '.join(cmd[:6])}")
    return r.stdout


def piper(text, cfg, path):
    key = hashlib.md5(json.dumps([text, cfg], sort_keys=True).encode()).hexdigest()[:12]
    raw = CACHE / f"{key}.wav"
    if not raw.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        run([sys.executable, "-m", "piper", "-m", str(VOICES / f"{cfg['model']}.onnx"),
             "--length-scale", str(cfg["length"]), "--noise-scale", str(cfg["noise"]),
             "--noise-w-scale", str(cfg["noisew"]), "-f", str(raw)], text.encode())
    # filtros + recorte de silencios + 48 kHz mono
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af",
         "silenceremove=start_periods=1:start_threshold=-45dB,"
         "areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
         f"{cfg['fx']},aresample={SR}", "-ac", "1", str(path)])


def chorus(text, path):
    parts = []
    for i, (c, g) in enumerate(CHORUS):
        p = CACHE / f"chorus_{i}_{hashlib.md5(text.encode()).hexdigest()[:8]}.wav"
        piper(text, c, p)
        a, _ = sf.read(p)
        parts.append(a * g)
    n = max(len(p) for p in parts)
    mix = sum(np.pad(p, (0, n - len(p))) for p in parts) / 1.6
    tmp = CACHE / "chorus_mix.wav"
    sf.write(tmp, mix, SR)
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", CHORUS_FX, str(path)])


def main():
    script = json.loads((ROOT / "scripts" / "script.json").read_text())
    fps = script["fps"]
    OUT.mkdir(parents=True, exist_ok=True)
    DATA.mkdir(parents=True, exist_ok=True)
    t = script["leadIn"]
    items, scenes = [], {}
    done = {}
    for it in script["items"]:
        entry = dict(id=it["id"], scene=it["scene"], type=it["type"], start=round(t, 3))
        if it["type"] == "line":
            sp = it["speaker"]
            # Los NPC repiten EXACTAMENTE el mismo audio (es parte del chiste).
            key = (sp, it["tts"])
            fname = done.get(key) or f"{it['id']}.wav"
            path = OUT / fname
            if key not in done:
                if sp == "chorus":
                    chorus(it["tts"], path)
                else:
                    piper(it["tts"], SPEAKERS[sp], path)
                done[key] = fname
            info = sf.info(path)
            dur = info.frames / info.samplerate
            if sp == "beto_shout":
                speech = dur - 2.0  # el eco dura mas que la voz
            else:
                speech = dur
            entry.update(speaker=sp, sub=it["sub"], file=f"audio/vo/{fname}",
                         dur=round(dur, 3), speech=round(speech, 3))
            t += speech + it.get("gap", 0)
        else:
            entry.update(dur=it["dur"])
            t += it["dur"]
        entry["startFrame"] = round(entry["start"] * fps)
        entry["durFrames"] = round(entry.get("speech", entry["dur"]) * fps)
        items.append(entry)
        sc = scenes.setdefault(it["scene"], dict(start=entry["start"]))
        sc["end"] = t
    names = list(scenes)
    for i, n in enumerate(names):
        s = scenes[n]
        s["start"] = 0 if i == 0 else scenes[n]["start"]
    # cada escena termina donde empieza la siguiente
    for i, n in enumerate(names[:-1]):
        scenes[n]["end"] = scenes[names[i + 1]]["start"]
    total = t
    out = dict(fps=fps, total=round(total, 3), totalFrames=round(total * fps),
               scenes={n: dict(startFrame=round(s["start"] * fps), endFrame=round(s["end"] * fps))
                       for n, s in scenes.items()},
               items=items)
    (DATA / "timeline.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    print(f"Duracion total: {total:.2f}s ({out['totalFrames']} frames)")
    for n, s in out["scenes"].items():
        print(f"  {n:8s} {s['startFrame']/fps:6.2f}s -> {s['endFrame']/fps:6.2f}s")


if __name__ == "__main__":
    main()
