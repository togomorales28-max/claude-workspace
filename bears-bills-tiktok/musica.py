"""Banda sonora sintetizada (drone épico + golpes + hielo + rugidos) y mezcla con la voz.

Uso: python musica.py --voz voz.mp3 --salida mezcla.wav
"""
import argparse
import subprocess
import wave
from pathlib import Path

import numpy as np
from scipy import signal

SR = 44100
DUR = 62.0
N = int(SR * DUR)
rng = np.random.default_rng(7)


def env(n, a, r):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)


def colocar(pista, x, t):
    i = int(t * SR)
    j = min(len(pista), i + len(x))
    if i < len(pista):
        pista[i:j] += x[: j - i]


def lp(x, fc, orden=2):
    b, a = signal.butter(orden, fc / (SR / 2), "low")
    return signal.lfilter(b, a, x)


def hp(x, fc, orden=2):
    b, a = signal.butter(orden, fc / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def bombo(f0=120, f1=40, dur=0.6, r=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.04)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, r)


def impacto(fuerza=1.0):
    n = int(2.5 * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(45 + 60 * np.exp(-t / 0.08)) / SR) * env(n, 0.003, 0.7)
    ruido = lp(rng.standard_normal(n), 900) * env(n, 0.001, 0.25) * 0.6
    return fuerza * (boom + ruido)


def grieta(dur=0.5, dens=600):
    n = int(dur * SR)
    x = np.zeros(n)
    idx = rng.integers(0, n, int(dens * dur))
    x[idx] = rng.uniform(-1, 1, len(idx))
    x = hp(x + 0.15 * rng.standard_normal(n) * env(n, 0.001, 0.08), 1800)
    return x * env(n, 0.001, dur / 2.5) * 3


def tintineo(t0, t1, pista, n=30):
    for _ in range(n):
        t = rng.uniform(t0, t1)
        f = rng.uniform(2500, 6000)
        m = int(0.5 * SR)
        tt = np.arange(m) / SR
        colocar(pista, 0.08 * np.sin(2 * np.pi * f * tt) * env(m, 0.001, 0.08), t)


def whoosh(dur=0.7, subir=True):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    sal = np.zeros(n)
    trozos = 40
    for k in range(trozos):
        a, b = k * n // trozos, (k + 1) * n // trozos
        fr = (k / trozos if subir else 1 - k / trozos)
        fc = 300 + 5000 * fr ** 2
        sal[a:b] = signal.lfilter(*signal.butter(2, [fc * 0.6 / (SR / 2), min(0.99, fc * 1.4 / (SR / 2))], "band"), x[a:b])
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return sal * e * 0.8


def rugido(dur=2.2, fuerza=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 95 - 35 * t / dur + 6 * np.sin(2 * np.pi * 5 * t)
    saw = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR)
    am = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 28 * t)) * (0.5 + 0.5 * rng.random(n))
    ruido = lp(rng.standard_normal(n), 1400) * 0.9
    x = lp(saw * 0.7 + ruido, 1800) * am
    e = np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / 0.9)
    return np.tanh(2.5 * x * e) * fuerza


def tic(f=1500):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t)) * env(n, 0.001, 0.03)


def drone():
    t = np.arange(N) / SR
    x = np.zeros(N)
    # progresión oscura: Re menor -> Sib -> Fa -> Do  (cambia cada escena)
    acordes = [(0, [36.7, 73.4, 110.0, 174.6]), (15, [29.1, 58.3, 116.5, 174.6]), (27, [43.7, 87.3, 130.8, 220.0]),
               (38, [32.7, 65.4, 130.8, 196.0]), (50, [36.7, 73.4, 146.8, 220.0])]
    for k, (t0, fs) in enumerate(acordes):
        t1 = acordes[k + 1][0] if k + 1 < len(acordes) else DUR
        i0, i1 = int(t0 * SR), int(t1 * SR)
        tt = t[i0:i1]
        seg = np.zeros(i1 - i0)
        for j, fr in enumerate(fs):
            for det in (-0.3, 0.3):
                seg += signal.sawtooth(2 * np.pi * (fr + det) * tt + j) * (0.5 if j == 0 else 0.25)
        fade = np.minimum(1, np.minimum((tt - t0) / 0.4, (t1 - tt) / 0.4).clip(0))
        x[i0:i1] += seg * fade
    corte = 300 + 900 * (t / DUR) ** 1.5
    out = np.zeros(N)
    blk = SR // 10
    for i in range(0, N, blk):  # filtro que se va abriendo (tensión creciente)
        b, a = signal.butter(2, corte[i] / (SR / 2), "low")
        out[i:i + blk] = signal.lfilter(b, a, x[i:i + blk])
    return out * 0.18 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * t))


