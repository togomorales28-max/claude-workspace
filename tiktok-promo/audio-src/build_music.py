"""Música instrumental original + diseño sonoro, sintetizados con numpy.
Mezcla final con la voz (ducking) → public/mix-<voz>.wav"""
import numpy as np, wave, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 35.0; N = int(SR * DUR)
rng = np.random.default_rng(3)
BPM = 120; BEAT = 60 / BPM
t_all = np.arange(N) / SR

def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def saw(f, n, ph=0.0):
    p = (ph + np.arange(n) * f / SR) % 1.0
    return 2 * p - 1
def env_adsr(n, a, d, s, r):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na)
    nd = min(nd, n - na); e[na:na + nd] = np.linspace(1, s, nd)
    if nr > 0 and n > nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def add(buf, x, t, g=1.0):
    s = int(t * SR); e = min(N, s + len(x))
    if s < N: buf[s:e] += g * x[:e - s]

def stereo(x, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l, x * r])

L = lambda: np.zeros(N)
pad, bass, arp, kick, clap, hat, fx = L(), L(), L(), L(), L(), L(), L()
padR = L()

# ---------- armonía ----------
# (inicio s, fin s, notas midi del pad, raíz bajo)
CH = [
    (0, 4, [57, 60, 64, 67], 45),      # Am7
    (4, 7, [53, 57, 60, 64], 41),      # Fmaj7
    (7, 9, [52, 56, 59, 62], 40),      # E7 (tensión)
]
prog = [([53, 57, 60, 64], 41), ([48, 55, 60, 64], 48), ([55, 59, 62, 67], 43), ([57, 60, 64, 67], 45)]  # F C G Am
t = 9.0; i = 0
while t < 27: CH.append((t, min(t + 2, 27), *prog[i % 4])); t += 2; i += 1
CH += [(27, 29, [53, 57, 60, 64, 67], 41), (29, 31, [48, 55, 60, 64, 67], 48), (31, 33, [55, 59, 62, 67, 69], 43),
       (33, 35, [57, 60, 64, 67, 71], 45)]

for (a, b, notes, root) in CH:
    n = int((b - a) * SR) + int(0.6 * SR)
    seg = np.zeros(n); segR = np.zeros(n)
    for k, m in enumerate(notes):
        for det, side in ((-0.09, 0), (0.0, 0), (0.1, 1)):
            w = saw(midi(m + det), n, rng.random())
            (seg if side == 0 else segR).__iadd__(w)
            if det == 0: segR += w * 0.6
    e = env_adsr(n, 0.35, 0.5, 0.85, 0.6)
    add(pad, seg * e, a); add(padR, segR * e, a)
    # bajo
    if a >= 4:
        step = BEAT / 2 if a >= 9 and a < 27 else BEAT
        tt = a
        j = 0
        while tt < b - 1e-6:
            if 27 <= a < 31 and j % 4: tt += step; j += 1; continue
            nn = int(step * 0.92 * SR)
            note = root + (12 if (a >= 9 and j % 4 == 3) else 0)
            f0 = midi(note - 12 if a < 9 else note)
            x = np.sin(2 * np.pi * f0 * np.arange(nn) / SR) + 0.35 * np.sign(np.sin(2 * np.pi * f0 * np.arange(nn) / SR))
            x = lp(x, 420) * env_adsr(nn, 0.004, 0.12, 0.55, 0.04)
            add(bass, x, tt, 0.9 if a >= 9 else 0.6)
            tt += step; j += 1
    # arpegio (pluck)
    if a < 4 or a >= 9:
        step = BEAT / 4 if (9 <= a < 27 or a >= 29) else BEAT / 2
        seq = [notes[0] + 12, notes[2] + 12, notes[1] + 12, notes[3] + 12, notes[2] + 24, notes[1] + 12]
        tt = a; j = 0
        while tt < b - 1e-6:
            if a < 4 and j % 2: tt += step; j += 1; continue
            nn = int(0.28 * SR)
            f0 = midi(seq[j % len(seq)])
            x = saw(f0, nn) * 0.6 + np.sin(2 * np.pi * f0 * np.arange(nn) / SR)
            x = lp(x, 2600 if a >= 9 else 1500) * np.exp(-np.arange(nn) / SR * 16)
            add(arp, x, tt, 0.9 if j % 4 == 0 else 0.6)
            tt += step; j += 1

