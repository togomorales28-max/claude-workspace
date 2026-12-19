"""Ajusta la locución con voz clonada a la línea de tiempo del vídeo:
1) acorta silencios internos largos, 2) acelera con atempo hasta la duración objetivo."""
import json, subprocess, pathlib, wave
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
# (inicio, fin máximo) de cada locución en el vídeo. s5 entra 1,4 s antes de su escena (J-cut).
SLOTS = {"s1": (0.05, 4.2), "s2": (4.3, 9.95), "s3": (10.0, 18.2), "s4": (18.3, 26.4), "s5": (26.6, 36.05), "s6": (36.12, 43.98), "s7": (44.05, 49.7)}
KEEP = {"s1": 0.45, "s5": 0.4}   # pausas dramáticas ("Super Bowl...", "sábado...")
def rd(f):
    w = wave.open(str(f)); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32); sr = w.getframerate(); w.close(); return x, sr
def wr(f, x, sr):
    w = wave.open(str(f), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(np.clip(x, -32768, 32767).astype(np.int16).tobytes()); w.close()
res = {}
for k, (a, b) in SLOTS.items():
    f = ROOT / f"public/audio/vo/{k}.wav"; x, sr = rd(f)
    hop = int(0.01 * sr); e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)])
    quiet = e < 10 ** (-42 / 20) * 32768
    out, i = [], 0
    maxgap = KEEP.get(k, 0.22)
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            gap = (j - i) * 0.01
            if gap > 0.3:   # silencio largo → recortar a maxgap (con micro-fundido)
                keep = int(min(gap, max(maxgap, 0.22 if gap < 0.6 else maxgap)) * sr)
                seg = x[i * hop: j * hop]; h = keep // 2
                out.append(np.concatenate([seg[:h], seg[-(keep - h):]]))
            else: out.append(x[i * hop: j * hop])
            i = j
        else:
            j = i
            while j < len(quiet) and not quiet[j]: j += 1
            out.append(x[i * hop: j * hop]); i = j
    y = np.concatenate(out); wr(f, y, sr)
    d = len(y) / sr; tgt = b - a; r = max(1.0, d / tgt)
    if r > 1.0:
        tmp = f.with_suffix(".f.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(f), "-af", f"atempo={r:.4f}", str(tmp)], check=True); tmp.replace(f)
    x2, sr2 = rd(f); res[k] = {"start": a, "dur": round(len(x2) / sr2, 2), "tempo": round(r, 3)}
print(json.dumps(res, indent=0))
json.dump({k: v[0] for k, v in SLOTS.items()}, open(ROOT / "tools/offsets.json", "w"))
