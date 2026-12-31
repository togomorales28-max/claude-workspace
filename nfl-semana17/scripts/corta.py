"""Versión corta a partir del video completo: conserva líneas enteras, sin acelerar la voz.
  python scripts/corta.py [--ver]   -> out/SEMANA_17_CORTA.mp4   (--ver solo calcula la duración)"""
import json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L
R = Path(__file__).resolve().parent.parent; D = json.loads((R / "src/tiempos.json").read_text()); lin = D["lineas"]; FPS = 60
SI = "a1 a2 a3 a4 b1 b2 c1 d1 d5 e1 e2 e4 e6 e7 e8 f1 f2 g1 g2 h1 i1 j1 k1 l1 l2 l3 l4 l5 l8 m1 m2 m3 m4 m6 n1 n2 o1 o5 p5 p6 p7".split()
ids = [x[0] for x in L]; cu = lambda s: round(max(0, s) * FPS)
borde = {k: cu(lin[k][0] - .1) for k in ids}; fin = {k: borde[ids[i + 1]] if i + 1 < len(ids) else cu(D["dur"]) for i, k in enumerate(ids)}
tr = []
for k in ids:
    if k not in SI: continue
    a, b = borde[k], fin[k]
    if tr and tr[-1][1] == a: tr[-1][1] = b
    else: tr.append([a, b])
print("tramos", len(tr), "duración", round(sum(b - a for a, b in tr) / FPS, 1), "s")
if "--ver" in sys.argv: sys.exit()
from sintetizador import FX
x, sr = sf.read(R / "public/mezcla.wav"); out = np.zeros((int(sum(b - a for a, b in tr) / FPS * sr) + sr, 2)); t = 0; n = int(.02 * sr)
wh = FX["whoosh"]() * .10
for a, b in tr:
    i, m = int(a / FPS * sr), int((b - a) / FPS * sr); s = x[max(0, i):i + m].copy(); r = np.linspace(0, 1, n)[:, None]; s[:n] *= r; s[-n:] *= r[::-1]; p = round(t / FPS * sr); out[p:p + len(s)] += s
    if t: q = max(0, p - int(.12 * sr)); out[q:q + len(wh)] += wh[:len(out) - q, None]
    t += b - a
sf.write(R / "voz/_corta.wav", np.clip(out[: int(t / FPS * sr)], -.95, .95), sr)
f = ";".join(f"[0:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS[v{i}]" for i, (a, b) in enumerate(tr)) + ";" + "".join(f"[v{i}]" for i in range(len(tr))) + f"concat=n={len(tr)}:v=1:a=0[v]"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R / "out/SEMANA_17_FUERA_DE_CONTROL.mp4", "-i", R / "voz/_corta.wav", "-filter_complex", f, "-map", "[v]", "-map", "1:a", "-r", "60", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", R / "out/SEMANA_17_CORTA.mp4"], check=True); print("listo")
