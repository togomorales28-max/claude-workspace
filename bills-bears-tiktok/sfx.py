"""Banda sonora sintetizada: dron, viento, golpes, hielo y cristales."""
import numpy as np, wave, sys
SR = 44100; D = 60.0; N = int(SR * D)
rng = np.random.default_rng(3)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def lp(x, a):  # filtro paso bajo de un polo
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
def env_ar(n, att, rel):
    e = np.ones(n); a = int(att * SR); e[:a] = np.linspace(0, 1, a) if a else 1
    return e * np.exp(-np.arange(n) / (rel * SR))
def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR); j = min(N, i + len(sig)); s = sig[: j - i] * gain
    L[i:j] += s * (1 - max(0, pan)); R[i:j] += s * (1 + min(0, pan))

# dron (La1 + quinta) con oleaje y crescendo final
drone = (np.sin(2*np.pi*55*t) + .6*np.sin(2*np.pi*82.4*t) + .3*np.sin(2*np.pi*110.3*t)) * (0.5 + 0.5*np.sin(2*np.pi*t/9))
drone *= 0.05 + 0.05 * np.clip((t - 45) / 12, 0, 1)
L += drone; R += drone
# viento
noise = rng.standard_normal(N)
wind = lp(noise, 0.02) * (0.6 + 0.4*np.sin(2*np.pi*t/5.3))
wamt = np.interp(t, [0, 5, 6, 50, 51, 52, 57, 60], [1, .9, .25, .25, .4, 1.4, 1.1, 1.3])
L += wind * wamt * 0.35; R += np.roll(wind, 900) * wamt * 0.35
# pulso de percusión grave (15-51 s), 90 bpm
def kick():
    n = int(.5*SR); k = np.arange(n)/SR; f = 45 + 80*np.exp(-k*30)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-k*7)
for b in np.arange(15.0, 51.0, 60/90):
    add(kick(), b, 0.28 if int((b-15)/(60/90)) % 4 == 0 else 0.15)
for b in np.arange(51.0, 57.5, 60/90): add(kick(), b, 0.3)
# golpe cinematográfico
def boom(len_s=3.0):
    n = int(len_s*SR); k = np.arange(n)/SR; f = 30 + 120*np.exp(-k*12)
    s = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-k*1.6)
    s += lp(rng.standard_normal(n), .08) * np.exp(-k*5) * 0.8
    return s
def whoosh(len_s=0.6):
    n = int(len_s*SR); k = np.linspace(0, 1, n); x = rng.standard_normal(n)
    y = np.empty(n); acc = 0.0
    for i in range(n): a = 0.01 + 0.25*k[i]**2; acc += a*(x[i]-acc); y[i] = acc
    return y * np.sin(np.pi*k)**2 * 2.5
def crackle(len_s, density, bright=0.6):
    n = int(len_s*SR); s = np.zeros(n)
    for _ in range(int(density*len_s)):
        i = rng.integers(0, n-800); m = rng.integers(80, 700)
        s[i:i+m] += rng.standard_normal(m) * np.exp(-np.arange(m)/(m/5)) * rng.uniform(.3, 1)
    return s - lp(s, 1-bright)
def shatter(len_s=1.6):
    n = int(len_s*SR); k = np.arange(n)/SR; s = crackle(len_s, 400, .9) * np.exp(-k*2.2)
    for _ in range(25):
        f = rng.uniform(2500, 7000); st = rng.uniform(0, .8); i = int(st*SR); m = int(.25*SR)
        if i+m < n: s[i:i+m] += np.sin(2*np.pi*f*np.arange(m)/SR)*np.exp(-np.arange(m)/SR*25)*.3
    return s
def ring(len_s=3.0):
    n = int(len_s*SR); k = np.arange(n)/SR
    return sum(np.sin(2*np.pi*f*k)*np.exp(-k*d)*a for f, d, a in [(523, 1.2, .5), (1310, 2, .35), (2093, 3, .25), (3320, 4, .15)])
def tick(f=900):
    n = int(.12*SR); k = np.arange(n)/SR; return np.sin(2*np.pi*f*k)*np.exp(-k*40)

# escena 1: congelación
add(crackle(3.6, 60, .7), 0.6, 0.5, -.3); add(boom(3), 0.0, 0.5); add(whoosh(1.2), 1.4, 0.3, .4)
# escena 2: fichas + impacto
for i in range(8): add(tick(700 + i*60), 5.3 + i*.5, 0.35)
add(crackle(2.7, 30, .7), 9.5, 0.3)
add(whoosh(.5), 11.75, 0.8, .5); add(boom(3.5), 12.2, 1.2); add(shatter(), 12.2, 0.9)
# transiciones de hielo
for c in [5, 15, 27, 38, 51]: add(whoosh(.45), c-.4, .35); add(crackle(.6, 80, .8), c-.1, .4)
# escena 3: giro del marcador
add(whoosh(.6), 19.8, .6); add(boom(2), 20.3, .7); add(tick(1200), 20.8, .4); add(tick(1500), 23.0, .3)
# escena 4: corona
add(whoosh(1.1), 30.3, .5); add(boom(3), 31.4, 1.0); add(ring(3.5), 31.4, .45)
add(ring(2.5), 34.6, .2)
# escena 5: filas
for i in range(3): add(whoosh(.35), 38.4 + i*.6, .3, .6)
add(tick(1000), 44.2, .4); add(ring(2), 47.0, .2)
# escena 6: tormenta, trofeo, congelación final
add(boom(3), 51.0, .7); add(ring(4), 54.4, .35); add(boom(3), 56.3, .8)
add(crackle(2.4, 160, .8) * np.linspace(.2, 1.3, int(2.4*SR)), 57.6, .6)
# arranque de bucle: el final enlaza con el principio
fade = np.ones(N); fade[:int(.05*SR)] = np.linspace(0, 1, int(.05*SR)); fade[-int(.3*SR):] = np.linspace(1, .6, int(.3*SR))
st = np.stack([L*fade, R*fade], 1); st /= np.abs(st).max() * 1.05
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype('<i2').tobytes())
print('ok')
