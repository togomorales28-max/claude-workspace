"""Construye la línea de tiempo (escenas, cortes, subtítulos) a partir de las frases
generadas con la voz clonada, sintetiza música y efectos ORIGINALES (generados aquí con
numpy, sin samples de terceros: libres para uso comercial) y mezcla la pista final.

Salida:
  ../public/timeline.json   -> lo lee Remotion
  ../public/mezcla.wav      -> narración + música + efectos, -14 LUFS (TikTok)
"""
import json, re, subprocess, unicodedata
from pathlib import Path
import numpy as np
import soundfile as sf

D = Path(__file__).parent
PUB = D.parent / "public"; PUB.mkdir(exist_ok=True)
SR = 48000
rng = np.random.default_rng(15)

guion = json.loads((D / "guion.json").read_text())

# ---------------------------------------------------------------- voz
SPEED = 1.15  # ritmo de TikTok: acelera la voz un 10 % sin cambiar el tono (ffmpeg atempo)
def load(path):
    tmp = D / "_tmp_speed.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(path), "-af", f"atempo={SPEED}", str(tmp)], check=True)
    x, sr = sf.read(tmp, dtype="float32"); tmp.unlink()
    if x.ndim > 1: x = x.mean(1)
    n = int(len(x) * SR / sr)
    x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    # recorta silencios de los extremos
    idx = np.nonzero(np.abs(x) > 0.012)[0]
    if len(idx):
        a = max(0, idx[0] - int(0.03 * SR)); b = min(len(x), idx[-1] + int(0.10 * SR))
        return x[a:b], a / SR
    return x, 0.0

# Pausas pensadas para el ritmo de cada escena (segundos)
LEAD = {1: 0.35, 5: 1.05, 10: 0.45}       # escena 5: silencio dramático antes de hablar
TAIL = {1: 0.30, 4: 0.40, 5: 0.55, 9: 0.55, 10: 2.4}
GAP = 0.18

frases_info, escenas, t, n = [], [], 0.0, 0
for e in guion:
    s0 = t; t += LEAD.get(e["escena"], 0.18)
    for tts, disp in e["frases"]:
        n += 1
        wav, off = load(D / "frases" / f"{n:02d}.wav")
        meta = json.loads((D / "frases" / f"{n:02d}.json").read_text())
        for p_ in meta["palabras"]: p_["s"] /= SPEED; p_["e"] /= SPEED
        frases_info.append(dict(n=n, escena=e["escena"], start=t, dur=len(wav) / SR, wav=wav,
                                off=off, texto=disp, palabras=meta["palabras"]))
        t += len(wav) / SR + GAP
    t += TAIL.get(e["escena"], 0.22) - GAP
    escenas.append(dict(id=e["escena"], start=round(s0, 3), end=round(t, 3)))
TOTAL = t
print(f"Duración total: {TOTAL:.2f} s")

# ---------------------------------------------------------------- cortes cada ~2.5 s
cortes = []
for e in escenas:
    d = e["end"] - e["start"]; k = max(1, round(d / 2.5))
    cortes += [round(e["start"] + i * d / k, 3) for i in range(k)]

# ---------------------------------------------------------------- subtítulos
CLAVE = {"empate", "punto", "campeones", "divisionales", "domingo", "nfl", "paliza", "45", "cuatro",
         "carolina", "panthers", "nfc", "saints", "cinco", "balones", "intercepción", "jacksonville",
         "décima", "bicampeones", "afc", "trece", "nadie", "historia", "packers", "love", "derrotas",
         "giants", "remontaron", "seis", "25", "jets", "aplastaron", "rams", "16", "eliminados",
         "cowboys", "40", "denver", "once", "18", "posesión", "sorpresa", "decepcionó", "bryce",
         "young", "chase", "lawrence", "tennessee", "atlanta", "dallas", "partidazo", "bo", "nix",
         "franklin", "sufrir", "inesperado", "miami", "baltimore", "pittsburgh", "green", "bay", "tampa"}

def nrm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))

