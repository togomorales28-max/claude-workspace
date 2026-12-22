"""Genera la voz clonada línea por línea (Chatterbox) y la revisa con Whisper.

  python scripts/voz.py --voz ruta/referencia.wav [--solo sf_lac,ne_kc] [--rehacer gancho_1] [--parte 0/2]

Las líneas ya generadas (mismo texto) se reutilizan. Salida: voz/<escena>_<n>.wav + .json
"""
import argparse, difflib, hashlib, json, re, sys, time, unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "guion"))
from guion import GUION


def hablado(t):
    return re.sub(r"\{[^|]*\|([^}]*)\}", r"\1", t).replace("*", "")


def visible(t):
    return re.sub(r"\{([^|]*)\|[^}]*\}", r"\1", t).replace("*", "")


CIFRAS = {"0": "cero", "3": "tres", "6": "seis", "8": "ocho", "11": "once", "13": "trece", "14": "catorce", "15": "quince", "16": "dieciséis", "20": "veinte", "2": "dos", "23": "veintitrés",
          "31": "treinta y un", "35": "treinta y cinco", "45": "cuarenta y cinco"}


def norm(t):
    t = re.sub(r"(\d+)\s*[-–]\s*(\d+)", r"\1 a \2", t)
    t = re.sub(r"\d+", lambda m: CIFRAS.get(m.group(), m.group()), t)
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", t).replace("v", "b").replace("h", "")


def parecido(a, b):
    return difflib.SequenceMatcher(None, norm(a), norm(b), autojunk=False).ratio()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--voz", required=True)
    p.add_argument("--solo", default="")
    p.add_argument("--rehacer", default="")
    p.add_argument("--parte", default="0/1")
    p.add_argument("--ecapa", required=True, help="carpeta de speechbrain/spkrec-ecapa-voxceleb, para medir el parecido")
    p.add_argument("--tomas", type=int, default=2, help="tomas buenas por frase; gana la más parecida")
    p.add_argument("--intentos", type=int, default=4)
    p.add_argument("--hilos", type=int, default=2)
    p.add_argument("--semilla", type=int, default=42)
    a = p.parse_args()

    import torch, torchaudio.functional as AF
    torch.set_num_threads(a.hilos)
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel

    import librosa, numpy as np, soundfile as sf
    from parecido import Juez
    from tiempos import comprimir_silencios
    juez = Juez(a.ecapa, a.voz)

    def tono(x, sr):
        f = librosa.pyin(x, fmin=70, fmax=380, sr=sr)[0]
        f = f[~np.isnan(f)]
        return float(np.median(f)) if len(f) else 0.0

    x, sr0 = sf.read(a.voz, dtype="float32")
    tono_ref = tono(x, sr0)
    out = RAIZ / "voz"
    out.mkdir(exist_ok=True)
    # el modelo solo escucha los primeros 10 s: sin silencios largos aprovecha más voz real
    densa = out / f"_ref{a.parte[0]}.wav"
    sf.write(densa, comprimir_silencios(x, sr0, 0.16), sr0)
    k, n = map(int, a.parte.split("/"))
    tareas = [(f"{e}_{i}", *l) for e, ls in GUION.items() for i, l in enumerate(ls)
              if not a.solo or e in a.solo.split(",")]
    tareas = [t for j, t in enumerate(tareas) if j % n == k]
    rehacer = set(a.rehacer.split(","))

    def listo(t):
        j = out / f"{t[0]}.json"
        return t[0] not in rehacer and j.exists() and json.loads(j.read_text())["hablado"] == hablado(t[1])

    tareas = [t for t in tareas if not listo(t)]
    if not tareas:
        return print("nada que generar")
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    whisper = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=a.hilos)
    exag_previa = None
    for id_, texto, exag, _ in tareas:
        exag = round(exag * 0.7, 2)  # la muestra real es sobria: más exageración la aleja de su voz
        dicho, visto = hablado(texto), visible(texto)
        if exag != exag_previa:
            model.prepare_conditionals(str(densa), exaggeration=exag)
            exag_previa = exag
        mejor, buenas = None, 0
        for it in range(a.intentos):
            t0 = time.time()
            semilla = a.semilla + int(hashlib.md5(id_.encode()).hexdigest()[:4], 16) + 1000 * it
            torch.manual_seed(semilla)
            wav = model.generate(dicho, language_id="es", exaggeration=exag, cfg_weight=0.5, temperature=0.8).cpu()
            fuerte = (wav.abs()[0] > 0.012).nonzero()
            wav = wav[:, max(0, int(fuerte[0]) - 700): int(fuerte[-1]) + 2000]
            segs, _ = whisper.transcribe(AF.resample(wav, model.sr, 16000)[0].numpy(), language="es", beam_size=3)
            oido = " ".join(s.text.strip() for s in segs)
            nota = max(parecido(dicho, oido), parecido(visto, oido))
            dur = wav.shape[1] / model.sr
            y = wav[0].numpy()
            sim, f0 = juez.nota(y, model.sr), tono(y, model.sr)
            semis = abs(12 * np.log2(f0 / tono_ref)) if f0 else 12
            # manda que se entienda; luego timbre y tono cercanos a la voz real
            total = -4 * max(0, 0.995 - nota) + sim - 0.03 * max(0, semis - 1)
            print(f"{id_} #{it} nota={nota:.2f} parecido={sim:.2f} tono={f0:.0f}/{tono_ref:.0f} {dur:.2f}s {time.time()-t0:.0f}s oído: {oido}", flush=True)
            if mejor is None or total > mejor[0]:
                mejor = (total, wav, oido, semilla, nota, sim, f0)
            buenas += nota >= 0.99
            if buenas >= a.tomas:
                break
        sf.write(out / f"{id_}.wav", mejor[1][0].numpy(), model.sr)
        (out / f"{id_}.json").write_text(json.dumps(
            dict(hablado=dicho, visible=visto, nota=mejor[4], oido=mejor[2], semilla=mejor[3], parecido=mejor[5], tono=mejor[6]), ensure_ascii=False))


if __name__ == "__main__":
    main()
