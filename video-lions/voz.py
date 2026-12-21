"""Genera la narracion con la voz clonada (Chatterbox) frase a frase.

Cada frase se guarda en build/voz/<hash>.wav: si el texto no cambia, se reutiliza.
Whisper revisa cada toma (se repite si sale mal) y da los tiempos de cada palabra para los subtitulos.
Salida: build/narracion.json
"""
import hashlib
import json
import sys
from pathlib import Path

import torch
import torchaudio as ta
import torchaudio.functional as AF

RAIZ = Path(__file__).parent
sys.path.insert(0, str(RAIZ))
VOZ_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ.parent / "mi-voz-clonada"
sys.path.insert(0, str(VOZ_DIR))

from guion import errores  # noqa: E402  (del paquete de la voz clonada)
from guion_lions import construir  # noqa: E402

REFERENCIA = VOZ_DIR / "mi_voz" / "referencia_15s.wav"
OUT = RAIZ / "build" / "voz"
OUT.mkdir(parents=True, exist_ok=True)
CFG, SEMILLA, INTENTOS = 0.5, 42, 4
TEMPO = 1.2  # ritmo TikTok: un 12 % mas rapido, sin cambiar el tono


def recortar(wav, sr, umbral=0.012):
    voz = (wav.abs()[0] > umbral).nonzero()
    if len(voz) == 0:
        return wav
    return wav[:, max(0, int(voz[0]) - int(0.02 * sr)): min(wav.shape[1], int(voz[-1]) + int(0.06 * sr))]


def compactar_silencios(entrada, salida, max_sil=0.13, umbral_db=-38):
    """Acorta los silencios internos largos a max_sil segundos. Devuelve el mapa tiempo_viejo -> tiempo_nuevo."""
    import numpy as np
    import soundfile as sf
    x, sr = sf.read(entrada)
    if x.ndim > 1:
        x = x.mean(1)
    hop = int(0.01 * sr)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, 1) + 1e-12)
    sil = 20 * np.log10(rms / (rms.max() + 1e-12)) < umbral_db
    cortes = []  # (inicio_seg, fin_seg) a eliminar
    i = 0
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            if (j - i) * 0.01 > max_sil and i > 0 and j < n:
                m = (i + j) / 2 * 0.01
                cortes.append((m - (j - i) * 0.005 + max_sil / 2, m + (j - i) * 0.005 - max_sil / 2))
            i = j
        else:
            i += 1
    trozos, ult = [], 0
    for a, b in cortes:
        trozos.append(x[int(ult * sr): int(a * sr)])
        ult = b
    trozos.append(x[int(ult * sr):])
    y = np.concatenate(trozos)
    sf.write(salida, y, sr)

    def mapa(t):
        t = min(t, len(x) / sr)
        quitado = 0.0
        for a, b in cortes:
            if t >= b:
                quitado += b - a
            elif t > a:
                quitado += t - a
        return t - quitado
    return mapa


def main():
    frases = construir()
    pendientes = []
    for f in frases:
        clave = hashlib.sha1(f"{f['voz']}|{f['exag']}|{CFG}|{SEMILLA}|v2".encode()).hexdigest()[:12]
        f["wav"] = str(OUT / f"{clave}.wav")
        f["meta"] = str(OUT / f"{clave}.json")
        if not Path(f["meta"]).exists():
            pendientes.append(f)

    if pendientes:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        from faster_whisper import WhisperModel
        torch.set_num_threads(4)
        model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
        sr = model.sr
        whisper = WhisperModel("small", device="cpu", compute_type="int8")
        exag_actual = None
        for n, f in enumerate(pendientes, 1):
            if f["exag"] != exag_actual:
                model.prepare_conditionals(str(REFERENCIA), exaggeration=f["exag"])
                exag_actual = f["exag"]
            print(f"[{n}/{len(pendientes)}] {f['voz']}", flush=True)
            mejor = None
            for intento in range(INTENTOS):
                torch.manual_seed(SEMILLA + int(f["id"]) + 1000 * intento)
                wav = recortar(model.generate(f["voz"], language_id="es", exaggeration=f["exag"], cfg_weight=CFG).cpu(), sr)
                segs, _ = whisper.transcribe(AF.resample(wav, sr, 16000)[0].numpy(), language="es",
                                             beam_size=5, word_timestamps=True)
                segs = list(segs)
                oido = " ".join(s.text for s in segs).strip()
                err = min(errores(f["voz"], oido), errores(f["texto"], oido))
                print(f"    intento {intento + 1}: {err} palabra(s) mal, {wav.shape[1] / sr:.2f}s"
                      + (f" -> {oido}" if err else ""), flush=True)
                palabras = [{"w": w.word.strip(), "a": round(w.start, 3), "b": round(w.end, 3)}
                            for s in segs for w in (s.words or [])]
                if mejor is None or err < mejor[0]:
                    mejor = (err, wav, palabras, oido)
                if err <= 2:
                    break
            err, wav, palabras, oido = mejor
            ta.save(f["wav"], wav, sr)
            Path(f["meta"]).write_text(json.dumps({"dur": wav.shape[1] / sr, "palabras": palabras,
                                                   "oido": oido, "errores": err}, ensure_ascii=False))

    import subprocess
    salida = []
    for f in frases:
        meta = json.loads(Path(f["meta"]).read_text())
        rapido = f["wav"].replace(".wav", f"_x{TEMPO}.wav")
        compacto = f["wav"].replace(".wav", f"_x{TEMPO}_c2.wav")
        if not Path(rapido).exists():
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f["wav"], "-af", f"atempo={TEMPO}", rapido], check=True)
        mapa = compactar_silencios(rapido, compacto)
        f["wav"] = compacto
        for w in meta["palabras"]:
            w["a"] = round(mapa(w["a"] / TEMPO), 3)
            w["b"] = round(mapa(w["b"] / TEMPO), 3)
        meta["dur"] = mapa(10 ** 6)
        salida.append({**f, **meta})
        if meta["errores"] > 2:
            print(f"REVISA a oído la frase {f['id']}: {f['voz']}  (oído: {meta['oido']})")
    (RAIZ / "build" / "narracion.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1))
    print("Narración lista:", sum(x["dur"] for x in salida), "s de voz")


if __name__ == "__main__":
    main()