subs = []
for f in frases_info:
    pal = f["palabras"]; disp = f["texto"].split()
    # tiempo de cada palabra mostrada: interpolación por posición de carácter sobre Whisper
    if pal:
        cw, ct, acc = [0], [pal[0]["s"]], 0
        for p in pal:
            acc += max(1, len(p["w"])); cw.append(acc); ct.append(p["e"])
        cw = np.array(cw) / acc; ct = np.array(ct)
    tot = sum(len(w) for w in disp); acc = 0; times = []
    for w in disp:
        a = acc / tot; acc += len(w); b = acc / tot
        if pal:
            ta_, tb_ = np.interp(a, cw, ct), np.interp(b, cw, ct)
        else:
            ta_, tb_ = a * f["dur"], b * f["dur"]
        times.append((f["start"] + ta_ - f["off"], f["start"] + tb_ - f["off"]))
    # trocear en grupos de máx. 4 palabras, cortando en puntuación
    grupo = []
    def cerrar():
        if grupo:
            subs.append(dict(start=round(max(f["start"], times[grupo[0]][0] - 0.05), 3),
                             end=round(times[grupo[-1]][1] + 0.05, 3),
                             words=[dict(w=disp[i], key=nrm(disp[i]) in CLAVE,
                                         t=round(times[i][0], 3)) for i in grupo]))
            grupo.clear()
    for i, w in enumerate(disp):
        grupo.append(i)
        if len(grupo) == 4 or re.search(r"[.,:?!…]$", w): cerrar()
    cerrar()
# que cada subtítulo dure hasta el siguiente (sin parpadeos), máx 0.5 s extra
for a, b in zip(subs, subs[1:]):
    a["end"] = round(min(b["start"], a["end"] + 0.5), 3)

# ---------------------------------------------------------------- síntesis
N = int((TOTAL + 0.5) * SR)
tt = np.arange(N) / SR
def env(n, a, d):  # ataque-decaimiento exponencial
    x = np.arange(n) / SR
    return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def put(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(sig)); buf[i:j] += g * sig[: j - i]
def lp(x, a):  # filtro paso bajo de un polo
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def lp_fast(x, cut):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / cut) ** 4), len(x)).astype(np.float32)
def hp_fast(x, cut):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * (1 - 1 / (1 + (f / cut) ** 4)), len(x)).astype(np.float32)

noise = lambda n: rng.standard_normal(n).astype(np.float32)

def kick():
    n = int(0.45 * SR); x = np.arange(n) / SR
    f = 48 + 120 * np.exp(-x / 0.035); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * env(n, 0.001, 0.16) + 0.25 * noise(n) * env(n, 0.0005, 0.004)).astype(np.float32)
def snare():
    n = int(0.3 * SR); x = np.arange(n) / SR
    body = np.sin(2 * np.pi * 190 * x) * env(n, 0.001, 0.05)
    return (0.6 * body + 0.8 * hp_fast(noise(n), 1500) * env(n, 0.001, 0.09)).astype(np.float32)
def clap():
    n = int(0.3 * SR); e = np.zeros(n)
    for k in range(3): e[int(k * 0.011 * SR):] += env(n - int(k * 0.011 * SR), 0.001, 0.02 if k < 2 else 0.12)
    return (hp_fast(noise(n), 1000) * e * 0.6).astype(np.float32)
def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    return (hp_fast(noise(n), 7000) * env(n, 0.0005, 0.08 if open_ else 0.015) * 0.35).astype(np.float32)
def saw(f, n):
    x = np.arange(n) / SR; ph = (f * x) % 1
    return (2 * ph - 1).astype(np.float32)
def bass(f, dur):
    n = int(dur * SR); x = np.arange(n) / SR
    s = 0.6 * np.sin(2 * np.pi * f * x) + 0.4 * lp_fast(saw(f, n), 400)
    return (np.tanh(1.8 * s) * env(n, 0.004, dur * 0.7)).astype(np.float32)
def stab(fs, dur):
    n = int(dur * SR)
    s = sum(saw(f, n) + saw(f * 1.006, n) for f in fs) / (2 * len(fs))
    return (lp_fast(s, 2600) * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); x = np.arange(n) / SR
    s = sum(saw(f, n) + 0.6 * saw(f * 2.003, n) for f in fs) / (1.6 * len(fs))
    a = np.minimum(1, x / 0.04) * np.minimum(1, (dur - x) / 0.08)
    return (lp_fast(s, 1800) * a).astype(np.float32)

# --- música original: trap/stadium a 140 BPM en Re menor
BPM = 140; beat = 60 / BPM; bar = 4 * beat
music = np.zeros(N, np.float32)
K, S, C, H, HO = kick(), snare(), clap(), hat(), hat(True)
prog = [(73.42, [293.66, 349.23, 440.0]), (58.27, [233.08, 293.66, 349.23]),
        (87.31, [349.23, 440.0, 523.25]), (65.41, [261.63, 329.63, 392.0])]  # Dm Bb F C
