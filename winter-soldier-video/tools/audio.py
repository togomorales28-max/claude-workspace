"""Música original + diseño sonoro sintetizados por código (sin samples de terceros)
y mezcla final con la narración (ducking automático). Salida: public/audio/mix.wav

Todos los tiempos están sincronizados con src/lib/time.ts y las escenas."""
import json, pathlib, wave
import numpy as np
from scipy import signal

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, DUR = 48000, 65.0
N = int(SR * DUR)
rng = np.random.default_rng(2026)
_CAP = json.load(open(ROOT / "src/data/captions.json"))
def cue(scene, word, nth=0):
    """Segundo en que la voz dice `word` (mismo criterio que src/lib/cues.ts)."""
    cl = lambda x: x.strip("¿?¡!.,…").lower()
    hits = [w["s"] for b in _CAP["blocks"] if b["scene"] == scene for w in b["words"] if cl(w["t"]) == cl(word)]
    return hits[nth]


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

def ice_crack(sec=1.4, seed=0):
    """Hielo que se rompe: crujido inicial + chasquidos + tintineo de esquirlas."""
    r = np.random.default_rng(seed); t = tt(sec); x = np.zeros(len(t), np.float32)
    snap = hp(noise(0.06), 1500) * np.exp(-tt(0.06) * 70) * 2.2; x[: len(snap)] += snap
    for _ in range(40):
        i = int(r.random() ** 2 * len(t) * 0.7); L = int(0.004 * SR)
        x[i:i + L] += hp(r.standard_normal(L).astype(np.float32), 2500)[: len(x[i:i + L])] * (0.4 + r.random()) * np.exp(-i / SR * 4)
    for _ in range(16):
        f = 2500 + r.random() * 5000; i = int(0.05 * SR + r.random() * 0.8 * SR); L = int(0.25 * SR)
        seg = np.sin(2 * np.pi * f * tt(0.25)) * np.exp(-tt(0.25) * 22) * 0.18
        x[i:i + L] += seg[: len(x[i:i + L])]
    body = bp(noise(sec), 300, 2000) * np.exp(-t * 9) * 0.7
    return (x + body + sub_boom(sec, 70, 30) * 0.5).astype(np.float32)
def freeze_swell(sec=1.5):
    t = tt(sec); x = np.zeros(len(t), np.float32)
    for f in [1760, 2217, 2637, 3520]: x += np.sin(2 * np.pi * f * t + f) * (t / sec) ** 2
    return (x * 0.06 + whoosh(sec, True, 2000, 12000) * 0.5).astype(np.float32)
def choir(notes, sec):
    """Coro sintético (pulso glotal + formantes 'aah'): misterio épico."""
    t = tt(sec); x = np.zeros((len(t), 2), np.float32)
    for m in notes:
        for d, ch in [(-0.07, 0), (0.07, 1), (0.0, 0), (0.0, 1)]:
            f = midi(m + d) * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t + m))
            src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR)
            v = sum(bp(src, fc * 0.85, fc * 1.15, 2) * g for fc, g in [(700, 1.0), (1220, 0.5), (2600, 0.25)])
            x[:, ch] += v * 0.35
    e = np.minimum(1, t / 0.8) * np.minimum(1, (sec - t) / 0.6)
    return (x * e[:, None]).astype(np.float32)

# ---------------------------------------------------------------- MÚSICA (120 BPM, Re menor: épica y misteriosa)
BPM = 120; BEAT = 60 / BPM; BAR = BEAT * 4
CHORDS = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]]  # Dm, Bb, C, A
def pad_chord(notes, sec, bright=1.0):
    t = tt(sec); x = np.zeros((len(t), 2), np.float32)
    for m in notes + [notes[0] + 12]:
        for d, ch in [(-0.08, 0), (0.08, 1), (0.0, 0), (0.0, 1)]:
            x[:, ch] += signal.sawtooth(2 * np.pi * midi(m + d) * t + rng.random() * 6) * 0.12
    x = lp(x, 700 + 1600 * bright, 2)
    e = np.minimum(1, t / 0.5) * np.minimum(1, (sec - t) / 0.3)
    return (x * e[:, None]).astype(np.float32)
