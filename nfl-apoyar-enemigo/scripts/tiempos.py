"""Une las líneas de voz por escena, ajusta ritmo y calcula el tiempo exacto de cada palabra
(alineación forzada con wav2vec2 en español). Salida: voz/escenas/<id>.wav y src/data/tiempos.json

  python scripts/tiempos.py [--cps 19] [--solo lar_sea]
"""
import argparse, json, re, subprocess, sys, unicodedata
from pathlib import Path
import numpy as np, soundfile as sf

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "guion"))
from guion import GUION

SR = 48000
ENTRADA = 0.14  # respiro antes de hablar en cada escena


def tokens(texto):
    """[(palabra en pantalla, [palabras habladas], es_clave)]"""
    out = []
    for tk in re.findall(r"(?:\{[^}]*\}|[^\s{}])+", texto):
        vis = re.sub(r"\{([^|]*)\|[^}]*\}", r"\1", tk)
        dic = re.sub(r"\{[^|]*\|([^}]*)\}", r"\1", tk)
        clave = "*" in vis
        dic = re.sub(r"[^\w\s]", "", dic.lower()).split()
        out.append((vis.replace("*", ""), dic, clave))
    return out


def comprimir_silencios(x, sr, maximo=0.12):
    paso = int(sr * 0.01)
    e = np.array([np.sqrt(np.mean(x[i:i + paso] ** 2)) for i in range(0, len(x), paso)])
    mudo = e < max(0.006, 0.05 * np.percentile(e, 95))
    keep = np.ones(len(x), bool)
    i = 0
    while i < len(mudo):
        if mudo[i]:
            j = i
            while j < len(mudo) and mudo[j]:
                j += 1
            largo = (j - i) * paso
            lim = int(maximo * sr)
            if largo > lim:
                a = i * paso + lim // 2
                keep[a:a + largo - lim] = False
            i = j
        else:
            i += 1
    # fundido corto en los empalmes para que no truenen
    y = x.copy()
    d = np.flatnonzero(np.diff(keep.astype(int)))
    f = int(sr * 0.004)
    for c in d:
        y[max(0, c - f):c + 1] *= np.linspace(1, 0.0, len(y[max(0, c - f):c + 1])) if keep[c] else 1
        if not keep[c]:
            y[c + 1:c + 1 + f] *= np.linspace(0, 1, len(y[c + 1:c + 1 + f]))
    return y[keep]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--cps", type=float, default=22.5, help="ritmo objetivo en caracteres por segundo; empareja frases lentas y rápidas")
    p.add_argument("--maximo", type=float, default=1.38, help="aceleración máxima permitida")
    p.add_argument("--pausas", type=float, default=0.7, help="factor para las pausas cortas; las cómicas (>=0.45 s) no se tocan")
    p.add_argument("--solo", default="")
    a = p.parse_args()
    import torch, torchaudio.functional as AF
    from transformers import Wav2Vec2ForCTC, Wav2Vec2CTCTokenizer
    M = "jonatasgrosman/wav2vec2-large-xlsr-53-spanish"
    vocab = Wav2Vec2CTCTokenizer.from_pretrained(M).get_vocab()
    modelo = Wav2Vec2ForCTC.from_pretrained(M).eval()

    def letras(w):
        ids = []
        for c in w:
            if c not in vocab:
                c = unicodedata.normalize("NFD", c)[0]
            if c in vocab:
                ids.append(vocab[c])
        return ids

    destino = RAIZ / "src/data/tiempos.json"
    datos = json.loads(destino.read_text()) if destino.exists() else {}
    (RAIZ / "voz/escenas").mkdir(exist_ok=True)
    for esc, lineas in GUION.items():
        if a.solo and esc not in a.solo.split(","):
            continue
        pista, palabras, t = [np.zeros(int(ENTRADA * SR), np.float32)], [], ENTRADA
        for i, (texto, _, pausa) in enumerate(lineas):
            f = RAIZ / f"voz/{esc}_{i}.wav"
            x, sr = sf.read(f, dtype="float32")
            x = comprimir_silencios(x, sr, 0.08)
            # alineación
            w16 = AF.resample(torch.tensor(x)[None], sr, 16000)
            w16 = (w16 - w16.mean()) / (w16.std() + 1e-7)
            with torch.inference_mode():
                lp = torch.log_softmax(modelo(w16).logits, -1)
            tks = tokens(texto)
            obj, dueno = [], []
            for k, (_, dic, _) in enumerate(tks):
                for w in dic:
                    if obj:
                        obj.append(vocab["|"]); dueno.append(-1)
                    for c in letras(w):
                        obj.append(c); dueno.append(k)
            ali, pt = AF.forced_align(lp, torch.tensor([obj]), blank=vocab["<pad>"])
            spans = AF.merge_tokens(ali[0], pt[0].exp(), blank=vocab["<pad>"])
            cuadro = w16.shape[1] / 16000 / lp.shape[1]
            # recorta respiraciones o ruido sobrante antes de la primera y después de la última letra
            c0 = max(0, int((spans[0].start * cuadro - 0.10) * sr))
            c1 = min(len(x), int((spans[-1].end * cuadro + 0.10) * sr))
            x = x[c0:c1].copy()
            x[-int(0.05 * sr):] *= np.linspace(1, 0, int(0.05 * sr))
            dicho = re.sub(r"\{[^|]*\|([^}]*)\}", r"\1", texto).replace("*", "")
            ritmo = 1.0 if len(dicho) < 26 else float(np.clip(a.cps * len(x) / sr / len(dicho), 1.0, a.maximo))
            pausa = pausa if pausa >= 0.45 else pausa * a.pausas
            tmp = RAIZ / "voz/_t.wav"
            sf.write(tmp, x, sr)
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(tmp), "-af",
                                  f"rubberband=tempo={ritmo:.4f}:formant=preserved:pitchq=quality:window=standard,aresample={SR}",
                                  "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
            y = np.frombuffer(raw, np.float32).copy()
            y *= 0.11 / (np.sqrt(np.mean(y[np.abs(y) > 0.01] ** 2)) + 1e-9)
            seg = cuadro / ritmo
            t0 = t - c0 / sr / ritmo
            for k, (vis, _, clave) in enumerate(tks):
                ss = [s for s, d in zip(spans, dueno) if d == k]
                palabras.append(dict(w=vis, ini=round(t0 + ss[0].start * seg - 0.02, 3), fin=round(t0 + ss[-1].end * seg + 0.02, 3), clave=clave, linea=i))
            print(f"  {esc}_{i} x{ritmo:.2f}", end="")
            pista += [y, np.zeros(int(pausa * SR), np.float32)]
            t += len(y) / SR + pausa
        audio = np.concatenate(pista)
        n = int(np.ceil(len(audio) / SR * 60))  # duración entera en fotogramas
        audio = np.pad(audio, (0, n * SR // 60 - len(audio)))
        sf.write(RAIZ / f"voz/escenas/{esc}.wav", audio, SR)
        datos[esc] = dict(dur=n / 60, palabras=palabras)
        print(esc, f"{n/60:.2f}s", flush=True)
    destino.write_text(json.dumps(datos, ensure_ascii=False, indent=0))
    print(f"TOTAL {sum(d['dur'] for d in datos.values()):.1f}s")


if __name__ == "__main__":
    main()
