"""Música original + diseño sonoro sintetizados por código (sin samples de terceros)
y mezcla final con la narración (ducking automático). Salida: public/audio/mix.wav

Todos los tiempos están sincronizados con src/lib/time.ts y las escenas."""
import json, pathlib, wave
import numpy as np
from scipy import signal

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, DUR = 48000, 50.0
N = int(SR * DUR)
rng = np.random.default_rng(2026)
_CAP = json.load(open(ROOT / "src/data/captions.json"))
def cue(scene, word, nth=0):
    """Segundo en que la voz dice `word` (mismo criterio que src/lib/cues.ts)."""
    cl = lambda x: x.strip("¿?¡!.,…").lower()
    hits = [w["s"] for b in _CAP["blocks"] if b["scene"] == scene for w in b["words"] if cl(w["t"]) == cl(word)]
    return hits[nth]
HIT = cue("s1", "2") - 0.02
W11, L2 = cue("s2", "11"), cue("s2", "2")
CHIP0 = cue("s3", "lleva")
SB_SHOW, SB_SPIN, SB_LAND = cue("s4", "Perdía") - 0.2, cue("s4", "contra"), cue("s4", "40") + 0.1
R0, SBW = cue("s5", "si"), cue("s5", "Super")

def buf(): return np.zeros((N, 2), np.float32)
def at(t): return int(t * SR)
def env_adsr(n, a=0.005, d=0.1, s=0.0, r=0.1):
    e = np.ones(n, np.float32)
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nd: e[na:na + nd] = np.linspace(1, s, min(nd, max(0, n - na)))[: max(0, min(nd, n - na))]
    e[na + nd:] = s
    if nr and s > 0: e[-nr:] *= np.linspace(1, 0, nr)
    return e
def place(dst, x, t, gain=1.0, pan=0.0):
    i = at(t)
    if i >= N: return
    if x.ndim == 1: x = np.stack([x * np.sqrt(0.5 * (1 - pan)), x * np.sqrt(0.5 * (1 + pan))], 1)
    j = min(N, i + len(x)); dst[max(0, i):j] += gain * x[max(0, -i): j - i]
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, "low", fs=SR, output="sos"), x, axis=0).astype(np.float32)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, "high", fs=SR, output="sos"), x, axis=0).astype(np.float32)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], "band", fs=SR, output="sos"), x, axis=0).astype(np.float32)
def noise(sec): return rng.standard_normal(int(sec * SR)).astype(np.float32)
def tt(sec): return np.arange(int(sec * SR)) / SR
def midi(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- SFX
def sub_boom(sec=2.2, f0=58, f1=28):
    t = tt(sec); f = f1 + (f0 - f1) * np.exp(-t * 7)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.0)
    click = lp(noise(0.03), 2500) * np.linspace(1, 0, int(0.03 * SR))
    x[: len(click)] += click * 0.6
    return np.tanh(x * 1.6).astype(np.float32)
def impact(sec=1.6):
    x = sub_boom(sec, 70, 32) * 0.9
    body = lp(noise(sec), 900) * np.exp(-tt(sec) * 9) * 0.8
    return (x + body).astype(np.float32)
def explosion(sec=3.0):
    t = tt(sec)
    n = lp(noise(sec), 3000) * np.exp(-t * 2.2)
    rumble = lp(noise(sec), 160, 4) * np.exp(-t * 1.0) * 4
    return np.tanh((n + rumble) * 1.2 + sub_boom(sec, 60, 25)).astype(np.float32)
def whoosh(sec=0.6, up=True, lo=300, hi=6000):
    n = noise(sec); t = tt(sec)
    out = np.zeros_like(n); seg = 512
    for i in range(0, len(n), seg):
        k = i / len(n); k = k if up else 1 - k
        fc = lo * (hi / lo) ** k
        out[i:i + seg] = bp(n[i:i + seg + 0][: seg], max(60, fc * 0.6), min(SR / 2 - 100, fc * 1.6), 1)[: len(out[i:i + seg])]
    e = np.sin(np.pi * np.clip(t / sec, 0, 1)) ** (1.5 if up else 1)
    if up: e *= np.clip(t / sec, 0, 1) ** 1.5 * 1.5
    return (out * e).astype(np.float32)
