"""
Procedural ambient score for the NEXORA spot (20 s).

Everything is synthesised from scratch (additive pads, FM bells, plucked arp,
noise risers, sub impact, convolution reverb), so the result is 100 % original
and free of any third-party copyright.

Cue sheet (seconds) - mirrors the visual timeline in src/timeline.ts
  0.0  - 5.0   Dm(add9) pad blooms, sub drone, crystalline bells (particles gather)
  5.0          soft sub hit, Bbmaj7 - pulsing arpeggio (sphere -> network)
  10.0         Gm9 shimmer hit, arp thins out (headline)
  14.6 - 16.0  riser + "breath in" (network collapses to a point)
  16.0         impact + D(sus2) resolve (light flash, NEXORA)
  19.2 - 20.0  fade out

Usage: python3 scripts/generate-music.py public/music.wav
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = 20.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(start, attack, hold, release, curve=2.0):
    """Smooth envelope: raised-cosine attack, hold, exponential-ish release."""
    e = np.zeros(N)
    a0, a1 = start, start + attack
    h1 = a1 + hold
    r1 = h1 + release
    m = (t >= a0) & (t < a1)
    e[m] = 0.5 - 0.5 * np.cos(np.pi * (t[m] - a0) / attack)
    e[(t >= a1) & (t < h1)] = 1.0
    m = (t >= h1) & (t < r1)
    x = (t[m] - h1) / release
    e[m] = (1 - x) ** curve
    return e


def pad_voice(freq, cutoff, detune_cents=(-7, 0, 6), n_harm=14):
    """Additive 'filtered saw' voice; cutoff (Hz) can be an array over time."""
    out = np.zeros(N)
    for d in detune_cents:
        f = freq * 2 ** (d / 1200)
        ph = rng.uniform(0, 2 * np.pi)
        for n in range(1, n_harm + 1):
            fn = f * n
            if fn > 16000:
                break
            # 2-pole lowpass magnitude response at harmonic n
            g = 1.0 / np.sqrt(1 + (fn / cutoff) ** 4)
            out += (g / n) * np.sin(2 * np.pi * fn * t + ph * n)
    return out / len(detune_cents)


def chord(notes, cutoff, gain):
    s = np.zeros(N)
    for m in notes:
        s += pad_voice(midi(m), cutoff)
    return s * gain / len(notes)


def bell(start, freq, amp, decay=2.2):
    m = t >= start
    tt = t[m] - start
    idx = 2.4 * np.exp(-tt * 3.0)
    s = np.sin(2 * np.pi * freq * tt + idx * np.sin(2 * np.pi * freq * 3.5 * tt))
    s += 0.25 * np.sin(2 * np.pi * freq * 2.01 * tt) * np.exp(-tt * 4)
    out = np.zeros(N)
    atk = np.clip(tt / 0.004, 0, 1)
    out[m] = s * np.exp(-tt / decay * 2.3) * atk * amp
    return out


def pluck(start, freq, amp, decay=0.35):
    m = (t >= start) & (t < start + 2.5)
    tt = t[m] - start
    s = np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * freq * 2 * tt) * np.exp(-tt * 9)
    out = np.zeros(N)
    out[m] = s * np.exp(-tt / decay * 2.3) * np.clip(tt / 0.003, 0, 1) * amp
    return out


def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi:
        g *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))


def swept_noise(start, end, f0, f1, amp, curve=2.0):
    """Band-passed noise whose centre rises f0->f1 (overlap-add STFT)."""
    out = np.zeros(N)
    win = 2048
    hop = win // 4
    w = np.hanning(win)
    noise = rng.standard_normal(N)
    freqs = np.fft.rfftfreq(win, 1 / SR)
    i0, i1 = int(start * SR), int(end * SR)
    for i in range(i0, i1 - win, hop):
        p = (i - i0) / max(1, (i1 - i0))
        fc = f0 * (f1 / f0) ** (p ** curve)
        seg = noise[i:i + win] * w
        S = np.fft.rfft(seg)
        g = np.exp(-0.5 * (np.log2(np.maximum(freqs, 1) / fc) / 0.9) ** 2)
        out[i:i + win] += np.fft.irfft(S * g, win) * w * (p ** 1.6) * amp
    return out


def reverb_ir(seconds=4.2, damp_hz=5200, seed=0):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    tt = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-tt / seconds * 6.9)
    ir = fft_filter(ir, lo=120, hi=damp_hz)
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir ** 2))


def convolve(x, ir):
    L = len(x) + len(ir) - 1
    nfft = 1 << (L - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)
    return y[: len(x)]


def pan(x, p):
    """Equal-power pan, p in [-1, 1]."""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)])


# ---------------------------------------------------------------- pads
xf = 1.4  # chord cross-fade
dm9 = [50, 57, 60, 64, 69]            # D3 A3 C4 E4 A4
bbmaj7 = [46, 53, 57, 62, 65]         # Bb2 F3 A3 D4 F4
gm9 = [43, 50, 57, 58, 62, 69]        # G2 D3 A3 Bb3 D4 A4
dsus2 = [38, 50, 57, 62, 64, 69, 76]  # D2 D3 A3 D4 E4 A4 E5

cut1 = 300 + 1500 * np.clip(t / 5.0, 0, 1) ** 1.5
cut2 = 1400 + 900 * np.sin(np.clip((t - 5) / 5, 0, 1) * np.pi)
cut3 = 1200 + 400 * np.clip((t - 10) / 5, 0, 1)
cut4 = 900 + 3800 * np.exp(-np.clip(t - 16, 0, None) / 1.6)

pads = (
    chord(dm9, cut1, 1.0) * env_adsr(0.0, 3.2, 1.8 - xf / 2 + 0.0, xf)
    + chord(bbmaj7, cut2, 1.0) * env_adsr(5.0 - xf / 2, xf, 5 - xf, xf)
    + chord(gm9, cut3, 1.0) * env_adsr(10.0 - xf / 2, xf, 4.2, 1.2)
    + chord(dsus2, cut4, 1.15) * env_adsr(16.0, 0.05, 2.4, 1.6, curve=1.6)
)
pad_dip = 1 - 0.85 * env_adsr(15.4, 0.5, 0.1, 0.0)  # breath-in before impact
pad_dip[(t >= 16.0)] = 1.0
pads *= pad_dip

# ---------------------------------------------------------------- sub
sub_f = np.where(t < 5, midi(26), np.where(t < 10, midi(22), np.where(t < 16, midi(19), midi(26))))
sub_phase = 2 * np.pi * np.cumsum(sub_f) / SR
sub = np.sin(sub_phase) * (
    0.55 * env_adsr(0.3, 3.0, 11.0, 1.2) + 0.7 * env_adsr(16.0, 0.02, 1.8, 2.0)
)
sub *= pad_dip

# ---------------------------------------------------------------- bells (gathering particles)
bell_seq = [(0.9, 81, -0.5), (1.9, 88, 0.45), (2.6, 86, -0.2), (3.4, 93, 0.6),
            (4.1, 88, -0.6), (4.6, 91, 0.3), (10.0, 93, 0.0), (10.05, 86, -0.4),
            (11.6, 88, 0.5), (12.9, 81, -0.5), (16.35, 93, 0.2), (17.1, 88, -0.4)]
bells = np.zeros((2, N))
for st, m, p in bell_seq:
    bells += pan(bell(st, midi(m), 0.22, decay=2.6), p)

# ---------------------------------------------------------------- arpeggio (network)
arp = np.zeros((2, N))
step = 0.25  # 8th notes at 120 bpm
arp_notes = [58, 65, 69, 74, 77, 74, 69, 65]  # Bb F A D F...
k = 0
tt0 = 5.0
while tt0 < 15.0:
    m = arp_notes[k % len(arp_notes)]
    if tt0 >= 10.0:
        m = [55, 62, 69, 70, 74, 70, 69, 62][k % 8]  # G-minor colour
    lvl = 0.13 * np.clip((tt0 - 5.0) / 1.5, 0, 1)
    if tt0 >= 10.0:
        lvl *= 0.55 * (1 - np.clip((tt0 - 13.5) / 1.5, 0, 1))
    accent = 1.0 if k % 4 == 0 else 0.7
    arp += pan(pluck(tt0, midi(m), lvl * accent), 0.55 if k % 2 else -0.55)
    k += 1
    tt0 += step
# ping-pong echo (3/8 note)
d = int(0.375 * SR)
echo = np.zeros_like(arp)
echo[0, d:] += arp[1, :-d] * 0.42
echo[1, 2 * d:] += arp[0, :-2 * d] * 0.3
arp = arp + echo

# ---------------------------------------------------------------- transitions
air = fft_filter(rng.standard_normal(N), lo=3000, hi=11000) * 0.018 * env_adsr(0, 4, 11.5, 2)
riser1 = swept_noise(3.6, 5.02, 400, 6000, 0.06)
riser2 = swept_noise(13.9, 16.0, 250, 9000, 0.11, curve=2.4)
# tonal riser under the noise
m = (t >= 14.2) & (t < 16.0)
p = (t[m] - 14.2) / 1.8
tone = np.zeros(N)
tone[m] = np.sin(2 * np.pi * np.cumsum(midi(57) * 2 ** (p * 1.0)) / SR) * p ** 2.2 * 0.07

# soft hits at 5 s and 10 s, big impact at 16 s
def hit(start, f0, f1, amp, decay):
    mm = t >= start
    tt = t[mm] - start
    f = f1 + (f0 - f1) * np.exp(-tt * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(N)
    out[mm] = np.sin(ph) * np.exp(-tt / decay) * np.clip(tt / 0.002, 0, 1) * amp
    return out

impacts = hit(5.0, 160, 46, 0.35, 0.6) + hit(10.0, 140, 49, 0.22, 0.5) + hit(16.0, 220, 38, 0.95, 1.1)
burst = np.zeros(N)
mm = t >= 16.0
burst[mm] = rng.standard_normal(mm.sum()) * np.exp(-(t[mm] - 16.0) / 0.25)
burst = fft_filter(burst, lo=60, hi=2600) * 0.28

# ---------------------------------------------------------------- mix
dry = np.zeros((2, N))
dry += pan(pads * 0.36, 0.0) + np.stack([pads * 0.0, pads * 0.0])
dry += pan(sub * 0.3, 0)
dry += bells
dry += arp
dry += pan(air, -0.3) + pan(air[::-1] * 0.8, 0.3)
dry += pan(riser1, -0.2) + pan(riser1, 0.2)
dry += pan(riser2, 0.0) * 1.2
dry += pan(tone, 0)
dry += pan(impacts, 0)
dry += pan(burst, 0)

# pad stereo width: slightly delayed copy on the right
w = int(0.011 * SR)
dry[1, w:] += pads[:-w] * 0.12

irL = reverb_ir(seed=1)
irR = reverb_ir(seed=2)
send = np.stack([
    pads * 0.3 + bells[0] * 1.2 + arp[0] * 0.9 + burst * 0.6 + riser2 * 0.4,
    pads * 0.3 + bells[1] * 1.2 + arp[1] * 0.9 + burst * 0.6 + riser2 * 0.4,
])
wet = np.stack([convolve(send[0], irL), convolve(send[1], irR)]) * 0.55
mix = dry + wet

# clean up the extreme low end (phone speakers / headroom)
mix = np.stack([fft_filter(mix[0], lo=30), fft_filter(mix[1], lo=30)])

# global fades
fade = np.clip(t / 0.25, 0, 1) * np.clip((DUR - t) / 0.9, 0, 1) ** 1.5
mix *= fade

# gentle bus glue + limiter-ish soft clip
mix = mix / np.max(np.abs(mix)) * 0.95
mix = np.tanh(mix * 1.25) / np.tanh(1.25)
rms = np.sqrt(np.mean(mix ** 2))
mix *= min(0.89 / np.max(np.abs(mix)), 0.14 / rms)

out = sys.argv[1] if len(sys.argv) > 1 else "public/music.wav"
pcm = (np.clip(mix.T, -1, 1) * 32767).astype("<i2")
with wave.open(out, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes(pcm.tobytes())
print("wrote", out, "peak", float(np.max(np.abs(mix))), "rms", float(np.sqrt(np.mean(mix ** 2))))