pad = lp(pad, 900); padR = lp(padR, 900)
# apertura del filtro del pad en la solución
open_ = np.interp(t_all, [0, 8.5, 9.2, 26.5, 27.5, 35], [0.35, 0.55, 1.0, 1.0, 0.75, 0.6])
bright_l = lp(pad, 2400) - lp(pad, 900); bright_r = lp(padR, 2400) - lp(padR, 900)

# ---------- batería ----------
def kick_s():
    n = int(0.42 * SR); tt = np.arange(n) / SR
    f = 46 + 110 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-tt * 7.5) + 0.25 * np.exp(-tt * 300) * rng.standard_normal(n)
    return np.tanh(x * 1.6)
def clap_s():
    n = int(0.3 * SR); nz = rng.standard_normal(n)
    e = np.zeros(n)
    for o in (0, 0.011, 0.022):
        s = int(o * SR); e[s:] += np.exp(-np.arange(n - s) / SR * (60 if o < 0.02 else 18))
    return bp(nz, 900, 5000) * e
def hat_s(open_=False):
    n = int((0.22 if open_ else 0.06) * SR)
    return hp(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR * (14 if open_ else 70))
K, CL, HC, HO = kick_s(), clap_s(), hat_s(), hat_s(True)
for b in range(int(DUR / BEAT)):
    tb = b * BEAT
    if 9 <= tb < 27 or 31 <= tb < 33: add(kick, K, tb)
    if 4 <= tb < 9 and b % 2 == 0: add(kick, K, tb, 0.45)
    if (9 <= tb < 27 or 31 <= tb < 33) and b % 2 == 1: add(clap, CL, tb)
    if tb < 27 or tb >= 29:
        add(hat, HC, tb + BEAT / 2, 0.8 if tb >= 9 else 0.45)
        if 9 <= tb < 27:
            add(hat, HC, tb, 0.25); add(hat, HC, tb + BEAT * 0.25, 0.18); add(hat, HC, tb + BEAT * 0.75, 0.22)
            if b % 4 == 3: add(hat, HO, tb + BEAT / 2, 0.35)

# ---------- efectos de transición ----------
def whoosh(d=0.7, up=True, lo=300, hi=6000):
    n = int(d * SR); x = rng.standard_normal(n)
    tt = np.linspace(0, 1, n)
    out = np.zeros(n); blk = 1024
    for s in range(0, n, blk):
        c = tt[s] if up else 1 - tt[s]
        fc = lo + (hi - lo) * c ** 2
        out[s:s + blk] = bp(x[s:s + blk], max(80, fc * 0.6), min(18000, fc * 1.4))
    e = np.sin(np.pi * tt) ** 1.5
    return out * e
def riser(d):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 200 * 2 ** (tt / d * 3)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4
    nz = hp(rng.standard_normal(n), 2000) * (tt / d) ** 2
    return (tone * (tt / d) ** 1.5 + nz * 0.6) * np.minimum(1, (d - tt) * 30)
def impact():
    n = int(2.2 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-tt * 9)) / SR) * np.exp(-tt * 2.2)
    nz = lp(rng.standard_normal(n), 3000) * np.exp(-tt * 5) * 0.5
    return np.tanh((boom + nz) * 1.3)
def ping(f0=1568, g=1.0):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * f0 * 1.5 * tt) * np.exp(-tt * 20)) * np.exp(-tt * 9)
    return x * g
def click():
    n = int(0.05 * SR); tt = np.arange(n) / SR
    return (bp(rng.standard_normal(n), 1500, 6000) * np.exp(-tt * 180) + np.sin(2 * np.pi * 320 * tt) * np.exp(-tt * 90) * 0.6)
def pop():
    n = int(0.12 * SR); tt = np.arange(n) / SR
    f = 700 * np.exp(-tt * 18) + 180
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 30)
def chime():
    out = np.zeros(int(1.2 * SR))
    for k, m in enumerate([76, 79, 84]):
        x = ping(midi(m), 0.7)
        s = int(k * 0.07 * SR); out[s:s + len(x)] += x
    return out
def thud():
    n = int(0.5 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 4) + 40) / SR) * np.exp(-tt * 8)

fr = lambda f: f / 30
pings = [6, 21, 33, 43, 52, 60, 67, 73, 79, 84, 89, 93]
for k, p in enumerate(pings):
    add(fx, ping(1568 if k % 2 == 0 else 1319, 0.5 - k * 0.015), fr(p))
