#!/usr/bin/env python3
"""
Original score + ambience + SFX for the farewell video (Rubén & Katy).
Everything is synthesised (no samples), so it is royalty-free.

  python3 scripts/generate_audio_despedida.py

Music structure (70 BPM, 4/4 -> one bar = 3.43 s; bar 14 starts at 48.0 s):
  0-8 s    solo piano, sparse arpeggios           (scene 1)
  8 s      cellos enter                           (scene 2)
  20 s     violas, piano melody                   (scene 3)
  32 s     violins, fuller strings                (scene 4)
  44-48 s  timpani roll + swell
  48 s     climax: full strings, octave melody    (scene 5)
  58-60 s  final chord rings out, fade
"""
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
DUR = 61.0
BPM = 70
BEAT = 60 / BPM
BAR = BEAT * 4
ROOT = Path(__file__).resolve().parent.parent / "public" / "despedida" / "audio"
rng = np.random.default_rng(11)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def t_axis(sec):
    return np.arange(int(sec * SR)) / SR


def lp(x, hz, order=2):
    return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x)


def hp(x, hz, order=2):
    return sosfilt(butter(order, hz, "high", fs=SR, output="sos"), x)


def ir(sec, decay, seed):
    r = np.random.default_rng(seed)
    t = t_axis(sec)
    x = r.standard_normal(len(t)) * np.exp(-t / decay)
    x = lp(x, 5500)
    pre = int(0.02 * SR)
    x[:pre] *= np.linspace(0, 1, pre)
    return x / np.sqrt(np.sum(x**2))


def hall(mono, wet, sec=4.0, decay=1.25):
    l = fftconvolve(mono, ir(sec, decay, 1))[: len(mono)]
    r = fftconvolve(mono, ir(sec, decay, 2))[: len(mono)]
    return np.stack([mono * (1 - wet) + l * wet, mono * (1 - wet) + r * wet], axis=1)


def add(buf, sig, at):
    s = int(at * SR)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(sig))
    buf[s:e] += sig[: e - s]


# ------------------------------------------------------------------ voices --
def piano(f, dur=4.5, vel=0.8):
    t = t_axis(dur)
    out = np.zeros_like(t)
    B = 0.00035
    for k in range(1, 10):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > SR / 2.2:
            break
        amp = vel ** (1 + 0.15 * k) / k**1.1
        d1 = 0.35 / (1 + 0.25 * k)
        d2 = 2.8 / (1 + 0.18 * k) * (1.0 if f < 600 else 0.7)
        env = 0.55 * np.exp(-t / d1) + 0.45 * np.exp(-t / d2)
        out += amp * env * (np.sin(2 * np.pi * fk * t) + 0.6 * np.sin(2 * np.pi * fk * 1.0012 * t + 0.4))
    hammer = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.008) * 0.05 * vel
    out = out + hammer
    out *= np.clip(t / 0.003, 0, 1)
    rel = int(0.25 * SR)
    out[-rel:] *= np.linspace(1, 0, rel)
    return out


def strings(f, dur, attack=0.9, release=1.2, bright=0.5, seed=0):
    r = np.random.default_rng(seed)
    t = t_axis(dur + release)
    out = np.zeros_like(t)
    nh = 9
    for v in range(4):
        det = 1 + (v - 1.5) * 0.0028
        vib = 1 + 0.0035 * np.sin(2 * np.pi * (5.0 + 0.4 * v) * t + r.uniform(0, 6.28))
        phase = 2 * np.pi * np.cumsum(f * det * vib) / SR
        for k in range(1, nh + 1):
            if f * k > SR / 2.5:
                break
            out += (1 / k) * np.exp(-k * (0.55 - 0.3 * bright)) * np.sin(k * phase + r.uniform(0, 6.28))
    env = np.clip(t / attack, 0, 1) ** 1.6
    env *= np.clip((dur + release - t) / release, 0, 1)
    swell = 0.85 + 0.15 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    return out * env * swell / 4


def timpani(f, dur):
    t = t_axis(dur)
    roll = np.zeros_like(t)
    hit = 0.0
    while hit < dur:
        s = int(hit * SR)
        tt = np.arange(len(roll) - s) / SR
        roll[s:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.35) * (0.4 + 0.6 * hit / dur)
        hit += 0.075 + rng.uniform(0, 0.015)
    return lp(roll, 400) * np.linspace(0.1, 1, len(t)) ** 2


