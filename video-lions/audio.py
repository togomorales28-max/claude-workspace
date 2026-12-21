"""Musica epica deportiva + efectos de sonido, generados por codigo (100% libres de derechos),
mezclados con la narracion (la musica baja sola cuando hablas).
Salida: build/mezcla.wav
"""
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

from linea_tiempo import RAIZ, cargar

SR = 44100
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def saw(f, n, fase=0.0):
    t = np.arange(n) / SR
    return 2 * ((t * f + fase) % 1.0) - 1


def env_adsr(n, a=0.01, d=0.2, s=0.6, r=0.3):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n)
    e[:na] = np.linspace(0, 1, na)
    if na + nd < n:
        e[na:na + nd] = np.linspace(1, s, nd)
    if nr < n:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i >= buf.shape[-1]:
        return
    x = x[..., : buf.shape[-1] - i]
    buf[..., i:i + x.shape[-1]] += g * x


def reverb(x, seg=2.2, mezcla=0.25):
    n = int(seg * SR)
    ir = rng.standard_normal((2, n)) * np.exp(-np.linspace(0, 7, n))
    ir = np.stack([lp(ir[0], 6000), lp(ir[1], 5500)])
    mono = x.mean(0)
    wet = np.stack([fftconvolve(mono, ir[0])[: x.shape[1]], fftconvolve(mono, ir[1])[: x.shape[1]]])
    wet *= np.abs(x).max() / (np.abs(wet).max() + 1e-9)
    return x + mezcla * wet


# ---------- instrumentos ----------
def kick(g=1.0):
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    return g * np.tanh(2.2 * x)


def taiko(g=1.0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 70 + 60 * np.exp(-t * 18)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
    x += 0.35 * lp(rng.standard_normal(n), 900) * np.exp(-t * 22)
    return g * np.tanh(1.6 * x)


def snare(g=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    x = bp(rng.standard_normal(n), 900, 7000) * np.exp(-t * 16) + 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    return g * x


def hat(g=1.0):
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    return g * hp(rng.standard_normal(n), 8000) * np.exp(-t * 70)


def impacto(g=1.0):
    """Golpe cinematografico: sub + ruido + cola."""
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(30 + 90 * np.exp(-t * 6)) / SR) * np.exp(-t * 2.2)
    ruido = lp(rng.standard_normal(n), 2500) * np.exp(-t * 9)
    crack = hp(rng.standard_normal(n), 3000) * np.exp(-t * 40)
    x = np.tanh(1.8 * sub) + 0.5 * ruido + 0.3 * crack
    return g * x / np.abs(x).max()


def whoosh(dur=0.45, g=1.0, subida=True):
    n = int(dur * SR)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    trozos = 24
    for k in range(trozos):
        a, b = k * n // trozos, (k + 1) * n // trozos
        fr = k / trozos if subida else 1 - k / trozos
        c = 400 + 5000 * fr ** 1.5
        out[a:b] = bp(x[max(0, a - 2000):b], c * 0.6, min(c * 1.6, 18000))[-(b - a):]
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5
    return g * out * e / (np.abs(out).max() + 1e-9)


def riser(dur=2.0, g=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 200 * 2 ** (3 * t / dur)
    tono = np.sin(2 * np.pi * np.cumsum(f) / SR)
    ruido = hp(rng.standard_normal(n), 1500)
    e = (t / dur) ** 2
    return g * (0.5 * tono + 0.5 * ruido / 3) * e


def tick(g=1.0):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    return g * np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 90)


def ding(g=1.0):
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1318, 1), (1976, .5), (2637, .3)]) * np.exp(-t * 4)
    return g * x


def brass(notas, dur, g=1.0):
    n = int(dur * SR)
    x = np.zeros(n)
    for m in notas:
        for det in (-0.08, 0.0, 0.08):
            x += saw(hz(m + det), n, rng.random())
    e = env_adsr(n, 0.03, 0.25, 0.45, min(0.4, dur * 0.5))
    t = np.arange(n) / SR
    # filtro que se abre al ataque
    x = lp(x, 1800) * 0.6 + lp(x, 700) * 0.4
    return g * x * e / len(notas) * (1 + 0.0 * t)


def pad(notas, dur, g=1.0):
    n = int(dur * SR)
    x = np.zeros(n)
    for m in notas:
        for det in (-0.12, 0.0, 0.12):
            x += saw(hz(m + det), n, rng.random())
    x = lp(x, 900)
    return g * x * env_adsr(n, 0.4, 0.3, 0.85, 0.5) / len(notas)


