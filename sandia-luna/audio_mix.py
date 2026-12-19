"""Música de misterio progresiva + efectos de sonido, sintetizados aquí (sin muestras externas:
libres de derechos por construcción), mezclados con la narración y con ducking bajo la voz.

Uso: .venv/bin/python audio_mix.py  ->  public/mezcla.wav
"""
import subprocess
import numpy as np

SR = 48000
DUR = 45.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR


def buf():
    return np.zeros((2, N))


def place(dst, sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    dst[0, i:i + len(sig)] += sig * l * 1.414
    dst[1, i:i + len(sig)] += sig * r * 1.414


def env(n, a=0.005, r=0.2, curve=3.0):
    x = np.arange(n) / SR
    e = np.minimum(1, x / max(a, 1e-4)) * np.exp(-curve * x / max(r, 1e-4))
    return e


def lp(x, cutoff):
    """Filtro paso bajo de un polo (cutoff puede ser array)."""
    a = np.exp(-2 * np.pi * np.asarray(cutoff) / SR) * np.ones_like(x)
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def lp_fast(x, cutoff, order=2):
    from scipy.signal import butter, sosfilt
    sos = butter(order, cutoff, 'low', fs=SR, output='sos')
    return sosfilt(sos, x)


def hp_fast(x, cutoff, order=2):
    from scipy.signal import butter, sosfilt
    sos = butter(order, cutoff, 'high', fs=SR, output='sos')
    return sosfilt(sos, x)


def bp_fast(x, lo, hi, order=2):
    from scipy.signal import butter, sosfilt
    sos = butter(order, [lo, hi], 'band', fs=SR, output='sos')
    return sosfilt(sos, x)


def reverb(st, wet=0.3, size=1.0):
    """Reverb sencilla: convolución con ruido exponencial decreciente (estéreo decorrelado)."""
    from scipy.signal import fftconvolve
    L = int(SR * 2.8 * size)
    out = np.empty_like(st)
    for ch in range(2):
        ir = rng.standard_normal(L) * np.exp(-np.arange(L) / (SR * 0.55 * size))
        ir = lp_fast(ir, 6000)
        ir /= np.sqrt(np.sum(ir ** 2))
        out[ch] = fftconvolve(st[ch], ir)[:N]
    return st * (1 - wet) + out * wet


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def pluck(f, dur=1.2, bright=0.6):
    n = int(SR * dur)
    x = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * x) for k in range(6))
    return s * env(n, 0.003, dur * 0.35)


def pad(freqs, dur, attack=1.5, release=1.5):
    n = int(SR * dur)
    x = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for d in (-0.12, 0.0, 0.13):
            ph = rng.uniform(0, 2 * np.pi)
            saw = 2 * ((x * f * (1 + d / 100) + ph / 6.28) % 1) - 1
            s += saw
    s = lp_fast(s, 1400)
    e = np.minimum(1, x / attack) * np.minimum(1, (dur - x) / release)
    return s * np.clip(e, 0, 1) / (len(freqs) * 3)


def noise(dur):
    return rng.standard_normal(int(SR * dur))


# ======================================================================= MÚSICA
mus = buf()
# 1. dron grave continuo (La)
drone = np.zeros(N)
for f, g in ((55, 1.0), (82.41, 0.55), (110, 0.35)):
    lfo = 1 + 0.003 * np.sin(2 * np.pi * 0.07 * t_all + f)
    drone += g * np.sin(2 * np.pi * np.cumsum(f * lfo) / SR)
drone *= 0.22 * np.clip(t_all / 1.5, 0, 1) * np.clip((45 - t_all) / 2.5, 0, 1)
place(mus, drone, 0, 1.0)
# viento cósmico: ruido filtrado que se abre con la tensión
wind = lp_fast(noise(DUR), 500) * (0.05 + 0.08 * np.clip((t_all - 9) / 6, 0, 1) * (t_all < 15) + 0.05 * (t_all > 23))
place(mus, wind, 0, 1.0, -0.3)
place(mus, np.roll(wind, 9000), 0, 1.0, 0.3)

