"""Genera la narración con tu voz clonada (Chatterbox) y los tiempos del video.

Uso:
  python voz.py --voz /ruta/mi_voz/referencia_15s.wav
  -> audio/frases/NN.wav, audio/voz.wav y audio/timing.json (lo lee render.js)

Rehacer solo algunas frases (las demás se reutilizan):
  python voz.py --voz ... --rehacer dm,precio --semilla 7
"""
import argparse, json, re, subprocess, difflib, unicodedata
from pathlib import Path

import torch
import torchaudio as ta
import torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

AQUI = Path(__file__).parent
INICIO = 0.25          # segundos de silencio antes de la primera frase
PAUSA = 0.22           # entre frases de la misma escena
PAUSA_ESCENA = 0.50    # entre escenas (ahí va la cortinilla verde)
COLA = 1.6             # segundos tras la última frase


def leer_guion(ruta):
    filas = []
    for l in Path(ruta).read_text(encoding="utf-8").splitlines():
        if not l.strip() or l.lstrip().startswith("#"):
            continue
        esc, id_, txt = [p.strip() for p in l.split("|", 2)]
        filas.append({"escena": int(esc), "id": id_, "texto": txt})
    return filas


def palabras(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"\bqr\b", "cu erre", t)
    return [w.replace("v", "b") for w in re.findall(r"[a-z0-9ñ]+", t)]


def errores(esperado, oido):
    a, b = palabras(esperado), palabras(oido)
    sm = difflib.SequenceMatcher(None, a, b)
    return sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes()
               if op != "equal" and "".join(a[i1:i2]) != "".join(b[j1:j2]))


def recortar(wav, sr, umbral=0.01):
    voz = (wav.abs()[0] > umbral).nonzero()
    if len(voz) == 0:
        return wav
    return wav[:, max(0, int(voz[0]) - int(.03 * sr)): int(voz[-1]) + int(.08 * sr)]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--voz", required=True, help="tu audio de referencia (.wav)")
    p.add_argument("--guion", default=str(AQUI / "guion.txt"))
    p.add_argument("--exageracion", type=float, default=0.55, help="0.35 sobrio, 0.5 normal, 0.7 enérgico")
    p.add_argument("--cfg", type=float, default=0.5)
    p.add_argument("--semilla", type=int, default=42)
    p.add_argument("--intentos", type=int, default=3)
    p.add_argument("--rehacer", default="", help="ids a regenerar, separados por comas (o 'todas')")
    p.add_argument("--sin-revision", action="store_true")
    a = p.parse_args()

    filas = leer_guion(a.guion)
    out = AQUI / "audio"; (out / "frases").mkdir(parents=True, exist_ok=True)
    rehacer = {f["id"] for f in filas} if a.rehacer == "todas" else set(filter(None, a.rehacer.split(",")))

    dev = "cuda" if torch.cuda.is_available() else "cpu"
    model = whisper = None
    if not a.sin_revision:
        from faster_whisper import WhisperModel
        whisper = WhisperModel("small", device=dev, compute_type="float16" if dev == "cuda" else "int8")
    def cargar():
        nonlocal model
        if model: return
        model = ChatterboxMultilingualTTS.from_pretrained(device=dev)
        model.prepare_conditionals(a.voz, exaggeration=a.exageracion)

    def escuchar(wav, sr):
        """Devuelve (texto oído, segundo en que acaba la última palabra)."""
        segs, _ = whisper.transcribe(AF.resample(wav, sr, 16000)[0].numpy(), language="es", beam_size=5,
                                     word_timestamps=True)
        segs = list(segs)
        fin = max((w.end for s in segs for w in (s.words or [])), default=None)
        return " ".join(s.text for s in segs).strip(), fin

    def cortar_cola(wav, sr):
        # El modelo a veces deja un silencio y un murmullo al final: se corta tras la última palabra
        if not whisper:
            return wav
        _, fin = escuchar(wav, sr)
        if fin is None:
            return wav
        voz = (wav.abs()[0, :int(fin * sr) + int(.25 * sr)] > 0.01).nonzero()
        corte = int(voz[-1]) + int(.08 * sr) if len(voz) else int((fin + .1) * sr)
        return wav[:, :corte]

    avisos, clips, sr = [], [], 24000
    for n, f in enumerate(filas, 1):
        ruta = out / "frases" / f"{n:02d}_{f['id']}.wav"
        if ruta.exists() and f["id"] not in rehacer:
            wav, sr = ta.load(str(ruta)); clips.append(cortar_cola(wav, sr))
            print(f"[{n}/{len(filas)}] (guardada) {f['texto']}")
            continue
        cargar(); sr = model.sr
        print(f"[{n}/{len(filas)}] {f['texto']}")
        mejor = None
        for intento in range(a.intentos if whisper else 1):
            torch.manual_seed(a.semilla + n + 1000 * intento)
            wav = recortar(model.generate(f["texto"], language_id="es", exaggeration=a.exageracion,
                                          cfg_weight=a.cfg).cpu(), sr)
            err, oido = 0, ""
            if whisper:
                oido, _ = escuchar(wav, sr)
                err = errores(f["texto"], oido)
            print(f"    intento {intento + 1}: {err} palabra(s) distinta(s), {wav.shape[1] / sr:.2f}s"
                  + (f" -> oído: {oido}" if err else ""))
            if mejor is None or err < mejor[0]:
                mejor = (err, wav)
            if err == 0:
                break
        if mejor[0]:
            avisos.append(f"[{f['id']}] escúchala por si acaso: {f['texto']}")
        ta.save(str(ruta), mejor[1], sr); clips.append(cortar_cola(mejor[1], sr))

    # Línea de tiempo: cada frase detrás de la anterior
    t, eventos, cortes, previa = INICIO, {}, [], None
    for f, wav in zip(filas, clips):
        if previa is not None:
            t += PAUSA_ESCENA if f["escena"] != previa else PAUSA
        if f["escena"] != previa and previa is not None:
            cortes.append(round(t - 0.25, 3))
        eventos[f["id"]] = {"inicio": round(t, 3), "dur": round(wav.shape[1] / sr, 3), "texto": f["texto"]}
        t += wav.shape[1] / sr
        previa = f["escena"]
    total = round(t + COLA, 3)

    pista = torch.zeros(1, int(total * sr) + 1)
    for f, wav in zip(filas, clips):
        i = int(eventos[f["id"]]["inicio"] * sr)
        pista[:, i:i + wav.shape[1]] += wav
    bruto = out / "voz.raw.wav"
    ta.save(str(bruto), pista, sr)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(bruto), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "44100", str(out / "voz.wav")], check=True)
    bruto.unlink()
    (out / "timing.json").write_text(json.dumps({"dur": total, "cortes": cortes, "eventos": eventos},
                                                ensure_ascii=False, indent=2), encoding="utf-8")
    if avisos:
        print("AVISOS:\n" + "\n".join(avisos))
    print(f"Listo: audio/voz.wav ({total:.1f}s) y audio/timing.json")


if __name__ == "__main__":
    main()