# ----------------------------------------------------------------- harmony --
# (bar index, chord notes for strings, bass)
CHORDS = {
    0: ([60, 64, 67], 48), 1: ([59, 62, 67], 47), 2: ([57, 60, 64], 45), 3: ([53, 57, 60], 41),
    4: ([60, 64, 67], 48), 5: ([59, 62, 67], 43), 6: ([57, 60, 64], 45), 7: ([55, 59, 64], 40),
    8: ([53, 57, 60], 41), 9: ([55, 60, 64], 40), 10: ([53, 57, 62], 38), 11: ([55, 59, 62], 43),
    12: ([53, 57, 60], 41), 13: ([55, 60, 62], 43),
    14: ([60, 64, 67], 48), 15: ([59, 62, 67], 47), 16: ([57, 60, 64], 45), 17: ([60, 64, 67], 48),
}
# melody: (bar, beat, midi, beats)
MELODY = [
    (2, 0, 76, 1.5), (2, 1.5, 74, 0.5), (2, 2, 72, 2),
    (3, 0, 69, 1), (3, 1, 72, 1), (3, 2, 77, 2),
    (4, 0, 76, 1.5), (4, 1.5, 74, 0.5), (4, 2, 76, 1), (4, 3, 79, 1),
    (5, 0, 74, 3), (5, 3, 71, 1),
    (6, 0, 72, 1.5), (6, 1.5, 71, 0.5), (6, 2, 69, 2),
    (7, 0, 67, 1), (7, 1, 71, 1), (7, 2, 76, 2),
    (8, 0, 77, 1.5), (8, 1.5, 76, 0.5), (8, 2, 72, 2),
    (9, 0, 76, 2), (9, 2, 79, 2),
    (10, 0, 77, 1.5), (10, 1.5, 76, 0.5), (10, 2, 74, 2),
    (11, 0, 74, 1), (11, 1, 76, 1), (11, 2, 77, 1), (11, 3, 79, 1),
    (12, 0, 81, 3), (12, 3, 79, 1),
    (13, 0, 79, 2), (13, 2, 77, 1), (13, 3, 74, 1),
    (14, 0, 88, 1.5), (14, 1.5, 86, 0.5), (14, 2, 84, 1), (14, 3, 88, 1),
    (15, 0, 86, 3), (15, 3, 83, 1),
    (16, 0, 84, 2), (16, 2, 81, 2),
    (17, 0, 84, 4),
]


def build_music():
    n = int(DUR * SR)
    pno = np.zeros(n)
    strg = np.zeros(n)
    low = np.zeros(n)
    perc = np.zeros(n)

    for bar, (notes, bass) in CHORDS.items():
        t0 = bar * BAR
        # Piano left hand / arpeggio
        arp = [bass, bass + 7, notes[0] + 12, notes[1] + 12, notes[2] + 12, notes[1] + 12, notes[0] + 12, bass + 7]
        step = BEAT if bar < 2 else BEAT / 2
        for i in range(int(BAR / step)):
            when = t0 + i * step
            if when > 58.4:
                break
            vel = (0.42 if bar < 2 else 0.36) * (1.1 if i % 4 == 0 else 0.85)
            if bar >= 14:
                vel *= 1.15
            add(pno, piano(midi(arp[i % len(arp)]), 4.0, vel), when)

        # Strings enter in stages
        dur = BAR + 0.15
        if t0 + BAR > 8.0 and bar <= 16:  # cellos (root) from 8 s
            start = max(t0, 8.0)
            lvl = 0.5 if bar < 6 else 0.7
            add(low, strings(midi(bass), dur - (start - t0), attack=1.6 if start > t0 else 0.6, bright=0.3, seed=bar) * lvl, start)
        if t0 + BAR > 20.0 and bar <= 16:  # violas (chord) from 20 s
            start = max(t0, 20.0)
            lvl = 0.35 if bar < 9 else 0.5
            for j, m in enumerate(notes):
                add(strg, strings(midi(m), dur - (start - t0), attack=1.8 if start > t0 else 0.7, bright=0.4, seed=bar * 10 + j) * lvl, start)
        if t0 + BAR > 32.0 and bar <= 16:  # violins (chord, octave up) from 32 s
            lvl = 0.22 if bar < 14 else 0.4
            for j, m in enumerate(notes):
                add(strg, strings(midi(m + 12), dur, attack=0.8, bright=0.6 if bar < 14 else 0.85, seed=bar * 20 + j) * lvl, t0)

    # Final chord rings out
    for j, m in enumerate([48, 55, 60, 64, 67, 72]):
        add(strg, strings(midi(m), 2.4, attack=0.4, release=2.5, bright=0.6, seed=900 + j) * 0.4, 58.3)
    add(pno, piano(midi(36), 6.0, 0.7), 58.3)
    add(pno, piano(midi(60), 6.0, 0.55), 58.32)
    add(pno, piano(midi(72), 6.0, 0.5), 58.35)

    # Melody: piano (bars 2-13), violins double it from bar 10, octave doubling at climax
    for bar, beat, m, beats in MELODY:
        when = bar * BAR + beat * BEAT
        dur = beats * BEAT
        vel = 0.62 if bar < 14 else 0.75
        add(pno, piano(midi(m), max(2.5, dur + 1.5), vel), when)
        if bar >= 14:
            add(pno, piano(midi(m - 12), max(2.5, dur + 1.5), vel * 0.7), when)
        if bar >= 10:
            lvl = 0.25 if bar < 14 else 0.42
            add(strg, strings(midi(m), dur, attack=0.25, release=0.6, bright=0.75, seed=int(when * 100)) * lvl, when)

    # Timpani roll + cymbal swell into the climax at 48 s
    add(perc, timpani(midi(36), 4.0) * 0.35, 44.0)
    sw = t_axis(3.0)
    cym = hp(rng.standard_normal(len(sw)), 5000) * (sw / 3.0) ** 3 * 0.12
    add(perc, cym, 45.0)

    # Mix
    dry = pno * 0.55 + strg * 0.5 + low * 0.55 + perc
    mix = hall(dry, wet=0.42, sec=4.5, decay=1.4)
    # Intensity curve: gentle start, climax at 48 s, fade at the end
    t = t_axis(DUR)
    fade = np.clip(t / 1.5, 0, 1) * np.clip((DUR - t) / 2.5, 0, 1)
    mix *= fade[:, None]
    mix = hp(mix.T, 35).T
    mix = np.tanh(mix / np.max(np.abs(mix)) * 1.2)
    save(ROOT / "musica" / "despedida.wav", mix, -1.5)


