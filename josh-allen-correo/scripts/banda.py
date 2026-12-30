"""Banda sonora original: piano, cuerdas y percusión progresiva. Todo sintetizado por código, sin muestras de terceros."""
from functools import lru_cache
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from sintetizador import SR, T, f, filt

rng = np.random.default_rng(17)
suave = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
norm = lambda x, g=1.0: x / (np.max(np.abs(x)) + 1e-9) * g


@lru_cache(None)
def piano(m, vel=6, d=5.5):
    """piano de fieltro: parciales inarmónicos con doble caída, dos cuerdas por nota y golpe de martillo"""
    t = T(d); f0 = f(m); B = 0.00035 * 2 ** ((m - 60) / 14); v = vel / 10; x = np.zeros((len(t), 2)); g = np.random.default_rng(m)
    for k in range(1, 15):
        fk = f0 * k * np.sqrt(1 + B * k * k)
        if fk > 9000: break
        a = k ** (-1.15 - 1.1 * (1 - v)) * (0.6 if k in (7, 14) else 1) * np.exp(-fk / (1800 + 5200 * v)); r = 0.32 * 2 ** ((m - 60) / 18) + 0.16 * k
        e = 0.72 * np.exp(-t * r * 2.6) + 0.28 * np.exp(-t * r * 0.7)
        for c, dt in ((0, -0.0004), (1, 0.0005)): x[:, c] += a * e * np.sin(2 * np.pi * fk * (1 + dt * (0.5 + 0.5 * g.random())) * t + g.random() * 0.6)
    h = filt(g.standard_normal(len(t)), "band", [180, 1500 + 1500 * v]) * np.exp(-t * 75); x += (0.10 * v * h / (np.max(np.abs(h)) + 1e-9))[:, None]
    x *= (np.minimum(1, t / 0.005) * np.minimum(1, (d - t) / 0.6))[:, None]; pan = np.clip((m - 62) / 60, -0.35, 0.35); x[:, 0] *= 1 - pan; x[:, 1] *= 1 + pan
    return norm(x, 0.35 + 0.65 * v)


@lru_cache(None)
def _sierra(m, d, voces, brillo, semilla):
    """sección de cuerdas: varias voces desafinadas con vibrato propio y ruido de arco"""
    g = np.random.default_rng(semilla * 1000 + m); t = T(d); x = np.zeros((len(t), 2)); f0 = f(m)
    for v in range(voces):
        vib = 0.0035 * np.sin(2 * np.pi * (4.8 + 1.1 * g.random()) * t + 6.28 * g.random()) * suave(t / 0.7) + 0.0014 * np.interp(t, np.linspace(0, d, 6 + int(d * 2)), g.standard_normal(6 + int(d * 2)))
        ph = np.cumsum(f0 * (1 + g.normal(0, 0.0032) + vib)) / SR + g.random(); dt = f0 / SR; q = ph % 1; y = 2 * q - 1
        # polyBLEP: sin aliasing
        a = q < dt; b = q > 1 - dt; y[a] -= 2 * q[a] / dt - (q[a] / dt) ** 2 - 1; y[b] -= ((q[b] - 1) / dt) ** 2 + 2 * (q[b] - 1) / dt + 1
        p = g.uniform(-0.8, 0.8); x[:, 0] += y * (1 - p); x[:, 1] += y * (1 + p)
    x /= voces; fc = min(9000, brillo * (0.8 + f0 / 900)); s = butter(2, fc, "low", fs=SR, output="sos"); hp = butter(1, max(40, f0 * 0.7), "high", fs=SR, output="sos")
    cu = butter(2, [260, 520], "band", fs=SR, output="sos"); x = sosfilt(hp, sosfilt(s, x, axis=0), axis=0); return x + 0.35 * sosfilt(cu, x, axis=0)


def cuerdas(m, d, a=0.6, s=0.7, brillo=1900, voces=9): t = T(d); return _sierra(m, round(d, 3), voces, brillo, 1) * (suave(t / a) * suave((d - t) / s))[:, None]
@lru_cache(None)
def corta(m, d=0.24, brillo=2600): t = T(d); return _sierra(m, d, 6, brillo, 2) * (np.minimum(1, t / 0.012) * np.exp(-t * 11) * np.minimum(1, (d - t) / 0.04))[:, None]
@lru_cache(None)
def grave(m, d, a=0.3): t = T(d); x = np.sin(2 * np.pi * f(m) * t) + 0.35 * np.sin(4 * np.pi * f(m) * t) + 0.1 * np.sin(6 * np.pi * f(m) * t); x = np.tanh(1.3 * x) * suave(t / a) * suave((d - t) / 0.5); return np.stack([x, x], 1)
@lru_cache(None)
def coro(m, d):
    """aire coral muy tenue: cuerdas filtradas con formantes"""
    t = T(d); x = _sierra(m, d, 8, 5000, 3); y = sum(g * sosfilt(butter(2, [c * 0.88, c * 1.12], "band", fs=SR, output="sos"), x, axis=0) for c, g in ((620, 1.0), (1080, 0.6), (2700, 0.22))); return y * 2.2 * (suave(t / 1.1) * suave((d - t) / 1.0))[:, None]