add(fx, whoosh(0.8), fr(100), 0.7)
for d in [4, 10, 18, 30, 48, 66]: add(fx, pop(), fr(120 + d), 0.45)
for d in [26, 44, 60, 80]: add(fx, pop(), fr(120 + d), 0.3)
add(fx, thud(), fr(120 + 92), 0.6)
add(fx, riser(1.5), 9.0 - 1.5, 0.35)
add(fx, impact(), 9.0, 0.9)
for d in [26, 36, 42, 48, 54, 58, 62]: add(fx, click(), fr(270 + d), 0.2)
add(fx, chime(), fr(270 + 112), 0.3); add(fx, chime(), fr(270 + 132), 0.25)
add(fx, whoosh(0.6), fr(464), 0.6)
for s0 in [476, 578, 656, 736]: add(fx, whoosh(0.5, lo=500, hi=7000), fr(s0), 0.45)
for tp in [26, 42, 60, 78]: add(fx, click(), fr(476 + tp), 0.6)
add(fx, chime(), fr(476 + 81), 0.45)
for tp in [16, 32, 48]: add(fx, click(), fr(578 + tp), 0.6)
add(fx, chime(), fr(578 + 51), 0.4)
add(fx, click(), fr(656 + 58), 0.6)
for tp in [16, 46]: add(fx, click(), fr(736 + tp), 0.6)
add(fx, ping(2093, 0.3), fr(736 + 48))
add(fx, whoosh(0.9), fr(810), 0.55)
add(fx, impact(), fr(830), 0.55)
add(fx, click(), fr(816 + 150), 0.6); add(fx, chime(), fr(816 + 152), 0.35)

# ---------- mezcla de la música ----------
sc = np.ones(N)  # sidechain del bombo
for b in range(int(DUR / BEAT)):
    tb = b * BEAT
    if 9 <= tb < 27 or 31 <= tb < 33:
        s = int(tb * SR); n = int(0.25 * SR)
        sc[s:s + n] = np.minimum(sc[s:s + n], 0.45 + 0.55 * np.linspace(0, 1, n) ** 0.7)
padL = (pad * open_ + bright_l * (open_ - 0.35)) * sc * 0.05
padRR = (padR * open_ + bright_r * (open_ - 0.35)) * sc * 0.05
music = np.stack([padL, padRR])
music += stereo(bass * sc * 0.42)
music += stereo(arp * 0.07, -0.35) + stereo(np.roll(arp, int(BEAT * 0.75 * SR)) * 0.035, 0.45)  # eco
music += stereo(kick * 0.55) + stereo(clap * 0.22, 0.05) + stereo(hat * 0.11, 0.25)
# reverb sencilla
ir_n = int(2.4 * SR); irt = np.arange(ir_n) / SR
ir = rng.standard_normal((2, ir_n)) * np.exp(-irt * 2.8); ir[:, :int(0.01 * SR)] = 0
wet_src = stereo(arp * 0.05) + stereo(clap * 0.08) + np.stack([padL, padRR]) * 0.5
for c in range(2):
    music[c] += lp(fftconvolve(wet_src[c], ir[c])[:N], 6000) * 0.05
# entrada/salida de la música
music *= np.interp(t_all, [0, 0.4, 33.6, 35], [0, 1, 1, 0])
fxs = stereo(fx * 0.5)
for c in range(2): fxs[c] += lp(fftconvolve(fx * 0.5, ir[c])[:N], 5000) * 0.04

def read_mono(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    return x[:N] if len(x) >= N else np.pad(x, (0, N - len(x)))

only = sys.argv[1:]
for tag, vdir in [('ald', 'out_es_MX-ald-medium'), ('claude', 'out_es_MX-claude-high'), ('mivoz', 'out_mivoz')]:
    if only and tag not in only: continue
    v = read_mono(f'{vdir}/voice.wav')
    # ecualización ligera de la voz: corte de graves + presencia
    v = hp(v, 90) + 0.25 * bp(v, 2500, 6000)
    v = np.tanh(v * 1.4) / 1.4
    # ducking por envolvente de voz
    envv = np.convolve(np.abs(v), np.ones(4800) / 4800, 'same')
    duck = 1 - 0.55 * np.clip(envv / (envv.max() * 0.25), 0, 1)
    duck = np.convolve(duck, np.ones(2400) / 2400, 'same')
    mix = music * duck * 0.36 + fxs * 0.7 + stereo(v * 1.0)
    room = np.stack([fftconvolve(v, ir[c][:int(0.6 * SR)] * 0.5)[:N] for c in range(2)])
    mix += lp(room, 4000) * 0.015
    mix = np.tanh(mix * 1.15) / np.tanh(1.15)
    mix *= 0.89 / np.abs(mix).max()
    out = f'../public/mix-{tag}.wav'
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
    print('ok', out)
