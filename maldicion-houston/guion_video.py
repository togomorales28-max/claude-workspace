"""Pone tu voz clonada en un vídeo, sincronizada con sus tiempos (subtítulos).

Guion con tiempos (una frase por línea):
  [00.00] ¿Quieres aprender a jugar ajedrez?
  [05.18] El objetivo es uno solo: jaque mate.
  (también vale [1:05.20]; las líneas que empiezan por # se ignoran)

Uso:
  python guion_video.py --guion guiones/ajedrez.txt --video ajedrez.mp4 --salida audios/ajedrez
  -> audios/ajedrez.mp3 (solo voz) y audios/ajedrez.mp4 (vídeo con tu voz, sustituye el audio original)

Cada frase se guarda en audios/ajedrez_frases/NN.wav. Para rehacer solo algunas:
  python guion_video.py ... --rehacer 8,21      (las demás se reutilizan, va mucho más rápido)

Cada frase empieza en su segundo. Si sale más larga que su hueco, se acelera un poco
(hasta --max-velocidad); si ni así cabe, te avisa al final.
"""
import argparse
import re
import subprocess
from pathlib import Path

import torch
import torchaudio as ta
import torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

from guion import VOZ_POR_DEFECTO, errores


def leer_guion(ruta):
    lineas = []
    for l in Path(ruta).read_text(encoding="utf-8").splitlines():
        m = re.match(r"\s*\[(?:(\d+):)?(\d+(?:\.\d+)?)\]\s*(.+)", l)
        if m and not l.lstrip().startswith("#"):
            t = int(m.group(1) or 0) * 60 + float(m.group(2))
            lineas.append((t, m.group(3).strip()))
    return sorted(lineas)


def duracion_video(video):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def recortar_silencios(wav, sr, umbral=0.01):
    voz = (wav.abs()[0] > umbral).nonzero()
    if len(voz) == 0:
        return wav
    ini = max(0, int(voz[0]) - int(0.03 * sr))
    fin = min(wav.shape[1], int(voz[-1]) + int(0.08 * sr))
    return wav[:, ini:fin]


def acelerar(wav, sr, factor, tmp):
    """Cambia la velocidad sin cambiar el tono (ffmpeg atempo)."""
    ta.save(str(tmp), wav, sr)
    out = tmp.with_name("rapido.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", f"atempo={factor:.4f}", str(out)], check=True)
    w, _ = ta.load(str(out))
    return w


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--guion", required=True)
    p.add_argument("--salida", required=True, help="ruta sin extensión")
    p.add_argument("--video", help="vídeo al que poner la voz (opcional)")
    p.add_argument("--duracion", type=float, help="duración total si no hay vídeo")
    p.add_argument("--voz", default=str(VOZ_POR_DEFECTO))
    p.add_argument("--idioma", default="es")
    p.add_argument("--exageracion", type=float, default=0.5, help="0.35 sobrio, 0.5 normal, 0.7 enérgico")
    p.add_argument("--cfg", type=float, default=0.5, help="más alto = habla algo más rápido")
    p.add_argument("--max-velocidad", type=float, default=1.3, help="aceleración máxima para que quepa")
    p.add_argument("--semilla", type=int, default=42)
    p.add_argument("--intentos", type=int, default=4)
    p.add_argument("--sin-revision", action="store_true")
    p.add_argument("--rehacer", default="", help="números de frase a regenerar, p. ej. 8,21 (o 'todas')")
    a = p.parse_args()

    frases = leer_guion(a.guion)
    total = duracion_video(a.video) if a.video else (a.duracion or frases[-1][0] + 10)

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)
    model.prepare_conditionals(a.voz, exaggeration=a.exageracion)
    sr = model.sr
    whisper = None
    if not a.sin_revision:
        from faster_whisper import WhisperModel
        whisper = WhisperModel("small", device="cuda" if device == "cuda" else "cpu",
                               compute_type="float16" if device == "cuda" else "int8")

    salida = Path(a.salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    cache = Path(str(salida) + "_frases")
    cache.mkdir(exist_ok=True)
    rehacer = set(range(1, len(frases) + 1)) if a.rehacer == "todas" else {int(x) for x in a.rehacer.split(",") if x.strip()}
    tmp = salida.parent / "_tmp.wav"
    pista = torch.zeros(1, int(total * sr))
    avisos = []

    for n, (t, texto) in enumerate(frases, 1):
        hueco = (frases[n][0] if n < len(frases) else total) - t - 0.12
        clip = cache / f"{n:02d}.wav"
        if clip.exists() and n not in rehacer:
            wav, _ = ta.load(str(clip))
            print(f"[{n}/{len(frases)}] {t:6.2f}s (guardada) {texto}")
            if wav.shape[1] / sr > hueco + 0.05:
                avisos.append(f"[{n}] se pisa con la siguiente frase ({wav.shape[1] / sr:.2f}s en {hueco:.2f}s)")
            ini = int(t * sr)
            fin = min(ini + wav.shape[1], pista.shape[1])
            pista[:, ini:fin] += wav[:, : fin - ini]
            continue
        print(f"[{n}/{len(frases)}] {t:6.2f}s (hueco {hueco:.2f}s) {texto}")
        mejor = None
        for intento in range(a.intentos if whisper else 1):
            torch.manual_seed(a.semilla + n + 1000 * intento)
            wav = model.generate(texto, language_id=a.idioma, exaggeration=a.exageracion, cfg_weight=a.cfg)
            wav = recortar_silencios(wav.cpu(), sr)
            err = 0
            if whisper:
                segs, _ = whisper.transcribe(AF.resample(wav, sr, 16000)[0].numpy(), language=a.idioma, beam_size=5)
                oido = " ".join(x.text for x in segs).strip()
                err = errores(texto, oido)
            dur = wav.shape[1] / sr
            # puntuación: errores de palabras primero; luego, que quepa en el hueco
            nota = (err, max(0.0, dur / hueco - 1))
            print(f"    intento {intento + 1}: {err} palabra(s) mal, {dur:.2f}s" + (f" -> oído: {oido}" if err else ""))
            if mejor is None or nota < mejor[0]:
                mejor = (nota, wav)
            if err == 0 and dur <= hueco * a.max_velocidad:
                break
        (err, _), wav = mejor
        dur = wav.shape[1] / sr
        if dur > hueco:
            factor = min(dur / hueco, a.max_velocidad)
            wav = acelerar(wav, sr, factor, tmp)
            print(f"    acelerada x{factor:.2f}")
            if dur / hueco > a.max_velocidad:
                avisos.append(f"[{n}] no cabe ni acelerada: prueba --rehacer {n}, acorta la frase o sube --max-velocidad -> {texto}")
        ta.save(str(clip), wav, sr)
        if err:
            avisos.append(f"[{n}] revisa a oído (posible palabra mal) -> {texto}")
        ini = int(t * sr)
        fin = min(ini + wav.shape[1], pista.shape[1])
        pista[:, ini:fin] += wav[:, : fin - ini]

    ta.save(str(tmp), pista, sr)
    mp3 = Path(str(salida) + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "44100", "-b:a", "192k", str(mp3)], check=True)
    if a.video:
        mp4 = Path(str(salida) + ".mp4")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", a.video, "-i", str(mp3), "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(mp4)], check=True)
        print(f"Vídeo con tu voz: {mp4}")
    tmp.unlink(missing_ok=True)
    Path(tmp.with_name("rapido.wav")).unlink(missing_ok=True)
    if avisos:
        print("AVISOS:\n" + "\n".join(avisos))
    print(f"Listo: {mp3}")


if __name__ == "__main__":
    main()