def riser(sec=2.0):
    t = tt(sec); f = 200 * (8 ** (t / sec))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15
    return ((whoosh(sec, True, 200, 9000) + tone) * (t / sec) ** 2).astype(np.float32)
def clunk():  # encendido de focos de estadio
    sec = 0.9; t = tt(sec)
    x = lp(noise(sec), 1800) * np.exp(-t * 30) * 1.5 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 6) * 0.8
    hum = np.sin(2 * np.pi * 120 * t) * 0.08 * np.clip(t * 4, 0, 1) * np.exp(-t * 1.5)
    return (x + hum).astype(np.float32)
def blip(f=1200, sec=0.18):
    t = tt(sec); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 25) + 0.4 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 35)).astype(np.float32)
def tick(f=2800):
    sec = 0.05; t = tt(sec); return (hp(noise(sec), 2000) * np.exp(-t * 120) + np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * 0.6).astype(np.float32)
def clack():  # ficha que cae
    sec = 0.35; t = tt(sec)
    return (bp(noise(sec), 600, 4000) * np.exp(-t * 40) * 1.2 + np.sin(2 * np.pi * 420 * t) * np.exp(-t * 22) * 0.7 + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 15) * 0.6).astype(np.float32)
def stomp(): sec = 0.5; t = tt(sec); return (np.sin(2 * np.pi * (45 + 40 * np.exp(-t * 20)) * t) * np.exp(-t * 9) + lp(noise(sec), 300) * np.exp(-t * 25) * 0.6).astype(np.float32)
def hoof(): sec = 0.25; t = tt(sec); return (lp(noise(sec), 700) * np.exp(-t * 35) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 20) * 0.5).astype(np.float32)
def buzzer(sec=1.2):
    t = tt(sec); x = signal.sawtooth(2 * np.pi * 330 * t) * 0.5 + signal.sawtooth(2 * np.pi * 333 * t) * 0.5
    return (lp(x, 2500) * env_adsr(len(t), 0.01, 0.05, 0.9, 0.15) * 0.6).astype(np.float32)
def power_on(sec=0.6):
    t = tt(sec); f = 60 + 900 * (t / sec) ** 2
    return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.15 * np.exp(-t * 2) + hp(noise(sec), 3000) * 0.05).astype(np.float32)
def shimmer(sec=2.5):
    t = tt(sec); x = np.zeros_like(t, dtype=np.float32)
    for m in [74, 77, 81, 86, 89, 93]:
        x += np.sin(2 * np.pi * midi(m) * t + rng.random() * 6) * np.exp(-t * 1.4) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t + m))
    return (x / 6).astype(np.float32)
def crowd(sec, intensity=1.0, seed=0):
    r = np.random.default_rng(seed); n = r.standard_normal((int(sec * SR), 2)).astype(np.float32)
    body = bp(n, 250, 2200, 2)
    t = tt(sec)[:, None]
    mod = 0.75 + 0.25 * np.sin(2 * np.pi * 0.37 * t + np.array([0, 1.7])) * np.sin(2 * np.pi * 0.11 * t)
    voices = np.zeros_like(n)
    for _ in range(24):  # gritos aislados (ruido formántico)
        s = int(r.random() * (len(n) - SR)); L = int((0.3 + r.random() * 0.6) * SR)
        f = 400 + r.random() * 700
        v = bp(r.standard_normal(L).astype(np.float32), f, f * 1.6, 2) * np.hanning(L) * 2
        voices[s:s + L, r.integers(0, 2)] += v
    return ((body * mod + voices * 0.4) * intensity).astype(np.float32)
def wind(sec, seed=3):
    r = np.random.default_rng(seed); n = r.standard_normal((int(sec * SR), 2)).astype(np.float32)
    t = tt(sec)[:, None]
    return (lp(n, 500, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t + np.array([0, 2])))).astype(np.float32)
