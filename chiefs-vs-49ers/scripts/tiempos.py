"""Elige la mejor toma de cada frase, arma la narración y calcula el tiempo de cada palabra, plano y golpe.
  python scripts/tiempos.py [--objetivo 66] [--fijar 2c=1042,5=42]   -> voz/narracion.wav + src/tiempos.json"""
import argparse, json, re, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from lineas import L
from voz import norm
R = Path(__file__).resolve().parent.parent
p = argparse.ArgumentParser(); p.add_argument("--objetivo", type=float, default=99); p.add_argument("--fijar", default=""); p.add_argument("--max", type=float, default=1.2)
a = p.parse_args(); fijas = dict(x.split("=") for x in a.fijar.split(",") if x)
INI = 0.12; MAXS = 0.15

def elegir(k):
    ts = [json.loads(f.read_text()) | {"f": f} for f in sorted((R / "voz/tomas").glob(f"{k}_*.json"))]
    if k in fijas: return next(t for t in ts if t["f"].stem == f"{k}_{fijas[k]}")
    # entendible primero; luego parecido y ritmo natural (la toma más ágil)
    mejor = max(t["acierto"] for t in ts); return max((t for t in ts if t["acierto"] >= mejor - .03), key=lambda t: t["parecido"] - .06 * t["dur"] / min(q["dur"] for q in ts))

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
planos = dict(gancho=0, mejores=c("1a", "mejores", A), miedo=c("1b", None, A), doce=c("1b", "doce", A), toxica=c("1c", None, A), titulo=c("1c", "tóxica", A),
  rebobina=c("2a", None, A), r1971=c("2a", "kansas", A), cuatro=c("2b", None, A), normal=c("2c", None, A), mandaron=c("2c", "mandaron", A),
  camiseta=c("3a", None, A), cambio=c("3a", "intercambiaron", A), trofeos=c("3a", "quarterback", A), pregunta=c("3b", None, A), gano24=c("3c", None, A), valorar=c("3d", None, A),
  calendario=c("4a", None, A), ultima=c("4b", None, A), ninos=c("4c", None, A), contador=c("4c", "nunca", A),
  feb2020=c("5a", None, A), m2010=c("5b", None, A), tienda=c("5c", None, A), mahomes=c("5d", None, -.05), remonta=c("5e", None, A), final54=c("5e", "ganó", A), revancha=c("5f", None, A), verdad=c("5f", "verdad", A),
  feb2024=c("6a", None, A), extra=c("6b", None, A), tactica=c("6c", None, A), td=c("6c", "para", A), final58=c("6c", "campeonato", .1), dos=c("6d", None, -.05), responsable=c("6d", "mismo", -.2), bloquear=c("6e", None, A), redes=c("6e", "todas", A),
  arrow=c("7a", None, A), cinco=c("7a", "derrotas", A), regresa=c("7a", "san", A), quito=c("7c", None, A), decada=c("7c", "la", A),
  cerca=c("8a", None, A), dolor=c("8b", None, A), maldicion=c("8c", None, A), renta=c("8c", "kansas", A), marcador=c("8d", None, A))
g = dict(trece=c("1a", "trece"), una=c("1a", "una"), leyendas=c("2c", "leyendas"), a1971=c("2a", "1971"), n26=c("2a", "26"), n24=c("3c", "24"), lee=c("4a", "5"), tapa=c("5c", "campeones"), silencio=lin["5c"][1], p21=c("5e", "21"), n31=c("5e", "31"),
  conecto=c("6c", "conectó"), tdown=c("6c", "touchdown"), n25=c("6c", "campeonato", .18), musica_fuera=lin["6c"][1], bloq=c("6e", "bloqueado"), finals1=lin["1b"][1], fin3c=lin["3c"][1], cabeza=c("8b", "cabeza"), dolor=c("8b", "dolor"), mal=c("8c", "maldición"), renta=c("8c", "renta"), cuatroSB=c("3a", "cuatro"), valorar=c("3d", "valorar"), choque=c("8d", "marcador", .3))
json.dump(dict(dur=round(t, 3), palabras=W, lineas=lin, planos=planos, golpes=g), open(R / "src/tiempos.json", "w"), ensure_ascii=False, indent=0)
sf.write(R / "voz/narracion.wav", np.concatenate(pista), SR); print("total", round(t, 2)); ks = list(planos.values()) + [t]
print("planos:", {k: round(ks[i + 1] - v, 2) for i, (k, v) in enumerate(planos.items())})