# 2. arpegio de misterio (desde 3 s; se densifica en 15 s y 23 s)
bpm = 96
beat = 60 / bpm
prog = [[57, 60, 64, 71], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 66]]  # Am(add9)  Fmaj7  Cmaj7  G
t = 3.0
step = 0
while t < 40.2:
    bar = int((t - 3.0) / (beat * 4)) % 4
    notes = prog[bar]
    dens = 2 if t < 15 else (4 if t < 23 else 4)
    if (step % (4 // (dens // 2 if dens > 2 else 1))) == 0 or dens == 4:
        n = notes[step % 4] + (12 if (step // 4) % 2 and t > 23 else 0)
        g = 0.07 if t < 15 else (0.09 if t < 23 else 0.11)
        if t > 9 and t < 15:
            n += 1 if step % 8 == 7 else 0  # nota extraña: tensión
        place(mus, pluck(midi(n), 1.4), t, g, 0.5 * np.sin(step))
    t += beat / 2
    step += 1

# 3. pad de acordes desde 15 s (crece), clímax 33-40
for k in range(int((40.5 - 15) / (beat * 4)) + 1):
    t0 = 15 + k * beat * 4
    if t0 > 40.5:
        break
    notes = prog[k % 4]
    g = 0.10 if t0 < 23 else (0.16 if t0 < 33 else 0.22)
    place(mus, pad([midi(x - 12) for x in notes[:3]], beat * 4 + 1.2, 0.8, 1.0), t0, g)
# acorde final sostenido
place(mus, pad([midi(45), midi(52), midi(57), midi(60), midi(64)], 4.8, 0.4, 3.0), 40.6, 0.26)

# 4. pulso tipo latido (9-15 tensión, 23-40 motor del timelapse)
def kick():
    n = int(SR * 0.45)
    x = np.arange(n) / SR
    f = 42 + 90 * np.exp(-x * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.35, 4)


t = 9.3
while t < 40.2:
    if 9.3 <= t < 15 or t >= 23.6:
        g = 0.28 if t < 15 else 0.33
        place(mus, kick(), t, g)
        if 9.3 <= t < 15:
            place(mus, kick(), t + 0.22, g * 0.6)
    t += beat * (2 if t < 15 else 1)

# 5. hats suaves en el timelapse
t = 23.6
while t < 40:
    h = hp_fast(noise(0.06), 7000) * env(int(SR * 0.06), 0.001, 0.03)
    place(mus, h, t + beat / 2, 0.06, 0.4)
    t += beat

mus = reverb(mus, 0.35, 1.2)

# ======================================================================= EFECTOS
sfx = buf()


def whoosh(dur=0.8, lo=200, hi=3000, rev=False):
    n = int(SR * dur)
    x = np.linspace(0, 1, n)
    s = noise(dur)
    f = lo + (hi - lo) * (x if not rev else 1 - x) ** 1.5
    out = lp(s, f) - lp(s, f * 0.35)
    return 2.5 * out * np.sin(np.pi * x) ** 1.2


def tone(f, dur, a=0.005, r=0.3, harm=(1,), curve=3):
    n = int(SR * dur)
    x = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * h * x) / (i + 1) for i, h in enumerate(harm)) * env(n, a, r, curve)


def sweep(f0, f1, dur):
    n = int(SR * dur)
    f = np.geomspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.linspace(0, 1, n))


def boom(dur=2.5):
    n = int(SR * dur)
    x = np.arange(n) / SR
    f = 32 + 60 * np.exp(-x * 6)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * lp_fast(noise(dur), 200)) * env(n, 0.01, dur * 0.4, 3)


# apertura
place(sfx, boom(3.0), 0.0, 0.55)
place(sfx, whoosh(1.4, 3000, 200), 0.0, 0.25)
# la sandía se contrae en semilla
place(sfx, sweep(900, 120, 0.6), 2.45, 0.14)
place(sfx, tone(1500, 0.4, r=0.2, harm=(1, 2.01)), 3.02, 0.12)
# barridos de escáner del corte
for a in (2.7, 14.6, 22.8, 40.2):
    place(sfx, whoosh(0.9, 400, 5000), a, 0.28, -0.4)
    place(sfx, sweep(300, 2400, 0.8) * 0.5, a, 0.08, 0.4)
# guante: servos del traje
for a, p in ((3.05, 0.5), (4.95, 0.5), (6.75, 0.4), (29.4, -0.2), (31.7, 0.3)):
    s = bp_fast(noise(0.45), 600, 1800) * (0.6 + 0.4 * np.sin(np.linspace(0, 40, int(SR * 0.45)))) * np.sin(np.linspace(0, np.pi, int(SR * 0.45)))
    place(sfx, s, a, 0.12, p)
