"""Mezcla voz + música + efectos, escena por escena, y nivela a -14 LUFS.

  python scripts/mezcla.py [--solo lar_sea]      -> salida/audio/<escena>.wav

La música va por bloques: cada bloque es continuo entre sus escenas, así que
rehacer una escena no cambia nada de lo anterior.
"""
import argparse, json, re, subprocess, sys, unicodedata
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d

sys.path.insert(0, str(Path(__file__).parent))
import sintetizador as S

RAIZ = Path(__file__).resolve().parent.parent
SR = S.SR
TI = json.loads((RAIZ / "src/data/tiempos.json").read_text())


def limpia(w):
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in unicodedata.normalize("NFD", w.lower()) if unicodedata.category(c) != "Mn"))


def cue(esc, w, n=0, borde="ini"):
    h = [p for p in TI[esc]["palabras"] if limpia(p["w"]) == limpia(w)]
    return h[n][borde]


FIN = "@fin"
# Bloques de música: (escenas, [(desde, género, volumen)]) ; "desde" = (escena, palabra, n, desfase, borde)
BLOQUES = [
    (["gancho"], [(None, "intro", 0.9), (("gancho", "Lions", 0, 0.03, "fin"), None, 0), (("gancho", "Vamos", 0, -0.06), "epica", 1.5),
                  (("gancho", "Bay", 0, 0.12, "fin"), None, 0), (("gancho", "Tranquilos", 0, -0.12), "chusca", 1.2)]),
    (["gb_chi"], [(None, "duelo", 1.0), (("gb_chi", "maravilla", 0, 0), "funk", 1.0), (("gb_chi", "Bay", 1, 0.45, "fin"), None, 0), (("gb_chi", "Pero", 0, -0.12), "chusca", 1.2)]),
    (["buf_den"], [(None, "epica", 1.1), (("buf_den", "Así", 0, -0.12), "cumbia", 1.1), (("buf_den", "porque", 0, -0.05), "epica", 1.1)]),
    (["lar_sea"], [(None, "trap", 0.95), (("lar_sea", "Pero", 0, -0.1), None, 0), (("lar_sea", "Estos", 1, -0.15), "trap", 0.95), (("lar_sea", "en", 1, -0.08), "triste", 1.2)]),
    (["despedida"], [(None, "funk", 0.95), (("despedida", "crisis", 0, -0.25), "chusca", 1.2), (("despedida", "Ahora", 0, -0.12), "funk", 0.95),
                     (("despedida", "Bay", 0, 0.1, "fin"), None, 0), (("despedida", "Qué", 1, -0.15), "triste", 1.3), (("despedida", "eso", 0, 0.4, "fin"), "intro", 1.3)]),
]

# Efectos: escena -> [(efecto, palabra o segundo, n, desfase, volumen)]
EFECTOS = {
    "gancho": [("golpe", 0.0, 0, 0, .55), *[("ding", "amistades", 0, -.35 + i * .42, .3) for i in range(3)], ("boom", "Lions", 0, .5, .4), ("latido", "Vamos", 0, -.75, .5),
               ("golpe", "Vamos", 0, -.04, .7), ("publico", "Vamos", 0, .05, .5), ("scratch", "Bay", 0, .32, .75), ("grillos", "Bay", 0, .75, .4),
               ("whoosh", "Tranquilos", 0, -.12, .3), ("golpe", "Tranquilos", 0, .2, .4), ("boing", "seguir", 0, -.25, .35), ("golpe", "explicar", 0, .16, .6)],
    "gb_chi": [("golpe", .12, 0, 0, .5), ("golpe", .3, 0, 0, .4), ("whoosh", "comenzamos", 0, -.2, .3), ("golpe", "comenzamos", 0, .19, .5), ("sello", "antiguos", 0, 0, .8),
               ("whoosh", "Packers", 0, -.25, .3), ("bip", "playoffs", 0, 0, .22), ("whoosh", "Bears", 0, -.1, .25), ("whoosh", "Lions", 0, -.1, .25), ("ding", "once", 0, .05, .3),
               ("golpe", "derrota", 0, 0, .4), ("whoosh", "derrota", 0, .35, .35), ("brillo", "maravilla", 0, 0, .4), ("publico", "maravilla", 0, 0, .3),
               ("whoosh", "Así", 0, -.15, .3), ("boing", "Green", 1, 0, .35), ("golpe", "Green", 1, .1, .4), ("grillos", "Bay", 1, .55, .22),
               ("hojas", "Pero", 0, -.12, .35), ("tic", "horitas", 0, -.3, .5), ("tic", "horitas", 0, .4, .5), ("sello", "dignidad", 0, .5, .95), ("batacazo", "dignidad", 0, .72, .32)],
    "buf_den": [("golpe", .7, 0, 0, .5), ("sello", "final", 0, 0, .8), ("golpe", "Buffalo", 0, .24, .5), ("conteo", "veintitrés", 0, -.35, .35), ("conteo", "veintitrés", 0, .1, .35), ("ding", "veintitrés", 0, .5, .3),
                *[("bip", "cinco", 0, -.2 + i * .1, .16) for i in range(5)], ("whoosh", "Bills", 0, -.3, .3), ("hielo", "racha", 0, .15, .5), ("golpe", "racha", 0, .3, .5),
                ("whoosh", "mientras", 0, -.1, .3), ("latido", "sobrevivir", 0, 0, .5), ("ding", "puntito", 0, -.05, .35),
                ("agua", "Así", 0, 0, .4), ("agua", "platos", 0, 0, .45), ("boing", "negociando", 0, -.1, .3), ("batacazo", "ahorita", 0, .3, .25), ("golpe", "porque", 0, .3, .5), ("golpe", "perder", 0, -.08, .45)],
    "lar_sea": [("golpe", .75, 0, 0, .5), ("golpe", 1.1, 0, 0, .35), ("whoosh", "San", 0, -.2, .3), ("ding", "división", 0, -.05, .35), ("publico", "división", 0, 0, .25),
                ("whoosh", "así", 0, -.05, .3), ("brillo", "comodín", 0, 0, .45), ("boom", "Pero", 0, -.1, .55), ("golpe", "interesante", 0, -.05, .5),
                ("whoosh", "Estos", 1, -.15, .3), ("hojas", "otra", 0, -.1, .45), ("sello", "última", 0, 0, .8), ("alarma", "O", 0, -.05, .16),
                *[("golpe", "odiándose", 0, -.03 + i * .242, .5 * .82 ** i) for i in range(4)], ("brillo", "arreglar", 0, .1, .4), ("ding", "diferencias", 0, .1, .3)],
    "despedida": [("whoosh", .1, 0, 0, .3), ("whoosh", .3, 0, 0, .3), *[("golpe", "tres", 0, -.15 + i * .12, .35) for i in range(3)], ("whoosh", "aficionado", 0, -.15, .3),
                  *[("boing", "crisis", 0, -.01 + i * .476, .2) for i in range(4)], ("golpe", "Ahora", 0, -.05, .4), ("ding", "ganadores", 0, 0, .3),
                  ("ding", "Green", 0, .1, .45), ("grillos", "Bay", 0, .5, .35), ("whoosh", "Bay", 0, .55, .2), ("trombon", "eso", 0, .15, .22), ("boom", "eso", 0, .7, .5)],
}


