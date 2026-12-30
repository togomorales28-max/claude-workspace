"""Voz + banda sonora + diseño sonoro -> public/mezcla.wav (completa) y public/mezcla_corta.wav, a -14 LUFS. Todo sintetizado por código."""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
import banda as M
from banda import Bus, norm, seccion, suave
from sintetizador import SR, T, f, filt
R = Path(__file__).resolve().parent.parent
D = json.loads((R / "src/tiempos.json").read_text()); X = json.loads((R / "voz/cortes.json").read_text()); FPS = X["fps"]
limpia = lambda x: re.sub(r"[^\wáéíóúüñ]", "", x.lower()); az = lambda n: (np.sin(n * 127.1 + 311.7) * 43758.5453) % 1
sr = np.random.default_rng(5); ruido = lambda d: sr.standard_normal(int(d * SR)); est = lambda x, p=0.0: np.stack([x * (1 - p), x * (1 + p)], 1)
def amb(d, lo, hi, vel=0.3, prof=0.5):
    """aire en estéreo con oleaje lento"""
    n = int(d * SR); o = []
    for _ in range(2): k = max(3, int(d * vel) + 2); e = np.interp(np.arange(n), np.linspace(0, n, k), 1 - prof * sr.random(k)); o.append(norm(filt(sr.standard_normal(n), "band", [lo, hi])) * e)
    return np.stack(o, 1)
def borde(x, a=0.6, b=0.6): n = len(x); i = np.arange(n) / SR; return x * (suave(i / a) * suave((n / SR - i) / b))[:, None]

# ───── efectos ─────
def tecla(n):
    g = np.random.default_rng(n); d = 0.16; t = T(d); w = lambda fc, k: norm(filt(g.standard_normal(len(t)), "band", [fc * 0.7, fc * 1.4])) * np.exp(-t * k)
    x = w(2300 + 900 * g.random(), 190) + 0.55 * np.sin(2 * np.pi * (170 + 50 * g.random()) * t) * np.exp(-t * 60); s = int((0.062 + 0.03 * g.random()) * SR); y = 0.4 * w(3300 + 900 * g.random(), 240); x[s:] += y[: len(x) - s]; return est(norm(x) * (0.75 + 0.25 * g.random()), 0.2 * (g.random() * 2 - 1))
def clic(): t = T(0.12); x = norm(filt(ruido(0.12), "band", [1500, 5200])) * np.exp(-t * 260); s = int(0.075 * SR); x[s:] += 0.6 * x[: len(x) - s]; x += 0.5 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 90); return est(norm(x))
def apagado():
    d = 1.0; t = T(d); x = np.sin(2 * np.pi * np.cumsum(5200 * np.exp(-t * 11) + 60) / SR) * np.exp(-t * 7) * 0.35 + np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 7) + 34) / SR) * np.exp(-t * 6) + 0.5 * norm(filt(ruido(d), "band", [700, 3500])) * np.exp(-t * 45); return est(norm(x))
def encendido(): d = 1.1; t = T(d); x = np.sin(2 * np.pi * np.cumsum(50 + 40 * np.exp(-t * 12)) / SR) * np.exp(-t * 5) + 0.5 * norm(filt(ruido(d), "band", [900, 4500])) * np.exp(-t * 50) + 0.10 * np.sin(2 * np.pi * 7800 * t) * suave(t / 0.3) * np.exp(-t * 3); return est(norm(x))
def paso(d=0.7, a=300, b=2600, pan=0.7):
    """soplo de cámara: grave y corto, no el silbido típico"""
    t = T(d); e = np.sin(np.pi * t / d) ** 2.2; x = norm(filt(ruido(d), "band", [a, b])) * e + 0.6 * norm(filt(ruido(d), "band", [90, 380])) * e; p = np.linspace(-pan, pan, len(t)); return np.stack([x * (1 - p), x * (1 + p)], 1) / 2
def foco(n):
    t = T(1.6); x = 0
    for k, a, r in ((61, 1, 6), (143, 0.6, 9), (317, 0.35, 14), (811, 0.22, 22), (1730, 0.12, 30)): x = x + a * np.sin(2 * np.pi * k * (1 + 0.03 * n) * t) * np.exp(-t * r)
    x += 0.7 * norm(filt(ruido(1.6), "band", [400, 3600])) * np.exp(-t * 55) + 0.05 * np.sign(np.sin(2 * np.pi * 120 * t)) * suave(t / 0.1) * np.exp(-t * 2.4); return est(norm(np.tanh(1.5 * x)), (-0.5, 0.4, 0, -0.3, 0.5)[n % 5])