sc = {e["id"]: e for e in escenas}
silencio_ini = sc[5]["start"]; silencio_fin = sc[6]["start"]
tension_ini, tension_fin = sc[9]["start"], sc[9]["end"]
t0 = 0.0; b = 0
while t0 < TOTAL:
    root, ch = prog[b % 4]
    for i in range(16):  # semicorcheas
        ts = t0 + i * beat / 4
        if silencio_ini <= ts < silencio_fin: continue
        tens = tension_ini <= ts < tension_fin
        if i in (0, 6, 10) or (i == 14 and b % 2): put(music, K, ts, 0.9 if not tens else 0.55)
        if i in (4, 12) and not tens: put(music, S, ts, 0.55); put(music, C, ts, 0.5)
        if not tens:
            put(music, HO if i == 14 else H, ts, 0.5 if i % 2 else 0.3)
            if b % 4 == 3 and i >= 12: put(music, H, ts + beat / 8, 0.3)  # redoble de hats
        if i in (0, 3, 6, 10, 13): put(music, bass(root, beat * 0.7), ts, 0.55)
        if i in (0, 6, 10) and not tens: put(music, stab(ch, beat * 0.6), ts, 0.22)
    if b % 4 == 0 and not (silencio_ini <= t0 < silencio_fin) and not (tension_ini <= t0 < tension_fin):
        put(music, brass([c / 2 for c in ch], bar * 0.95), t0, 0.12)
    t0 += bar; b += 1
music = lp_fast(music, 9000)
# fundidos alrededor del silencio y la tensión
def fade(buf, a, b, g0, g1):
    i, j = int(a * SR), int(b * SR); buf[i:j] *= np.linspace(g0, g1, j - i)
music[int(silencio_ini * SR): int(silencio_fin * SR)] = 0
fade(music, silencio_fin, silencio_fin + 0.05, 0, 1)

sfx = np.zeros(N, np.float32)
def whoosh(dur=0.45, up=True):
    n = int(dur * SR); x = np.arange(n) / SR
    nz = noise(n); out = np.zeros(n, np.float32); seg = 1024
    for k in range(0, n, seg):
        p = k / n; cut = 400 + (6000 if up else -0) * (p if up else 1 - p)
        out[k:k + seg] = lp_fast(nz[k:k + seg], cut)[: len(out[k:k + seg])]
    return (out * np.sin(np.pi * x / dur) ** 2 * 0.9).astype(np.float32)
def impact():
    n = int(1.2 * SR); x = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (40 + 70 * np.exp(-x / 0.06)) * x) * env(n, 0.001, 0.35)
    crack = lp_fast(noise(n), 3500) * env(n, 0.0005, 0.05)
    return (np.tanh(1.5 * (boom + 0.7 * crack)) * 0.9).astype(np.float32)
def whistle(dur=0.9):
    n = int(dur * SR); x = np.arange(n) / SR
    f = 2900 + 120 * np.sign(np.sin(2 * np.pi * 28 * x))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * hp_fast(noise(n), 2500)
    a = np.minimum(1, x / 0.02) * np.minimum(1, (dur - x) / 0.05)
    return (s * a * 0.25).astype(np.float32)
def beep(f=1320, dur=0.09):
    n = int(dur * SR); x = np.arange(n) / SR
    return (np.sign(np.sin(2 * np.pi * f * x)) * env(n, 0.001, dur / 2) * 0.12).astype(np.float32)
def heartbeat():
    n = int(0.7 * SR); x = np.arange(n) / SR; out = np.zeros(n, np.float32)
    for d, g in ((0, 1.0), (0.18, 0.75)):
        k = int(d * SR); m = n - k; xx = x[:m]
        out[k:] += g * np.sin(2 * np.pi * (45 + 25 * np.exp(-xx / 0.03)) * xx) * env(m, 0.002, 0.07)
    return np.tanh(2.2 * out).astype(np.float32)
def tape_stop(dur=0.7):
    n = int(dur * SR); x = np.arange(n) / SR
    f = 220 * (1 - x / dur) ** 2
    s = saw(1, n) * 0; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.tanh(3 * np.sin(ph)) * (1 - x / dur) * 0.35 + 0.0 * s).astype(np.float32)
def riser(dur=1.2):
    n = int(dur * SR); x = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(200 + 1400 * (x / dur) ** 2) / SR) * 0.3 + hp_fast(noise(n), 3000) * 0.4
    return (s * (x / dur) ** 2 * 0.5).astype(np.float32)

