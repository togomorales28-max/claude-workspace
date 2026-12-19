"""Genera captions.json a partir del guion con tiempos y la duración real de cada frase de voz."""
import json, re, wave, sys
from pathlib import Path
base = Path(__file__).parent
VER = {"ene efe ele": "NFL", "a efe ce": "AFC", "Súper Bowl": "Super Bowl"}
lines = []
for l in (base / "guion_bills.txt").read_text(encoding="utf-8").splitlines():
    m = re.match(r"\s*\[(\d+(?:\.\d+)?)\]\s*(.+)", l)
    if m: lines.append((float(m.group(1)), m.group(2)))
out = []
for n, (t0, txt) in enumerate(lines, 1):
    with wave.open(str(base / "voz" / "bills_frases" / f"{n:02d}.wav")) as w: dur = w.getnframes() / w.getframerate()
    for k, v in VER.items(): txt = txt.replace(k, v)
    words = txt.split(); chunks = []; cur = []
    for w_ in words:
        cur.append(w_)
        if len(cur) >= 4 or re.search(r"[.,?!]$", w_): chunks.append(" ".join(cur)); cur = []
    if cur: chunks.append(" ".join(cur))
    total = sum(len(c) for c in chunks); a = t0
    for c in chunks:
        b = a + dur * len(c) / total
        out.append({"a": round(a, 3), "b": round(b + 0.15, 3), "txt": c}); a = b
(base / "captions.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(out), "subtítulos")