def losa(): t = T(1.5); x = np.tanh(2.4 * np.sin(2 * np.pi * np.cumsum(47 + 75 * np.exp(-t * 26)) / SR) * np.exp(-t * 5)) + 0.45 * norm(filt(ruido(1.5), "band", [180, 2200])) * np.exp(-t * 24) + 0.12 * norm(filt(ruido(1.5), "band", [900, 5200])) * np.exp(-t * 7); return est(norm(x))
def latido():
    d = 0.75; x = np.zeros(int(d * SR)); t = T(0.28); g = np.sin(2 * np.pi * np.cumsum(44 + 34 * np.exp(-t * 30)) / SR) * np.exp(-t * 15)
    x[: len(g)] += g; i = int(0.24 * SR); x[i:i + len(g)] += 0.65 * g; return est(norm(filt(x, "low", 220)))
def balon():
    """giro del balón: silbido suave modulado"""
    d = 1.7; t = T(d); x = norm(filt(ruido(d), "band", [500, 2300])) * (0.55 + 0.45 * np.sin(2 * np.pi * 6.1 * t)) * np.sin(np.pi * t / d) ** 1.4; return est(x)
def recep(): t = T(0.4); x = np.sin(2 * np.pi * np.cumsum(95 + 90 * np.exp(-t * 40)) / SR) * np.exp(-t * 24) + 0.8 * norm(filt(ruido(0.4), "band", [300, 2400])) * np.exp(-t * 42); return est(norm(x))
def trazo(d=0.6): t = T(d); return est(norm(filt(ruido(d), "band", [2600, 6200])) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 13 * t))) * np.sin(np.pi * t / d))
def correo(): t = T(0.5); x = sum(a * np.sin(2 * np.pi * f(m) * np.maximum(0, t - o)) * np.exp(-np.maximum(0, t - o) * 9) * (t > o) for m, a, o in ((79, 1, 0), (86, 0.7, 0.07))); return est(norm(x))
def gente(d, brillo=2300):
    """estadio lleno: varias capas de murmullo con formantes, sin voces reconocibles"""
    x = amb(d, 260, 900, 1.6, 0.35) + 0.6 * amb(d, 900, brillo, 2.4, 0.5) + 0.7 * amb(d, 110, 300, 0.8, 0.3); return x / 2
def pajaros(d):
    x = np.zeros((int(d * SR), 2)); u = 0.3
    while u < d - 0.6:
        n = sr.integers(2, 6); b = 2700 + 1900 * sr.random(); p = sr.uniform(-0.8, 0.8); g = 0.35 + 0.65 * sr.random()
        for i in range(n):
            q = 0.05 + 0.06 * sr.random(); t = T(q); s = np.sin(2 * np.pi * np.cumsum(b * (1 + 0.22 * np.sin(np.pi * t / q) * (1 if i % 2 else -1))) / SR) * np.sin(np.pi * t / q) ** 2 * g; a = int((u + i * 0.115) * SR); s = s[: max(0, len(x) - a)]; x[a:a + len(s)] += est(s, p) * 0.5
        u += 0.7 + 1.6 * sr.random()
    return x


