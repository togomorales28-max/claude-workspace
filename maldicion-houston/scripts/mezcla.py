"""Voz + música + efectos -> public/mezcla.wav (-14 LUFS). Todo sintetizado por código: música original, sin muestras de terceros."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
import sintetizador as S
from sintetizador import SR, T, seno, saw, filt, reverb, Pista, norm, env, f, FX, rng
R = Path(__file__).resolve().parent.parent
D = json.loads((R / "src/tiempos.json").read_text()); P, G, DUR = D["planos"], D["golpes"], D["dur"]; L = D["lineas"]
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
def brujo(dur):
    def c(p, t, b, k):
        d = 4 * b; m = [69, 70, 68, 69][k % 4]; v = f(m) * 2 ** ((.35 * np.sin(2 * np.pi * 5.5 * T(d)) + .8 * np.sin(np.pi * T(d) / d)) / 12)
        p.pon(reverb(seno(v, d) * np.minimum(1, T(d) / .3) * np.minimum(1, (d - T(d)) / .3), 1.2, .4), t, .15)
        p.pon(S.cuerdas([45, 51, 57], d, .4), t, .25)
        for q, n in enumerate((57, 60, 63, 60, 56, 60, 63, 66)): p.pon(S.pizz(n), t + q * b / 2, .4)
        for q in (0, 2, 2.5): p.pon(S.taiko(), t + q * b, .4)
    return reverb(S._bucle(dur, 100, c), 1.0, .22)[: int(dur * SR)]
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
FX |= dict(campanada=fx_campanada, cadena=fx_cadena, risa=fx_risa, subida=fx_subida, impresora=fx_impresora)

# ---- música por secciones (None = silencio cómico) ----
sil = G["silencio"]; sec = [(0, P["ridiculo"], misterio, .8), (P["ridiculo"], P["debut"], S.chusca, .75), (P["debut"], sil, misterio, .8), (P["cero"], P["casi"], S.funk, .55),
  (P["casi"], P["historia"], S.duelo, .85), (P["historia"], G["golpe"], S.epica, .7), (P["ruina"], P["oro"], S.triste, 1.0), (P["oro"], P["humo"], S.trap, .8),
  (P["humo"], P["septimo"], brujo, 1.0), (P["septimo"], DUR, S.epica, .75)]
mus = np.zeros((N, 2))
for a, b, fn, g in sec:
    x = fn(b - a + .3); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * g; n = len(x); e = np.minimum(1, np.arange(n) / (.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (.3 * SR)); x = np.tanh(x * e * 1.2)
    h = filt(x, "high", 1200); h2 = np.concatenate([np.zeros(int(.011 * SR)), h])[:n]; i = int(a * SR); m = min(n, N - i)
    mus[i:i + m, 0] += (x + .28 * h2)[:m]; mus[i:i + m, 1] += (x - .28 * h2)[:m]
# ---- efectos: (nombre, segundo, volumen) ----
ev = [("campanada", 0, .5), ("sello", P["jamas"] + .2, .8), ("boom", P["titulo"], .6), ("campanada", P["titulo"] + .28, .45), ("boing", G["nariz"] - .02, .8), ("corneta", G["nariz"] + .28, .4), ("batacazo", G["nariz"] + .75, .35),
  ("conteo", P["debut"] + .3, .25), ("conteo", P["debut"] + .75, .25), ("ding", G["anio"], .5), *[("sello", P["seis"] + .12 + i * .27, .45) for i in range(6)], ("grillos", sil + .05, .55), *[("tic", sil + .16 + i * .27, .5) for i in range(3)],
  ("boom", P["cero"] + .16, 1), ("sello", P["cero"] + .16, .7), ("scratch", P["ninguna"], .4), ("bip", P["ninguna"] + .35, .4), ("boing", G["tropiezo"], .55), ("golpe", G["tropiezo"] + .4, .95), ("batacazo", G["tropiezo"] + .45, .4),
  *[("tic", P["casi"] + i * .18, .6) for i in range(4)], ("sello", G["nada"] + .1, .7), *[("bip", P["marcador"] + i * .37, .28) for i in range(5)], ("publico", P["marcador"], .3), ("whoosh", P["gol"] + .15, .5), ("golpe", G["chut"], .9), ("whoosh", G["chut"] + .06, .6), ("ding", G["yardas"], .35),
  ("alarma", P["final"] + .1, .3), ("corneta", G["cero_reloj"] - .12, .6), ("boom", G["cero_reloj"] - .12, .8), ("publico", G["cero_reloj"], .7), *[("latido", P["historia"] + i * .7, .7) for i in range(3)], ("brillo", G["hist"], .5),
  ("ding", G["senor"], .35), ("whoosh", G["golpe"] - .36, .6), ("golpe", G["golpe"], 1), ("boing", G["golpe"] + .04, .5), ("agua", P["ruina"], .3), ("trombon", G["existencia"], .55), ("brillo", P["oro"] + .1, .5), ("brillo", G["oro"], .6),
  ("conteo", P["recphi"] + .15, .25), ("ding", P["recphi"] + .7, .35), ("conteo", P["rechou"] + .15, .25), ("ding", P["rechou"] + .7, .35), ("whoosh", P["mckee"], .7), ("publico", P["mckee"] + .5, .25), ("sello", G["titular"], .5), ("whoosh", P["barkley"], .6), ("sello", G["sello"] + .12, 1), ("golpe", G["sello"] + .12, .6),
  ("campanada", P["humo"], .5), ("rugido", P["humo"] + .1, .18), ("brillo", G["bruj"], .45), ("boom", P["filadelfia"] + .15, .7), ("risa", L["5"][1] - .35, .6), *[("sello", P["septimo"] + .06 + i * .09, .35) for i in range(6)], ("ding", P["septimo"] + .68, .6),
  ("latido", P["romper"] + .3, .6), ("cadena", G["cadena"] + .1, .8), ("impresora", P["renta"] + .15, .3), ("sello", G["cobro"] + .12, .9), ("ding", G["cobro"] + .3, .45), ("golpe", P["tumarcador"] + .05, .5), ("tic", G["click"], 1), ("brillo", G["click"] + .05, .55), ("batacazo", L["6c"][1] + .05, .45)]
ev += [("whoosh", v - .1, .22) for k, v in P.items() if v > 0]; ev += [("subida", P[k] - .85, .2) for k in ("cero", "oro", "sigueme")]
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
