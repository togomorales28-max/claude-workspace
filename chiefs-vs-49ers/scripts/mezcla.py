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

# ---- música por secciones (None = silencio cómico) ----
sec = [(0, P["miedo"], S.epica, .7), (P["miedo"], G["finals1"], suspenso, .95), (P["titulo"], P["rebobina"], S.epica, .9), (P["r1971"], P["mandaron"], S.funk, .7), (P["mandaron"], P["camiseta"], S.chusca, .75),
  (P["camiseta"], P["gano24"], S.trap, .7), (P["gano24"], G["fin3c"], S.duelo, .8), (P["valorar"], P["calendario"], S.triste, 1.0), (P["calendario"], P["ninos"], misterio, .75), (P["ninos"], P["contador"], S.chusca, .75), (P["contador"], P["feb2020"], S.duelo, .8),
  (P["feb2020"], P["tienda"], suspenso, 1.0), (P["tienda"], G["silencio"], S.chusca, .7), (P["mahomes"], P["remonta"], suspenso, 1.0), (P["remonta"], P["revancha"], S.duelo, .95), (P["revancha"], P["verdad"], S.triste, .9),
  (P["feb2024"], P["tactica"], suspenso, 1.0), (P["tactica"], P["dos"], S.epica, .9), (P["bloquear"], P["arrow"], S.chusca, .75), (P["arrow"], P["quito"], S.epica, .85), (P["quito"], P["cerca"], S.trap, .75),
  (P["cerca"], P["dolor"], suspenso, 1.1), (P["maldicion"], DUR, S.epica, .9)]
mus = np.zeros((N, 2))
for a, b, fn, g in sec:
    x = fn(b - a + .3); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1 * g; n = len(x); e = np.minimum(1, np.arange(n) / (.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (.3 * SR)); x = np.tanh(x * e * 1.2)
    h = filt(x, "high", 1200); h2 = np.concatenate([np.zeros(int(.011 * SR)), h])[:n]; i = int(a * SR); m = min(n, N - i)
    mus[i:i + m, 0] += (x + .28 * h2)[:m]; mus[i:i + m, 1] += (x - .28 * h2)[:m]
# ---- efectos: (nombre, segundo, volumen) ----
nr = 3.4; dr = (P["final54"] - P["remonta"]) / nr
ev = [("boom", 0.02, .6), ("publico", 0.1, .25), ("ding", G["trece"], .45), ("sello", G["una"], .4), ("brillo", P["mejores"] + .3, .4), ("rugido", P["miedo"] + .25, .5), ("golpe", P["doce"] + .16, .9), ("boom", P["doce"] + .16, .7),
  ("latido", G["finals1"] + .05, .8), ("boing", P["toxica"] + .1, .3), ("hielo", P["toxica"] + .7, .55), ("boom", P["titulo"] + .24, 1), ("golpe", P["titulo"] + .24, .8),
  ("rebobina", P["rebobina"] + .1, .5), ("rebobina", P["rebobina"] + 1.3, .4), ("ding", G["a1971"] + .55, .4), ("conteo", G["n26"] - .4, .3), ("corneta", G["n26"] + .2, .35), *[("sello", P["cuatro"] + .16 + i * .22, .5) for i in range(4)], ("brillo", P["normal"] + .1, .4),
  ("sello", G["leyendas"] + .2, .7), ("golpe", G["leyendas"] + .2, .6), ("whoosh", P["camiseta"] - .35, .7), ("brillo", P["camiseta"] + .3, .45), ("whoosh", P["cambio"] + .6, .7), ("scratch", P["cambio"] + .75, .35), *[("ding", P["trofeos"] + .1 + i * .2, .4) for i in range(4)],
  ("conteo", G["n24"] - .1, .35), ("publico", G["n24"] + .2, .7), ("sello", G["fin3c"], .9), ("batacazo", G["fin3c"] + .06, .4), ("trueno", P["valorar"], .5), ("trombon", G["valorar"] + .1, .5), ("sello", G["valorar"] + .1, .5),
  ("hojas", P["calendario"] + .1, .45), ("sello", G["lee"], .4), ("corneta", P["ultima"] + .2, .4), ("publico", P["ultima"] + .2, .4), ("tic", P["ninos"] + .4, .8), *[("tic", P["ninos"] + .75 + i * .22, .7) for i in range(3)], ("brillo", P["ninos"] + 1.5, .4), ("conteo", P["contador"] + .2, .35), ("conteo", P["contador"] + .7, .35), ("subida", P["contador"] + .2, .35),
  ("boom", P["feb2020"] + .1, .8), ("bip", P["m2010"] + .2, .35), ("bip", P["m2010"] + .7, .35), ("bip", P["m2010"] + 1.2, .35), ("publico", P["m2010"], .3), ("tic", G["tapa"] + .2, 1), ("ding", G["tapa"] + .32, .5), ("scratch", G["silencio"] + .0, .5), ("sello", G["silencio"] + .16, .9),
  ("rugido", P["mahomes"] + .1, .75), ("boom", P["mahomes"], .9), *[x for i in (1, 2, 3) for x in (("golpe", P["remonta"] + i * dr, .8), ("corneta", P["remonta"] + i * dr, .3), ("publico", P["remonta"] + i * dr, .4))], ("boom", P["final54"] + .1, .9), ("publico", P["final54"] + .1, .7),
  ("trueno", P["revancha"], .35), ("brillo", P["revancha"] + .7, .4), ("grillos", P["verdad"] + .25, .6),
  ("hojas", P["feb2024"] + .1, .5), ("sello", P["feb2024"] + 1.4, .4), ("golpe", P["extra"] + .35, .8), ("whoosh", P["extra"] + .4, .6), ("ding", P["extra"] + 1.4, .5), ("publico", P["extra"] + 1.4, .4), *[("tic", P["tactica"] + .15 + i * .135, .7) for i in range(12)], ("subida", G["tdown"] - .9, .45),
  ("boom", G["tdown"], 1), ("publico", G["tdown"], .9), ("corneta", G["tdown"] + .1, .5), ("golpe", P["final58"] + .05, .6), ("sello", P["dos"] + .1, .4), ("sello", P["dos"] + .35, .4), ("obturador", P["responsable"], .9), ("obturador", P["responsable"] + .55, .9),
  ("tic", G["bloq"] - .08, 1), ("sello", G["bloq"] + .1, .9), ("batacazo", G["bloq"] + .2, .35), *[("bip", P["redes"] + .15 + i * .12, .35) for i in range(6)],
  ("boom", P["arrow"] + .05, .9), ("publico", P["arrow"], .8), *[("sello", P["cinco"] + .1 + i * .17, .5) for i in range(5)], ("golpe", P["regresa"] + .05, .6), *[("ding", P["siete"] + .05 + i * .13, .25) for i in range(7)], ("rugido", P["quito"] + .1, .45), ("golpe", P["quito"] + .6, .5), ("grillos", P["decada"] + .1, .3),
  *[("latido", P["cerca"] + i * .62, .8) for i in range(5)], ("subida", P["dolor"] - .85, .4), ("golpe", P["dolor"] + .05, .6), ("sello", G["dolor"] + .1, .8), ("boing", G["cabeza"], .4), ("cadena", G["mal"] + .35, .9), ("boom", G["mal"] + .35, .7), ("impresora", P["renta"] + .1, .35), ("sello", G["renta"] + .1, .9), ("ding", G["renta"] + .25, .4),
  ("whoosh", G["choque"] - .4, .7), ("golpe", G["choque"], 1), ("boom", G["choque"], 1), ("publico", G["choque"], .8)]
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
