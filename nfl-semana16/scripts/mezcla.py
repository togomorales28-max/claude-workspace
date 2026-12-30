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
FX |= dict(error=fx_error, jet=fx_jet, ronquido=fx_ronquido, ding2=fx_ding2)
# ---- música por secciones; los huecos son silencios cómicos a propósito ----
sec = [(0, G["ini_g2"], S.trap, .85), (P["error"], G["fin_g2"], S.chusca, .7), (P["titulo"], P["jueves"], S.epica, .95),
  (P["jueves"], P["acabo"], suspenso, .95), (P["acabo"], P["anos"], S.epica, .85), (P["anos"], G["fin_h3"], S.chusca, .7),
  (P["viernes"], G["fin_c1"], S.funk, .75), (P["busca"], P["mCHI"], S.triste, .95), (P["mCHI"], P["nada"], S.trap, .75), (P["nada"], G["nada"], S.triste, .9),
  (P["allen"], P["tarde"], suspenso, 1.0), (P["tarde"], P["mSEA"], S.duelo, .9), (P["mSEA"], P["sabado"], S.trap, .75),
  (P["sabado"], P["venganza"], misterio, .8), (P["venganza"], P["mWSH"], S.duelo, .95), (P["mWSH"], G["fin_w2"], S.funk, .75),
  (P["domingo"], P["mBAL"], S.trap, .8), (P["mBAL"], P["sotano"], S.duelo, .75), (P["sotano"], G["fin_r3"], S.chusca, .8), (P["mNO"], G["fin_a1"], S.funk, .75),
  (P["pizarra"], G["esto"], misterio, .85), (P["jets2"], G["cero"], S.duelo, .85), (P["empate"], G["fin_j3"], S.chusca, .7),
  (P["mLV"], G["fin_l1"], S.triste, .8),
  (P["sf13"], G["fin_k1"], S.epica, .85), (P["siempre"], P["mKC"], suspenso, 1.1), (P["mKC"], P["suscripcion"], S.duelo, .85), (P["suscripcion"], G["fin_k6"], S.chusca, .75),
  (P["mJAX"], P["tranquilos"], S.trap, .75), (P["tranquilos"], P["proximo"], S.cumbia, .7), (P["proximo"], G["bueno"], S.triste, .85),
  (P["lions"], P["rugido"], suspenso, 1.0), (P["rugido"], P["balanza"], S.epica, 1.0), (P["balanza"], P["frente"], S.trap, .75), (P["frente"], G["fin_z5"], S.epica, .95),
  (P["ridiculo"], P["voto"], S.chusca, .75), (P["voto"], DUR, S.trap, .85)]