def main():
    p = argparse.ArgumentParser(); p.add_argument("--solo", default=""); a = p.parse_args()
    solo = set(filter(None, a.solo.split(",")))
    out = RAIZ / "salida/audio"; out.mkdir(parents=True, exist_ok=True)
    cache = {}
    for escenas, tramos in BLOQUES:
        escenas = [e for e in escenas if e in TI]
        if not escenas or (solo and not solo & set(escenas)):
            continue
        ini, t = {}, 0.0
        for e in escenas:
            ini[e] = t; t += TI[e]["dur"]
        n = round(t * SR)
        voz = np.concatenate([sf.read(RAIZ / f"voz/escenas/{e}.wav")[0] for e in escenas])[:n]
        voz = np.pad(voz, (0, n - len(voz)))
        # música por tramos con fundidos de 60 ms
        mus = np.zeros(n)
        pos = []
        for d, gen, vol in tramos:
            pos.append((0.0 if d is None else ini[d[0]] + cue(d[0], d[1], d[2], *d[4:]) + d[3], gen, vol))
        for i, (s, gen, vol) in enumerate(pos):
            f = pos[i + 1][0] if i + 1 < len(pos) else t
            if not gen: continue
            x = S.MUSICA[gen](f - s); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.085 * vol
            k = int(0.06 * SR) if i + 1 == len(pos) or pos[i + 1][1] else int(0.03 * SR)
            x[:240] *= np.linspace(0, 1, 240); x[-k:] *= np.linspace(1, 0, k)
            j = round(s * SR); m = min(len(x), n - j); mus[j:j + m] += x[:m]
        # la música baja sola cuando hay voz
        e_voz = uniform_filter1d(maximum_filter1d(np.abs(voz), int(0.18 * SR)), int(0.12 * SR))
        mus *= 1 - 0.62 * np.clip(e_voz / 0.10, 0, 1)
        fx = np.zeros(n)
        for e in escenas:
            for nom, w, k, des, vol in EFECTOS.get(e, []):
                s = ini[e] + (cue(e, w, k) if isinstance(w, str) else w) + des
                x = cache.setdefault(nom, S.FX[nom]()); j = max(0, round(s * SR)); m = min(len(x), n - j)
                if m > 0: fx[j:j + m] += x[:m] * vol * 0.42
        mez = voz * 1.55 + mus + fx
        tmp = out / "_b.wav"; sf.write(tmp, mez.astype(np.float32), SR, subtype="FLOAT")
        med = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", med)[-1])
        mez *= 10 ** ((-14 - lufs) / 20)
        # limitador con anticipación, techo -1.5 dBFS
        techo = 0.84
        g = np.minimum(1, techo / (maximum_filter1d(np.abs(mez), 481) + 1e-9)); g = uniform_filter1d(g, 241)
        mez = np.clip(mez * g, -techo, techo)
        tmp.unlink()
        for e in escenas:
            i0 = round(ini[e] * SR); i1 = i0 + round(TI[e]["dur"] * SR)
            sf.write(out / f"{e}.wav", mez[i0:i1], SR, subtype="PCM_16")
        print("+".join(escenas), f"{t:.1f}s  entrada {lufs:.1f} LUFS", flush=True)


if __name__ == "__main__":
    main()