def clock_tick(): sec = 0.08; t = tt(sec); return (bp(noise(sec), 1500, 6000) * np.exp(-t * 80) * 1.2 + np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 60) * 0.5).astype(np.float32)

# ---------------------------------------------------------------- MÚSICA (120 BPM, Re menor)
BPM = 120; BEAT = 60 / BPM; BAR = BEAT * 4  # 2 s por compás → cambio visual cada 2 s
CHORDS = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]  # Dm, Bb, F, C
def pad_chord(notes, sec, bright=1.0):
    t = tt(sec); x = np.zeros((len(t), 2), np.float32)
    for m in notes + [notes[0] + 12]:
        for d, ch in [(-0.08, 0), (0.08, 1), (0.0, 0), (0.0, 1)]:
            x[:, ch] += signal.sawtooth(2 * np.pi * midi(m + d) * t + rng.random() * 6) * 0.12
    x = lp(x, 900 + 1600 * bright, 2)
    e = np.minimum(1, t / 0.35) * np.minimum(1, (sec - t) / 0.3)
    return (x * e[:, None]).astype(np.float32)
def bass_note(m, sec):
    t = tt(sec); f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * signal.sawtooth(2 * np.pi * f * t)
    return (lp(x, 420) * env_adsr(len(t), 0.004, 0.18, 0.5, 0.05) * 0.8).astype(np.float32)
def kick(): sec = 0.45; t = tt(sec); return (np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 28)) * t) * np.exp(-t * 7)).astype(np.float32)
def tom(f=85): sec = 0.7; t = tt(sec); return (np.sin(2 * np.pi * (f + 40 * np.exp(-t * 15)) * t) * np.exp(-t * 5) + lp(noise(sec), 500) * np.exp(-t * 20) * 0.4).astype(np.float32)
def clap(): sec = 0.25; t = tt(sec); e = np.exp(-t * 30) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 40) * (t > 0.012); return (bp(noise(sec), 900, 5000) * e).astype(np.float32)
def hat(): sec = 0.06; t = tt(sec); return (hp(noise(sec), 7000) * np.exp(-t * 90)).astype(np.float32)
def pluck(m, sec=0.3): t = tt(sec); return (signal.square(2 * np.pi * midi(m) * t, 0.3) * np.exp(-t * 12) * 0.25).astype(np.float32)

music = buf(); drums = buf()
# Drone base continuo (también cierra el bucle)
t_all = np.arange(N) / SR
drone = (np.sin(2 * np.pi * midi(38) * t_all) * 0.35 + np.sin(2 * np.pi * midi(26) * t_all) * 0.3) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * t_all))
music += np.stack([drone, drone], 1).astype(np.float32) * 0.5
# Pulso de suspense en la intro
for i in range(int(3.0 / (BEAT / 2))): place(music, pluck(62 if i % 4 else 69, 0.25), i * BEAT / 2, 0.35 * (0.4 + i / 12), (-0.3 if i % 2 else 0.3))
# Secciones
def section(a, b, intensity, half=False, arp=False):
    bar0 = int(round(a / BAR))
    for k in range(int(round((b - a) / BAR))):
        t0 = a + k * BAR; ch = CHORDS[(bar0 + k) % 4]
        place(music, pad_chord(ch, BAR + 0.05, 0.4 + intensity * 0.6), t0, 0.55)
        for s in range(8):  # ostinato de bajo en corcheas
            if half and s % 2: continue
            place(music, bass_note(ch[0] - 12 + (12 if s in (3, 6) and intensity > 0.6 else 0), BEAT / 2), t0 + s * BEAT / 2, 0.55 * (0.6 + 0.4 * intensity))
        for bt in range(4):
            tb = t0 + bt * BEAT
            if not half or bt in (0, 2): place(drums, kick(), tb, 0.9)
            if bt in (1, 3) and intensity > 0.75 and not half: place(drums, clap(), tb, 0.35)
            if bt == 0 or (bt == 2 and intensity > 0.5): place(drums, tom(80 if bt == 0 else 100), tb, 0.45 * intensity)
            for h in range(4 if intensity > 0.5 else 2): place(drums, hat(), tb + h * BEAT / (4 if intensity > 0.5 else 2), 0.12 * intensity, 0.4)
        if arp:
            for s in range(16): place(music, pluck(ch[s % 3] + 24, 0.2), t0 + s * BEAT / 4, 0.22, -0.5 + (s % 4) / 3)
