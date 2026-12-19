#!/usr/bin/env python3
"""Sintetiza TODA la musica y los efectos de sonido (100% originales,
generados con numpy, sin samples de terceros -> libres para uso comercial).

La musica se arma siguiendo src/data/timeline.json para que los cortes,
silencios incomodos y el loop final caigan exactamente con la historia.

Uso: python3 scripts/gen_audio.py   (despues de gen_voices.py)
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SFX = ROOT / "public" / "audio" / "sfx"
MUS = ROOT / "public" / "audio" / "music"
SR = 48000
rng = np.random.default_rng(7)


def t_arr(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.1, sus=1.0):
    e = np.ones(n) * sus
    na, nr = int(a * SR), int(r * SR)
    na = min(na, n)
    e[:na] = np.linspace(0, 1, na)
    if nr > 0:
        nr = min(nr, n)
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def expdec(n, k):
    return np.exp(-np.arange(n) / SR * k)


def square(f, t, duty=0.5):
    ph = np.cumsum(np.broadcast_to(f, t.shape) / SR) if np.ndim(f) else f * t
    return np.where((ph % 1.0) < duty, 1.0, -1.0)


def tri(f, t):
    ph = np.cumsum(np.broadcast_to(f, t.shape) / SR) if np.ndim(f) else f * t
    return 2 * np.abs(2 * (ph % 1.0) - 1) - 1


def sine(f, t):
    ph = np.cumsum(np.broadcast_to(f, t.shape) / SR) if np.ndim(f) else f * t
    return np.sin(2 * np.pi * ph)


def lp(x, cutoff):
    """filtro pasa-bajas de un polo (cutoff puede ser array)."""
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def hp(x, cutoff):
    return x - lp(x, cutoff)


def bp(x, lo, hi):
    return lp(hp(x, lo), hi)


def noise(n):
    return rng.uniform(-1, 1, n)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def save(name, x, folder=SFX):
    folder.mkdir(parents=True, exist_ok=True)
    sf.write(folder / f"{name}.wav", np.clip(x, -1, 1).astype(np.float32), SR)


def crush(x, bits=6, down=4):
    y = np.repeat(x[::down], down)[: len(x)]
    q = 2 ** bits
    return np.round(y * q) / q


# ---------------------------------------------------------------- SFX ----
def make_sfx():
    # BONK: golpe hueco contra el poste + "boing"
    t = t_arr(0.55)
    f = 160 * np.exp(-t * 9) + 70
    x = sine(f, t) * expdec(len(t), 9) + 0.5 * noise(len(t)) * expdec(len(t), 60)
    boing = sine(320 + 60 * np.sin(2 * np.pi * 14 * t), t) * expdec(len(t), 5) * 0.35
    save("bonk", norm(x + boing))

    # WHOOSH
    t = t_arr(0.45)
    n = noise(len(t))
    cut = 400 + 5000 * np.sin(np.pi * t / t[-1]) ** 2
    save("whoosh", norm(lp(n, cut) * np.sin(np.pi * t / t[-1]) ** 1.5, 0.7))

    # ZOOM comico (vwoop ascendente)
    t = t_arr(0.35)
    save("zoom", norm(sine(300 * 2 ** (t * 9), t) * env(len(t), 0.01, 0.08) * 0.8, 0.6))

    # POP (aparece UI)
    t = t_arr(0.12)
    save("pop", norm(square(600 * 2 ** (t * 18), t, 0.25) * expdec(len(t), 25), 0.5))

    # BLIP de texto
    t = t_arr(0.05)
    save("blip", norm(square(1200, t, 0.5) * env(len(t), 0.001, 0.02), 0.3))

    # DING de caja registradora / moneda
    t = t_arr(0.9)
    x = square(988, t, 0.5) * (t < 0.08) + square(1319, t, 0.5) * (t >= 0.08)
    save("ding", norm(lp(x, 4000) * expdec(len(t), 4) * env(len(t), 0.002, 0.2), 0.6))

    # GRILLOS (pausa incomoda)
    t = t_arr(2.0)
    chirp = np.zeros(len(t))
    for start in [0.05, 0.55, 1.05, 1.55]:
        for k in range(3):
            s = int((start + k * 0.07) * SR)
            seg = t_arr(0.045)
            chirp[s:s + len(seg)] += sine(4400, seg) * np.sin(np.pi * seg / seg[-1]) * \
                (0.5 + 0.5 * np.sin(2 * np.pi * 90 * seg))
    save("crickets", norm(chirp, 0.35))

    # CLAXON de carro (dos tonos desafinados)
    t = t_arr(0.6)
    x = square(415, t) + square(523, t) * 0.8
    save("honk", norm(lp(x, 2200) * env(len(t), 0.01, 0.05), 0.55))
    t = t_arr(1.6)
    x = square(392, t) + square(495, t) * 0.8 + square(440 * 0.99, t) * 0.6
    save("honk_long", norm(lp(x, 2000) * env(len(t), 0.01, 0.1), 0.5))

    # GLITCH cortos (3 variantes)
    for i, d in enumerate([0.18, 0.3, 0.55]):
        t = t_arr(d)
        x = np.zeros(len(t))
        pos = 0
        while pos < len(t):
            ln = int(rng.uniform(0.01, 0.05) * SR)
            kind = rng.integers(3)
            seg = t[:min(ln, len(t) - pos)]
            if kind == 0:
                s = square(rng.uniform(80, 1800), seg, rng.uniform(0.1, 0.5))
            elif kind == 1:
                s = noise(len(seg))
            else:
                s = np.zeros(len(seg))
            x[pos:pos + len(seg)] = s
            pos += len(seg)
        save(f"glitch{i + 1}", norm(crush(x, 4, 6) * env(len(t), 0.002, 0.03), 0.5))

    # RECORD SCRATCH
    t = t_arr(0.4)
    n = noise(len(t))
    sweep = 800 + 2500 * np.abs(np.sin(2 * np.pi * 3 * t))
    save("scratch", norm(bp(n, sweep * 0.5, sweep) * env(len(t), 0.005, 0.1), 0.6))

    # FREEZE: impacto grave + subgrave
    t = t_arr(2.2)
    x = sine(55 * np.exp(-t * 0.3), t) * expdec(len(t), 1.4) + 0.4 * lp(noise(len(t)), 300) * expdec(len(t), 4)
    x += 0.25 * square(110, t, 0.5) * expdec(len(t), 3)
    save("freeze", norm(x, 0.95))

    # TAPE STOP (para cortar musica)
    t = t_arr(0.6)
    save("tapestop", norm(tri(220 * (1 - t / t[-1]) ** 2 + 20, t) * env(len(t), 0.002, 0.1), 0.4))

    # POWER DOWN + reinicio
    t = t_arr(1.3)
    x = square(600 * (1 - t / t[-1]) ** 3 + 30, t, 0.3) * env(len(t), 0.002, 0.2)
    save("powerdown", norm(crush(x, 5, 3), 0.5))
    t = t_arr(0.8)
    notes = [523, 659, 784, 1047]
    x = np.zeros(len(t))
    for k, fq in enumerate(notes):
        s = int(k * 0.09 * SR)
        seg = t_arr(0.4)
        part = square(fq, seg, 0.25) * expdec(len(seg), 6)
        x[s:s + len(seg)] += part[: len(x) - s]
    save("bootup", norm(x, 0.45))

    # VIENTO en el cerro (loop 6s)
    t = t_arr(6.0)
    n = noise(len(t))
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t) * np.sin(2 * np.pi * 0.07 * t + 1)
    w = lp(n, 300 + 500 * gust) * gust
    w = w * np.minimum(1, np.minimum(t, t[-1] - t) * 2)
    save("wind", norm(w, 0.35))

    # AMBIENTE de ciudad (loop 8s): rumor grave + pajaritos
    t = t_arr(8.0)
    amb = lp(noise(len(t)), 220) * 0.6
    for s in [0.7, 2.9, 5.1, 6.6]:
        seg = t_arr(0.18)
        bird = sine(2600 + 900 * np.sin(2 * np.pi * 9 * seg), seg) * np.sin(np.pi * seg / seg[-1])
        i0 = int(s * SR)
        amb[i0:i0 + len(seg)] += bird * 0.25
    amb *= np.minimum(1, np.minimum(t, t[-1] - t) * 2)
    save("city", norm(amb, 0.3))

    # PASOS de bloque
    t = t_arr(0.12)
    save("step", norm(lp(noise(len(t)), 600) * expdec(len(t), 40) + sine(90, t) * expdec(len(t), 35), 0.4))

    # SWOOSH de puerta / golpe de puerta
    t = t_arr(0.35)
    save("door", norm(sine(120 * np.exp(-t * 4), t) * expdec(len(t), 12) + 0.4 * lp(noise(len(t)), 900) * expdec(len(t), 20), 0.8))

    # TELEPORT (tia que aparece)
    t = t_arr(0.4)
    save("teleport", norm(square(200 * 2 ** (t * 12), t, 0.5) * env(len(t), 0.002, 0.15) * (0.6 + 0.4 * square(40, t)), 0.4))

    # ALERTA "!" (NPC detecta jugador) - tono de juego
    t = t_arr(0.35)
    x = square(880, t, 0.5) * (t < 0.1) + square(1760, t, 0.5) * (t >= 0.1)
    save("alert", norm(x * env(len(t), 0.002, 0.1), 0.5))

    # DRUMROLL / riser para la prueba definitiva
    t = t_arr(2.6)
    x = noise(len(t))
    gate = (np.sin(2 * np.pi * (6 + 10 * t / t[-1]) * t) > 0).astype(float)
    save("riser", norm(lp(x * gate, 1500 + 4000 * t / t[-1]) * (t / t[-1]) ** 1.5, 0.5))

    # SUSPENSO DUN DUN DUN
    t = t_arr(1.0)
    save("dun", norm(sine(65, t) * expdec(len(t), 3) + 0.3 * square(65, t, 0.5) * expdec(len(t), 6), 0.9))


# -------------------------------------------------------------- MUSICA ---
BPM = 100
BEAT = 60 / BPM


def note_f(n):  # midi -> Hz
    return 440 * 2 ** ((n - 69) / 12)


def groove(duration, variant=0):
    """Cumbia chiptune original: bajo triangular, guiro, bombo y melodia cuadrada."""
    n = int(duration * SR)
    out = np.zeros(n + SR)
    # Progresion: Am - G - F - E  (sabor norteno/cumbia)
    chords = [(57, [57, 60, 64]), (55, [55, 59, 62]), (53, [53, 57, 60]), (52, [52, 56, 59])]
    melody = [76, None, 74, 72, 74, None, 72, 71, 72, None, 69, 71, 72, 74, 76, None,
              74, None, 72, 71, 72, None, 71, 69, 71, None, 68, 69, 71, 72, 71, None]
    total_beats = int(duration / BEAT) + 2

    def add(start, sig):
        i = int(start * SR)
        if i >= len(out):
            return
        e = min(len(out), i + len(sig))
        out[i:e] += sig[: e - i]

    for b in range(total_beats):
        t0 = b * BEAT
        bar = (b // 4) % 4
        root, triad = chords[bar]
        # bombo en 1 y 3
        if b % 2 == 0:
            tt = t_arr(0.18)
            add(t0, sine(110 * np.exp(-tt * 25) + 45, tt) * expdec(len(tt), 18) * 0.9)
        # bajo cumbia: 1 y "y" del 2
        for off, nn in [(0, root - 12), (1.5 * BEAT if b % 2 == 0 else None, root - 5)]:
            if off is None:
                continue
            tt = t_arr(BEAT * 0.45)
            add(t0 + off, tri(note_f(nn), tt) * env(len(tt), 0.004, 0.06) * 0.55)
        # guiro: largo-corto-corto
        for off, ln, amp in [(0, 0.16, 0.22), (0.5 * BEAT, 0.06, 0.16), (0.75 * BEAT, 0.06, 0.16)]:
            tt = t_arr(ln)
            g = hp(noise(len(tt)), 3000) * (0.6 + 0.4 * square(120, tt)) * env(len(tt), 0.003, 0.02)
            add(t0 + off, g * amp)
        # acorde staccato en contratiempo
        tt = t_arr(BEAT * 0.18)
        ch = sum(square(note_f(nn + 12), tt, 0.25) for nn in triad) / 3
        add(t0 + BEAT * 0.5, ch * env(len(tt), 0.002, 0.03) * 0.12)
        # melodia (corcheas)
        for half in range(2):
            idx = (b * 2 + half) % len(melody)
            m = melody[idx]
            if m is None:
                continue
            if variant == 1:
                m += 12
            tt = t_arr(BEAT * 0.46)
            vib = 1 + 0.006 * np.sin(2 * np.pi * 6 * tt)
            add(t0 + half * BEAT / 2, square(note_f(m) * vib, tt, 0.5) * env(len(tt), 0.003, 0.05) * 0.13)
    return out[:n]


def dark_glitch(duration):
    n = int(duration * SR)
    t = np.arange(n) / SR
    drone = tri(note_f(33), t) * 0.4 + sine(note_f(45) * (1 + 0.003 * np.sin(2 * np.pi * 0.3 * t)), t) * 0.25
    arp = np.zeros(n)
    notes = [57, 60, 63, 66, 69, 66, 63, 60]
    step = BEAT / 4
    k = 0
    while k * step < duration:
        tt = t_arr(step * 0.8)
        i = int(k * step * SR)
        sig = square(note_f(notes[k % len(notes)] + (12 if (k // 16) % 2 else 0)), tt, 0.25) * env(len(tt), 0.002, 0.02)
        e = min(n, i + len(sig))
        arp[i:e] += sig[: e - i] * 0.12
        k += 1
    grow = np.clip(t / duration, 0, 1)
    x = drone * (0.5 + 0.5 * grow) + crush(arp, 5, 2) * grow
    return x


def epic_pad(duration):
    t = t_arr(duration)
    x = sum(tri(note_f(nn), t) for nn in [45, 52, 57, 60, 64]) / 5
    x = lp(x, 400 + 2500 * (t / t[-1]))
    return x * (t / t[-1]) ** 1.2 * 0.6


def make_music():
    tl = json.loads((ROOT / "src" / "data" / "timeline.json").read_text())
    total = tl["total"]
    sc = {k: (v["startFrame"] / tl["fps"], v["endFrame"] / tl["fps"]) for k, v in tl["scenes"].items()}
    items = {i["id"]: i for i in tl["items"]}
    out = np.zeros(int((total + 0.5) * SR))

    def put(start, sig, gain=1.0):
        i = int(start * SR)
        e = min(len(out), i + len(sig))
        out[i:e] += sig[: e - i] * gain

    def fade(sig, fin=0.02, fout=0.3):
        sig = sig.copy()
        a, b = int(fin * SR), int(fout * SR)
        if a:
            sig[:a] *= np.linspace(0, 1, a)
        if b:
            sig[-b:] *= np.linspace(1, 0, b)
        return sig

    G = groove(60)
    # 1) gancho -> tienda hasta los grillos
    cut1 = items["crickets1"]["start"]
    put(0, fade(G[: int(cut1 * SR)], 0, 0.08))
    # 2) dogos -> tia (groove reinicia, variante una octava arriba en la subida)
    s2, e2 = sc["dogos"][0], sc["cerro"][0]
    G2 = groove(e2 - s2 + 0.5, variant=0)
    put(s2, fade(G2[: int((e2 - s2) * SR)], 0.01, 0.4))
    # 3) cerro: pad epico que sube hasta el grito, luego silencio total
    s3 = sc["cerro"][0]
    shout = items["b04"]["start"]
    put(s3, fade(epic_pad(shout - s3), 0.3, 0.05), 0.9)
    # 4) freeze/reveal: drone oscuro con arpegio glitch
    s4 = items["x01"]["start"] - 0.2
    e4 = items["s01"]["start"] + 0.6
    put(s4, fade(dark_glitch(e4 - s4), 0.5, 0.25), 0.9)
    # 5) loop: el groove arranca de nuevo igual que al inicio
    s5 = items["n17"]["start"] - 0.25
    tail = G[: int((total - s5 + 0.3) * SR)]
    put(s5, fade(tail, 0.01, 0.0))

    # ducking bajo la voz
    duck = np.ones(len(out))
    for it in tl["items"]:
        if it["type"] != "line":
            continue
        a, b = int((it["start"] - 0.05) * SR), int((it["start"] + it["speech"] + 0.1) * SR)
        duck[max(0, a):b] = 0.45
    k = int(0.08 * SR)
    duck = np.convolve(duck, np.ones(k) / k, mode="same")
    out *= duck
    out = norm(out, 0.5)
    out = out[: int(total * SR)]
    save("music", out, MUS)
    print(f"musica: {len(out)/SR:.2f}s")


if __name__ == "__main__":
    make_sfx()
    make_music()
    print("SFX:", sorted(p.name for p in SFX.glob("*.wav")))