def bass_note(m, sec):
    t = tt(sec); f = midi(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * signal.sawtooth(2 * np.pi * f * t)
    return (lp(x, 380) * env_adsr(len(t), 0.004, 0.2, 0.5, 0.05) * 0.8).astype(np.float32)
def kick(): sec = 0.45; t = tt(sec); return (np.sin(2 * np.pi * (48 + 110 * np.exp(-t * 28)) * t) * np.exp(-t * 7)).astype(np.float32)
def tom(f=85): sec = 0.8; t = tt(sec); return (np.sin(2 * np.pi * (f + 40 * np.exp(-t * 15)) * t) * np.exp(-t * 4.5) + lp(noise(sec), 500) * np.exp(-t * 20) * 0.4).astype(np.float32)
def hat(): sec = 0.06; t = tt(sec); return (hp(noise(sec), 7000) * np.exp(-t * 90)).astype(np.float32)
def bell(m, sec=1.6): t = tt(sec); f = midi(m); return ((np.sin(2*np.pi*f*t) + 0.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*3) + 0.25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*6)) * np.exp(-t * 2.2) * 0.3).astype(np.float32)

music = buf(); drums = buf()
t_all = np.arange(N) / SR
drone = (np.sin(2 * np.pi * midi(38) * t_all) * 0.35 + np.sin(2 * np.pi * midi(26) * t_all) * 0.3) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * t_all))
music += np.stack([drone, drone], 1).astype(np.float32) * 0.5
def section(a, b, intensity, half=False, bells=False, choir_on=False):
    bar0 = int(round(a / BAR))
    for k in range(int(round((b - a) / BAR))):
        t0 = a + k * BAR; ch = CHORDS[(bar0 + k) % 4]
        place(music, pad_chord(ch, BAR + 0.05, 0.3 + intensity * 0.6), t0, 0.5)
        if choir_on: place(music, choir([ch[0] + 12, ch[2] + 12], BAR + 0.05), t0, 0.22)
        for s8 in range(8):
            if half and s8 % 2: continue
            place(music, bass_note(ch[0] - 12, BEAT / 2), t0 + s8 * BEAT / 2, 0.5 * (0.5 + 0.5 * intensity))
        for bt in range(4):
            tb = t0 + bt * BEAT
            if bt in (0, 2) or (intensity > 0.8 and not half): place(drums, kick(), tb, 0.85)
            if bt == 0 or (bt == 2 and intensity > 0.6): place(drums, tom(70 if bt == 0 else 95), tb, 0.5 * intensity)
            if intensity > 0.5:
                for h in range(2): place(drums, hat(), tb + h * BEAT / 2, 0.08 * intensity, 0.4)
        if bells:
            for s4 in range(4): place(music, bell(ch[s4 % 3] + 24), t0 + s4 * BEAT, 0.25, -0.4 + s4 * 0.25)
# intro: drone + campanas heladas
for i in range(5): place(music, bell([74, 77, 81, 77, 74][i] , 2.0), 0.3 + i * 0.9, 0.3, (-0.3 if i % 2 else 0.3))
section(6, 16, 0.45, half=True, bells=True)
section(16, 26, 0.75)
section(26, 38, 0.55, half=True, choir_on=True)
section(38, 50, 0.95, choir_on=True)
section(50, 60, 0.85, half=True, choir_on=True)
place(music, choir([62, 69, 74], 5.0), 60.0, 0.3)
place(music, pad_chord(CHORDS[0], 5.0, 0.8), 60.0, 0.5)