section(4, 10, 0.55)
section(10, 18, 0.7)
section(18, 28, 0.95)
section(28, 36, 0.7, half=True, arp=True)
section(36, 44, 0.85, half=True)
# Escena 6: taikos en cámara lenta
for k in range(8): place(drums, tom(60), 36 + k * 1.0, 0.9); place(drums, sub_boom(1.0, 50, 30), 36 + k * 1.0, 0.25)
# Escena 7: congelado → solo pad filtrado + reloj
place(music, lp(pad_chord(CHORDS[0], 5.4, 0.2), 500), 44.0, 0.6)
# Pausa dramática (2.95–3.25): silencio de la música
fade = np.ones(N, np.float32); a0, a1, a2 = at(HIT - 0.4), at(HIT - 0.25), at(HIT)
fade[a0:a1] = np.linspace(1, 0, a1 - a0); fade[a1:a2] = 0
music *= fade[:, None]; drums *= fade[:, None]

# ---------------------------------------------------------------- SFX sincronizados
sfx = buf()
place(sfx, sub_boom(2.5, 45, 25), 0.0, 0.5)                       # apertura
for i, a in enumerate([1.0, 1.16, 1.32, 1.48]): place(sfx, clunk(), a, 0.8, [-0.6, -0.2, 0.2, 0.6][i])
place(sfx, whoosh(0.55), 1.4, 0.6, -0.5); place(sfx, whoosh(0.55), 1.45, 0.6, 0.5)   # cascos
place(sfx, impact(1.2), 2.25, 0.5)                                 # cascos se plantan
place(sfx, sub_boom(3.0, 62, 24), HIT, 1.3); place(sfx, impact(1.6), HIT, 0.7)  # GOLPE DE BAJO
# Cortes de escena
for c in [4.0, 36.0, 44.0]: place(sfx, whoosh(0.5), c - 0.5, 0.9); place(sfx, impact(1.4), c, 0.75)
place(sfx, whoosh(0.5), 9.5, 0.9); place(sfx, impact(1.4), 10.0, 0.8)
for c in [18.0, 28.0]: place(sfx, riser(1.6), c - 1.6, 0.8); place(sfx, explosion(3.0), c, 1.0)  # transiciones explosivas
# Escena 2
place(sfx, blip(880), 4.55, 0.5, -0.3); place(sfx, blip(1320), 4.85, 0.5, 0.3)
place(sfx, riser(1.2) * 0.6, 5.2, 0.6)
place(sfx, whoosh(0.4, False), W11 - 0.17, 0.8, -0.6); place(sfx, whoosh(0.4, False), W11 - 0.05, 0.8, 0.6)
for i in range(11): place(sfx, tick(2400 + i * 60), W11 + i * 0.075, 0.35)
place(sfx, impact(1.0), W11 + 1.08, 0.6); place(sfx, blip(1600, 0.25), L2, 0.5)
# Escena 3: fichas + pisadas del oso
for i in range(8): place(sfx, clack(), CHIP0 + i * 0.3 + 0.38, 0.9, -0.6 + i * 0.17); place(sfx, tick(3000 + i * 150), CHIP0 + i * 0.3 + 0.25, 0.25)
ph = lambda L: L * 0.9
for k in range(1, 30):
    tstep = 10 + (k * 0.5) / 0.9  # dos apoyos por ciclo
    if tstep < 18: place(sfx, stomp(), tstep, 0.55)