# público: cama continua con oleadas
crowd = lp_fast(hp_fast(noise(N), 250), 2200)
mod = 0.55 + 0.25 * np.sin(2 * np.pi * 0.13 * tt) + 0.2 * np.sin(2 * np.pi * 0.31 * tt + 1)
crowd = crowd / np.abs(crowd).max() * mod.astype(np.float32) * 0.10
def crowd_swell(at, dur=2.2, g=0.35):
    n = int(dur * SR); x = np.arange(n) / SR
    s = lp_fast(hp_fast(noise(n), 300), 3000); s /= np.abs(s).max()
    put(sfx, (s * np.sin(np.pi * x / dur) ** 1.5 * g).astype(np.float32), at)

eventos = []
def ev(tipo, at, g=1.0):
    eventos.append(dict(tipo=tipo, t=round(at, 3)))
    sig = dict(whoosh=whoosh, impact=impact, whistle=whistle, beep=beep, heartbeat=heartbeat,
               tape=tape_stop, riser=riser)[tipo]()
    put(sfx, sig, at - (0.22 if tipo == "whoosh" else 0), g)

ev("whistle", 0.02, 0.9)
_seg = (sc[1]["end"] - sc[1]["start"]) * 0.55 / 6   # 6 choques distintos en el gancho
for k in range(6): ev("impact", k * _seg + min(0.45, _seg * 0.5), 0.85 if k else 1.0)
for k in range(10): ev("beep", 1.2 + k * 0.17, 0.8)   # marcadores cambiando
ev("impact", sc[1]["end"] - 0.05, 0.8)
for c in cortes:
    if c > 0.1: ev("whoosh", c, 0.55)
for e in escenas:
    i = e["id"]
    if i in (2, 3, 4, 6, 8): ev("impact", e["start"] + 0.55, 0.9); crowd_swell(e["start"] + 0.5)
    if i == 2: ev("impact", e["start"] + 1.25, 0.9)   # barrera naranja destrozada
    if i == 4: ev("riser", e["end"] - 2.6, 0.6)       # corona
    if i == 7:
        d = (e["end"] - e["start"]) / 4
        for k in range(4): ev("impact", e["start"] + k * d + 0.35, 0.6); ev("beep", e["start"] + k * d + 0.5, 0.9)
    if i == 9:
        hb = e["start"] + 0.4
        while hb < e["end"] - 0.8: ev("heartbeat", hb, 0.85); hb += 0.85
        ev("whistle", e["end"] - 0.9, 0.7); crowd_swell(e["end"] - 1.2, 2.5, 0.5)
    if i == 10: ev("impact", e["start"] + 0.5, 0.7); ev("whistle", TOTAL - 1.0, 0.8)
ev("tape", sc[5]["start"] - 0.05, 1.0)
ev("impact", sc[5]["start"] + 0.55, 1.1)
crowd[int(sc[5]["start"] * SR): int(sc[6]["start"] * SR)] *= 0.25

# narración
voz = np.zeros(N, np.float32)
for f in frases_info: put(voz, f["wav"], f["start"])
voz = voz / (np.abs(voz).max() + 1e-9) * 0.9
# duck de la música bajo la voz
ve = np.convolve(np.abs(voz), np.ones(int(0.12 * SR)) / int(0.12 * SR), "same")
duck = 1 - 0.55 * np.clip(ve / 0.05, 0, 1)
duck = np.convolve(duck, np.ones(int(0.08 * SR)) / int(0.08 * SR), "same").astype(np.float32)
mix = voz * 1.0 + music * 0.30 * duck + sfx * 0.45 * (0.6 + 0.4 * duck) + crowd * duck
fade(mix, TOTAL - 0.6, TOTAL + 0.49, 1, 0)
mix = np.tanh(mix * 1.1) * 0.95
# estéreo con ligera apertura de la música/público
L = mix + 0.04 * np.roll(crowd + music * 0.3, 300); R = mix + 0.04 * np.roll(crowd + music * 0.3, -300)
st = np.stack([L, R], 1).astype(np.float32)
raw = D / "mezcla_raw.wav"; sf.write(raw, st, SR)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
                "-ar", "48000", str(PUB / "mezcla.wav")], check=True)
raw.unlink()
sf.write(PUB / "solo_voz.wav", voz, SR)

json.dump(dict(total=round(TOTAL, 3), escenas=escenas, cortes=cortes, subs=subs, eventos=eventos,
               frases=[dict(n=f["n"], escena=f["escena"], start=round(f["start"], 3), dur=round(f["dur"], 3),
                            texto=f["texto"]) for f in frases_info]),
          open(PUB / "timeline.json", "w"), ensure_ascii=False, indent=1)
print("escenas:", [(e["id"], e["start"], e["end"]) for e in escenas])