@lru_cache(None)
def tambor(n=0, d=1.7):
    """tambor grande de concierto"""
    g = np.random.default_rng(50 + n); t = T(d); f0 = (54, 66, 80)[n % 3]; ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.75 * np.exp(-t * 34))) / SR
    x = np.sin(ph) * np.exp(-t * 3.4) + 0.4 * np.sin(1.59 * ph + 1) * np.exp(-t * 6) + 0.25 * np.sin(2.14 * ph) * np.exp(-t * 9)
    r = filt(g.standard_normal(len(t)), "band", [120, 1700]) * np.exp(-t * 28); x = np.tanh(1.7 * (x + 0.5 * norm(r))) * np.minimum(1, (d - t) / 0.2); p = (0, -0.18, 0.18)[n % 3]; return np.stack([x * (1 - p), x * (1 + p)], 1)
@lru_cache(None)
def pulso(n=0, d=0.35):
    """parche corto, para el ostinato"""
    g = np.random.default_rng(70 + n); t = T(d); x = np.sin(2 * np.pi * np.cumsum(118 * (1 + 0.5 * np.exp(-t * 60))) / SR) * np.exp(-t * 17) + 0.5 * norm(filt(g.standard_normal(len(t)), "band", [500, 3200]) * np.exp(-t * 60)); p = 0.3 * (-1) ** n; return np.stack([x * (1 - p), x * (1 + p)], 1)
@lru_cache(None)
def platillo(d=3.2, inv=False):
    g = np.random.default_rng(9); t = T(d); x = np.stack([filt(g.standard_normal(len(t)), "high", 3200) for _ in range(2)], 1); x += 0.4 * np.stack([filt(g.standard_normal(len(t)), "band", [900, 3500]) for _ in range(2)], 1)
    e = (t / d) ** 3.2 * np.minimum(1, (d - t) / 0.03) if inv else np.minimum(1, t / 0.004) * np.exp(-t * 1.9) * np.minimum(1, (d - t) / 0.4); return norm(x * e[:, None])
@lru_cache(None)
def sub(d=2.6):
    t = T(d); x = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(36 + 44 * np.exp(-t * 9)) / SR)) * np.exp(-t * 1.7) * np.minimum(1, (d - t) / 0.3); return np.stack([x, x], 1)
@lru_cache(None)
def subida(d):
    g = np.random.default_rng(12); t = T(d); k = t / d; y = np.stack([filt(g.standard_normal(len(t)), "band", [700, 6500]) for _ in range(2)], 1) * (k ** 2.6)[:, None]
    x = sum(np.sin(2 * np.pi * np.cumsum(f(m) * 2 ** (k * 1.0)) / SR) for m in (50, 57)) * k ** 2; return norm((y + 0.3 * x[:, None]) * np.minimum(1, (d - t) / 0.02)[:, None])


class Bus:
    """pista estéreo con envío a la sala"""
    def __init__(self, dur): self.n = int(dur * SR); self.x = np.zeros((self.n + 7 * SR, 2)); self.r = np.zeros_like(self.x)
    def pon(self, s, t, g=1.0, sala=0.3):
        i = int(t * SR)
        if i < 0: s = s[-i:]; i = 0
        if s.ndim == 1: s = np.stack([s, s], 1)
        s = s[: len(self.x) - i]; self.x[i:i + len(s)] += s * g; self.r[i:i + len(s)] += s * g * sala
    def fin(self, seco=1.0):
        d = 3.2; g = np.random.default_rng(4); t = T(d); ir = np.stack([filt(g.standard_normal(len(t)), "low", 5200) * (0.6 * np.exp(-t * 2.1) + np.exp(-t * 5)) for _ in range(2)], 1); ir[: int(0.022 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2, 0))
        w = np.stack([fftconvolve(filt(self.r[:, c], "high", 170), ir[:, c])[: len(self.x)] for c in (0, 1)], 1); return (self.x * seco + w)[: self.n]


