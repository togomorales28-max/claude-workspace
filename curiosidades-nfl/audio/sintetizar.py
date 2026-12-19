"""Música y efectos 100 % originales, sintetizados aquí mismo (sin muestras de terceros).
Todo lo que suena, salvo la voz, sale de este archivo: se puede monetizar sin licencias.

Uso: python sintetizar.py ../src/timeline.json ../public/audio
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import signal

SR = 48000
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.01, r=0.2, curva=1.0):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr) ** curva
    return e


def lp(x, f, o=2):
    return signal.sosfilt(signal.butter(o, f, "low", fs=SR, output="sos"), x)


def hp(x, f, o=2):
    return signal.sosfilt(signal.butter(o, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, o=2):
    return signal.sosfilt(signal.butter(o, [lo, hi], "band", fs=SR, output="sos"), x)


def ruido(d):
    return rng.standard_normal(int(d * SR))


def rosa(d):
    w = np.fft.rfft(ruido(d))
    f = np.fft.rfftfreq(int(d * SR), 1 / SR)
    w[1:] /= np.sqrt(f[1:])
    x = np.fft.irfft(w, int(d * SR))
    return x / np.abs(x).max()


def saw(f, t):
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR
    return 2 * (ph % 1) - 1


def estereo(x, ancho=0.0):
    if ancho == 0:
        return np.stack([x, x], 1)
    d = int(ancho * SR / 1000)
    return np.stack([x, np.concatenate([np.zeros(d), x[:-d]])], 1)


def reverb(x, d=2.2, mezcla=0.3):
    ir_t = t_(d)
    ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 6.9 / d)[:, None]
    ir[:, 0] = lp(ir[:, 0], 6000)
    ir[:, 1] = lp(ir[:, 1], 6000)
    if x.ndim == 1:
        x = estereo(x)
    w = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    w /= np.abs(w).max() + 1e-9
    return x * (1 - mezcla) + w * mezcla * np.abs(x).max()


def norm(x, pico=0.9):
    return x / (np.abs(x).max() + 1e-9) * pico


def guardar(nombre, x, carpeta):
    import soundfile as sf
    if x.ndim == 1:
        x = estereo(x)
    sf.write(str(carpeta / nombre), np.clip(x, -1, 1).astype(np.float32), SR, subtype="PCM_16")


# ---------------- EFECTOS ----------------

def whoosh(d=0.7, sube=True):
    n = ruido(d)
    t = t_(d)
    fc = np.geomspace(300, 5000, len(t)) if sube else np.geomspace(5000, 300, len(t))
    out = np.zeros_like(n)
    bloques = 64
    for i in range(bloques):
        s = slice(i * len(n) // bloques, (i + 1) * len(n) // bloques)
        c = fc[s].mean()
        out[s] = bp(n, c * 0.6, min(c * 1.6, SR / 2 - 100))[s]
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return norm(reverb(out * e, 1.0, 0.25), 0.7)


def impacto(d=2.5):
    t = t_(d)
    f = 30 + 90 * np.exp(-t * 18)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    golpe = lp(ruido(d), 2500) * np.exp(-t * 30)
    return norm(reverb(sub * 1.0 + golpe * 0.6, 2.5, 0.35), 0.95)


def tic(agudo=False):
    d = 0.12
    t = t_(d)
    f = 1900 if agudo else 1300
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + hp(ruido(d), 3000) * np.exp(-t * 120) * 0.4
    return norm(x, 0.6)


def choque_cascos(d=2.0):
    """Choque de cascos: parciales inarmónicos (plástico duro) + crujido + sub."""
    t = t_(d)
    x = np.zeros_like(t)
    for f, dec, a in [(410, 22, 1), (987, 30, .6), (1630, 38, .45), (2470, 45, .3), (3320, 55, .2)]:
        x += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * dec)
    crack = bp(ruido(d), 800, 7000) * np.exp(-t * 70) * 1.3
    sub = np.sin(2 * np.pi * (45 + 60 * np.exp(-t * 25)) * t) * np.exp(-t * 4)
    return norm(reverb(x + crack + sub * 1.2, 1.8, 0.3), 0.95)


def silbato(d=0.9):
    t = t_(d)
    f = 2950 + 160 * np.sign(np.sin(2 * np.pi * 28 * t))  # trino de la bolita
    f = lp(f, 400)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * hp(ruido(d), 4000)
    return norm(reverb(x * env(len(t), 0.02, 0.15), 1.2, 0.2), 0.45)


def multitud(d, intensidad=1.0):
    x = bp(rosa(d) * 1.0 + ruido(d) * 0.05, 250, 3200)
    t = t_(d)
    mod = 0.75 + 0.25 * lp(rng.standard_normal(len(t)), 2)
    mod = mod / np.abs(mod).max()
    return norm(estereo(x * mod * env(len(t), 0.6, 0.8), 13), 0.5 * intensidad)


def rugido(d=2.8):
    """Rugido sintetizado: pulso glotal grave con jitter + ruido, filtrado por formantes."""
    t = t_(d)
    f0 = 95 + 55 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    f0 = f0 * (1 + 0.06 * lp(rng.standard_normal(len(t)), 30) / 0.1)
    fuente = saw(f0, t) + 0.9 * ruido(d) * (0.5 + 0.5 * np.abs(saw(f0, t)))
    # aspereza: modulación de amplitud rápida irregular
    aspereza = 0.6 + 0.4 * np.abs(lp(rng.standard_normal(len(t)), 60)) / 0.15
    x = fuente * np.clip(aspereza, 0, 1.6)
    voz = (bp(x, 250, 520) * 1.0 + bp(x, 650, 1100) * 0.8 + bp(x, 1500, 2600) * 0.35 + lp(x, 180) * 0.9)
    e = np.minimum(1, t / 0.18) * np.exp(-np.maximum(0, t - 1.1) * 2.6)
    return norm(reverb(voz * e, 2.6, 0.35), 0.95)


def cuerno(d=3.4, f=110):
    """Cuerno de guerra: sierra con armónicos, ataque lento, glissando y vibrato."""
    t = t_(d)
    fr = f * (0.94 + 0.06 * np.minimum(1, t / 0.35)) * (1 + 0.006 * np.sin(2 * np.pi * 5.2 * t))
    x = saw(fr, t) + 0.5 * saw(fr * 1.5, t) * 0.25 + 0.3 * saw(fr * 2.003, t)
    brillo = np.minimum(1, t / 0.5) * 2200 + 400
    out = np.zeros_like(x)
    for i in range(40):
        s = slice(i * len(x) // 40, (i + 1) * len(x) // 40)
        out[s] = lp(x, brillo[s].mean(), 2)[s]
    e = env(len(t), 0.4, 0.9, 1.5)
    return norm(reverb(out * e + 0.03 * ruido(d) * e, 3.0, 0.4), 0.85)


def contador(n=12, d=0.9):
    total = np.zeros(int((d + 0.15) * SR))
    for i in range(n):
        p = int(i * d / n * SR)
        c = tic(i == n - 1)
        total[p:p + len(c)] += c * (0.5 + 0.5 * i / n)
    return norm(total, 0.5)


def riser(d=3.0):
    t = t_(d)
    n = hp(ruido(d), 600) * (t / d) ** 2
    tono = np.sin(2 * np.pi * np.cumsum(np.geomspace(120, 900, len(t))) / SR) * (t / d) ** 3 * 0.4
    return norm(reverb(n + tono, 1.5, 0.3), 0.6)


def golpe_grave(d=1.4):
    t = t_(d)
    x = np.sin(2 * np.pi * (40 + 70 * np.exp(-t * 30)) * t) * np.exp(-t * 3.5)
    return norm(x + 0.25 * lp(ruido(d), 900) * np.exp(-t * 40), 0.9)


def destello(d=1.0):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1760, 4), (2637, 5), (3520, 6), (5274, 8)])
    return norm(reverb(x, 2.0, 0.5), 0.35)


# ---------------- MÚSICA ----------------

def musica(tl):
    """Suspenso progresivo en re menor. Se construye sobre los tiempos reales de cada escena:
    crece de la escena 1 a la 3, se corta en seco en la 4 (como pide el guion),
    vuelve más intensa en la 5 y resuelve en la 6."""
    total = tl["duracion"]
    esc = {s["id"]: (s["inicio"], s["fin"]) for s in tl["escenas"]}
    t = t_(total)
    mix = np.zeros((len(t), 2))
    bpm = 100
    negra = 60 / bpm

    def agregar(x, ini, gan=1.0):
        i = int(ini * SR)
        x = x if x.ndim == 2 else estereo(x)
        fin = min(len(mix), i + len(x))
        mix[i:fin] += x[: fin - i] * gan

    def drone(ini, fin, f, gan, abrir=True):
        d = fin - ini
        tt = t_(d)
        x = sum(saw(f * m * (1 + 0.002 * k), tt) for k, m in enumerate([1, 1, 2, 1.5]))
        corte = (np.linspace(300, 1400, len(tt)) if abrir else np.full(len(tt), 500))
        out = np.zeros_like(x)
        for i in range(30):
            s = slice(i * len(x) // 30, (i + 1) * len(x) // 30)
            out[s] = lp(x, corte[s].mean())[s]
        agregar(estereo(out * env(len(tt), 0.8, 0.6), 9), ini, gan)

    def pulso(ini, fin, f, gan, sub=2):
        """Pulso de bajo en corcheas/semicorcheas, sidechain implícito."""
        paso = negra / sub
        k = 0
        x = ini
        while x < fin - 0.05:
            d = paso * 0.9
            tt = t_(d)
            nota = f * (1.5 if (k % 8) == 6 else 1)
            s = (saw(nota, tt) * 0.6 + np.sin(2 * np.pi * nota / 2 * tt)) * np.exp(-tt * 9)
            agregar(lp(s, 900), x, gan * (1 if k % 2 == 0 else 0.7))
            x += paso
            k += 1

    def bombo(ini, fin, gan, cada=1):
        x = ini
        while x < fin - 0.05:
            agregar(golpe_grave(0.6) * 0.9, x, gan)
            x += negra * cada

    def hats(ini, fin, gan):
        x, k = ini, 0
        while x < fin - 0.02:
            d = 0.06
            tt = t_(d)
            agregar(hp(ruido(d), 7000) * np.exp(-tt * 70) * (1 if k % 2 else 0.5), x, gan)
            x += negra / 4
            k += 1

    def campana(ini, fin, notas, gan):
        x, k = ini, 0
        while x < fin - 0.2:
            f = notas[k % len(notas)]
            tt = t_(1.6)
            s = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt)) * np.exp(-tt * 2.5)
            agregar(reverb(s, 1.8, 0.45), x, gan)
            x += negra * 2
            k += 1

    D = 73.42  # re
    # Escena 1: drone + campanas, tensión
    a, b = esc[1]
    drone(0, b + 0.3, D, 0.18)
    campana(0.2, b, [587.3, 554.4, 587.3, 698.5], 0.12)
    agregar(riser(b - 0.0) * 0.8, 0, 0.5)
    # Escena 2-3: entra el pulso y la batería, sube la intensidad
    a2, _ = esc[2]
    _, b3 = esc[3]
    drone(a2, b3, D, 0.16)
    pulso(a2, b3, D, 0.32, 2)
    bombo(a2, b3, 0.5)
    campana(a2, b3, [587.3, 698.5, 659.3, 523.3], 0.09)
    a3, _ = esc[3]
    drone(a3, b3, D * 1.189, 0.08)  # fa: sube la tensión
    hats(a3, b3, 0.08)
    pulso(a3, b3, D * 2, 0.12, 4)
    # Escena 4: LA MÚSICA SE DETIENE. Solo un pad muy bajo y latido que entra a mitad.
    a4, b4 = esc[4]
    medio4 = a4 + (b4 - a4) * 0.55
    drone(medio4, b4, D / 2, 0.10, abrir=False)
    x = medio4
    while x < b4 - 0.3:
        agregar(golpe_grave(0.5), x, 0.35)
        agregar(golpe_grave(0.5), x + 0.28, 0.22)
        x += 1.1
    agregar(riser(1.6), b4 - 1.6, 0.6)
    # Escena 5: el partidazo, todo junto, más fuerte, tono sube a mi menor
    a5, b5 = esc[5]
    E = 82.41
    drone(a5, b5, E, 0.17)
    pulso(a5, b5, E, 0.34, 2)
    pulso(a5, b5, E * 2, 0.10, 4)
    bombo(a5, b5, 0.6)
    hats(a5, b5, 0.10)
    campana(a5, b5, [659.3, 783.99, 739.99, 987.77], 0.10)
    # Escena 6: cae a drone, y última subida antes del rugido
    a6, b6 = esc[6]
    drone(a6, b6, D, 0.15)
    pulso(a6, a6 + (b6 - a6) * 0.6, D, 0.22, 2)
    agregar(riser(2.5), max(a6, b6 - 5.5), 0.6)

    mix = lp(mix.T, 14000).T
    # fade final
    n = int(1.2 * SR)
    mix[-n:] *= np.linspace(1, 0, n)[:, None]
    return norm(mix, 0.8)


def main():
    tl = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    guardar("musica.wav", musica(tl), out)
    efectos = {
        "whoosh.wav": whoosh(0.7),
        "whoosh_baja.wav": whoosh(0.6, False),
        "impacto.wav": impacto(),
        "tic.wav": tic(),
        "tic_agudo.wav": tic(True),
        "choque_cascos.wav": choque_cascos(),
        "silbato.wav": silbato(),
        "multitud.wav": multitud(6.0),
        "rugido.wav": rugido(),
        "cuerno.wav": cuerno(),
        "contador.wav": contador(),
        "riser.wav": riser(),
        "golpe_grave.wav": golpe_grave(),
        "destello.wav": destello(),
    }
    for k, v in efectos.items():
        guardar(k, v, out)
    print("ok", list(efectos))


if __name__ == "__main__":
    main()