def mezclar(nombre, tramos):
    ini = X["planos"]; orden = list(ini); fin = {k: (ini[orden[i + 1]] if i + 1 < len(orden) else X["total"] / FPS) for i, k in enumerate(orden)}
    acc = 0; piezas = []; voz0, _ = sf.read(R / "voz/narracion.wav"); voz0 = np.pad(voz0, (0, 2 * SR)); v = []
    for a, b in tramos: piezas.append((a / FPS, b / FPS, acc / FPS)); v.append(voz0[int(a * SR / FPS):int(b * SR / FPS)]); acc += b - a
    DUR = acc / FPS; N = int(DUR * SR); voz = np.pad(np.concatenate(v), (0, SR))[:N]
    def mapa(s): return next((o + s - a for a, b, o in piezas if a - 1e-6 <= s < b), None)
    I = {k: mapa(s + 1e-4) for k, s in ini.items()}; I = {k: round(s, 4) for k, s in I.items() if s is not None}; E = {k: round(I[k] + fin[k] - ini[k], 4) for k in I}
    def di(l, p=None, d=0.0): s = D["lineas"][l][0] if p is None else next(q["ini"] for q in D["palabras"] if q["linea"] == l and limpia(q["w"]) == p); s = mapa(s); return None if s is None else s + d
    def sec(ks, prog, bpm, a=0.0, b=0.0, **c):
        k = [x for x in ks.split() if x in I]
        if k: seccion(B, I[k[0]] + a, E[k[-1]] + b, prog.split(), bpm, **c)

    # ───── música ─────
    B = Bus(DUR); p = lambda s, t, g=1.0, sala=0.3: B.pon(s, t, g, sala)
    sec("teclas destinatarios borrador", "Dm Bb F C", 60, a=1.0, solo=(0.5, 0.8), gra=(0.2, 0.7), cu=(0, 0.35), mel=(0, 0.5))
    sec("pista", "Dm Bb", 72, cu=(0.4, 1.0), gra=(0.7, 1), arp=(0.5, 0.9), per=(0.0, 0.35)); sec("titulo", "F", 60, cu=0.95, gra=0.9, mel=1.0, cor=0.6, alto=0.6)
    sec("maizal surcos balon", "F C Dm Bb", 72, arp=(0.8, 0.95), mel=(0.5, 0.8), cu=(0.15, 0.5), gra=(0.2, 0.5)); sec("vacio", "Gm Dm", 60, solo=0.9, cu=(0.35, 0.1), mel=(0.35, 0.1)); sec("reedley", "Dm Bb", 66, solo=0.9, tic=0.6, cu=0.2)
    sec("cuarto", "Dm Bb", 88, ost=(0.12, 0.35), gra=(0.4, 0.6), tic=0.5, pul=(0, 0.2)); sec("tarjetas mapa", "Dm Bb F C", 88, ost=(0.35, 0.65), gra=(0.6, 0.8), arp=(0.3, 0.6), pul=(0.25, 0.6), cu=(0.15, 0.5)); sec("envio", "Bb C", 88, ost=(0.65, 0.9), gra=0.9, pul=(0.6, 0.9), cu=(0.5, 0.9), per=(0.2, 0.55), alto=(0.2, 0.6))
    sec("wyoming nieve espiral improvisa", "F C Dm Bb", 88, ost=(0.5, 0.75), arp=0.5, cu=(0.6, 0.9), gra=0.9, per=(0.45, 0.75), pul=(0.5, 0.75), alto=(0.4, 0.8), mel=0.5); sec("precision", "Gm A", 60, solo=0.8, cu=(0.5, 0.25), gra=(0.6, 0.2))
    sec("luces", "Dm", 66, gra=(0.5, 1), cu=(0.1, 0.7), ost=(0, 0.5)); sec("doce canje", "Dm Bb Gm A", 96, ost=(0.65, 0.95), gra=1, per=(0.65, 0.95), pul=(0.6, 0.9), cu=(0.5, 0.85), alto=(0.0, 0.6)); sec("siete", "Bb F", 96, ost=(0.9, 1), gra=1, per=1, pul=0.9, cu=1, alto=0.9, cor=0.6, mel=0.6)
    if "piensalo" in I: s = I["piensalo"]; p(M.piano(53, 5), s + 0.25, 0.5, 0.8); p(M.piano(69, 4), s + 0.3, 0.42, 0.8); p(M.piano(72, 4), s + 1.15, 0.34, 0.8)
    sec("antes", "F C Dm", 72, arp=(0.55, 0.8), mel=0.5, cu=(0.05, 0.3)); sec("ahora", "Bb C", 80, arp=0.6, cu=(0.5, 0.95), gra=(0.5, 1), per=(0, 0.6), ost=(0.1, 0.6), alto=(0.2, 0.6))
    sec("errores", "Dm Gm", 72, solo=0.8, cu=(0.55, 0.45), gra=0.8, tic=0.4); sec("trabajo", "Bb C", 88, ost=(0.2, 0.7), pul=(0.1, 0.7), cu=(0.4, 0.8), gra=0.7, arp=0.5)
    sec("tunel", "Dm Bb F C", 92, ost=(0.35, 0.7), gra=(0.6, 1), per=(0.25, 0.7), pul=(0.3, 0.7), cu=(0.3, 0.7), cor=0.3); sec("cifras", "Dm Bb F C Gm A", 104, b=-0.25, ost=(0.7, 1), gra=1, per=(0.75, 1.1), pul=(0.7, 1), cu=(0.7, 1.05), alto=(0.4, 1), cor=(0.2, 0.7))
    sec("mvp", "F Bb F", 66, a=0.12, arp=0.9, mel=1.1, cu=(0.95, 0.8), gra=1, alto=(1, 0.7), cor=0.9, per=(0.7, 0.2)); sec("amenaza ciudad", "Dm Bb F C", 88, ost=(0.55, 0.75), gra=0.9, per=(0.5, 0.8), pul=0.6, cu=(0.65, 0.95), alto=(0.4, 0.85), arp=0.5, cor=(0.2, 0.7))
    sec("regreso", "Dm Bb", 60, solo=(0.8, 0.7), cu=(0.0, 0.3)); sec("bandeja", "F C Dm Bb", 66, arp=(0.45, 0.6), mel=(0.6, 0.8), cu=(0.1, 0.45), gra=(0.1, 0.4)); sec("abre", "Gm", 60, solo=0.8, mel=0.5, cu=0.3)
    s = I["visto"]; v0 = di("8d", "visto"); p(M.piano(50, 4), s + 0.2, 0.42, 0.8); p(M.piano(65, 4), s + 0.25, 0.32, 0.8); p(M.piano(62, 4), v0 + 0.55, 0.40, 0.9); p(M.cuerdas(38, 3.0, 1.2, 1.2), s + 0.4, 0.14, 0.5)
    n17 = I["numero"]; q = di("8g"); p(M.sub(), n17 + 0.02, 0.8, 0.2); [p(M.cuerdas(m, 7.0, 0.5, 3.4), n17, 0.20, 0.6) for m in (41, 53, 57, 60, 65)]; [p(M.cuerdas(m, 4.6, 1.2, 2.6, 2600), q, 0.16, 0.6) for m in (72, 77)]; [p(M.coro(m, 5.5), n17 + 0.3, 0.12, 0.7) for m in (65, 69, 72)]
    for i, (m, g) in enumerate(((65, 0.5), (69, 0.45), (72, 0.5), (77, 0.55))): p(M.piano(m, 6), q + i * 0.42, 0.5 * g * 1.3, 0.7)
    p(M.piano(41, 6), n17 + 0.02, 0.5, 0.5); p(M.piano(29, 6), DUR - 1.75, 0.7, 0.7); p(M.piano(41, 5), DUR - 1.75, 0.5, 0.7)
    # crescendos y golpes de estructura
    for k, d, g in (("pista", 1.6, 0.10), ("wyoming", 1.6, 0.13), ("doce", 1.3, 0.14), ("ahora", 1.2, 0.08), ("cifras", 1.6, 0.14)):
        if k in I: p(M.platillo(d, True), I[k] - d, g, 0.4)
    for k, g in (("titulo", 0.5), ("wyoming", 0.55), ("doce", 0.6), ("siete", 0.7), ("cifras", 0.65)):
        if k in I: p(M.sub(), I[k], 0.55 * g, 0.2); p(M.tambor(0), I[k], 0.6 * g, 0.5)
    for k, g in (("siete", 0.11), ("mvp", 0.13), ("wyoming", 0.06)):
        if k in I: p(M.platillo(), I[k] + (0.12 if k == "mvp" else 0), g, 0.5)
    if "silencio" in I: d = 2.4; p(M.subida(d), I["silencio"] - d + 0.0, 0.16, 0.3); s = I["mvp"] + 0.12; p(M.sub(), s, 0.6, 0.3); p(M.tambor(0), s, 0.5, 0.6)
    mus = B.fin()

    # ───── diseño sonoro ─────
    B = Bus(DUR); fx = B.pon
    sec_ = "JOSH ALLEN QB REEDLEY COLLEGE"; [fx(tecla(i), 0.42 + i * 0.128 + 0.05 * az(i + 2), 0.34 if c != " " else 0.42, 0.12) for i, c in enumerate(sec_)]
    if "destinatarios" in I: d = E["destinatarios"] - I["destinatarios"]; n = 34; [fx(tecla(90 + i), I["destinatarios"] + 0.15 + d * 0.8 * (i / n) ** 0.55, 0.13, 0.1) for i in range(n)]
    for ks, g in (("teclas destinatarios borrador", 1), ("cuarto", 0.8), ("antes", 0.8), ("regreso bandeja abre visto", 1)):
        k = [x for x in ks.split() if x in I]
        if not k: continue
        a, b = I[k[0]], E[k[-1]]; d = b - a; t = T(d); z = sum(np.sin(2 * np.pi * h * t + h) * u for h, u in ((60, 1), (120, 0.6), (180, 0.25), (240, 0.12))) / 2; fx(borde(est(z) * 0.026 + amb(d, 120, 900) * 0.018, 0.5, 0.12), a, g, 0.02)
    if "regreso" in I: fx(encendido(), I["regreso"] + 0.08, 0.30, 0.2)
    else: fx(encendido(), I.get("bandeja", I.get("abre")) + 0.02, 0.22, 0.2)
    a = di("8d", "dejaste"); fx(correo(), a, 0.07, 0.4); fx(paso(0.9), a + 1.0, 0.12); fx(clic(), E["visto"] - 0.56, 0.5, 0.15); fx(apagado(), E["visto"] - 0.42, 0.5, 0.3)
    for ks, lo, hi, g, av in (("titulo", 140, 900, 0.05, 0), ("maizal surcos balon", 160, 1500, 0.045, 1), ("vacio", 120, 700, 0.075, 0), ("reedley", 150, 1200, 0.035, 0), ("nieve espiral improvisa", 180, 1300, 0.07, 0)):
        k = [x for x in ks.split() if x in I]
        if k: a, b = I[k[0]], E[k[-1]]; fx(borde(amb(b - a + 0.6, lo, hi), 0.7, 0.6), a, g, 0.05); av and fx(borde(pajaros(b - a)), a, 0.05, 0.5)
    if "envio" in I: d = E["envio"] - I["envio"]; [fx(correo(), I["envio"] + 0.1 + d * 0.72 * i / 9 + 0.05 * az(i), 0.045 * (1 - i / 20), 0.6) for i in range(9)]; fx(paso(1.4, 200, 1800), I["envio"] + 0.1, 0.14, 0.4)
    if "mapa" in I: [fx(correo(), I["mapa"] + 0.7 + i * 0.42, 0.035, 0.6) for i in range(5)]
    if "tarjetas" in I: d = E["tarjetas"] - I["tarjetas"]; fx(paso(1.0), I["tarjetas"] + d * 0.34, 0.16, 0.3); fx(losa(), I["tarjetas"] + d * 0.34 + 0.55, 0.15, 0.4)
    if "espiral" in I: d = E["espiral"] - I["espiral"]; fx(balon(), max(0, E["espiral"] - 1.75), 0.26, 0.3); fx(recep(), E["espiral"] - 0.04, 0.30, 0.4)
    if "improvisa" in I: c = di("4c", "improvisar"); fx(trazo(1.4), c - 0.6, 0.05, 0.3); fx(trazo(0.7), c + 0.95, 0.05, 0.3)
    [fx(foco(i), I["luces"] + 0.35 + u * 0.42, 0.42 + 0.05 * u, 0.7) for i, u in enumerate((2, 1, 0, 1, 2)) if "luces" in I]
    fx(losa(), I["doce"] + 0.35, 0.30, 0.4); fx(paso(0.8), I["doce"] - 0.1, 0.16)
    e = di("5c", "tres"); [fx(losa(), e - 0.2 + o, 0.26, 0.4) for o in (0, 0.18)]; fx(paso(1.0), E["canje"] - 0.8, 0.20, 0.3); fx(losa(), I["siete"] + 0.3, 0.42, 0.4); fx(paso(1.1), di("5c", "josh") - 0.3, 0.16, 0.3)
    if "ahora" in I: g = di("5f", "sacrificar"); [fx(losa(), g + i * 0.22 + 0.98, 0.34, 0.5) for i in range(3)]
    if "errores" in I: d = E["errores"] - I["errores"]; fx(borde(amb(d + 0.4, 900, 7500, 2, 0.15), 0.4, 0.5), I["errores"], 0.075, 0.1); fx(paso(1.0), di("6a", "errores"), 0.10); fx(paso(1.0), di("6a", "intercepciones") - 0.35, 0.12)
    if "trabajo" in I: [fx(correo(), I["trabajo"] + 0.15 + u * (E["trabajo"] - I["trabajo"]) * 0.45, 0.03, 0.5) for u in (0, 0.6, 1.15)]
    for ks, g0, g1 in (("luces doce canje siete", 0.015, 0.11), ("ahora", 0.03, 0.05), ("tunel cifras", 0.03, 0.17), ("amenaza ciudad", 0.08, 0.10)):
        k = [x for x in ks.split() if x in I]
        if k: a, b = I[k[0]], E[k[-1]]; x = borde(gente(b - a), 0.8, 0.28); x *= np.linspace(g0, g1, len(x))[:, None]; fx(x, a, 1.0, 0.15)
    c = di("5c", "josh"); x = gente(2.6); t = np.arange(len(x)) / SR; fx(x * (suave(t / 0.5) * np.exp(-t * 0.9) * suave((2.6 - t) / 0.5))[:, None], c, 0.20, 0.3)
    for k, g in (("tunel", 0.3),): [fx(latido(), I[k] + 0.25 + i * 0.85, g, 0.1) for i in range(2)]
    s = I["silencio"]; d = E["silencio"] - s; [fx(latido(), s + 0.3 + i * 0.95, 0.42, 0.15) for i in range(max(1, int((d - 0.35) / 0.95)))]
    x = gente(4.5, 3000); t = np.arange(len(x)) / SR; fx(x * (suave(t / 0.7) * np.exp(-t * 0.55) * suave((4.5 - t) / 1.2))[:, None], I["mvp"] + 0.15, 0.20, 0.5)
    fx(paso(0.9, 200, 1500), n17 - 0.35, 0.16, 0.4); fx(M.sub(), q + 2.0, 0.22, 0.2)
    efe = B.fin()

    # ───── voz: cercana, seca y por delante ─────
    w = filt(voz, "high", 70); w = w + 0.18 * filt(w, "low", 190) + 0.20 * filt(w, "high", 3600); en = np.sqrt(uniform_filter1d(w ** 2, int(0.03 * SR)) + 1e-12); w = w * np.minimum(1, (0.12 / en) ** 0.38)
    SB = Bus(DUR); SB.pon(est(w), 0, 1, 0.045); w = SB.fin()
    act = uniform_filter1d((np.abs(voz) > 0.010).astype(float), int(0.30 * SR)); act = uniform_filter1d(np.clip(act * 1.7, 0, 1), int(0.18 * SR)); fi = suave((N - np.arange(N)) / (0.5 * SR))
    ref = np.sqrt(np.mean(w[act > 0.6] ** 2)); mm = np.sqrt(np.mean(mus ** 2)); mus = mus / mm * ref * 0.62; efe = efe * (ref / 0.13) * 1.0
    fm, fe = 1 - 0.60 * act, 1 - 0.38 * act; mix = w + mus * fm[:, None] + efe * fe[:, None]; mix *= fi[:, None]
    db = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1); h = act > 0.6
    print(nombre, round(DUR, 1), "s | durante la voz: voz", db(w[h]), "música", db((mus * fm[:, None])[h]), "efectos", db((efe * fe[:, None])[h]), "| sin voz: música", db(mus[~h]), "efectos", db(efe[~h]))
    tmp = R / f"voz/_{nombre}.wav"; pico = np.max(np.abs(mix)); sf.write(tmp, mix / pico * 0.9, SR, subtype="FLOAT"); sal = R / f"public/{nombre}.wav"
    o = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(o[o.rindex("{"):]); g = -14 - float(j["input_i"])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"volume={g}dB,aresample=192000,alimiter=limit=0.84:attack=4:release=90:level=false,aresample={SR}", sal], check=True); tmp.unlink()
    o = subprocess.run(["ffmpeg", "-hide_banner", "-i", sal, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; print("  ", re.findall(r"I:\s+(\S+ LUFS)", o)[-1], "LRA", re.findall(r"LRA:\s+(\S+)", o)[-1], "pico", re.findall(r"Peak:\s+(\S+)", o)[-1], "dBTP")


if __name__ == "__main__":
    q = sys.argv[1:] or ["completa", "corta"]
    if "completa" in q: mezclar("mezcla", [[0, X["total"]]])
    if "mini" in q: mezclar("mezcla_mini", [[0, X["total"]]])
    if "corta" in q: mezclar("mezcla_corta", X["tramos"])