# ───── tema (fa mayor / re menor): voicing grave→agudo y melodía por acorde ─────
AC = dict(F=(41, [53, 57, 60, 65]), C=(36, [52, 55, 60, 64]), Dm=(38, [50, 57, 62, 65]), Bb=(34, [53, 58, 62, 65]), Gm=(31, [50, 55, 58, 62]), Am=(33, [52, 57, 60, 64]), A=(33, [52, 57, 61, 64]), D=(38, [50, 57, 62, 66]), CE=(40, [52, 55, 60, 67]))
ME = dict(F=[(0, 72), (1.5, 69), (2, 77)], C=[(0, 76), (1.5, 74), (2, 72)], Dm=[(0, 74), (1, 77), (2, 81)], Bb=[(0, 79), (1.5, 77), (2, 74)], Gm=[(0, 74), (1.5, 70), (2, 79)], Am=[(0, 76), (2, 72)], A=[(0, 76), (2, 73)], CE=[(0, 79), (1.5, 76), (2, 72)], D=[(0, 78), (1.5, 74), (2, 81)])


def seccion(B, a, b, prog, bpm=72, **cap):
    """capas con nivel (inicio, fin): arp, mel, cu (cuerdas), alto, ost (ostinato), per (tambores), pul, gra, cor. Los compases se ajustan para que el corte caiga en el primer tiempo."""
    n = max(1, round((b - a) * bpm / 240)); c = (b - a) / n; q = c / 4
    for k in range(n):
        t = a + k * c; nom = prog[k % len(prog)]; bajo, ac = AC[nom]
        def lv(x, u=0.0):
            v = cap.get(x)
            if v is None: return 0.0
            p, s = v if isinstance(v, tuple) else (v, v); return p + (s - p) * ((k + u) / n)
        if lv("arp"):
            orden = [ac[0], ac[1], ac[2], ac[3], ac[2], ac[1], ac[2], ac[3]]
            for i, m in enumerate(orden): B.pon(piano(m, 4 + (i == 0)), t + i * q / 2 + 0.012 * rng.random(), 0.16 * lv("arp", i / 8), 0.45)
            B.pon(piano(bajo, 5), t, 0.24 * lv("arp"), 0.4)
        if lv("mel"):
            for i, m in ME[nom]: B.pon(piano(m, 6), t + i * q + 0.014 * rng.random(), 0.30 * lv("mel", i / 4), 0.6)
        if lv("solo"): B.pon(piano(bajo + 12, 4), t, 0.26 * lv("solo"), 0.6); B.pon(piano(ac[2], 3), t + 0.02, 0.18 * lv("solo"), 0.6); B.pon(piano(ac[1], 3), t + 0.03, 0.16 * lv("solo"), 0.6)
        d = round(c + 0.45, 3)
        if lv("cu"): [B.pon(cuerdas(m, d), t - 0.05, 0.20 * lv("cu", 0.5), 0.5) for m in ac]; B.pon(cuerdas(bajo + 12, d, brillo=1300), t - 0.05, 0.24 * lv("cu", 0.5), 0.4)
        if lv("alto"): B.pon(cuerdas(ME[nom][0][1], round(2 * q + 0.4, 3), 0.35, 0.5, 2700), t, 0.20 * lv("alto"), 0.6); B.pon(cuerdas(ME[nom][-1][1], round(2 * q + 0.4, 3), 0.35, 0.5, 2700), t + 2 * q, 0.20 * lv("alto", 0.5), 0.6)
        if lv("cor"): [B.pon(coro(m + 12, d), t, 0.14 * lv("cor"), 0.7) for m in ac[1:]]
        if lv("gra"): B.pon(grave(bajo, d), t - 0.03, 0.20 * lv("gra", 0.5), 0.05)
        if lv("ost"):
            for i in range(16): B.pon(corta(ac[(0, 2, 1, 2)[i % 4]] + (12 if i % 8 >= 4 else 0)), t + i * q / 4, 0.34 * lv("ost", i / 16) * (1 if i % 4 == 0 else 0.62), 0.25)
        if lv("pul"):
            for i in range(16): B.pon(pulso(i % 4), t + i * q / 4, 0.20 * lv("pul", i / 16) * (1 if i % 8 in (0, 3, 6) else 0.32), 0.2)
        if lv("per"):
            for j, (i, g, m) in enumerate(((0, 1, 0), (1.5, 0.55, 1), (2, 0.8, 0), (3, 0.6, 1), (3.5, 0.7, 2))): B.pon(tambor(m), t + i * q, 0.44 * g * lv("per", i / 4), 0.35)
        if lv("tic"):
            for i in range(4): B.pon(piano(ac[3] + 12, 3), t + i * q, 0.09 * lv("tic", i / 4), 0.8)