place(sfx, whoosh(0.4), 11.6, 0.5); place(sfx, whoosh(0.4), 13.6, 0.5); place(sfx, whoosh(0.4), 15.6, 0.5)
place(sfx, impact(1.2), cue("s3", "Y"), 0.5)
# Escena 4: viento, cascos, marcador, estadio
place(sfx, wind(10), 18, 0.18)
for k in range(1, 60):
    th = 18 + k / (1.7 * 2)
    if th < 28: place(sfx, hoof(), th, 0.4, (-0.3 if k % 2 else 0.3))
place(sfx, power_on(), SB_SHOW, 0.7)
for k in range(int((SB_LAND - SB_SPIN) / 0.05)): place(sfx, tick(1800 + (k % 5) * 200), SB_SPIN + k * 0.05, 0.22)
place(sfx, buzzer(1.3), SB_LAND, 0.6); place(sfx, impact(1.6), SB_LAND, 0.8)
place(sfx, crowd(4.0, 1.0, 1) * np.minimum(1, np.linspace(0, 6, int(4.0 * SR)))[:, None] * np.linspace(1, 0.3, int(4.0 * SR))[:, None], SB_LAND, 0.55)
place(sfx, crowd(10, 0.25, 2), 18, 0.35)
# Escena 5
for i in range(4): place(sfx, blip(660 * 2 ** (i / 4), 0.3), R0 + i * (SBW - R0) / 4, 0.45)
place(sfx, shimmer(2.5), SBW, 0.8); place(sfx, impact(1.4), SBW, 0.6)
# Escena 6: estadio, cámara lenta
place(sfx, lp(crowd(8, 0.9, 5), 1800), 36, 0.45)
for c in [38.0, 41.2, 42.0]: place(sfx, whoosh(0.45), c - 0.4, 0.5)
place(sfx, riser(2.0), 42.0, 0.7)
# Escena 7: congelado + cuenta regresiva
place(sfx, sub_boom(2.5, 50, 22), 44.0, 0.9)
place(sfx, lp(crowd(5.5, 0.6, 7), 400), 44.0, 0.35)
for i in range(5): place(sfx, clock_tick(), 44.6 + i, 0.9); place(sfx, blip(1000 if i < 4 else 1500, 0.2), 44.6 + i, 0.25)
place(sfx, whoosh(0.6, False, 200, 4000)[::-1].copy(), 49.35, 0.6)  # succión de vuelta al inicio

# ---------------------------------------------------------------- Narración + ducking
cap = json.load(open(ROOT / "src/data/captions.json")); OFF = cap["offsets"]
vo = np.zeros(N, np.float32)
for k, off in OFF.items():
    w = wave.open(str(ROOT / f"public/audio/vo/{k}.wav")); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; sr = w.getframerate(); w.close()
    if sr != SR: x = signal.resample_poly(x, SR, sr).astype(np.float32)
    i = at(off); j = min(N, i + len(x)); vo[i:j] += x[: j - i]
# Voz: realce de presencia + calidez + compresión suave
vo = hp(vo, 80) ; vo = vo + 0.35 * bp(vo, 2500, 5000) + 0.25 * lp(vo, 220)
pk = np.max(np.abs(vo)); vo = vo / pk
vo = np.sign(vo) * (1 - np.exp(-np.abs(vo) * 2.2)) / (1 - np.exp(-2.2))
venv = lp(np.abs(vo), 6, 1); venv = np.clip(venv / (venv.max() * 0.25), 0, 1)
duck = 1 - 0.55 * venv
bed = (music * 0.55 + drums * 0.7) * duck[:, None] + sfx * (1 - 0.25 * venv)[:, None]
mix = bed * 0.55 + np.stack([vo, vo], 1) * 0.62
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix /= np.max(np.abs(mix)) / 0.95
out = (mix * 32767).astype(np.int16)
w = wave.open(str(ROOT / "public/audio/mix_raw.wav"), "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes()); w.close()
print("ok")
