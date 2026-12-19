"""Música de suspenso, efectos (latidos, hielo, impactos) y voz, mezclados con ducking."""
import json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import lfilter, butter, resample_poly, sosfilt

D = Path(__file__).parent
TL = json.load(open(D / "tl.json")); E = TL["ev"]
SR = 44100
N = int((E["end"] + 0.3) * SR)
rng = np.random.default_rng(4)
t_all = np.arange(N) / SR

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i); buf[i:i + n] += g * x[:n]
def env(n, a, r):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    e *= np.exp(-np.arange(n) / SR / r); return e

# ---------------- efectos ----------------
def heartbeat(strong=1.0):
    out = np.zeros(int(.6 * SR))
    for off, amp in ((0, 1.0), (0.17, .7)):
        n = int(.25 * SR); tt = np.arange(n) / SR
        f = 48 + 40 * np.exp(-tt * 30)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 18)
        s += .3 * lp(rng.standard_normal(n), 200) * np.exp(-tt * 40)
        add(out, s * amp * strong, off)
    return out
def click(f=2600):
    n = int(.03 * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * tt) + .5 * rng.standard_normal(n)) * np.exp(-tt * 260) * .5
def boom(f0=55, dec=1.6):
    n = int(dec * 2 * SR); tt = np.arange(n) / SR
    f = f0 + 70 * np.exp(-tt * 12)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / dec * 2.2)
def whoosh(dur=1.0, rev=False):
    n = int(dur * SR); x = rng.standard_normal(n)
    # barrido de filtro
    out = np.zeros(n); seg = 2048
    for i in range(0, n, seg):
        p = i / n; fc = 300 + 5000 * (p if not rev else 1 - p) ** 2
        out[i:i + seg] = bp(x[i:i + seg], max(80, fc * .5), min(18000, fc * 1.6), 1)
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    if rev: e = np.linspace(0, 1, n) ** 3
    return out * e * .9
def shimmer(dur=2.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) for f in (2093, 2637, 3136, 3951, 4699)) / 5
    s *= (1 + .5 * np.sin(2 * np.pi * 9 * tt))
    return s * np.exp(-tt * 1.6) * (1 - np.exp(-tt * 30)) * .35
