"""Acorta silencios internos y acelera la voz (sin cambiar el tono) con el factor dado."""
import sys, subprocess, numpy as np, soundfile as sf
from pathlib import Path
D = Path(__file__).parent; F = float(sys.argv[1]); out = D / "clips_fast"; out.mkdir(exist_ok=True)
tot = 0
for n in range(1, 16):
    w, sr = sf.read(str(D / f"clips/{n:02d}.wav"))
    a = np.abs(w); win = int(.02 * sr)
    en = np.convolve(a, np.ones(win) / win, "same") > 0.012
    keep = np.ones(len(w), bool); i = 0; maxs = int((.32 if n in (1, 15) else .2) * sr)
    while i < len(w):
        if not en[i]:
            j = i
            while j < len(w) and not en[j]: j += 1
            if j - i > maxs: keep[i + maxs // 2: j - maxs // 2] = False
            i = j
        else: i += 1
    sf.write(str(out / "tmp.wav"), w[keep], sr)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(out / "tmp.wav"), "-af", f"atempo={F}", str(out / f"{n:02d}.wav")], check=True)
    tot += sf.info(str(out / f"{n:02d}.wav")).duration
print("habla total", round(tot, 2))
