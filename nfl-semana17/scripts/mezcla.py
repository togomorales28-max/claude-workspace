"""Voz + música + efectos -> public/mezcla.wav (-14 LUFS). Todo sintetizado por código: música original, sin muestras de terceros."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
import sintetizador as S
from sintetizador import SR, T, seno, saw, filt, reverb, Pista, norm, env, f, FX, rng
R = Path(__file__).resolve().parent.parent
D = json.loads((R / "src/tiempos.json").read_text()); P, G, DUR = D["planos"], D["golpes"], D["dur"]
voz, _ = sf.read(R / "voz/narracion.wav"); N = int((DUR + .02) * SR); voz = np.pad(voz, (0, max(0, N - len(voz))))[:N]

def misterio(dur):
    """trap oscuro en re menor con campanillas y theremín"""
    r = [38, 38, 34, 33]; ac = [[62, 65, 69], [62, 65, 70], [58, 62, 65], [57, 61, 64]]; mel = [(0, 86), (.75, 81), (1.5, 82), (2.25, 77), (3, 81), (3.5, 80)]
    def c(p, t, b, k):
        p.pon(S.cuerdas([x - 12 for x in ac[k % 4]], 4 * b, .3), t, .20)
        for q in (0, 1.5, 2.75): p.pon(S.ocho(r[k % 4] - 2, .8 * b), t + q * b, .62); p.pon(S.bombo(), t + q * b, .5)
        for q in (1, 3): p.pon(S.palma(), t + q * b, .42)
        for q in range(8): p.pon(S.hat(), t + q * b / 2, .17)
        for q, m in mel: p.pon(reverb(seno(f(m), .5) * np.exp(-T(.5) * 9) + .4 * seno(f(m + 19), .5) * np.exp(-T(.5) * 14), .7, .35), t + q * b, .13)
    return S._bucle(dur, 96, c)
def suspenso(dur):
    """pedal grave, reloj, latido y cuerdas que suben"""
    def c(p, t, b, k):
        d = 4 * b; p.pon(S.cuerdas([38, 45], d, .5), t, .34); p.pon(S.cuerdas([62 + (k % 4), 63 + (k % 4)], d, .8), t, .10)
        for q in range(8): p.pon(S.fx_tic(), t + q * b / 2, .20 if q % 2 else .34)
        for q in (0, 2): p.pon(S.fx_latido(), t + q * b, .5)
        p.pon(S.taiko(), t, .4); p.pon(reverb(S.piano(74 - (k % 2), 1.6), 1.6, .5), t + 2.5 * b, .22)
    return reverb(S._bucle(dur, 92, c), 1.4, .25)[: int(dur * SR)]
def fx_rebobina():
    d = 1.5; t = T(d); fr = 300 + 1500 * np.abs(np.sin(2 * np.pi * 2.3 * t)) * (t / d); return norm((np.sin(2 * np.pi * np.cumsum(fr) / SR) * .5 + filt(S.ruido(d), "band", [1200, 5000]) * (np.sin(2 * np.pi * 24 * t) > 0) * .8) * np.minimum(1, (d - t) / .05))
def fx_trueno():
    d = 2.2; return norm(filt(S.ruido(d), "low", 260) * np.exp(-T(d) * 1.8) * (1 + .6 * np.sin(2 * np.pi * 5 * T(d))))
def fx_obturador(): return norm(np.concatenate([S.fx_tic(), np.zeros(int(.04 * SR)), S.fx_tic(), filt(S.ruido(.12), "high", 4000) * np.exp(-T(.12) * 40) * .4]))
def fx_campanada():
    d = 3.0; return norm(reverb(sum(g * seno(110 * h, d) * np.exp(-T(d) * k) for h, g, k in ((1, 1, 1.2), (2.0, .8, 1.6), (2.4, .7, 2), (3, .5, 2.6), (4.5, .35, 3.5), (5.3, .25, 5))), 2, .35))
def fx_cadena():
    p = Pista(1.0)
    for i in range(22): fr = 1800 + 3800 * rng.random(); p.pon(seno(fr, .12) * np.exp(-T(.12) * 45), .5 * rng.random() ** 1.6, .5)
    p.pon(S.fx_golpe(), 0, .9); return norm(p.fin())
def fx_risa():
    p = Pista(1.4)
    for i in range(6):
        d = .13; fr = (150 - 9 * i) * (1 - .15 * T(d) / d); x = 2 * (np.cumsum(np.broadcast_to(fr, len(T(d)))) / SR % 1) - 1
        p.pon((filt(x, "band", [600, 900]) + .5 * filt(x, "band", [1000, 1400]) + .5 * filt(x, "low", 300)) * env(d, .015, .04, 1), i * .17, 1 - .08 * i)
    return norm(reverb(p.fin(), 1.3, .4))
def fx_subida(d=.9): t = T(d); return norm(filt(S.ruido(d), "high", 1500) * (t / d) ** 3 + .4 * seno(200 + 900 * (t / d) ** 2, d) * (t / d) ** 2)
def fx_impresora():
    d = 1.0; return norm(filt(S.ruido(d), "band", [1500, 6000]) * (np.sin(2 * np.pi * 26 * T(d)) > 0) * np.minimum(1, (d - T(d)) / .05))
FX |= dict(campanada=fx_campanada, cadena=fx_cadena, risa=fx_risa, subida=fx_subida, impresora=fx_impresora, rebobina=fx_rebobina, trueno=fx_trueno, obturador=fx_obturador)

def fx_error():
    p = Pista(.5); p.pon(sum(seno(x, .45) * np.exp(-T(.45) * 7) for x in (392, 523, 659)), 0, .5); p.pon(bombo_(), 0, .5); return norm(p.fin())
def bombo_(): return S.bombo(.2)
def fx_jet():
    d = 1.6; t = T(d); return norm(S._barrido(d, 300, 3800) * np.exp(-((t - .75) / .4) ** 2) + .4 * filt(S.ruido(d), "low", 220) * np.exp(-((t - .8) / .45) ** 2))
def fx_ronquido():
    d = 1.5; t = T(d); return norm(filt(S.ruido(d), "band", [140, 700]) * (np.sin(2 * np.pi * 27 * t) > -.2) * np.sin(np.pi * np.minimum(1, t / d)) ** 2)
def fx_ding2():
    p = Pista(1.0); p.pon(S.fx_ding(), 0, 1); p.pon(S.fx_ding(), .14, .8); return norm(p.fin())
def fx_oso():
    """gruñido grave y áspero"""
    d = 1.9; t = T(d); fr = 62 + 26 * np.sin(np.pi * np.minimum(1, t / d)) + 4 * np.sin(2 * np.pi * 23 * t); x = 2 * (np.cumsum(fr) / SR % 1) - 1
    y = filt(x + .7 * S.ruido(d), "band", [90, 900]) * (1 + .7 * np.sin(2 * np.pi * 31 * t)); return norm(reverb(np.tanh(2.2 * y) * np.sin(np.pi * np.minimum(1, t / d) ** .6), 1.4, .3))
FX |= dict(oso=fx_oso, error=fx_error, jet=fx_jet, ronquido=fx_ronquido, ding2=fx_ding2)
# ---- música por secciones; los huecos son silencios cómicos a propósito ----
import re
def W(l, p):
    """segundo en que la línea l dice la palabra p"""
    for x in D["palabras"]:
        if x["linea"] == l and re.sub(r"[^\wáéíóúñü]", "", x["w"].lower()) == p: return x["ini"]
    raise KeyError(f"{l}: {p}")
F0 = lambda l: G["fin_" + l]
sec = [(0, P["titulo"], S.trap, .85), (P["titulo"], P["medidor"], S.epica, .95), (P["medidor"], F0("a5") + .1, S.chusca, .7),
  (P["pBAL"], P["cuervo"], S.duelo, .8), (P["cuervo"], F0("b3"), misterio, .85), (P["barda"], F0("b4"), S.chusca, .7),
  (P["pWSH"], P["pKC"], S.funk, .75), (P["pKC"], P["logica"], S.trap, .75), (P["logica"], F0("d4"), S.chusca, .7), (P["boleto"], F0("d5"), S.epica, .8),
  (P["pLAR"], P["pNO"], S.trap, .75), (P["pNO"], F0("e3"), S.chusca, .7), (P["pSEA"], P["pantera"], S.duelo, .8), (P["pantera"], F0("e5"), misterio, .95), (P["pIND"], F0("e7") + .05, S.funk, .75),
  (P["ojo"], P["pNYG"], suspenso, .9), (P["pNYG"], P["entrada"], S.epica, .85), (P["entrada"], F0("f3"), S.triste, .95),
  (P["pBUF"], P["n14"], S.trap, .8), (P["n14"], P["solo"], S.epica, .9), (P["solo"], F0("g4") + .05, suspenso, .9), (P["bisonte"], F0("g5"), S.triste, .85),
  (P["pMIN"], P["procesa"], S.duelo, .85), (P["procesa"], F0("h3"), S.chusca, .7), (P["pPIT"], P["seis"], S.trap, .75), (P["seis"], F0("i2"), S.chusca, .75),
  (P["pLV"], F0("j2"), S.triste, .85), (P["pPHI"], P["nfctop"], S.trap, .8), (P["nfctop"], P["cuentas2"], S.epica, .8), (P["cuentas2"], P["velas"], misterio, .85), (P["velas"], P["silencio"], S.cumbia, .75),
  # Lions vs Bears: un segundo sin música, tensión que crece, corte y explosión
  (P["ojos"], F0("l4") + .1, suspenso, 1.05), (P["campeon"], P["dios"], S.epica, 1.1), (P["dios"], F0("l7"), S.chusca, .7), (P["casachi"], F0("l8") + .1, S.epica, .95),
  (P["nervioso"], P["no"] - .05, suspenso, .9), (P["bueno"], F0("m3"), S.triste, .85), (P["confio"], F0("m6") + .5, S.epica, .95),
  (P["pDEN"], P["marca34"], S.duelo, .8), (P["marca34"], P["lista"], S.triste, .9), (P["lista"], F0("n4"), S.chusca, .7),
  (P["pHOU"], P["chat"], S.funk, .75), (P["chat"], F0("o4"), S.triste, .9), (P["vamos"], P["dos"], S.epica, .9),
  (P["dos"], P["importante"], S.trap, .8), (P["importante"], F0("p5") + .1, suspenso, .9), (P["voto"], DUR, S.epica, .85)]
mus = np.zeros((N, 2))
for a, b, fn, g in sec:
    x = fn(b - a + .3); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * g; n = len(x); e = np.minimum(1, np.arange(n) / (.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (.3 * SR)); x = np.tanh(x * e * 1.2)
    h = filt(x, "high", 1200); h2 = np.concatenate([np.zeros(int(.011 * SR)), h])[:n]; i = int(a * SR); m = min(n, N - i)
    mus[i:i + m, 0] += (x + .28 * h2)[:m]; mus[i:i + m, 1] += (x - .28 * h2)[:m]
# ---- efectos: (nombre, segundo, volumen) ----
choca = lambda p, d=.42: [("whoosh", P[p] + d - .3, .5), ("golpe", P[p] + d, .85)]
ev = [("jet", 0, .7), ("golpe", .35, .9), ("publico", .3, .4), ("tic", P["draft"] + .15, .6), ("latido", P["terapia"] + .2, .5), ("latido", W("a2", "estabilidad"), .6), *choca("choca"), ("boom", P["choca"] + .42, .7),
  ("boom", P["titulo"] + .05, 1), ("brillo", P["titulo"] + .35, .35), ("golpe", W("a4", "diecisiete"), .9), ("publico", W("a4", "diecisiete"), .4), ("alarma", W("a5", "puso"), .25),
  *choca("pBAL"), ("ding", P["cin10"] + .4, .4), ("sello", W("b2", "campeones"), .6), ("golpe", W("b3", "arruinarle"), .6), ("bip", P["cuervo"] + .3, .2), ("batacazo", F0("b4") + .03, .45),
  ("whoosh", P["pWSH"] + .2, .5), ("sello", W("c2", "división"), .6), ("latido", W("c3", "vida"), .7), ("latido", W("c3", "vida") + .6, .6), *choca("pKC"), ("rugido", P["kcsf"] + .1, .45), *[("tic", P["lac3"] + .1 + i * .06, .4) for i in range(15)], ("ding2", W("d3", "tres"), .45),
  ("boing", W("d4", "revés"), .55), ("trombon", F0("d4") - .05, .35), ("sello", W("d5", "boleto"), .7), ("impresora", P["boleto"] + .1, .3),
  ("whoosh", P["pLAR"] + .2, .4), ("error", W("e1", "cero"), .6), ("sello", P["regalo"] + .4, .6), ("ronquido", P["pNO"] + .2, .45), *[("boing", P["discuten"] + .4 + i * .4, .22) for i in range(4)], ("whoosh", P["lejos"] + .3, .5), ("trombon", W("e3", "campeonato") - .3, .3),
  *choca("pSEA"), ("ding", P["seadentro"] + .7, .45), ("trueno", P["pantera"] + .1, .4), ("rugido", P["pantera"] + .5, .75), ("latido", P["confiado"] + .2, .7), ("latido", P["confiado"] + .8, .7), ("scratch", F0("e5") - .05, .35),
  ("hojas", W("e7", "enero") - .35, .6), ("grillos", F0("e7") + .05, .6), ("golpe", W("e8", "browns"), .8), ("boom", P["ojo"] + .05, .6),
  ("golpe", P["pNYG"] + .5, .7), ("sello", W("f2", "victoria"), .7), ("publico", W("f2", "victoria"), .3), ("impresora", P["entrada"] + .1, .35), ("publico", W("f3", "celebra"), .35), ("corneta", W("f3", "celebra") + .1, .3), ("boom", P["cine"] + .05, .8), ("campanada", F0("f4"), .3),
  ("golpe", P["pBUF"] + .5, .8), ("golpe", W("g2", "catorce"), .9), ("publico", W("g2", "catorce"), .35), ("subida", max(0, W("g2", "historia") - .9), .4), ("brillo", W("g2", "historia"), .5), ("sello", W("g3", "primer"), .5), ("ronquido", P["descanso"] + .4, .35),
  ("grillos", F0("g4") + .05, .6), ("agua", P["aleta"] + .1, .5), ("boom", F0("g5") - .3, .5),
  *choca("pMIN"), ("ding", W("h1", "ganar"), .45), ("ding", W("h1", "empatar"), .45), ("rugido", P["pequeno"] + .15, .5), ("golpe", W("h2", "treinta"), 1), ("boom", W("h2", "cero"), .8), *[("bip", P["procesa"] + .2 + i * .4, .25) for i in range(4)], ("error", F0("h3") - .02, .5),
  ("whoosh", P["pPIT"] + .2, .5), ("sello", P["pitmesa"] + .4, .35), ("scratch", P["seis"] + .05, .4), ("boing", W("i2", "seis"), .45), ("golpe", F0("i2") - .35, .5),
  ("ronquido", P["pLV"] + .2, .45), ("trombon", F0("j1") - .1, .3), ("brillo", P["medalla"] + .15, .5), ("sello", W("j2", "lealtad"), .5),
  ("golpe", P["pPHI"] + .5, .8), ("rugido", P["otravez"] + .1, .55), ("sello", W("k2", "primer"), .5), ("ding", W("k3", "ganar"), .45), ("ding", W("k3", "detroit"), .45), ("sello", W("k3", "empaten"), .7),
  ("publico", P["porra"] + .1, .4), ("corneta", P["porra"] + .3, .3), ("scratch", P["silencio"] - .12, .6),
  ("latido", P["ojos"] + .15, .9), ("latido", P["ojos"] + .85, .9), ("trueno", P["estadio"] + .05, .4), ("publico", P["estadio"] + .2, .35), ("boom", P["leon"] + .02, .9), ("rugido", P["leon"] + .05, .8), ("boom", P["oso"] + .02, .9), ("oso", P["oso"] + .05, .9),
  ("golpe", W("l4", "doce"), .7), ("golpe", W("l4", "tres"), .7), ("latido", P["tension"] + .02, 1), ("subida", max(0, P["campeon"] - 1.0), .75), ("rugido", P["campeon"], .8), ("boom", P["campeon"], 1), ("golpe", P["campeon"], 1), ("publico", P["campeon"] + .05, .8), ("campanada", P["campeon"], .35), ("cadena", W("l5", "norte"), .4),
  ("batacazo", W("l6", "calculadoras") + .9, .35), ("brillo", P["dios"] + .2, .4), ("publico", P["casachi"] + .1, .45), *[("sello", W("l8", "cuatro") + i * .13, .45) for i in range(4)], ("rugido", P["racha"] + .05, .5),
  *[("latido", P["nervioso"] + .1 + i * .55, .9) for i in range(2)], ("grillos", F0("m2") + .05, .7), ("boing", P["bueno"] + .15, .35), ("alarma", P["muchisimo"] + .1, .35), ("latido", P["muchisimo"] + .1, .9), ("latido", P["muchisimo"] + .45, .9), ("latido", P["muchisimo"] + .8, .9), ("publico", P["confio"] + .2, .4), ("rugido", W("m6", "domingo"), .6), ("boom", F0("m6") + .05, .9),
  *choca("pDEN"), ("sello", W("n2", "afc"), .5), ("hojas", P["bolsa"] + .1, .5), ("trombon", W("n3", "vergüenza"), .35), *[("tic", P["lista"] + .35 + i * .42, .8) for i in range(5)], ("sello", W("n4", "mínimo") - .7, .6), ("sello", W("n4", "jugar"), .7), ("batacazo", F0("n4") + .03, .4),
  ("golpe", P["pHOU"] + .5, .7), *[("bip", P["bateria"] + .4 + i * .9, .3) for i in range(3)], ("bip", P["chat"] + .3, .35), ("sello", P["favor"] + .6, .5), ("sello", W("o4", "terminó"), .9), ("error", W("o4", "terminó") + .1, .4), ("publico", P["vamos"] + .05, .6), ("corneta", P["vamos"] + .1, .45),
  ("hojas", P["dos"] + .3, .5), ("hojas", P["dos"] + .9, .4), ("golpe", W("p2", "tres"), .8), ("boing", P["sorpresa"] + .3, .45), ("whoosh", P["fuera"] + .5, .5), ("trombon", F0("p4") - .3, .3), ("latido", P["importante"] + .1, .9), ("latido", P["importante"] + .75, .9),
  ("golpe", W("p6", "detroit"), .9), ("golpe", W("p6", "chicago"), .9), ("rugido", W("p6", "chicago") + .1, .5), ("ding2", F0("p7"), .4), ("boom", F0("p7") + .05, .7), ("publico", F0("p7"), .45)]
ev += [("whoosh", v - .12, .1) for k, v in P.items() if v > 0 and k not in {"silencio", "ojos", "tension", "campeon", "no", "importante", "oido"}]
fx = Pista(DUR + .02); cache = {}
for n, t, g in ev: cache.setdefault(n, FX[n]()); fx.pon(cache[n], max(0, t), g * .36)
fx = np.pad(fx.fin(), (0, 2))[:N]
# ---- voz delante: la música baja sola ----
env_v = uniform_filter1d((np.abs(voz) > .012).astype(float), int(.22 * SR)); duck = 1 - .62 * np.clip(env_v * 1.6, 0, 1); dfx = 1 - .35 * np.clip(env_v * 1.6, 0, 1)
v = filt(voz, "high", 75); v = v + .22 * filt(v, "high", 3500); a = np.abs(v); lento = uniform_filter1d(a, int(.03 * SR)); v = v * np.minimum(1, (.16 / (lento + 1e-6)) ** .35) if lento.max() > .16 else v
fin = np.minimum(1, (N - np.arange(N)) / (.35 * SR)); mus *= fin[:, None]
mix = v[:, None] * 1.25 + mus * duck[:, None] * 1.0 + (fx * dfx)[:, None]
sf.write(R / "voz/_m.wav", np.tanh(mix * 1.1) / 1.1, SR)
o = subprocess.run(["ffmpeg", "-hide_banner", "-i", R / "voz/_m.wav", "-af", "loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(o[o.rindex("{"):])
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", R / "voz/_m.wav", "-af", f"loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true", "-ar", str(SR), R / "public/mezcla.wav"], check=True); (R / "voz/_m.wav").unlink()
db = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1); hab = env_v > .5
print("RMS durante la voz -> voz", db(v[hab] * 1.25), "| música", db((mus * duck[:, None])[hab]), "| efectos", db((fx * dfx)[hab]))