def construir():
    m = drone()
    sfx = np.zeros(N)
    # Escena 1
    colocar(sfx, bombo(90, 35, 0.8, 0.3) * 0.9, 0.5)
    colocar(sfx, grieta(0.6), 0.5)
    colocar(sfx, bombo(90, 35, 0.8, 0.3), 0.9)
    colocar(sfx, grieta(0.7), 0.9)
    colocar(sfx, impacto(1.2), 1.25)
    colocar(sfx, grieta(1.2, 1500) * 1.3, 1.25)
    tintineo(1.4, 3.2, sfx, 40)
    colocar(sfx, rugido(1.6, 0.55), 1.3)
    colocar(sfx, whoosh(0.6), 2.3)
    # Ritmo de tambores épicos desde la escena 2
    bpm = 92
    paso = 60 / bpm
    t = 5.0
    while t < 59.5:
        if not (37.4 < t < 38.6):
            inten = 0.35 + 0.45 * (t / 58)
            colocar(sfx, bombo(110, 42, 0.5, 0.22) * inten, t)
            colocar(sfx, bombo(160, 70, 0.3, 0.1) * inten * 0.5, t + paso * 0.75)
            if t > 27:
                n = int(0.2 * SR)
                colocar(sfx, hp(rng.standard_normal(n), 3000) * env(n, 0.001, 0.05) * 0.25, t + paso / 2)
        t += paso
    # cortes de escena
    for tc in (5, 15, 27, 38, 50):
        colocar(sfx, whoosh(0.8), tc - 0.8)
        colocar(sfx, impacto(0.9), tc)
    # contador
    for i in range(9):
        colocar(sfx, tic(900 + 120 * i) * 0.5, 5.7 + 0.66 * i)
    colocar(sfx, impacto(1.0), 5.7 + 0.66 * 8)
    # escena 3: tableros, rodillo, sello FINAL
    colocar(sfx, whoosh(0.5), 15.0)
    for k in range(30):
        colocar(sfx, tic(2200) * 0.15, 16.2 + k * 0.1)
    colocar(sfx, impacto(1.1), 19.5)
    # escena 4: candado
    for k in range(10):
        colocar(sfx, tic(600) * 0.3, 30.4 + k * 0.12)
    colocar(sfx, impacto(1.2), 31.6)
    n = int(3 * SR)
    tt = np.arange(n) / SR
    campana = sum(np.sin(2 * np.pi * f * tt) * a for f, a in ((880, .5), (1320, .3), (1760, .2), (2640, .1)))
    colocar(sfx, campana * env(n, 0.002, 0.9) * 0.35, 31.6)
    colocar(sfx, whoosh(0.6), 32.8)
    # escena 6: subida + rugido final
    colocar(sfx, whoosh(1.8, True) * 1.2, 58.2)
    colocar(sfx, impacto(1.5), 60.0)
    colocar(sfx, rugido(2.0, 1.0), 59.95)
    colocar(sfx, grieta(1.0, 1500), 60.5)
    tintineo(60.5, 61.4, sfx, 30)
    mezcla = m + sfx * 0.5
    # cola: silenciar música al final suavemente
    fin = np.ones(N)
    fin[int(61.0 * SR):] = np.linspace(1, 0, N - int(61.0 * SR))
    mezcla *= fin
    mezcla /= np.max(np.abs(mezcla)) + 1e-9
    return mezcla * 0.9


def guardar(x, ruta):
    y = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--voz", required=True)
    p.add_argument("--salida", required=True)
    a = p.parse_args()
    musica = Path(a.salida).with_name("musica_sfx.wav")
    guardar(construir(), musica)
    # La música baja sola cuando hablas (sidechain) y todo queda a -14 LUFS (TikTok)
    filtro = ("[0:a]volume=1.1[m];[1:a]asplit=2[v1][v2];"
              "[m][v1]sidechaincompress=threshold=0.04:ratio=6:attack=15:release=350[duck];"
              "[duck][v2]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[out]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(musica), "-i", a.voz, "-filter_complex", filtro,
                    "-map", "[out]", "-ar", "44100", "-ac", "2", a.salida], check=True)
    print("Listo:", a.salida)


if __name__ == "__main__":
    main()