# semilla presionada: golpe sordo + crujido de polvo
place(sfx, lp_fast(noise(0.35), 300) * env(int(SR * 0.35), 0.002, 0.15), 4.45, 0.7)
place(sfx, bp_fast(noise(0.5), 1500, 6000) * env(int(SR * 0.5), 0.003, 0.2) * (rng.random(int(SR * 0.5)) > 0.85), 4.5, 0.35)
# gotas
for i in range(9):
    land = 5.45 + i * 0.13 + np.sqrt(2 * 0.5 / 1.62)
    place(sfx, sweep(700 + 120 * (i % 3), 2200, 0.07) * 0.9, land, 0.16, -0.1 + 0.05 * i)
# alerta
for k in range(3):
    place(sfx, tone(880, 0.16, r=0.12, harm=(1, 3)), 7.15 + k * 0.42, 0.13)
    place(sfx, tone(660, 0.16, r=0.12, harm=(1, 3)), 7.33 + k * 0.42, 0.13)
# ebullición: burbujas
for k in range(160):
    a = rng.uniform(9.3, 13.3)
    dens = 1 - max(0, (a - 11.6) / 1.8)
    if rng.random() > dens:
        continue
    f0 = rng.uniform(400, 1300)
    place(sfx, sweep(f0, f0 * 2.4, rng.uniform(0.03, 0.08)), a, 0.05, rng.uniform(-0.5, 0.5))
hiss = hp_fast(noise(5.0), 3000) * np.sin(np.linspace(0, np.pi, int(SR * 5))) ** 0.5
place(sfx, hiss, 9.3, 0.05)
# congelación: crujidos de hielo
for k in range(70):
    a = rng.uniform(11.4, 14.3)
    c = hp_fast(noise(0.02), 2500) * env(int(SR * 0.02), 0.0005, 0.008)
    place(sfx, c, a, rng.uniform(0.08, 0.2), rng.uniform(-0.6, 0.6))
place(sfx, sweep(3000, 6000, 2.5) * 0.4, 11.6, 0.04)
# invernadero: anillo base
place(sfx, lp_fast(noise(0.5), 400) * env(int(SR * 0.5), 0.005, 0.2) + tone(110, 0.5, r=0.3, harm=(1, 2.7, 5.1)) * 0.5, 15.45, 0.45)
# paneles: cascada de "clics" satisfactorios (uno por panel, como en la animación)
order = np.sort(rng.random(140))
for k, o in enumerate(order):
    a = 15.9 + o * 3.0 + 0.12
    f = 1800 + 900 * (k % 5) / 4
    click = (tone(f, 0.05, a=0.0005, r=0.02, harm=(1, 2.3)) + 0.4 * hp_fast(noise(0.05), 4000) * env(int(SR * 0.05), 0.0005, 0.01))
    place(sfx, click, a, 0.06, rng.uniform(-0.7, 0.7))
# sellado + presurización
place(sfx, boom(1.2), 19.3, 0.35)
place(sfx, tone(1320, 0.8, r=0.5, harm=(1, 2.01, 3.02)), 19.35, 0.08)
pres = bp_fast(noise(1.4), 2000, 9000) * np.linspace(0.2, 1, int(SR * 1.4)) * np.sin(np.linspace(0, np.pi, int(SR * 1.4))) ** 0.4
place(sfx, pres, 19.4, 0.18)
# agua llenando el tanque
glug = lp_fast(noise(0.95), 700) * (0.5 + 0.5 * np.sin(np.linspace(0, 60, int(SR * 0.95))) ** 2) * np.sin(np.linspace(0, np.pi, int(SR * 0.95)))
place(sfx, glug, 20.0, 0.35, -0.5)
# sustrato
place(sfx, whoosh(0.8, 150, 1200), 20.6, 0.25)
# luces: clics + zumbido
for i in range(8):
    place(sfx, tone(2600, 0.03, a=0.0005, r=0.01), 21.2 + i * 0.07, 0.12, -0.6 + i * 0.17)
