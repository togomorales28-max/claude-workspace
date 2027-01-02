"""Elige la mejor toma de cada frase, arma la narración y calcula el tiempo de cada palabra, plano y golpe.
  python scripts/tiempos.py [--objetivo 66] [--fijar 2c=1042,5=42]   -> voz/narracion.wav + src/tiempos.json"""
import argparse, difflib, json, re, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L, CORTE
from plan import PLANOS, GOLPES
from voz import norm
R = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser(); p.add_argument("--objetivo", type=float, default=99); p.add_argument("--fijar", default=""); p.add_argument("--casa", default="", help="a2=2.775: la línea arranca a un número entero de fotogramas de ese segundo"); p.add_argument("--max", type=float, default=1.0)
a = p.parse_args(); fijas = dict(x.split("=") for x in a.fijar.split(",") if x)
INI = 0.10

def elegir(k):
    ts = [json.loads(f.read_text()) | {"f": f} for f in sorted((R / "voz/tomas").glob(f"{k}_*.json"))]
    for t in ts: t["acierto"] = round(difflib.SequenceMatcher(None, norm(t["texto"]), norm(t["oido"]), autojunk=False).ratio(), 3)
    if k in fijas: return next(t for t in ts if t["f"].stem == f"{k}_{fijas[k]}")
    # entendible primero; luego parecido y ritmo natural (la toma más ágil)
    mejor = max(t["acierto"] for t in ts); return max((t for t in ts if t["acierto"] >= mejor - .03), key=lambda t: t["parecido"] - .06 * t["dur"] / min(q["dur"] for q in ts))

def preparar(t, MAXS):
    """recorta extremos y silencios largos; devuelve audio y función de tiempo viejo->nuevo"""
    w, sr = sf.read(str(t["f"].with_suffix(".wav"))); w = w if w.ndim == 1 else w[:, 0]
    n = int(.02 * sr); en = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, "same")) > 0.010
    i0 = max(0, int(np.argmax(en)) - int(.06 * sr)); i1 = min(len(w), len(w) - int(np.argmax(en[::-1])) + int(.09 * sr))
    keep = np.zeros(len(w), bool); keep[i0:i1] = True; i = i0
    while i < i1:
        if en[i]: i += 1; continue
        j = i
        while j < i1 and not en[j]: j += 1
        m = int(MAXS * sr)
        if j - i > m and j < i1: keep[i + m // 2: j - m // 2] = False
        i = j
    ac = np.cumsum(keep) / sr
    return w[keep], sr, lambda s: float(ac[min(len(ac) - 1, max(0, int(s * sr)))])

def palabras(ver, ws, mapa):
    """reparte las palabras del guion sobre lo que oyó Whisper, carácter a carácter"""
    cs, oido = [], "".join(norm(x[0]) for x in ws)
    for x in ws:
        n = len(norm(x[0]))
        for q in range(n): cs.append((x[1] + (x[2] - x[1]) * q / n, x[1] + (x[2] - x[1]) * (q + 1) / n))
    toks = ver.split(); largos = [max(1, len(norm(q))) for q in toks]; tot = sum(largos); pos = 0; out = []
    for tok, n in zip(toks, largos):
        i = min(len(cs) - 1, round(pos * len(cs) / tot)); j = min(len(cs) - 1, max(i, round((pos + n) * len(cs) / tot) - 1)); pos += n
        out.append(dict(w=tok.replace("*", ""), clave="*" in tok, ini=mapa(cs[i][0]), fin=mapa(cs[j][1])))
    return out

piezas = []
for k, ver, habla_, _, _, pausa, maxs in L:
    t = elegir(k)
    if k in CORTE:  # quedarse solo con la primera palabra
        x0 = t["words"][0]; x1 = t["words"][1]; z, q = sf.read(str(t["f"].with_suffix(".wav"))); z = z if z.ndim == 1 else z[:, 0]; a_, b_ = int(x0[2] * q), int((x1[1] + .05) * q); e_ = [float(np.mean(z[i:i + 480] ** 2)) for i in range(a_ - 1200, b_, 120)]
        c_ = a_ - 1200 + 120 * int(np.argmin(e_)) + 240; sf.write(str(R / "voz/_c.wav"), z[:c_] * np.minimum(1, (c_ - np.arange(c_)) / (.03 * q)), q); t = t | {"words": [x0], "f": R / "voz/_c.wav"}
    w, sr, mapa = preparar(t, maxs); ps = palabras(ver, t["words"], mapa)
    piezas.append((k, w, sr, ps, pausa)); print(k, t["f"].stem, t["acierto"], t["parecido"], round(len(w) / sr, 2), "|", t["oido"])
habla = sum(len(x[1]) / x[2] for x in piezas); pausas = sum(x[4] for x in piezas) + INI
fac = min(a.max, max(1.0, habla / (a.objetivo - pausas))); print(f"habla {habla:.1f}s, pausas {pausas:.1f}s, ritmo x{fac:.3f}")
SR = 48000; t = INI; pista = []; W = []; lin = {}
pista.append(np.zeros(int(INI * SR)))
tmp = R / "voz/_t.wav"; tm2 = R / "voz/_t2.wav"
casa = dict(x.split("=") for x in a.casa.split(",") if x)
for k, w, sr, ps, pausa in piezas:
    if k in casa: q = (float(casa[k]) - t) * 60 % 1 / 60; pista.append(np.zeros(int(round(q * SR)))); t += q
    sf.write(tmp, w, sr); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"rubberband=tempo={fac}:formant=preserved:pitchq=quality,aresample={SR}" if fac > 1.001 else f"aresample={SR}", tm2], check=True)
    x, _ = sf.read(tm2); x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .13
    for q in ps: W.append(dict(w=q["w"], clave=q["clave"], linea=k, ini=round(t + q["ini"] / fac, 3), fin=round(t + q["fin"] / fac, 3)))
    lin[k] = [round(t, 3), round(t + len(x) / SR, 3)]; pista += [x, np.zeros(int(pausa * SR))]; t += len(x) / SR + pausa
tmp.unlink(); tm2.unlink()
def c(l, pal=None, d=0.0):
    if pal is None: return round(lin[l][0] + d, 3)
    if pal == "$fin": return round(lin[l][1] + d, 3)
    return round(next(q["ini"] for q in W if q["linea"] == l and re.sub(r"[^\wáéíóúñü']", "", q["w"].lower()) == pal) + d, 3)
planos = {x[0]: c(x[1], x[2], (x[3] if len(x) > 3 else 0) - (.1 if x[2] is None else 0 if x[2] == '$fin' else .08)) for x in PLANOS}; planos[PLANOS[0][0]] = 0
g = {k: c(*v) for k, v in GOLPES.items()} | {"fin_" + k: v[1] for k, v in lin.items()} | {"ini_" + k: v[0] for k, v in lin.items()}
json.dump(dict(dur=round(t, 3), palabras=W, lineas=lin, planos=planos, golpes=g), open(R / "src/tiempos.json", "w"), ensure_ascii=False, indent=0)
sf.write(R / "voz/narracion.wav", np.concatenate(pista), SR); print("total", round(t, 2)); ks = list(planos.values()) + [t]
print("planos:", {k: round(ks[i + 1] - v, 2) for i, (k, v) in enumerate(planos.items())})