def crackle(dur=1.2, dens=120, amp=1.0):
    n = int(dur * SR); out = np.zeros(n)
    for _ in range(int(dens * dur)):
        i = rng.integers(0, n - 800); L = rng.integers(60, 700)
        out[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(.2, 1)
    out = hp(out, 1800) * np.exp(-np.arange(n) / SR * 2.2)
    return out * amp
def ice_crack():
    n = int(2.5 * SR); tt = np.arange(n) / SR
    snap = hp(rng.standard_normal(n), 1200) * np.exp(-tt * 45) * 1.3
    body = bp(rng.standard_normal(n), 300, 3000) * np.exp(-tt * 9) * .7
    s = snap + body + crackle(2.5, 220, .8) + boom(45, 1.25) * .9 + shimmer(2.5) * .6
    return s
def impact():
    n = int(3 * SR); tt = np.arange(n) / SR
    crash = hp(rng.standard_normal(n), 3000) * np.exp(-tt * 2.5) * .35
    return boom(42, 1.5) * 1.2 + crash + lp(rng.standard_normal(n), 900) * np.exp(-tt * 12) * .6
def crowd(dur=3.0):
    n = int(dur * SR); x = bp(rng.standard_normal(n), 400, 2600)
    x = x * (1 + .4 * lp(rng.standard_normal(n), 6) * 8)
    e = np.minimum(1, np.arange(n) / (.15 * SR)) * np.exp(-np.arange(n) / SR * 1.1)
    return x * e * .5
def riser(dur):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 200 * (8 ** (tt / dur))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * .25 + whoosh(dur, rev=True) * .6
    return s * (tt / dur) ** 2

sfx = np.zeros(N)
# Escena 1: latidos sincronizados con el pulso visual (picos en t=(k+.25)/2.3) hasta el congelamiento
k = 0
while True:
    tb = (k + .25) / 2.3 - .02
    if tb >= E["freeze"]: break
    add(sfx, heartbeat(.9 + .02 * k), tb); k += 1
for i in range(int(E["freeze"] * 2.6)):
    add(sfx, click(), i / 2.6, .5)
add(sfx, boom(40, 2.2), E["freeze"], 1.2)
add(sfx, shimmer(3.0), E["freeze"], 1.0)
add(sfx, crackle(1.4, 160, .7), E["freeze"] + .05)
add(sfx, whoosh(.9, rev=True), E["freeze"] - .9, .7)

# Escena 2: hielo que se rompe y revela el casco
add(sfx, crackle(2.0, 140, .8), E["s2"] + .6)
add(sfx, shimmer(3.0), E["s2"] + 1.6, .8)
add(sfx, boom(50, 1.2), E["s2"] + 1.6, .7)

# Escena 3: latidos que bajan de 168 a 54 BPM (mismo cálculo que el vídeo)
def eio(x): return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def bpm3(t):
    a, b = E["s3"] + 1, E["s4"] - 1
    x = min(1, max(0, (t - a) / (b - a))); return 168 + (54 - 168) * eio(x)
ph, t = 0.0, E["s3"]; dt = 1 / 600
while t < E["s4"]:
    ph += bpm3(t) / 60 * dt; t += dt
    if ph >= 1: ph -= 1; add(sfx, heartbeat(.8), t - .01)
for i in range(int((E["s4"] - E["s3"]) * 1)):
    add(sfx, click(1800), E["s3"] + i * 1.0, .35)

# Escena 4: reloj, silencios dramáticos y touchdowns
for tt in np.arange(E["s4"], E["td1"] - 1.1, .5): add(sfx, click(2200), tt, .35)
for tt in np.arange(E["td1"] + 1.5, E["td2"] - 1.1, .42): add(sfx, click(2200), tt, .4)
for td in (E["td1"], E["td2"]):
    add(sfx, impact(), td, 1.0); add(sfx, crowd(3.2), td, 1.0)
add(sfx, boom(45, 1.5), E["td2"] + 2.0, .8)
add(sfx, whoosh(.8), E["td2"] + 1.8, .5)

# Escena 5: la banca grita ICE
for key, gch in (("ice1", .8), ("ice2", .9), ("ice3", 1.2)):
    add(sfx, boom(60, .7), E[key], gch); add(sfx, crowd(1.2), E[key], .7 * gch); add(sfx, crackle(.6, 200, .5), E[key])

# Escena 6: podcast
add(sfx, boom(80, .4), E["s6"] + .1, .5)
add(sfx, whoosh(.6), E["dj"] - .2, .5); add(sfx, click(900), E["dj"] + .3, .8)

# Escena 7: giro, silencio y hielo quebrándose
add(sfx, whoosh(1.3), E["s7"] + .3, .8); add(sfx, whoosh(1.3), E["l14"] - .4, .8)
add(sfx, shimmer(3), E["titles"], .9); add(sfx, boom(50, 1.0), E["titles"] + .5, .5)
add(sfx, riser(E["crack"] - E["l15"]), E["l15"], .5)
add(sfx, ice_crack(), E["crack"], 1.3)
add(sfx, whoosh(.5), 0, 0)

# público durante las jugadas recreadas (sube con la acción)
for t0, d in ((E["pass1"] - .3, E["td1"] - .75 - E["pass1"] + .3), (E["l9"], 2.4), (E["l9"] + 2.7, E["td2"] - .75 - E["l9"] - 2.7)):
    n = int(d * SR); x = bp(rng.standard_normal(n), 350, 2200) * np.linspace(.2, 1, n) ** 1.5 * .35
    add(sfx, x, t0)
add(sfx, boom(70, .25), E["pass1"], .4); add(sfx, boom(70, .25), E["l9"] + .3, .4); add(sfx, boom(70, .25), E["l9"] + 3.1, .4)
# transiciones
for s in ("s2", "s3", "s4", "s5", "s6", "s7"):
    add(sfx, whoosh(.9), E[s] - .55, .55); add(sfx, boom(48, .9), E[s], .55)

# ---------------- música ----------------
def saw(f, n, det=0.0):
    ph = np.cumsum(np.full(n, f * (1 + det)) / SR); return 2 * (ph % 1) - 1
# intensidad por escena (0..1), sube hacia el final
pts = [(0, .35), (E["s2"], .45), (E["s3"], .4), (E["s4"], .55), (E["td2"], .75), (E["s5"], .65), (E["s6"], .5), (E["s7"], .7), (E["crack"], 1.0), (E["end"], .0)]
inten = np.interp(t_all, [p[0] for p in pts], [p[1] for p in pts])
# acordes Re menor -> Si bemol -> Sol menor -> La (tensión)
roots = [(0, 73.42), (E["s3"], 58.27), (E["s4"], 73.42), (E["s5"], 49.0), (E["s6"], 58.27), (E["s7"], 55.0), (E["crack"], 73.42)]
pad = np.zeros(N)
for i, (t0, f) in enumerate(roots):
    t1 = roots[i + 1][0] if i + 1 < len(roots) else E["end"] + .3
    n = int((t1 - t0 + .6) * SR)
    minor3 = f * (2 ** (3 / 12)) if i not in (5,) else f * (2 ** (4 / 12))
    s = sum(saw(fr, n, d) for fr in (f, f * 1.5, minor3 * 2, f * 2) for d in (-.004, .004)) / 8
    s = lp(s, 900) + .6 * np.sin(2 * np.pi * f / 2 * np.arange(n) / SR)
    fade = np.ones(n); fl = int(.6 * SR); fade[:fl] = np.linspace(0, 1, fl); fade[-fl:] = np.linspace(1, 0, fl)
    add(pad, s * fade, t0 - .3)
# ostinato pulsante (corcheas) a partir de la escena 4
bass = np.zeros(N); bpm = 112; step = 60 / bpm / 2
for tt in np.arange(E["s4"], E["end"] - 1, step):
    f = 36.71 if tt < E["s5"] else (49.0 if tt < E["s6"] else (58.27 if tt < E["s7"] else 55.0))
    n = int(step * .9 * SR); ttt = np.arange(n) / SR
    add(bass, lp(saw(f, n), 300) * np.exp(-ttt * 6), tt)
# silencio dramático antes de cada touchdown y antes del quiebre
gate = np.ones(N)
for a, b in ((E["td1"] - 1.1, E["td1"]), (E["td2"] - 1.1, E["td2"]), (E["crack"] - .45, E["crack"])):
    i0, i1 = int(a * SR), int(b * SR); r = int(.12 * SR)
    gate[i0:i1] = 0; gate[i0 - r:i0] = np.linspace(1, 0, r)
    gate[i1:i1 + r] = np.linspace(0, 1, r)
# riser antes de cada silencio
for td in (E["td1"], E["td2"]):
    add(sfx, riser(1.6), td - 2.7, .45)
music = (pad * .55 + bass * .5) * inten * gate
# viento helado
wind = bp(rng.standard_normal(N), 300, 1400) * (.5 + .5 * lp(rng.standard_normal(N), 1) * 20).clip(0, 2) * .08
music += wind * gate

# ---------------- voz ----------------
voice = np.zeros(N)
for n, L in enumerate(TL["lines"], 1):
    w, sr = sf.read(str(D / f"clips_fast/{n:02d}.wav"))
    if w.ndim > 1: w = w.mean(1)
    w = resample_poly(w, SR, sr)
    add(voice, w, L["t"])
voice = voice / (np.abs(voice).max() + 1e-9) * .9
# ducking
ve = lp(np.abs(voice), 8); ve = ve / (ve.max() + 1e-9)
duck = 1 - .6 * np.clip(ve * 3, 0, 1)
music *= duck
sfx_d = sfx * (1 - .35 * np.clip(ve * 3, 0, 1))

def norm(x, peak): return x / (np.abs(x).max() + 1e-9) * peak
mix = voice * 1.0 + norm(music, .32) + norm(sfx_d, .55)
# estéreo con un poco de anchura en música/efectos
side = norm(lp(rng.standard_normal(N), 4000) * 0, 1)
L = mix + .04 * np.roll(music, 300); R = mix - .04 * np.roll(music, 300)
st = np.stack([L, R], 1); st = st / np.abs(st).max() * .95
st[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
sf.write(str(D / "mezcla_raw.wav"), st, SR)
sf.write(str(D / "voz_sola.wav"), voice, SR)
print("ok", N / SR)
