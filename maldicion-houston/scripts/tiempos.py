"""Elige la mejor toma de cada frase, arma la narración y calcula el tiempo de cada palabra, plano y golpe.
  python scripts/tiempos.py [--objetivo 66] [--fijar 2c=1042,5=42]   -> voz/narracion.wav + src/tiempos.json"""
import argparse, json, re, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L
from voz import norm
R = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser(); p.add_argument("--objetivo", type=float, default=66); p.add_argument("--fijar", default=""); p.add_argument("--max", type=float, default=1.14)
a = p.parse_args(); fijas = dict(x.split("=") for x in a.fijar.split(",") if x)
INI = 0.12; MAXS = 0.24

def elegir(k):
    ts = [json.loads(f.read_text()) | {"f": f} for f in sorted((R / "voz/tomas").glob(f"{k}_*.json"))]
    if k in fijas: return next(t for t in ts if t["f"].stem == f"{k}_{fijas[k]}")
    return max(ts, key=lambda t: (round(t["acierto"], 2), t["parecido"]))

def preparar(t):
    """recorta extremos y silencios largos; devuelve audio y función de tiempo viejo->nuevo"""
    w, sr = sf.read(str(t["f"].with_suffix(".wav"))); w = w if w.ndim == 1 else w[:, 0]
    n = int(.02 * sr); en = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, "same")) > 0.010
    i0 = max(0, int(np.argmax(en)) - int(.03 * sr)); i1 = min(len(w), len(w) - int(np.argmax(en[::-1])) + int(.09 * sr))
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
for k, ver, _, _, _, pausa in L:
    t = elegir(k); w, sr, mapa = preparar(t); ps = palabras(ver, t["words"], mapa)
    if k == "2c":  # pausa cómica después de "Cero."
        zona = int(ps[0]["ini"] * sr) + int(.15 * sr), int(ps[1]["ini"] * sr) + int(.12 * sr); n = int(.03 * sr)
        e = np.convolve(w ** 2, np.ones(n) / n, "same"); c = zona[0] + int(np.argmin(e[zona[0]:zona[1]])); ex = int(.42 * sr)
        w = np.concatenate([w[:c], np.zeros(ex), w[c:]]); ps[0]["fin"] = min(ps[0]["fin"], c / sr)
        for q in ps[1:]: q["ini"] = max(q["ini"], c / sr) + .42; q["fin"] += .42
    piezas.append((k, w, sr, ps, pausa)); print(k, t["f"].stem, t["acierto"], t["parecido"], round(len(w) / sr, 2), "|", t["oido"])
habla = sum(len(x[1]) / x[2] for x in piezas); pausas = sum(x[4] for x in piezas) + INI
fac = min(a.max, max(1.0, habla / (a.objetivo - pausas))); print(f"habla {habla:.1f}s, pausas {pausas:.1f}s, ritmo x{fac:.3f}")
SR = 48000; t = INI; pista = []; W = []; lin = {}
pista.append(np.zeros(int(INI * SR)))
tmp = R / "voz/_t.wav"; tm2 = R / "voz/_t2.wav"
for k, w, sr, ps, pausa in piezas:
    sf.write(tmp, w, sr); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"rubberband=tempo={fac}:formant=preserved:pitchq=quality,aresample={SR}" if fac > 1.001 else f"aresample={SR}", tm2], check=True)
    x, _ = sf.read(tm2); x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .13
    for q in ps: W.append(dict(w=q["w"], clave=q["clave"], linea=k, ini=round(t + q["ini"] / fac, 3), fin=round(t + q["fin"] / fac, 3)))
    lin[k] = [round(t, 3), round(t + len(x) / SR, 3)]; pista += [x, np.zeros(int(pausa * SR))]; t += len(x) / SR + pausa
tmp.unlink(); tm2.unlink()
def c(l, pal=None, d=0.0):
    if pal is None: return round(lin[l][0] + d, 3)
    return round(next(q["ini"] for q in W if q["linea"] == l and re.sub(r"[^\wáéíóúñ]", "", q["w"].lower()) == pal) + d, 3)
A = -.1
planos = dict(gancho=0, jamas=c("1a", "jamás", A), titulo=c("1b", None, A), ridiculo=c("1b", "dejar", A), debut=c("2a", None, A), seis=c("2a", "se", A),
  cuantas=c("2b", None, A), cero=c("2c", None, -.05), ninguna=c("2c", "absolutamente", A), accidente=c("2c", "ni", A), casi=c("3a", None, A), marcador=c("3b", None, A),
  gol=c("3b", "pero", A), final=c("3b", "cuando", A), historia=c("3c", None, A), patada=c("3c", "que", A), ruina=c("3c", "te", A), oro=c("4a", None, A),
  recphi=c("4b", None, A), rechou=c("4b", "houston", A), mckee=c("4c", None, A), barkley=c("4c", "sin", A), humo=c("5", None, A), brujeria=c("5", "investigar", A), filadelfia=c("5", "están", A),
  septimo=c("6a", None, A), romper=c("6b", None, A), renta=c("6b", "o", A), tumarcador=c("6c", None, A), sigueme=c("6c", "sígueme", A))
g = dict(nariz=c("1b", "ridículo"), anio=c("2a", "2002"), eagles=c("2a", "eagles"), silencio=lin["2b"][1], tropiezo=c("2c", "accidente"), nada=c("3a", "nada"),
  chut=c("3b", "gol"), yardas=c("3b", "35"), cero_reloj=c("3b", "reloj"), hist=c("3c", "historia"), senor=c("3c", "señor"), golpe=c("3c", "patada", .22), existencia=c("3c", "existencia"), oro=c("4a", "oro"),
  sello=c("4c", "saquon", .1), titular=c("4c", "titular"), bruj=c("5", "brujería"), cadena=c("6b", "maldición"), cobro=c("6b", "renta"), click=c("6c", "sígueme", .35))
json.dump(dict(dur=round(t, 3), palabras=W, lineas=lin, planos=planos, golpes=g), open(R / "src/tiempos.json", "w"), ensure_ascii=False, indent=0)
sf.write(R / "voz/narracion.wav", np.concatenate(pista), SR); print("total", round(t, 2)); ks = list(planos.values()) + [t]
print("planos:", {k: round(ks[i + 1] - v, 2) for i, (k, v) in enumerate(planos.items())})