# ---------------------------------------------------------------- ambience --
def build_ambience():
    """Soft air / evening wind bed for the intro and the sunset."""
    t = t_axis(DUR)
    noise = rng.standard_normal((2, len(t)))
    air = np.stack([lp(hp(noise[c], 200), 1200) for c in range(2)], axis=1)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t[:, None] + np.array([0.0, 1.3])[None, :])
    air *= lfo
    save(ROOT / "sfx" / "ambiente.wav", air, -6)


# --------------------------------------------------------------------- SFX --
def bell(f, dur, decay):
    t = t_axis(dur)
    out = np.zeros_like(t)
    for ratio, amp, dk in ((1, 1, 1), (2.76, 0.4, 0.5), (5.4, 0.18, 0.3), (8.93, 0.07, 0.18)):
        out += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / (decay * dk))
    return out * np.clip(t / 0.003, 0, 1)


def sfx_shimmer():
    out = np.zeros(int(3.0 * SR))
    for k, m in enumerate((84, 88, 91, 96, 100, 103)):
        add(out, bell(midi(m), 2.2, 0.7) * (0.9 - 0.1 * k), k * 0.07)
    return hall(out, 0.55, 3.0, 1.0)


def sfx_chime():
    out = bell(midi(88), 3.5, 1.2) + 0.5 * bell(midi(95), 3.5, 1.0)
    return hall(out, 0.5, 3.5, 1.2)


def sfx_whoosh():
    dur = 1.4
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    zi = None
    for s in range(0, n, 256):
        x = s / n
        cut = 250 + 2600 * np.sin(np.pi * min(1, x * 1.1)) ** 2
        sos = butter(2, cut, "low", fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[s : s + 256], zi = sosfilt(sos, noise[s : s + 256], zi=zi)
    out *= np.sin(np.pi * np.linspace(0, 1, n) ** 0.7) ** 2
    pan = np.linspace(0.25, 0.75, n)
    return np.stack([out * (1 - pan), out * pan], axis=1)


def sfx_boom():
    t = t_axis(4.0)
    f = 34 + 40 * np.exp(-t / 0.25)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 1.2)
    body = lp(rng.standard_normal(len(t)), 200) * np.exp(-t / 0.2)
    return hall(sub + body, 0.45, 4.0, 1.4)


def sfx_projector():
    """12 s of a vintage film projector: soft gate clicks + motor hum."""
    dur = 12.0
    t = t_axis(dur)
    out = np.zeros_like(t)
    click_t = t_axis(0.012)
    click = hp(rng.standard_normal(len(click_t)), 1500) * np.exp(-click_t / 0.002)
    k = 0.0
    while k < dur:
        add(out, click * (0.6 + 0.4 * rng.random()), k)
        k += 1 / 24
    hum = 0.08 * np.sin(2 * np.pi * 120 * t) + 0.04 * np.sin(2 * np.pi * 240 * t)
    out = lp(out, 4500) * 0.5 + hum
    env = np.clip(t / 0.8, 0, 1) * np.clip((dur - t) / 1.5, 0, 1)
    return out * env


def save(path, x, peak_db):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    x = x / (np.max(np.abs(x)) or 1) * 10 ** (peak_db / 20)
    path.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(path, SR, (x * 32767).astype(np.int16))
    print(f"wrote {path.relative_to(ROOT.parent.parent.parent)} ({len(x) / SR:.1f}s)")


if __name__ == "__main__":
    build_music()
    build_ambience()
    for name, fn, peak in (
        ("shimmer", sfx_shimmer, -4),
        ("chime", sfx_chime, -4),
        ("whoosh", sfx_whoosh, -5),
        ("boom", sfx_boom, -2),
        ("projector", sfx_projector, -8),
    ):
        save(ROOT / "sfx" / f"{name}.wav", fn(), peak)
