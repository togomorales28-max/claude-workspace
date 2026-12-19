"""Coloca la narración como una pista continua sobre la línea de tiempo:
1) acorta silencios internos largos, 2) aplica una aceleración uniforme mínima (atempo, sin cambiar tono),
3) cada frase empieza en su escena (o justo tras la anterior, con un leve adelanto permitido)."""
import json, subprocess, pathlib, wave
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
SCENE_START = {"s1": 0.05, "s2": 5.0, "s3": 15.0, "s4": 26.0, "s5": 36.0, "s6": 52.0, "s7": 60.0}
END, GAP, LEAD = 64.35, 0.22, 1.2   # fin máximo de la voz, silencio entre frases, adelanto permitido
KEEP = {"s1": 0.35, "s5": 0.3}
def rd(f):
    w = wave.open(str(f)); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32); sr = w.getframerate(); w.close(); return x, sr
def wr(f, x, sr):
    w = wave.open(str(f), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(np.clip(x, -32768, 32767).astype(np.int16).tobytes()); w.close()
def squeeze(k):
    f = ROOT / f"public/audio/vo/{k}.wav"; x, sr = rd(f); hop = int(0.01 * sr)
    e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x), hop)]); q = e < 10 ** (-42 / 20) * 32768
    out, i = [], 0
    while i < len(q):
        j = i
        while j < len(q) and q[j] == q[i]: j += 1
        seg = x[i * hop: j * hop]
        if q[i] and (j - i) * 0.01 > 0.3:
            keep = int(KEEP.get(k, 0.2) * sr); h = keep // 2; seg = np.concatenate([seg[:h], seg[-(keep - h):]])
        out.append(seg); i = j
    y = np.concatenate(out); wr(f, y, sr); return len(y) / sr
dur = {k: squeeze(k) for k in SCENE_START}
def layout(r):
    starts, end = {}, 0.0
    for k, s0 in SCENE_START.items():
        st = max(s0 - LEAD if k != "s1" else s0, end + GAP if end else s0); starts[k] = round(st, 3); end = st + dur[k] / r
    return starts, end
r = 1.0
while layout(r)[1] > END: r += 0.005
starts, end = layout(r)
for k in SCENE_START:
    f = ROOT / f"public/audio/vo/{k}.wav"
    if r > 1.0:
        tmp = f.with_suffix(".f.wav"); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(f), "-af", f"atempo={r:.4f}", str(tmp)], check=True); tmp.replace(f)
json.dump(starts, open(ROOT / "tools/offsets.json", "w"))
print(json.dumps({"tempo": round(r, 3), "fin": round(end, 2), "inicios": starts, "desfase_vs_escena": {k: round(starts[k] - SCENE_START[k], 2) for k in starts}}, indent=1))
