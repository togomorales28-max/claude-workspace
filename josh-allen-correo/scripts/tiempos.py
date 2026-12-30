"""Elige la mejor toma de cada frase, arma la narración y calcula el tiempo de cada palabra, plano y golpe.
  python scripts/tiempos.py [--fijar 2c=1042,5a=42] [--ritmo 1.0]   -> voz/narracion.wav + src/tiempos.json + voz/cortes.json"""
import argparse, json, re, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L, MINI
from voz import norm
R = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser(); p.add_argument("--fijar", default=""); p.add_argument("--ritmo", type=float, default=1.0)
p.add_argument('--mini', action='store_true', help='solo las frases de MINI, con su propia línea de tiempo'); a = p.parse_args(); fijas = dict(x.split("=") for x in a.fijar.split(",") if x)
L = [(*x[:4], MINI[x[0]], 1) for x in L if x[0] in MINI] if a.mini else L
INI = 0.9 if a.mini else 1.25; MAXS = 0.30

def elegir(k):
    ts = [json.loads(f.read_text()) | {"f": f} for f in sorted((R / "voz/tomas").glob(f"{k}_*.json"))]
    if k in fijas: return next(t for t in ts if t["f"].stem == f"{k}_{fijas[k]}")
    # entendible primero; luego parecido y ritmo natural (la toma más ágil)
    mejor = max(t["acierto"] for t in ts); return max((t for t in ts if t["acierto"] >= mejor - .03), key=lambda t: t["parecido"] - .03 * t["dur"] / min(q["dur"] for q in ts))

def preparar(t):
    """recorta extremos y silencios largos; devuelve audio y función de tiempo viejo->nuevo"""
    w, sr = sf.read(str(t["f"].with_suffix(".wav"))); w = w if w.ndim == 1 else w[:, 0]
    n = int(.02 * sr); en = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, "same")) > 0.010
    i0 = max(0, int(np.argmax(en)) - int(.03 * sr)); i1 = min(len(w), len(w) - int(np.argmax(en[::-1])) + int(.09 * sr))
    # tras la última palabra, corta en el primer silencio: descarta balbuceos del final
    u = int(t["words"][-1][2] * sr) - int(.1 * sr); q = int(.24 * sr); j = u
    while j < i1 - q and en[j:j + q].any(): j += int(.01 * sr)
    if j < i1 - q: i1 = min(i1, j + int(.09 * sr))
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
for k, ver, _, _, pausa, _ in L:
    t = elegir(k); w, sr, mapa = preparar(t); ps = palabras(ver, t["words"], mapa)
    piezas.append((k, w, sr, ps, pausa)); print(k, t["f"].stem, t["acierto"], t["parecido"], round(len(w) / sr, 2), "|", t["oido"])
habla = sum(len(x[1]) / x[2] for x in piezas); pausas = sum(x[4] for x in piezas) + INI
fac = a.ritmo; print(f"habla {habla:.1f}s, pausas {pausas:.1f}s, ritmo x{fac:.3f}")
SR = 48000; t = INI; pista = []; W = []; lin = {}
pista.append(np.zeros(int(INI * SR)))
tmp = R / "voz/_t.wav"; tm2 = R / "voz/_t2.wav"
for k, w, sr, ps, pausa in piezas:
    sf.write(tmp, w, sr); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"rubberband=tempo={fac}:formant=preserved:pitchq=quality,aresample={SR}" if fac > 1.001 else f"aresample={SR}", tm2], check=True)
    x, _ = sf.read(tm2); x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .13
    for q in ps: W.append(dict(w=q["w"], clave=q["clave"], linea=k, ini=round(t + q["ini"] / fac, 3), fin=round(t + q["fin"] / fac, 3)))
    lin[k] = [round(t, 3), round(t + len(x) / SR, 3)]; pista += [x, np.zeros(int(pausa * SR))]; t += len(x) / SR + pausa
tmp.unlink(); tm2.unlink()
json.dump(dict(dur=round(t, 3), palabras=W, lineas=lin), open(R / "src/tiempos.json", "w"), ensure_ascii=False, indent=0)
sf.write(R / "voz/narracion.wav", np.concatenate(pista), SR)
# corte corto: qué tramos del máster se conservan (en fotogramas; un plano empieza en el primer fotograma >= su segundo)
limpia = lambda x: re.sub(r"[^\wáéíóúüñ]", "", x.lower()); corto = {x[0]: x[5] for x in L}; FPS = 60; N = int(np.ceil(t * FPS))
pl = [q for q in json.load(open(R / "src/planos.json")) if q[1] in lin]; ini = [0 if n == 0 else int(np.ceil((lin[l][0] if q is None else next(w["ini"] for w in W if w["linea"] == l and limpia(w["w"]) == q)) * FPS + d * FPS - 1e-6)) for n, (_, l, q, d) in enumerate(pl)] + [N]
tr = []
for n, (_, l, _, _) in enumerate(pl):
    if not corto[l]: continue
    if tr and tr[-1][1] == ini[n]: tr[-1][1] = ini[n + 1]
    else: tr.append([ini[n], ini[n + 1]])
json.dump(dict(fps=FPS, total=N, tramos=tr, planos={p[0]: ini[n] / FPS for n, p in enumerate(pl)}), open(R / "voz/cortes.json", "w"))
print("completa", round(t, 1), "s · corta", round(sum(b - a for a, b in tr) / FPS, 1), "s ·", len(tr), "tramos")
print("planos:", {p[0]: round((ini[n + 1] - ini[n]) / FPS, 1) for n, p in enumerate(pl)})