def musica(total, frases):
    bpm = 96
    beat = 60 / bpm
    compas = 4 * beat
    acordes = [  # Re menor epico: Dm - Bb - F - C
        [50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]]
    bajos = [38, 34, 41, 36]
    L = int((total + 3) * SR)
    m = np.zeros((2, L))
    drums = np.zeros((2, L))

    def intensidad(t):
        esc = "cierre"
        for f in frases:
            if f["seg_ini"] <= t:
                esc = f["escena"]
        return {"gancho": 1.0, "contexto": 0.65, "marcador": 1.0, "intro_jugadas": 0.75, "jugada": 0.7,
                "jugador": 0.8, "nfc_norte": 0.85, "super_bowl": 0.95, "cierre": 1.0}.get(esc, 0.8)

    nb = int(total / compas) + 2
    for b in range(nb):
        t0 = b * compas
        if t0 > total:
            break
        k = b % 4
        I = intensidad(t0)
        p = pad([x + 12 for x in acordes[k]] + [acordes[k][0] + 24], compas + 0.3, 0.30)
        add(m, np.stack([p, np.roll(p, 300)]), t0)
        # bajo en corcheas
        for c in range(8):
            n = int(beat / 2 * SR)
            x = lp(saw(hz(bajos[k]), n), 300) * env_adsr(n, 0.005, 0.1, 0.5, 0.05)
            x += 0.6 * np.sin(2 * np.pi * hz(bajos[k] - 12) * np.arange(n) / SR) * env_adsr(n, 0.005, 0.1, 0.7, 0.05)
            add(m, np.stack([x, x]), t0 + c * beat / 2, 0.32 * (0.6 + 0.4 * I))
        # metales en cada compas (stab largo)
        br = brass([x + 12 for x in acordes[k]], beat * 1.6, 0.26 * I)
        add(m, np.stack([br, np.roll(br, 500)]), t0)
        if k == 3:
            br2 = brass([x + 12 for x in acordes[0]], beat * 0.8, 0.22 * I)
            add(m, np.stack([br2, br2]), t0 + 3 * beat)
        # bateria epica
        for bt in range(4):
            tt = t0 + bt * beat
            if bt in (0, 2):
                add(drums, np.stack([kick(), kick()]), tt, 0.9)
            if bt in (1, 3):
                s = snare()
                add(drums, np.stack([s, s]), tt, 0.38 * I)
            if bt == 3 or (bt == 1 and k % 2):
                tk = taiko()
                add(drums, np.stack([tk * 0.8, tk]), tt + beat / 2, 0.55 * I)
            for h in range(4):
                if I > 0.6:
                    hh = hat()
                    add(drums, np.stack([hh, hh * 0.7]), tt + h * beat / 4, (0.12 if h % 2 else 0.2) * I)
    m = reverb(m, 2.4, 0.35) + reverb(drums, 1.2, 0.15)
    # fundido final
    fin = int((total + 0.2) * SR)
    m[:, fin:] = 0
    nf = int(1.0 * SR)
    m[:, fin - nf:fin] *= np.linspace(1, 0, nf) ** 2
    return m


def sfx(total, frases):
    L = int((total + 3) * SR)
    s = np.zeros((2, L))

    def st(x, pan=0.0):
        return np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))])

    add(s, st(impacto()), 0.0, 0.8)
    for f in frases:
        e, t = f["escena"], f["seg_ini"]
        if f["nueva_escena"] and t > 0:
            add(s, st(whoosh(0.42, subida=True), 0.3), max(0, t - 0.2), 0.45)
        if e == "gancho":
            add(s, st(whoosh(0.4), -0.5), 0.0, 0.5)
            add(s, st(impacto()), 0.4, 1.0)
            for k, dt in enumerate((0.67, 0.89)):
                add(s, st(taiko(), 0), dt, 0.5)
        elif e == "contexto":
            add(s, st(impacto(0.6)), t + 0.35, 0.45)
        elif e == "marcador":
            add(s, st(riser(1.2)), max(0, t - 1.0), 0.35)
            add(s, st(impacto()), t + 0.3, 1.0)
            for k in range(12):
                add(s, st(tick()), t + 0.35 + k * 0.08, 0.35)
        elif e == "intro_jugadas":
            add(s, st(impacto(0.7)), t + 0.25, 0.6)
        elif e == "jugada":
            add(s, st(whoosh(0.7, subida=False), 0.4), t + 0.9, 0.35)
            add(s, st(impacto(0.6)), t + 2.2, 0.5)
        elif e == "jugador":
            add(s, st(impacto(0.7)), t + 0.3, 0.6)
        elif e == "nfc_norte":
            add(s, st(ding()), t + (1.2 if f.get("paso", 1) == 1 else 0.5), 0.35)
        elif e == "super_bowl":
            add(s, st(riser(1.6)), t + 0.2, 0.3)
            add(s, st(impacto()), t + 1.9, 0.7)
        elif e == "cierre":
            add(s, st(impacto()), t + 0.25, 0.8 if f.get("paso", 1) == 2 else 0.5)
    return s


def main():
    frases, total = cargar()
    L = int((total + 3) * SR)
    voz = np.zeros(L)
    for f in frases:
        x, sr = sf.read(f["wav"])
        if x.ndim > 1:
            x = x.mean(1)
        if sr != SR:
            x = resample_poly(x, SR, sr)
        add(voz, x, f["inicio"])
    voz = hp(voz, 80)
    voz = voz / (np.abs(voz).max() + 1e-9) * 0.9

    m = musica(total, frases)
    s = sfx(total, frases)
    # ducking: la musica baja cuando hay voz
    envv = np.convolve(np.abs(voz), np.ones(2205) / 2205, mode="same")
    duck = 1 - 0.72 * np.clip(envv / (np.percentile(envv[envv > 1e-4], 60) + 1e-9), 0, 1)
    duck = np.convolve(duck, np.ones(8820) / 8820, mode="same")
    m = m / (np.abs(m).max() + 1e-9) * 0.36 * duck
    s = s / (np.abs(s).max() + 1e-9) * 0.45
    mezcla = np.stack([voz, voz]) + m + s
    n = int((total + 0.05) * SR)
    mezcla = mezcla[:, :n]
    mezcla = np.tanh(mezcla * 1.1) / np.tanh(1.1)
    out = RAIZ / "build" / "mezcla_bruta.wav"
    sf.write(out, mezcla.T, SR)
    # stems por si quieres remezclar
    sf.write(RAIZ / "build" / "musica.wav", m[:, :n].T, SR)
    sf.write(RAIZ / "build" / "efectos.wav", s[:, :n].T, SR)
    print("audio:", out, f"{total:.2f}s")


if __name__ == "__main__":
    main()
