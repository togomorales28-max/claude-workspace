"""Música y efectos 100 % originales, sintetizados por código (sin muestras de terceros)."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
rng = np.random.default_rng(15)


def T(d): return np.arange(int(d * SR)) / SR
def f(m): return 440 * 2 ** ((m - 69) / 12)
def filt(x, tipo, fc, orden=2): return sosfilt(butter(orden, fc, tipo, fs=SR, output="sos"), x)
def ruido(d): return rng.standard_normal(int(d * SR))
def env(d, a=0.005, r=0.1, curva=3.0):
    t = T(d); e = np.minimum(1, t / max(a, 1e-4)); return e * np.exp(-curva * t / d) * np.minimum(1, (d - t) / max(min(r, d), 1e-3))
def norm(x, g=1.0): return x / (np.max(np.abs(x)) + 1e-9) * g
def saw(fr, d, det=0.0):
    t = T(d); return 2 * ((fr * (1 + det) * t + rng.random()) % 1) - 1
def seno(fr, d): return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(fr, len(T(d)))) / SR)
def reverb(x, d=1.2, mezcla=0.25, brillo=5000):
    ir = filt(ruido(d) * np.exp(-6 * T(d) / d), "low", brillo); ir /= np.sqrt(np.sum(ir ** 2))
    w = fftconvolve(x, ir)[: len(x) + int(d * SR)]
    return np.pad(x, (0, len(w) - len(x))) * (1 - mezcla) + w * mezcla


# ---------- instrumentos ----------
def bombo(d=0.32, g=1): return g * np.tanh(2.2 * seno(48 + 120 * np.exp(-T(d) * 38), d) * np.exp(-T(d) * 9)) * np.minimum(1, (d - T(d)) / 0.02)
def ocho(m, d): return np.tanh(1.8 * seno(f(m) * (1 + 0.6 * np.exp(-T(d) * 40)), d)) * env(d, 0.003, 0.05, 1.6)
def tarola(d=0.2): return norm(filt(ruido(d), "high", 1500) * np.exp(-T(d) * 22) + 0.7 * seno(190, d) * np.exp(-T(d) * 28))
def palma(d=0.22):
    x = filt(ruido(d), "band", [900, 3800]); e = np.zeros(len(x))
    for o in (0, 0.011, 0.023): i = int(o * SR); e[i:] += np.exp(-T(d)[: len(e) - i] * (90 if o < 0.02 else 20))
    return norm(x * e)
def hat(d=0.06): return norm(filt(ruido(d), "high", 7500) * np.exp(-T(d) * 70))
def guira(d=0.12): return norm(filt(ruido(d), "band", [3500, 9000]) * np.abs(seno(55, d)) * env(d, 0.02, 0.04, 2))
def conga(m, d=0.22): return seno(f(m) * (1 + 0.25 * np.exp(-T(d) * 50)), d) * np.exp(-T(d) * 17) + 0.15 * filt(ruido(d), "high", 2000) * np.exp(-T(d) * 120)
def campana(d=0.13): return norm((np.sign(seno(562, d)) + np.sign(seno(845, d))) * np.exp(-T(d) * 30))
def bajo(m, d): return filt(saw(f(m), d) * 0.6 + seno(f(m), d), "low", 520) * env(d, 0.004, 0.03, 1.2)
def metal(ms, d, fc=2600):
    x = sum(saw(f(m), d, dt) for m in ms for dt in (-0.004, 0, 0.005)); return norm(filt(x, "low", fc) * env(d, 0.018, 0.06, 1.0))
def piano(m, d=1.6):
    t = T(d); return sum(np.sin(2 * np.pi * f(m) * k * t * (1 + 0.0003 * k * k)) * np.exp(-t * (1.6 + 1.3 * k)) / k ** 1.3 for k in range(1, 8)) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.05)
def cuerdas(ms, d, a=0.25):
    x = sum(saw(f(m) * (1 + 0.003 * np.sin(2 * np.pi * 5.2 * T(d))[0]), d, dt) for m in ms for dt in (-0.006, -0.002, 0.003, 0.007))
    t = T(d); return norm(filt(x, "low", 2200) * np.minimum(1, t / a) * np.minimum(1, (d - t) / 0.2))
def acordeon(m, d): return norm(filt(np.sign(seno(f(m), d)) + np.sign(seno(f(m) * 1.007, d)) + 0.5 * saw(f(m + 12), d), "low", 3200) * np.minimum(1, T(d) / 0.015) * np.minimum(1, (d - T(d)) / 0.03))
def taiko(d=0.9): return np.tanh(1.6 * seno(62 + 60 * np.exp(-T(d) * 30), d) * np.exp(-T(d) * 5)) + 0.2 * filt(ruido(d), "low", 900) * np.exp(-T(d) * 30)
def pizz(m, d=0.25): return filt(saw(f(m), d), "low", 1900) * np.exp(-T(d) * 16)


class Pista:
    def __init__(self, dur): self.x = np.zeros(int(dur * SR) + 6 * SR); self.n = int(dur * SR)
    def pon(self, s, t, g=1.0):
        i = int(t * SR)
        if i < 0 or i >= len(self.x): return
        s = s[: len(self.x) - i]; self.x[i:i + len(s)] += s * g
    def fin(self): return self.x[: self.n]


# ---------- música ----------
def _bucle(dur, bpm, fn):
    p = Pista(dur); b = 60 / bpm; compas = 0
    while compas * 4 * b < dur: fn(p, compas * 4 * b, b, compas); compas += 1
    return p.fin()

def intro(dur):
    ac = [[45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62], [40, 52, 56, 59]]
    def c(p, t, b, k):
        for q in (0, 1, 2, 3): p.pon(bombo(), t + q * b, 0.8)
        for q in (1, 3): p.pon(palma(), t + q * b, 0.45)
        for q in range(16): p.pon(tarola(0.07), t + q * b / 4, 0.10 + 0.12 * (q % 4 == 0) + 0.08 * (q % 16 in (3, 6, 10, 14)))
        for q, d in ((0, .4), (.75, .2), (1.5, .4), (2.5, .2), (3, .5)): p.pon(metal(ac[k % 4][1:], d * b * 1.5), t + q * b, 0.30); p.pon(bajo(ac[k % 4][0] - 12, d * b * 1.5), t + q * b, 0.6)
    return reverb(_bucle(dur, 126, c), 0.7, 0.12)[: int(dur * SR)]

def trap(dur):
    r = [38, 38, 34, 36]
    def c(p, t, b, k):
        for q in (0, 1.5, 2.75): p.pon(ocho(r[k % 4] - 2, 0.75 * b), t + q * b, 0.7); p.pon(bombo(), t + q * b, 0.6)
        p.pon(palma(), t + 2 * b, 0.6); p.pon(tarola(), t + 2 * b, 0.35)
        for q in range(8): p.pon(hat(), t + q * b / 2, 0.22)
        for q in range(6): p.pon(hat(0.03), t + 3 * b + q * b / 6, 0.14)
        for q, m in ((0, 74), (.5, 77), (1, 81), (1.75, 80), (2.5, 77), (3.25, 74)): p.pon(reverb(pizz(m + (r[k % 4] - 38)), 0.6, 0.3), t + q * b, 0.30)
    return _bucle(dur, 148 / 2 * 1.2, c)

def duelo(dur):
    ac = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]
    def c(p, t, b, k):
        for q in range(8): p.pon(cuerdas([ac[k % 4][q % 2] + 12], b / 2 * .9, 0.02), t + q * b / 2, 0.22)
        p.pon(cuerdas(ac[k % 4], 4 * b, 0.1), t, 0.28)
        for q in (0, 1.5, 2, 3, 3.5): p.pon(taiko(), t + q * b, 0.55)
        p.pon(tarola(), t + 1 * b, 0.22); p.pon(tarola(), t + 3 * b, 0.22)
    return reverb(_bucle(dur, 112, c), 1.2, 0.2)[: int(dur * SR)]

def triste(dur):
    ac = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]]
    def c(p, t, b, k):
        for q, m in enumerate(ac[k % 4]): p.pon(piano(m), t + q * b, 0.42)
        p.pon(piano(ac[k % 4][0] - 12, 2.5), t, 0.4); p.pon(cuerdas([ac[k % 4][3] + 12 - (k % 2)], 4 * b, 0.4), t, 0.2)
    return reverb(_bucle(dur, 84, c), 1.8, 0.35)[: int(dur * SR)]

def cumbia(dur):
    r = [45, 45, 40, 40, 38, 40, 45, 45]; ms = [[69, 72, 76], [69, 72, 76], [68, 71, 76], [68, 71, 74], [69, 74, 77], [68, 71, 76], [69, 72, 76], [69, 72, 76]]
    mel = [(0, 76), (.5, 76), (1, 74), (1.5, 72), (2.5, 71), (3, 72), (3.5, 74)]
    def c(p, t, b, k):
        j = k % 8
        for q in range(4):
            p.pon(guira(), t + q * b, 0.30); p.pon(guira(0.07), t + (q + .5) * b, 0.20); p.pon(guira(0.07), t + (q + .75) * b, 0.20)
            p.pon(acordeon(ms[j][0] - 0, b * .22), t + (q + .5) * b, 0.12); p.pon(acordeon(ms[j][2] - 12, b * .22), t + (q + .5) * b, 0.12)
            p.pon(campana(), t + q * b, 0.10)
        for q in (0, 2): p.pon(bombo(), t + q * b, 0.55)
        for q, m in ((0, 0), (1, 7), (1.5, 12), (2, 0), (3, 7), (3.5, 12)): p.pon(bajo(r[j] - 12 + m, b * .45), t + q * b, 0.60)
        for q, m in ((.75, 62), (1.5, 57), (1.75, 57), (2.75, 62), (3.5, 57), (3.75, 57)): p.pon(conga(m), t + q * b, 0.35)
        if j % 4 < 2:
            for q, m in mel: p.pon(acordeon(m + (r[j] - 45 if r[j] != 40 else 0), b * .42), t + q * b, 0.15)
    return _bucle(dur, 104, c)

def funk(dur):
    r = [40, 40, 43, 45]
    def c(p, t, b, k):
        for q in (0, .75, 2.5): p.pon(bombo(), t + q * b, 0.75)
        for q in (1, 3): p.pon(tarola(), t + q * b, 0.5)
        for q in range(8): p.pon(hat(0.05), t + q * b / 2, 0.22)
        for q, m in ((0, 0), (.5, 12), (.75, 10), (1.5, 0), (2, 7), (2.5, 10), (3.25, 12), (3.5, 7)): p.pon(bajo(r[k % 4] - 12 + m, b * .3), t + q * b, 0.62)
        for q in (.5, 1.75, 2.5): p.pon(metal([r[k % 4] + 24, r[k % 4] + 28, r[k % 4] + 34], b * .22, 3400), t + q * b, 0.24)
    return _bucle(dur, 110, c)

def chusca(dur):
    n = [60, 67, 64, 67, 62, 67, 65, 63]
    def c(p, t, b, k):
        for q in range(8): p.pon(pizz(n[q] - (k % 2) * 2), t + q * b / 2, 0.55); 
        for q in range(4): p.pon(bajo((48 if q % 2 == 0 else 43) - (k % 2) * 2 - 12, b * .3), t + q * b, 0.4)
        for q in (1, 3): p.pon(hat(), t + q * b, 0.15)
    return reverb(_bucle(dur, 112, c), 0.5, 0.15)[: int(dur * SR)]

def epica(dur):
    ac = [[38, 50, 57, 62, 65], [34, 46, 53, 62, 65], [41, 53, 60, 65, 69], [36, 48, 55, 64, 67]]
    mel = [74, 77, 81, 79]
    def c(p, t, b, k):
        a = ac[k % 4]
        p.pon(cuerdas(a[1:], 4 * b, 0.06), t, 0.34); p.pon(metal([a[3] + 0, a[4]], 3.6 * b, 2000), t, 0.22); p.pon(metal([mel[k % 4]], 2 * b, 2400), t + b, 0.2)
        for q in range(16): p.pon(cuerdas([a[1 + q % 2 * 2] + 12], b / 4 * .9, 0.01), t + q * b / 4, 0.12)
        for q in (0, .75, 1.5, 2, 2.75, 3.25, 3.5): p.pon(taiko(), t + q * b, 0.6 if q in (0, 2) else 0.38)
        p.pon(bajo(a[0], 3.8 * b), t, 0.5)
        if k % 2 == 0: p.pon(filt(ruido(1.6), "high", 4000) * np.exp(-T(1.6) * 3), t, 0.10)
    return reverb(_bucle(dur, 100, c), 1.6, 0.24)[: int(dur * SR)]


MUSICA = dict(intro=intro, trap=trap, duelo=duelo, triste=triste, cumbia=cumbia, funk=funk, chusca=chusca, epica=epica)


# ---------- efectos ----------
def _barrido(d, a, b, q=0.6):
    x = ruido(d); t = T(d); out = np.zeros(len(x)); n = 24; L = len(x) // n + 1
    zi = None
    for i in range(n):
        fc = a * (b / a) ** (i / n); s = butter(2, [fc * (1 - q / 2), min(fc * (1 + q), 20000)], "band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((s.shape[0], 2))
        out[i * L:(i + 1) * L], zi = sosfilt(s, x[i * L:(i + 1) * L], zi=zi)
    return out * np.sin(np.pi * np.minimum(1, t / d)) ** 1.5

def fx_whoosh(): return norm(_barrido(0.36, 500, 5200))
def fx_golpe(): return norm(reverb(bombo(0.5) + 0.5 * filt(ruido(0.5), "low", 1800) * np.exp(-T(0.5) * 25), 0.6, 0.2))
def fx_boom(): return norm(reverb(np.tanh(3 * seno(44 + 50 * np.exp(-T(1.6) * 14), 1.6) * np.exp(-T(1.6) * 2.6)), 1.4, 0.35, 1500))
def fx_ding(): return norm(reverb(sum(seno(fr, 0.8) * np.exp(-T(0.8) * k) for fr, k in ((1568, 6), (2349, 8), (3136, 11))), 0.6, 0.2))
def fx_tic(): return norm(filt(ruido(0.03), "band", [1800, 5000]) * np.exp(-T(0.03) * 160))
def fx_conteo(): return norm(np.concatenate([np.pad(fx_tic(), (0, int(SR * 0.012))) for _ in range(14)]))
def fx_grillos():
    d = 2.6; t = T(d); x = seno(4300, d) + 0.6 * seno(4620, d); g = np.zeros(len(t))
    for c in (0.15, 0.85, 1.55, 2.2):
        for i in range(3): m = np.abs(t - c - i * 0.075) < 0.026; g[m] = np.cos((t[m] - c - i * 0.075) / 0.026 * np.pi / 2)
    return norm(reverb(x * g, 0.5, 0.15, 9000))
def fx_scratch():
    d = 0.55; t = T(d); fr = 700 * np.abs(np.sin(2 * np.pi * 3.1 * t)) * (1 - t / d) + 90
    return norm((np.sin(2 * np.pi * np.cumsum(fr) / SR) * 0.6 + _barrido(d, 2500, 300) * 1.6) * np.minimum(1, (d - t) / 0.05))
def fx_trombon():
    p = Pista(2.0)
    for i, (m, d) in enumerate(((58, .32), (57, .32), (56, .32), (55, .95))):
        t = T(d); fr = f(m) * (1 + (0.02 * np.sin(2 * np.pi * 6 * t) if i == 3 else 0) - (0.04 * t / d if i == 3 else 0)); ph = np.cumsum(fr) / SR
        p.pon(filt(2 * (ph % 1) - 1, "low", 1300) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08), i * 0.34)
    return norm(reverb(p.fin(), 0.5, 0.15))
def fx_batacazo():
    p = Pista(1.3); p.pon(tarola(), 0, .8); p.pon(conga(50, .3), 0.17, 1); p.pon(filt(ruido(0.8), "high", 5000) * np.exp(-T(0.8) * 6), 0.36, .5); p.pon(bombo(), 0.36, .7); return norm(p.fin())
def fx_boing():
    d = 0.6; t = T(d); return norm(seno(180 + 240 * t / d + 60 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4), d) * np.exp(-t * 5))
def fx_agua():
    d = 1.6; x = filt(ruido(d), "low", 1400) * np.exp(-T(d) * 3.2) * np.minimum(1, T(d) / 0.05); p = Pista(d); p.pon(x, 0, 1)
    for i in range(16): q = 0.08 + 0.05 * rng.random(); fr = 300 + 500 * rng.random(); p.pon(seno(fr * (1 + 1.2 * T(q) / q), q) * env(q, .01, .03, 2), 0.25 + 1.2 * rng.random(), 0.35)
    return norm(p.fin())
def fx_latido():
    p = Pista(0.7); p.pon(bombo(0.2), 0, 1); p.pon(bombo(0.2), 0.2, .7); return norm(filt(p.fin(), "low", 300))
def fx_bip(): return norm(seno(990, 0.12) * env(0.12, .004, .02, .5))
def fx_plano(): return norm(seno(990, 0.8) * np.minimum(1, (0.8 - T(0.8)) / 0.03))
def fx_sello(): return norm(bombo(0.25) + 0.8 * filt(ruido(0.25), "band", [300, 2500]) * np.exp(-T(0.25) * 45))
def fx_hojas():
    p = Pista(1.4); t = 0; h = 0.13
    while t < 1.25: p.pon(filt(ruido(0.09), "band", [1500, 8000]) * env(0.09, 0.02, 0.04, 2), t, 0.6 + 0.3 * rng.random()); t += h; h = max(0.035, h * 0.88)
    return norm(p.fin())
def fx_publico():
    d = 1.9; t = T(d); x = filt(ruido(d), "band", [500, 2600]) * (1 + 0.3 * np.sin(2 * np.pi * 3 * t)); return norm(x * np.minimum(1, t / 0.25) * np.exp(-t * 1.1) * np.minimum(1, (d - t) / 0.4))
def fx_hielo():
    p = Pista(0.9)
    for i in range(18): fr = 2200 + 4000 * rng.random(); p.pon(seno(fr, 0.2) * np.exp(-T(0.2) * 35), 0.25 * rng.random() ** 2 + 0.01 * i, 0.4)
    p.pon(filt(ruido(0.15), "high", 3000) * np.exp(-T(0.15) * 40), 0, 1); return norm(reverb(p.fin(), 0.6, 0.25, 9000))
def fx_brillo():
    p = Pista(1.0)
    for i, m in enumerate((84, 88, 91, 96, 100)): p.pon(seno(f(m), 0.5) * np.exp(-T(0.5) * 8), i * 0.055, .5)
    return norm(reverb(p.fin(), 0.8, 0.3, 9000))
def fx_corneta():
    d = 0.75; x = sum(saw(f(m), d) for m in (68, 72, 75)); return norm(np.tanh(filt(x, "low", 4200)) * np.minimum(1, T(d) / 0.01) * np.minimum(1, (d - T(d)) / 0.05))
def fx_alarma():
    d = 0.5; t = T(d); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(np.where((t * 8) % 1 < .5, 660, 520)) / SR)) * np.minimum(1, (d - t) / .03))
def fx_rugido():
    d = 2.0; t = T(d); e = np.minimum(1, t / 0.18) * np.where(t < 0.9, 1, np.exp(-(t - 0.9) * 3.2))
    fr = 62 + 42 * np.sin(np.pi * np.minimum(1, t / 1.3)) ** 1.5 + filt(ruido(d), "low", 40) * 160; ph = np.cumsum(fr) / SR
    fuente = (2 * (ph % 1) - 1) * (0.65 + 0.35 * np.sign(np.sin(2 * np.pi * np.cumsum(24 + 6 * np.sin(5 * t)) / SR))) + 0.6 * ruido(d)
    x = sum(g * filt(fuente, "band", [a, b]) for a, b, g in ((90, 260, 1.6), (380, 720, 1.2), (1000, 1700, .55), (2400, 3400, .2)))
    return norm(reverb(np.tanh(2.2 * norm(x) * e), 1.5, 0.28, 3500))

FX = {k[3:]: v for k, v in list(globals().items()) if k.startswith("fx_")}
