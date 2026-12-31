"""Quita la primera palabra sobrante de una toma, en el punto de menor energía: python scripts/recorta.py l3_4042 ..."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L
from voz import norm
import difflib
R = Path(__file__).resolve().parent.parent / "voz/tomas"; V = {x[0]: x[1].replace("*", "") for x in L}
for n in sys.argv[1:]:
    d = json.loads((R / f"{n}.json").read_text()); w, sr = sf.read(R / f"{n}.wav"); a, b = d["words"][0], d["words"][1]
    i, j = int((a[1] + .6 * (a[2] - a[1])) * sr), int((b[1] + .06) * sr); q = 96; e = [float(np.mean(w[k:k + 480] ** 2)) for k in range(i, j, q)]; c = i + q * int(np.argmin(e)) + 200
    z = w[c:].copy(); z[:240] *= np.linspace(0, 1, 240); s = c / sr; d["words"] = [[x[0], round(max(0, x[1] - s), 3), round(x[2] - s, 3)] for x in d["words"][1:]]
    d["oido"] = " ".join(x[0] for x in d["words"]); d["acierto"] = round(difflib.SequenceMatcher(None, norm(V[d["id"]]), norm(d["oido"]), autojunk=False).ratio(), 3); d["dur"] = round(len(z) / sr, 2); m = n.split("_")[0] + "_9" + n.split("_")[1]
    sf.write(R / f"{m}.wav", z, sr); (R / f"{m}.json").write_text(json.dumps(d, ensure_ascii=False)); print(m, d["acierto"], round(s, 2), min(e), d["oido"])