mus = np.zeros((N, 2))
for a, b, fn, g in sec:
    x = fn(b - a + .3); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * g; n = len(x); e = np.minimum(1, np.arange(n) / (.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (.3 * SR)); x = np.tanh(x * e * 1.2)
    h = filt(x, "high", 1200); h2 = np.concatenate([np.zeros(int(.011 * SR)), h])[:n]; i = int(a * SR); m = min(n, N - i)
    mus[i:i + m, 0] += (x + .28 * h2)[:m]; mus[i:i + m, 1] += (x - .28 * h2)[:m]
# ---- efectos: (nombre, segundo, volumen) ----
gol = lambda k, x="publico": [("sello", G[k], .45), ("conteo", G[k] - .3, .22), ("sello", G[k + "2"], .4), (x, G[k + "2"] + .15, .32)]
choca = lambda p, d=.42: [("whoosh", P[p] + d - .3, .5), ("golpe", P[p] + d, .85)]
ev = [("jet", 0, .75), ("golpe", .75, 1), ("boom", .75, .8), ("publico", .8, .45), ("boom", P["papa"] + .1, .6), ("boing", G["papa"], .5), ("tic", G["error"], 1), *[("error", G["error"] + .12 + i * .143, .3) for i in range(5)],
  ("trueno", P["green"], .45), ("sello", G["bay"], .9), ("trombon", G["bay"] + .15, .55), ("boom", P["titulo"] + .05, 1), ("golpe", P["titulo"] + .22, .9), ("brillo", P["titulo"] + .35, .35), ("golpe", G["dieciseis"], .9), ("corneta", G["dieciseis"] + .1, .4),
  ("campanada", P["jueves"] + .05, .4), ("cadena", G["acabo"], 1), ("boom", G["acabo"], .8), ("publico", G["acabo"] + .1, .6), ("golpe", P["texans"] + .3, .7), *[("tic", P["serie"] + .08 + i * .1, .7) for i in range(6)], ("ding", P["serie"] + .68, .5), *choca("mHOU"), *gol("HOU"),
  ("conteo", P["anos"] + .2, .35), ("conteo", P["anos"] + .8, .35), ("conteo", P["anos"] + 1.4, .3), ("grillos", G["fin_h3"], .35),
  ("hojas", P["viernes"] + .4, .35), ("sello", P["viernes"] + 1.5, .7), ("boing", P["queso"] + .35, .5), ("publico", P["queso"] + .6, .3), *[("tic", P["busca"] + .1 + i * .08, .5) for i in range(9)], *[("bip", P["busca"] + .9 + i * .28, .3) for i in range(3)],
  ("whoosh", P["mCHI"] + .25, .6), *gol("CHI"), ("brillo", P["nada"] + .35, .4), ("scratch", G["nada"], .5), ("grillos", G["fin_c4"] - .1, .55),
  ("rugido", P["allen"] + .1, .5), *[("tic", P["noventa"] + .3 + i * .25, .9) for i in range(8)], ("latido", P["noventa"] + .2, .6), ("whoosh", G["denver"] - .35, .7), ("golpe", max(P["tarde"] + .35, G["denver"]), 1), ("publico", max(P["tarde"] + .35, G["denver"]) + .1, .7), *gol("BUF", "corneta"),
  *gol("SEA"), ("hojas", P["revancha"] + .1, .45), ("sello", P["revancha"] + 1.3, .35), ("brillo", P["sabado"] + .1, .35), ("whoosh", G["p45"] - .3, .6), ("golpe", max(P["p45"] + .25, G["p45"]), 1), ("boing", max(P["p45"] + .25, G["p45"]) + .1, .35),
  ("rugido", P["venganza"] + .1, .8), ("subida", P["mCIN"] - .85, .45), *choca("mCIN"), *gol("CIN"), ("golpe", P["mWSH"] + .5, .9), ("boing", P["mWSH"] + .56, .35), *gol("WSH"), ("ding", P["tutorial"] + .1, .4), ("tic", P["tutorial"] + .78, 1), ("corneta", P["tutorial"] + .9, .4),
  ("whoosh", P["domingo"], .6), ("boom", P["domingo"] + .1, .7), ("publico", P["domingo"] + .1, .6), *gol("TB"), ("boom", P["mTB"] + .1, .5), *choca("mCAR"), *gol("CAR"), *[("bip", P["mBAL"] + .3 + i * .55, .35) for i in range(4)], ("latido", P["mBAL"] + .2, .6), ("latido", P["mBAL"] + 1.1, .6), *gol("BAL"),
  ("golpe", P["mLAC"] + .5, .8), *gol("LAC"), ("subida", P["sotano"] + .1, .3), ("trombon", G["empeorar"] + .3, .4), ("ding2", G["draft"], .5), ("sello", G["draft"], .6), *[("golpe", P["mNO"] + .5 + i * .22, .35) for i in range(6)], *gol("NO"),
  *[("sello", P["pizarra"] + i * .14 + .1, .4) for i in range(5)], ("scratch", G["esto"], .4), ("boom", P["jets2"], .7), ("golpe", P["p34"] + .16, 1), ("boom", P["p34"] + .16, .7), ("golpe", G["cero"], 1), ("trueno", G["cero"] + .1, .3), ("grillos", G["fin_j2"] + .15, .75),
  ("sello", G["cero2"] + .25, .8), ("ding", G["cero2"] + .4, .4), ("bip", P["sillon"] + .2, .2), ("batacazo", G["fin_j3"] + .02, .5),
  ("ronquido", P["mLV"] + .2, .5), *gol("LV", "ronquido"), ("ronquido", G["fin_l1"] + .05, .55), ("grillos", P["creditos"] + .2, .28), ("trombon", G["fin_l2"] - .1, .35),
  ("brillo", P["sf13"] + .2, .45), ("ding", G["trece"], .5), ("publico", G["trece"], .35), ("sello", G["una"], .45), ("scratch", P["quepaso"], .4), ("latido", G["fin_k2"], .8), ("latido", G["fin_k2"] + .55, .9), ("rugido", P["siempre"] + .05, .9), ("boom", P["siempre"] + .05, 1),
  ("golpe", P["mKC"] + .5, .9), *gol("KC"), *[("sello", P["seis"] + .15 + i * .13, .5) for i in range(6)], ("tic", G["auto"], 1), ("ding2", G["auto"] + .12, .5), ("sello", G["auto"] + .35, .9), ("batacazo", G["fin_k6"] + .05, .3),
  *choca("mJAX"), *gol("JAX"), ("agua", P["tranquilos"] + .2, .3), ("brillo", P["tranquilos"] + .4, .35), ("hojas", G["bueno"] + .3, .7), ("hojas", G["bueno"] + .95, .5), ("batacazo", G["fin_d2"] + .1, .45),
  ("latido", P["lions"] + .1, .8), ("latido", P["lions"] + .7, .8), ("subida", P["rugido"] - .85, .5), ("rugido", P["rugido"], 1), ("boom", P["rugido"], 1), ("publico", P["rugido"] + .1, .8), ("rugido", P["mDET"], .4), *gol("DET", "corneta"),
  ("ding", G["record"], .5), ("golpe", P["doce"] + .16, .8), ("golpe", G["tres"] + .1, .7), ("boom", P["frente"] + .1, .9), ("publico", P["frente"] + .1, .7), ("brillo", P["norte"] + .2, .5), ("sello", G["norte"] - .2, .8), ("boom", G["norte"] - .2, .6),
  ("bip", P["chat"] + .3, .4), ("bip", G["pendiente"] - .45, .4), ("ding2", P["chat"] + .72 * (P["ridiculo"] - P["chat"]), .4), ("boing", P["ridiculo"] + .15, .4), ("corneta", G["ridiculo"], .35), ("sello", G["votoA"], .6), ("sello", G["votoB"], .6), ("boom", G["fin_q2"] + .5, .8), ("ding2", G["fin_q2"] + .6, .4), ("publico", G["fin_q2"] + .5, .5)]
ev += [("whoosh", v - .1, .2) for k, v in P.items() if v > 0]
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
