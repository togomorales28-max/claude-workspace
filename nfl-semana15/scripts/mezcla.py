"""Mezcla voz + música + efectos, escena por escena, y nivela a -14 LUFS.

  python scripts/mezcla.py [--solo ne_kc]      -> salida/audio/<escena>.wav

La música va por bloques: cada bloque es continuo entre sus escenas, así que agregar ne_kc o
rehacer la despedida no cambia nada de lo anterior.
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
# Bloques de música: (escenas, [(desde, género, volumen)]) ; "desde" = (escena, palabra, n, desfase)
BLOQUES = [
    (["gancho"], [(None, "intro", 0.9)]),
    (["sf_lac"], [(None, "trap", 0.95)]),
    (["sea_phi", "buf_chi"], [(None, "duelo", 1.0), (("sea_phi", "resulta", 0, 0.05), "triste", 1.5), (("buf_chi", None, 0, 0), "duelo", 1.0),
                              (("buf_chi", "Gracias", 0, -0.15), "triste", 1.2)]),
    (["car_cin", "no_tb", "gb_mia", "jax_hou", "nyg_cle"], [(None, "cumbia", 1.0)]),
    (["bal_pit"], [(None, None, 0), (("bal_pit", "Dos", 0, -0.05), "chusca", 1.2), (("bal_pit", "amigos", 0, 0.75), None, 0)]),
    (["ten_ind", "atl_wsh"], [(None, "cumbia", 1.0)]),
    (["nyj_ari", "dal_lar", "den_lv"], [(None, "funk", 0.9)]),
    (["det_min"], [(None, "epica", 1.15), (("det_min", "Chicago", 0, -0.15), None, 0)]),
    (["ne_kc"], [(None, "trap", 0.95)]),
    (["despedida"], [(None, "cumbia", 1.0), (("despedida", "aficionados", 0, -0.1), None, 0), (("despedida", "participar", 0, 1.05), "cumbia", 1.4)]),
]

# Efectos: escena -> [(efecto, palabra o segundo, n, desfase, volumen)]
EFECTOS = {
    "gancho": [("golpe", 0.0, 0, 0, .55), ("whoosh", "haciendo", 0, -.1, .3), ("golpe", "Baltimore", 0, 0, .4), ("golpe", "Pittsburgh", 0, 0, .4), ("whoosh", "ganar", 0, -.1, .3),
               ("golpe", "mis", 0, 0, .4), ("trombon", "sufrimiento", 0, .25, .32), ("boom", "Bienvenidos", 0, -.05, .5)],
    "sf_lac": [("golpe", .44, 0, 0, .5), ("conteo", .6, 0, 0, .3), ("ding", 1.3, 0, 0, .25), ("golpe", "metió", 0, .14, .5), ("whoosh", "Los", 0, 0, .3), ("hojas", "viernes", 0, -.12, .3), ("ding", "viernes", 0, .15, .35)],
    "sea_phi": [("golpe", .44, 0, 0, .45), ("golpe", "batalla", 0, .09, .5), ("golpe", "pájaros", 0, .04, .5), ("boom", "presa", 0, .1, .35)],
    "buf_chi": [("golpe", .44, 0, 0, .45), ("hielo", "Hielo", 0, 0, .4), ("conteo", "catorce", 0, 0, .3), ("conteo", "casa", 0, .1, .3), ("conteo", "casa", 0, .6, .3), ("golpe", "remontando", 0, .14, .5),
                ("hielo", "consecutivas", 0, 0, .5), ("whoosh", "Gracias", 0, -.2, .3), ("batacazo", "Detroit", 0, .55, .38)],
    "car_cin": [("golpe", .44, 0, 0, .45), ("boing", "desayunaron", 0, -.05, .28), ("conteo", "metieron", 0, 0, .3), ("golpe", "metieron", 0, .14, .5), ("ding", "campeones", 0, .1, .35), ("publico", "campeones", 0, .1, .28)],
    "no_tb": [("golpe", .44, 0, 0, .45), ("golpe", "Saints", 0, .14, .45), ("agua", "hundir", 0, .3, .3), ("agua", "barco", 0, .3, .4)],
    "gb_mia": [("golpe", .44, 0, 0, .45), ("golpe", "derrota", 0, -.05, .45), ("whoosh", "encontrar", 0, -.3, .3), ("whoosh", "encontrar", 0, .4, .25), ("brillo", "descubrimiento", 0, -.1, .4)],
    "jax_hou": [("golpe", .44, 0, 0, .45), ("golpe", "aseguró", 0, -.05, .45), ("boing", "gorrita", 0, .15, .28), ("publico", "campeón", 0, 0, .25)],
    "nyg_cle": [("golpe", .44, 0, 0, .45), ("golpe", "derrotaron", 0, .14, .45), ("boing", "aficionados", 0, -.1, .22), ("brillo", "sonreír", 0, 0, .4)],
    "bal_pit": [("scratch", 0.0, 0, 0, .6), ("boom", "trece", 1, .1, .3), ("grillos", "trece", 1, .5, .32), ("golpe", "odian", 0, .04, .5), ("ding", "repartirse", 0, .25, .3), ("grillos", "amigos", 0, .35, .3)],
    "ten_ind": [("golpe", .44, 0, 0, .45), ("golpe", "derrotó", 0, .14, .45), ("whoosh", "recordó", 0, .15, .3), ("sello", "trámite", 0, .1, .75)],
    "atl_wsh": [("golpe", .44, 0, 0, .45), ("golpe", "gana", 0, .14, .45), *[("tic", "seis", 0, -.45 + i * .13, .4) for i in range(6)], ("ding", "seis", 0, .63, .35), ("bip", "puntito", 0, 0, .25), ("batacazo", "exagerar", 0, .5, .35)],
    "nyj_ari": [("golpe", .44, 0, 0, .45), ("conteo", "35", 0, -.4, .3), ("golpe", "35", 0, .14, .5), ("corneta", "Repito", 0, -.1, .16), ("bip", "Revisé", 0, .55, .25), ("bip", "dos", 0, .35, .25), ("ding", "otra", 0, 0, .3)],
    "dal_lar": [("golpe", .44, 0, 0, .45), ("golpe", "Dallas", 0, .24, .5), ("hojas", "próximo", 0, .3, .5), ("trombon", "año", 1, .25, .33)],
    "den_lv": [("golpe", .44, 0, 0, .45), ("golpe", 1.24, 0, 0, .4), ("golpe", "solo", 0, .14, .5), *[("bip", "Si", 0, .1 + i * .8, .16) for i in range(3)], *[("bip", "dudo", 0, -.1 + i * .2, .2) for i in range(6)], ("latido", "dudo", 0, 0, .5), ("latido", "dudo", 0, .4, .5)],
    "det_min": [("boom", .05, 0, 0, .6), ("publico", .2, 0, 0, .3), *[("latido", "tres", 0, -.6 + i * .35, .5) for i in range(3)], *[("hielo", "infartos", 0, i * .3, .3) for i in range(3)],
                ("golpe", "derrotó", 0, .14, .55), ("whoosh", "barrida", 0, .15, .45), ("whoosh", "barrida", 0, .4, .45), ("conteo", "once", 0, -.35, .35), ("ding", "victorias", 0, 0, .3), ("publico", "victorias", 0, 0, .28),
                ("boom", "Chicago", 0, -.2, .55), ("rugido", "hablar", 0, .42, .95)],
    "ne_kc": [("golpe", .44, 0, 0, .45), ("conteo", .6, 0, 0, .3), ("ding", "bolsa", 0, .1, .3), *[("bip", "ocho", 0, i * .3, .22) for i in range(4)],
              ("golpe", "anotaron", 0, .14, .55), ("publico", "anotaron", 0, .1, .3), ("trombon", "fiesta", 0, .15, .3),
              ("whoosh", "Mahomes", 0, -.2, .3), ("boing", "cero", 0, 0, .28), ("ding", "dos", 0, 0, .35), ("corneta", "Sí", 0, -.1, .16), ("batacazo", "DeVito", 1, .5, .35)],
    "despedida": [("golpe", .2, 0, 0, .4), *[("whoosh", "qué", 0, i * .4, .22) for i in range(5)], ("scratch", "aficionados", 0, -.2, .45), ("grillos", "participar", 0, .45, .16), ("boom", "participar", 0, 1.05, .45), ("ding", "participar", 0, 1.2, .35)],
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
            pos.append((0.0 if d is None else ini[d[0]] + (cue(d[0], d[1], d[2]) + d[3] if d[1] else 0), gen, vol))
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
