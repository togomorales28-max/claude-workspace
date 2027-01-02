"""Voz + música + ambiente + efectos -> public/mezcla.wav (y public/mezcla_corta.wav con --corta). -14 LUFS.
Todo está sintetizado por código: música original, sin muestras de terceros.
La versión corta quita planos completos (CORTES en plan.py); aquí se recalculan la voz, la música y los efectos sobre esa línea de tiempo."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
import sintetizador as S
from sintetizador import SR, T, seno, filt, reverb, Pista, norm, env, f, FX, rng
from plan import CORTES, MINI
R = Path(__file__).resolve().parent.parent; ES_MINI = "--mini" in sys.argv; CORTA = ES_MINI or "--corta" in sys.argv; SUF = "_mini" if ES_MINI else "_corta" if CORTA else ""
D = json.loads((R / "src/tiempos.json").read_text()); voz, _ = sf.read(R / "voz/narracion.wav")
ORD = list(D["planos"]); fin_de = lambda p: D["planos"][ORD[ORD.index(p) + 1]] if p != ORD[-1] else D["dur"]
Q = [(D["planos"][a], fin_de(b)) for a, b in (MINI if ES_MINI else CORTES)] if CORTA else []
Q = [(np.ceil(a * 60) / 60, np.ceil(b * 60) / 60) for a, b in Q]
def m(t):
    """segundo del video largo -> segundo de esta versión (None si se quitó)"""
    if any(a - 1/60 <= t < b - 1/60 for a, b in Q): return None
    return t - sum(b - a for a, b in Q if t >= b - 1/60)
if CORTA:
    keep = np.ones(len(voz), bool)
    for a, b in Q: keep[int(a * SR):int(b * SR)] = False
    voz = voz[keep]; json.dump([[int(round(a * 60)), int(round(b * 60))] for a, b in Q], open(R / f"voz/cortes{SUF.replace('_corta', '')}.json", "w"))
DUR = D["dur"] - sum(b - a for a, b in Q); P = {k: m(v) for k, v in D["planos"].items()}; G = {k: m(v) for k, v in D["golpes"].items()}
N = int(round(DUR * 60) / 60 * SR); voz = np.pad(voz, (0, max(0, N - len(voz))))[:N]
def W(l, p):
    for x in D["palabras"]:
        if x["linea"] == l and re.sub(r"[^\wáéíóúñü']", "", x["w"].lower()) == p: return m(x["ini"])
    raise KeyError(f"{l}: {p}")
def sig(p):
    """inicio del siguiente plano que sí está en esta versión"""
    for q in ORD[ORD.index(p):]:
        if P[q] is not None: return P[q]
    return DUR

# ---- música propia de este video ----
def misterio(dur):
    """trap oscuro con campanas de fin de año"""
    r = [38, 38, 34, 33]; ac = [[62, 65, 69], [62, 65, 70], [58, 62, 65], [57, 61, 64]]; mel = [(0, 86), (.75, 81), (1.5, 82), (2.25, 77), (3, 81), (3.5, 80)]
    def c(p, t, b, k):
        p.pon(S.cuerdas([x - 12 for x in ac[k % 4]], 4 * b, .3), t, .20)
        for q in (0, 1.5, 2.75): p.pon(S.ocho(r[k % 4] - 2, .8 * b), t + q * b, .62); p.pon(S.bombo(), t + q * b, .5)
        for q in (1, 3): p.pon(S.palma(), t + q * b, .42)
        for q in range(8): p.pon(S.hat(), t + q * b / 2, .17)
        for q, n in mel: p.pon(reverb(seno(f(n), .5) * np.exp(-T(.5) * 9) + .4 * seno(f(n + 19), .5) * np.exp(-T(.5) * 14), .7, .35), t + q * b, .13)
    return S._bucle(dur, 96, c)
def suspenso(dur):
    """pedal grave, reloj, latido y cuerdas que suben medio tono por compás"""
    def c(p, t, b, k):
        d = 4 * b; p.pon(S.cuerdas([38, 45], d, .5), t, .34); p.pon(S.cuerdas([62 + k % 5, 63 + k % 5], d, .8), t, .12)
        for q in range(8): p.pon(S.fx_tic(), t + q * b / 2, .20 if q % 2 else .34)
        for q in (0, 2): p.pon(S.fx_latido(), t + q * b, .5)
        p.pon(S.taiko(), t, .4); p.pon(reverb(S.piano(74 - (k % 2), 1.6), 1.6, .5), t + 2.5 * b, .22)
    return reverb(S._bucle(dur, 100, c), 1.4, .25)[: int(dur * SR)]
# ---- efectos propios ----
def fx_cascos():
    """choque de dos cascos: golpe seco + parciales metálicos inarmónicos"""
    d = 1.8; t = T(d); x = sum(g * seno(fr, d) * np.exp(-t * k) for fr, g, k in ((412, .7, 7), (733, 1, 6), (1187, .9, 7.5), (1741, .7, 9), (2590, .6, 11), (3920, .4, 15), (5480, .3, 20)))
    p = Pista(d); p.pon(S.bombo(.5), 0, 1.3); p.pon(norm(x), 0, .8); p.pon(filt(S.ruido(.12), "high", 1800) * np.exp(-T(.12) * 40), 0, .7); return norm(reverb(p.fin(), 1.5, .3))
def fx_balon():
    """espiral: silbido que gira"""
    d = 1.1; t = T(d); return norm(S._barrido(d, 700, 1900, .4) * (.6 + .4 * np.sin(2 * np.pi * 15 * t)))
def fx_atrapa(): return norm(filt(S.ruido(.16), "band", [250, 2400]) * np.exp(-T(.16) * 38) + .7 * seno(150, .16) * np.exp(-T(.16) * 30))
def fx_subida(): d = 1.0; t = T(d); return norm(filt(S.ruido(d), "high", 1500) * (t / d) ** 3 + .4 * seno(200 + 900 * (t / d) ** 2, d) * (t / d) ** 2)
def fx_respira():
    d = 1.5; t = T(d); return norm(filt(S.ruido(d), "band", [350, 1900]) * (np.exp(-((t - .35) / .2) ** 2) + .8 * np.exp(-((t - 1.05) / .24) ** 2)))
def fx_lapiz():
    d = .16; t = T(d); return norm(filt(S.ruido(d), "band", [2200, 7000]) * np.sin(np.pi * t / d) * (.7 + .3 * np.sin(2 * np.pi * 47 * t)))
def fx_plumon():
    """rechinido del marcador"""
    d = .24; t = T(d); return norm((.5 * seno(1750 + 420 * np.sin(2 * np.pi * 3 * t) + 60 * np.sin(2 * np.pi * 60 * t), d) + .8 * filt(S.ruido(d), "band", [1200, 4200])) * np.sin(np.pi * t / d) ** .6)
def fx_cohete():
    p = Pista(1.9); d = 1.6; x = filt(S.ruido(d), "low", 1500) * np.exp(-T(d) * 4); p.pon(x, 0, 1)
    for i in range(40): p.pon(filt(S.ruido(.02), "high", 3000) * np.exp(-T(.02) * 200), .2 + 1.1 * rng.random() ** 1.3, .35)
    return norm(reverb(p.fin(), 1.5, .4))
def fx_particulas():
    p = Pista(1.3)
    for i in range(70): p.pon(seno(2400 + 5200 * rng.random(), .08) * np.exp(-T(.08) * 60), 1.05 * (i / 70) ** .8, .22 + .2 * rng.random())
    return norm(reverb(p.fin(), .9, .35, 9000))
def fx_apagon(): return norm(np.concatenate([S.fx_golpe()[: int(.3 * SR)] * np.exp(-T(.3) * 6), .25 * filt(S.ruido(.4), "low", 400) * np.exp(-T(.4) * 7)]))
def fx_trueno(): d = 2.2; return norm(filt(S.ruido(d), "low", 260) * np.exp(-T(d) * 1.8) * (1 + .6 * np.sin(2 * np.pi * 5 * T(d))))
def fx_mazo(): return norm(reverb(seno(330, .3) * np.exp(-T(.3) * 30) + seno(820, .3) * np.exp(-T(.3) * 45) + .8 * filt(S.ruido(.3), "low", 2500) * np.exp(-T(.3) * 60), .6, .25))
FX |= {k[3:]: v for k, v in list(globals().items()) if k.startswith("fx_")}

# ---- secciones: (desde, hasta, música, volumen). Los huecos son silencios a propósito ----
F0 = lambda l: G["fin_" + l]
sec = [(0, G["cero"], misterio, .9), (P["casco_cin"], P["casco_bal"], S.trap, .8), (P["casco_bal"], G["impacto"], S.chusca, .7),
  (P["henry"], sig("inconveniente"), S.duelo, .8), (P["inconveniente"], P["chase"], misterio, .7), (P["chase"], P["tarjeta"], S.epica, .95), (P["tarjeta"], G["colectiva"], S.chusca, .7),
  (P["reloj"], P["apagon"], S.duelo, .85), (P["apagon"] + .25, P["bolsillo"], suspenso, 1), (P["bolsillo"], P["serie"], S.epica, .95),
  (P["serie"], F0("h1") if P["avance"] is None else F0("h2"), suspenso, .95), (P["captura1"], G["sack1"], suspenso, 1.05), (P["otra"], F0("i2"), S.chusca, .55), (F0("i2") + .05, G["sack2"], suspenso, 1.15),
  (P["campeones"], P["kilos"], S.epica, 1), (P["kilos"], G["cae2"], S.chusca, .75), (P["escritorio"], sig("cartel"), S.funk, .65), (P["cartel"], G["busca"] - .1, misterio, .8), (G["busca"], F0("m3"), S.chusca, .6), (P["recompensa"], F0("m4"), S.chusca, .6)]
mus = np.zeros((N, 2)); corte = {G["sack2"], G["sack1"], G["cero"], G["impacto"], G["colectiva"], G["cae2"]}
for a, b, fn, g in sec:
    if a is None or b is None or b - a < .2: continue
    seco = b in corte; L = b - a + (.02 if seco else .3); x = fn(L); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * g; n = len(x)
    e = np.minimum(1, np.arange(n) / (.02 * SR)) * np.minimum(1, (n - np.arange(n)) / ((.015 if seco else .3) * SR)); x = np.tanh(x * e * 1.2)
    h = filt(x, "high", 1200); h2 = np.concatenate([np.zeros(int(.011 * SR)), h])[:n]; i = int(a * SR); q = min(n, N - i); mus[i:i + q, 0] += (x + .28 * h2)[:q]; mus[i:i + q, 1] += (x - .28 * h2)[:q]
# ---- ambiente del estadio: dos capas de público con oleaje; se apaga en seco en la segunda captura ----
t = np.arange(N) / SR; amb = np.stack([filt(rng.standard_normal(N), "band", [280, 1500]) * (1 + .25 * np.sin(2 * np.pi * .23 * t + k)) + .5 * filt(rng.standard_normal(N), "low", 240) for k in (0, 2)], 1); amb /= np.sqrt(np.mean(amb ** 2))
niv = [(0, .5), (G["cero"], 1.3), (P["casco_cin"], .7), (G["impacto"], 1.2), (sig("henry"), .8), (P["inconveniente"], .35), (P["chase"], 1), (P["tarjeta"], .5), (P["reloj"], .8), (G["treinta"], 1.4), (P["apagon"] + .9, .25), (P["bolsillo"], .7), (G["td"], 1.6), (P["serie"], .6), (P["problema"], .12), (G["dexter"], .7), (P["captura1"], .7), (G["sack1"], 1.2), (P["otra"], .25), (P["captura2"], .8), (G["sack2"], 0), (sig("campeones"), 1.2), (P["kilos"], .5), (P["enfin"], .06), (DUR - .7, .5)]
niv = [(a, v) for a, v in niv if a is not None]; c = np.zeros(N)
for a, v in niv: c[int(a * SR):] = v
c2 = uniform_filter1d(c, int(.25 * SR)); i = int(G["sack2"] * SR); j = int(sig("campeones") * SR); c2[i:j] = 0; c2[:i] = np.where(t[:i] > G["sack2"] - .2, .8, c2[:i]); amb = amb * (c2 * .010)[:, None]
# ---- efectos: (nombre, segundo, volumen) ----
ev = [("boom", 0.05, .6), ("whoosh", P["uvas"], .5), *[("boing", P["uvas"] + .3 + i * (P["buscando"] - P["uvas"] - .4) / 5, .16) for i in range(5)], *[("atrapa", P["uvas"] + .5 + i * (P["buscando"] - P["uvas"] - .6) / 11, .3) for i in range(12)], ("cohete", .55, .3), ("cohete", 1.3, .3), ("hojas", P["buscando"] + .25, .18), ("hojas", P["buscando"] + 1.3, .15), ("subida", G["cero"] - 1.0, .55), ("boom", G["cero"], .9), ("particulas", G["cero"] + .02, .6), ("cohete", G["cero"] + .1, .5), ("publico", G["cero"] + .1, .6), ("ding", G["cero"] + 1.1, .4),
  ("whoosh", P["casco_cin"], .5), ("golpe", P["casco_cin"] + .35, .5), ("corneta", P["afcnorte"] + .05, .28), ("golpe", P["afcnorte"] + .34, .55), ("brillo", P["afcnorte"] + .6, .35), ("whoosh", P["casco_bal"], .5), ("trueno", P["casco_bal"] + .1, .35), ("latido", P["casco_bal"] + 1, .5), ("publico", P["frente"] + .05, .25),
  ("subida", G["impacto"] - .9, .5), ("cascos", G["impacto"], 1.15), ("boom", G["impacto"], .8), ("publico", G["impacto"] + .1, .5),
  ("golpe", P["henry"] and P["henry"] + 1.3, .6), ("publico", P["henry"] and P["henry"] + 1.2, .4), ("ding", P["ventaja"] and P["ventaja"] + .4, .4), ("scratch", P["inconveniente"] - .12, .5), ("latido", P["inconveniente"] + .5, .7), ("latido", P["inconveniente"] + 1.2, .8), ("golpe", P["chase"] + .24, 1), ("boom", P["chase"] + .24, .8), ("rugido", P["chase"] + .3, .4), ("publico", P["chase"] + .3, .5),
  *[("atrapa", P["doce"] + .15 + i / 12 * 1.1, .42) for i in range(12)], ("balon", P["yardas"] + .05, .45), ("balon", P["yardas"] + .8, .4), ("ding", P["tds"] - .2, .35), *[("golpe", P["tds"] + .3 + i * .32, .8) for i in range(3)], ("publico", P["tds"] + .9, .5),
  ("whoosh", P["tarjeta"] + .05, .3), ("cascos", P["tarjeta"] + .7, .18), ("hojas", P["demanda"] + .05, .4), ("mazo", G["colectiva"], 1), ("sello", G["colectiva"] + .02, .7), ("grillos", F0("d5") + .02, .35),
  *[("tic", P["reloj"] + i * (P["tercertd"] - P["reloj"]) / 8, .8) for i in range(8)], ("balon", P["tercertd"] + .6, .5), ("atrapa", P["tercertd"] + 1.2, .8), ("publico", P["tercertd"] + 1.25, .6), ("golpe", G["treinta"], .8), ("corneta", G["treinta"] + .05, .35), ("publico", G["treinta"] + .1, .7),
  *[("apagon", P["apagon"] + a, .85) for a in (.05, .35, .68, 1.02)], ("latido", P["apagon"] + 1.15, 1), ("golpe", G["interesante"] or P["apagon"] + .7, .7), ("trueno", G["interesante"], .6), ("bip", G["interesante"] and G["interesante"] + .15, .15), ("bip", G["interesante"] and G["interesante"] + .3, .15),
  ("whoosh", P["bolsillo"] + .1, .5), ("balon", P["pase"], .7), ("balon", P["pase"] + .8, .6), ("atrapa", G["td"] + .1, 1), ("boom", G["td"] + .1, .55), ("publico", G["td"] + .15, .65), ("corneta", G["td"] + .4, .4), ("ding", G["treintaysiete"] - .1, .5), ("golpe", G["treintaysiete"] - .1, .6),
  ("whoosh", P["serie"] + .05, .5), ("tic", P["serie"] + .5, .5), ("latido", P["problema"] + .1, 1.1), ("latido", P["problema"] + .8, 1.1), ("respira", P["problema"] + .1, .35), ("golpe", G["dexter"] + .12, 1.2), ("boom", G["dexter"] + .12, 1.1), ("trueno", G["dexter"] + .15, .6), ("rugido", G["dexter"] + .5, .4),
  ("whoosh", G["sack1"] - .3, .9), ("cascos", G["sack1"], 1.3), ("golpe", G["sack1"], 1.1), ("boom", G["sack1"] + .3, .7), ("publico", G["sack1"] + .32, .6), ("grillos", F0("i2") - .05, .3), *[("ding", P["otra"] + .3 + i * .28, .14) for i in range(4)], ("boing", P["otra"] + .2, .35),
  ("respira", P["captura2"] - .15, .5), *[("sello", P["captura2"] + (G["sack2"] - P["captura2"]) * (.16 + i * .17), .5) for i in range(3)], ("cascos", G["sack2"], 1.5), ("golpe", G["sack2"], 1.3),
  ("golpe", P["seacabo"] + .16, 1), ("boom", P["seacabo"] + .16, .8), ("trombon", F0("i4") + .02, .3), ("golpe", P["campeones"] and P["campeones"] + .35, .7), ("golpe", P["campeones"] and P["campeones"] + .57, .8), ("publico", P["campeones"] and P["campeones"] + .1, .8), ("brillo", P["asegurar"] and P["asegurar"] + .5, .5),
  ("golpe", P["kilos"] + .3, 1), ("conteo", P["kilos"] + .5, .5), ("conteo", P["kilos"] + .95, .5), ("ding", P["kilos"] + 1.6, .55), ("cascos", G["cae1"], .9), ("golpe", G["cae1"], 1.1), ("boing", G["cae1"] + .12, .5), ("cascos", G["cae2"], 1), ("golpe", G["cae2"], 1.2), ("boom", G["cae2"], .8), ("batacazo", F0("j2") + .02, .35),
  ("hojas", P["enfin"] + .3, .4), *([("whoosh", P["escritorio"] + .05, .4), ("corneta", W("k2", "campeón"), .25), ("brillo", W("k2", "campeón") + .1, .35)] if P["escritorio"] is not None else []), *[("golpe", P["banderines"] and P["banderines"] + a + .12, .45) for a in (.1, .3, .72)], ("ding", P["banderines"] and P["banderines"] + .95, .4),
  ("hojas", G["pega"] - .3, .5), ("golpe", G["pega"] + .02, .8), *[("mazo", G["pega"] + .2 + i * .13, .4) for i in range(4)], ("boom", G["busca"], .7), ("sello", G["busca"], .7), *[("plumon", x, .6) for x in (G["encimaq"] - .22, G["encimaq"] + .05, P["recompensa"] + .58, P["recompensa"] + .8)],
  ("cohete", G["salto"] - .1, .2), ("cascos", G["salto"] + .34, 1.1), ("boom", G["salto"] + .34, 1), ("golpe", G["salto"] + .34, 1.1), ("rugido", G["salto"] + .4, .35), ("hojas", G["salto"] + .4, .4), ("whoosh", DUR - .62, .8), ("tic", DUR - .1, .5)]
ev += [("whoosh", v - .12, .12) for k, v in P.items() if v and k not in {"cero", "problema", "captura2", "negro", "seacabo", "enfin", "sorpresa", "cuenta"}]
fx = Pista(DUR + .02); cache = {}
for n in range(1, int(G["cero"]) + 1): ev.append(("tic", G["cero"] - n, .8)); ev.append(("bip", G["cero"] - n, .1 if n > 3 else .28))
for n, s, g in ev:
    if s is None: continue
    cache.setdefault(n, FX[n]()); fx.pon(cache[n], max(0, s), g * .36)
fx = np.pad(fx.fin(), (0, SR))[:N]; i, j = int((G["sack2"] + .32) * SR), int(P["seacabo"] * SR); cola = np.linspace(1, 0, int(.1 * SR)); fx[i - len(cola):i] *= cola; fx[i:j] = 0  # negro = silencio total
# ---- la voz manda: música, ambiente y efectos bajan solos ----
ev_ = uniform_filter1d((np.abs(voz) > .012).astype(float), int(.22 * SR)); k = np.clip(ev_ * 1.6, 0, 1); duck, dfx = 1 - .62 * k, 1 - .42 * k
v = filt(voz, "high", 75); v = v + .22 * filt(v, "high", 3500); lento = uniform_filter1d(np.abs(v), int(.03 * SR)); v = v * np.minimum(1, (.16 / (lento + 1e-6)) ** .35)
mus[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR))[:, None]
mix = v[:, None] * 1.25 + mus * duck[:, None] + amb * (1 - .4 * k)[:, None] + (fx * dfx)[:, None]
q = int(.012 * SR); mix[:q] *= np.linspace(0, 1, q)[:, None]; mix[-q:] *= np.linspace(1, 0, q)[:, None]
sal = R / f"public/mezcla{SUF}.wav"; tmp = R / f"voz/_m{SUF}.wav"; sf.write(tmp, np.tanh(mix * 1.1) / 1.1, SR)
o = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; z = json.loads(o[o.rindex("{"):])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={z['input_i']}:measured_TP={z['input_tp']}:measured_LRA={z['input_lra']}:measured_thresh={z['input_thresh']}:offset={z['target_offset']}:linear=true", "-ar", str(SR), sal], check=True); tmp.unlink()
db = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1); hab = ev_ > .5
print(sal.name, round(DUR, 2), "s · durante la voz (dB RMS): voz", db(v[hab] * 1.25), "| música", db((mus * duck[:, None])[hab]), "| efectos", db((fx * dfx)[hab]), "| ambiente", db(amb[hab]))