# ---------------------------------------------------------------- SFX sincronizados
sfx = buf()
place(sfx, wind(65), 0, 0.12)                                       # viento de fondo continuo (bucle)
place(sfx, sub_boom(2.5, 45, 25), 0.0, 0.5)
for i, a0 in enumerate([0.9, 1.05, 1.2, 1.35]): place(sfx, clunk(), a0, 0.7, [-0.6, -0.2, 0.2, 0.6][i])
place(sfx, freeze_swell(1.2), 1.4, 0.6); place(sfx, impact(1.4), 2.6, 0.6)
T = cue("s1", "Soldado"); place(sfx, impact(1.6), T, 0.6); place(sfx, ice_crack(1.2, 1), T, 0.45)
for c in [6.0, 37.2]: place(sfx, whoosh(0.5), c - 0.5, 0.9); place(sfx, impact(1.4), c, 0.6)
place(sfx, whoosh(0.5), 16.0, 0.9); place(sfx, impact(1.2), 16.5, 0.7)
# Escena 2
place(sfx, blip(880), 7.2, 0.4); place(sfx, wind(10, 7) * np.linspace(0.3, 1.4, 10 * SR)[:, None], 6.0, 0.4)
W0 = cue("s2", "invierno")
for i in range(3): place(sfx, tick(2200 + i * 300), W0 + 0.2 + i, 0.4)
BALL = cue("s2", "balón") - 0.25; place(sfx, whoosh(0.4, False), BALL - 0.1, 0.8); place(sfx, ice_crack(1.0, 2), BALL, 0.4)
# Escena 3: balón en cámara lenta (zumbido de espiral) + gráficos
t3 = tt(11); hum = (np.sin(2 * np.pi * 55 * t3) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t3)) * 0.25 + lp(noise(11), 300) * 0.3).astype(np.float32)
place(sfx, hum, 16.5, 0.5)
for w in ["Mide", "pesa", "posee"]: place(sfx, whoosh(0.35, False), cue("s3", w) - 0.15, 0.6); place(sfx, blip(1300, 0.25), cue("s3", w), 0.35)
# Escena 4: archivo + título congelado
place(sfx, whoosh(0.6), 26.0, 0.8); place(sfx, power_on(0.5), 26.6, 0.5)
proj = (np.sign(np.sin(2 * np.pi * 24 * tt(10))) * 0.5 + 0.5) * hp(noise(10), 3000) * 0.05
place(sfx, proj.astype(np.float32), 26.6, 0.4)                           # proyector de archivo
NAME = cue("s4", "Films") - 0.1
place(sfx, freeze_swell(1.2), NAME - 1.0, 0.8); place(sfx, ice_crack(1.8, 3), NAME + 0.2, 0.9); place(sfx, sub_boom(2.5, 55, 25), NAME + 0.2, 0.8)
for i, w in enumerate(["fuerza", "brazo", "inviernos"]): place(sfx, ice_crack(0.6, 10 + i) * 0.5, cue("s4", w), 0.5)
# Escena 5: pizarra
PASS, LAT, DIVE = cue("s5", "pase"), cue("s5", "lateral"), cue("s5", "zona") - 0.5
place(sfx, tick(1500), PASS - 1.1, 0.6)                                # snap
place(sfx, whoosh(0.75, True, 400, 5000), PASS, 0.7); place(sfx, clack(), PASS + 0.75, 0.6)
place(sfx, whoosh(0.45, False), LAT, 0.7); place(sfx, clack(), LAT + 0.45, 0.5)
place(sfx, riser(0.9), DIVE, 0.6); place(sfx, explosion(2.5), DIVE + 0.9, 0.7)
place(sfx, lp(crowd(5, 1.0, 9), 2500) * np.linspace(1, 0.2, 5 * SR)[:, None], DIVE + 0.9, 0.6)
# repetición en cámara lenta: rebobinado + impacto grave con el pilón
RP = DIVE + 1.2
place(sfx, whoosh(0.5, False), RP - 0.15, 0.55)
place(sfx, lp(explosion(2.0), 700), 49.3, 0.65)
place(sfx, lp(crowd(13, 0.35, 8), 1500), 37.2, 0.35)
# Escena 6: impactos de hielo
place(sfx, impact(1.6), 50.6, 0.6)
for i, w in enumerate(["pase", "carrera", "recepción"]):
    h = cue("s6", w); place(sfx, whoosh(0.35, True, 800, 6000), h - 0.35, 0.6); place(sfx, ice_crack(1.4, 20 + i), h, 1.0)
# Escena 7: pared de hielo
place(sfx, riser(1.0), 60.0, 0.8); place(sfx, ice_crack(2.2, 30), 61.0, 1.2); place(sfx, explosion(2.5), 61.0, 0.7)
place(sfx, sub_boom(3.0, 50, 22), cue("s7", "despierta"), 1.0)
place(sfx, freeze_swell(0.8)[::-1].copy(), 64.2, 0.6)                    # ventisca de vuelta al inicio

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