hum = (np.sin(2 * np.pi * 100 * np.arange(int(SR * 1.6)) / SR) + 0.3 * np.sin(2 * np.pi * 200 * np.arange(int(SR * 1.6)) / SR)) * np.minimum(1, np.linspace(0, 6, int(SR * 1.6))) * np.linspace(1, 0, int(SR * 1.6))
place(sfx, hum, 21.25, 0.05)
# todo listo: campanita
for i, n in enumerate((72, 76, 79, 84)):
    place(sfx, tone(midi(n), 0.9, r=0.5, harm=(1, 2, 3)), 22.6 + i * 0.07, 0.07)
# timelapse: tic por día
prev = -1
for k in range(int(9.4 * 60)):
    tt = 23.6 + k / 60
    d = int(70 * min(1, (tt - 23.6) / 9.2)) if tt < 33 else int(70 + 20 * (1 - (1 - min(1, (tt - 33) / 3.8)) ** 3))
    if d != prev and tt < 37:
        place(sfx, tone(3200, 0.02, a=0.0003, r=0.008), tt, 0.05, 0.6)
        prev = d
# brotes y hojas: pequeños "pops"
for k in range(16):
    a = 25.4 + k * 0.38 + rng.uniform(0, 0.1)
    place(sfx, sweep(300, 900, 0.09), a, 0.06, rng.uniform(-0.5, 0.5))
# flores abriéndose
for a in (28.2, 28.6):
    for i, n in enumerate((79, 83, 86)):
        place(sfx, tone(midi(n), 0.6, r=0.35, harm=(1, 2.01)), a + i * 0.05, 0.05)
# polen: brillo
sh = sum(np.sin(2 * np.pi * f * np.arange(int(SR * 1.8)) / SR) for f in (3520, 4186, 5274)) * np.sin(np.linspace(0, np.pi, int(SR * 1.8))) * (rng.random(int(SR * 1.8)) > 0.5)
place(sfx, sh, 30.1, 0.03)
# la sandía crece: swell tonal
grow = sweep(70, 220, 4.2) + 0.3 * sweep(140, 440, 4.2)
place(sfx, grow, 32.6, 0.18)
place(sfx, boom(1.5), 36.6, 0.25)
# contador de costo + "ka-ching"
for k in range(60):
    a = 37.5 + 2.1 * (k / 60) ** 0.7
    place(sfx, tone(2400 + 10 * k, 0.02, a=0.0003, r=0.008), a, 0.06, 0.5)
for i, n in enumerate((88, 93)):
    place(sfx, tone(midi(n), 1.0, r=0.6, harm=(1, 2.76, 5.4)), 39.6 + i * 0.09, 0.12, 0.5)
# final: el invernadero se desarma y la sandía despega
place(sfx, whoosh(1.4, 200, 4000), 40.4, 0.35)
for k in range(40):
    place(sfx, tone(rng.uniform(1500, 2600), 0.04, a=0.0005, r=0.015), 40.4 + rng.uniform(0, 1.0), 0.04, rng.uniform(-0.8, 0.8))
place(sfx, sweep(120, 600, 1.4), 40.3, 0.15)
place(sfx, boom(3.5), 41.3, 0.6)
place(sfx, whoosh(1.2, 4000, 300), 41.25, 0.2)

sfx = reverb(sfx, 0.2, 0.7)

# ======================================================================= VOZ + DUCKING
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voz/narracion.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
voz = np.frombuffer(raw, dtype=np.float32).astype(np.float64)[:N]
voz = np.pad(voz, (0, N - len(voz)))
# ecualización ligera: presencia + quitar graves
voz = hp_fast(voz, 90) + 0.25 * bp_fast(voz, 2500, 5000)
envv = lp_fast(np.abs(voz), 6)
envv /= envv.max() + 1e-9
duck = 1 - 0.55 * np.clip(envv * 4, 0, 1)
duck = lp_fast(duck, 4)

mix = mus * duck * 0.35 + sfx * (0.4 + 0.15 * duck) + np.vstack([voz, voz]) * 1.0
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.9
import wave
pcm = (np.clip(mix.T, -1, 1) * 32767).astype('<i2')
with wave.open('voz/mezcla_bruta.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
# Volumen para redes: -14 LUFS, pico -1 dBTP
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'voz/mezcla_bruta.wav', '-af', 'loudnorm=I=-14:TP=-1.0:LRA=9', '-ar', str(SR), 'public/mezcla.wav'], check=True)
print('Listo: public/mezcla.wav')
