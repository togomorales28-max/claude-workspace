"""Convierte un guion (.txt) en audio con tu voz clonada.

Uso:
  python guion.py --guion guiones/parte4.txt --salida audios/parte4
  -> crea audios/parte4.wav y audios/parte4.mp3

El guion es texto normal. Una línea en blanco = pausa más larga (cambio de párrafo).
Las frases se generan por separado y se unen; así las frases largas no se degradan.
"""
import argparse
import re
import subprocess
import unicodedata
import difflib
from pathlib import Path

import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

VOZ_POR_DEFECTO = Path(__file__).parent / "mi_voz" / "referencia_15s.wav"
MAX_CHARS = 220  # trozos más largos tienden a perder calidad


def trocear(parrafo: str) -> list[str]:
    frases = re.split(r"(?<=[.!?…])\s+", parrafo.strip())
    trozos, actual = [], ""
    for f in frases:
        if actual and len(actual) + len(f) + 1 > MAX_CHARS:
            trozos.append(actual)
            actual = f
        else:
            actual = f"{actual} {f}".strip()
    if actual:
        trozos.append(actual)
    return trozos


NUMEROS = "cero uno dos tres cuatro cinco seis siete ocho nueve diez".split()
LETRAS = {"a": "a", "b": "be", "c": "ce", "d": "de", "e": "e", "f": "efe", "g": "ge", "h": "hache", "l": "ele"}


def normalizar(t: str) -> list[str]:
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    palabras = []
    for w in re.findall(r"[a-z0-9ñ]+", t):
        m = re.fullmatch(r"([a-z]*?)(\d+)", w)  # "e4" -> e cuatro, "1" -> uno
        if m and int(m.group(2)) <= 10:
            if m.group(1):
                palabras += [LETRAS.get(x, x) for x in m.group(1)]
            palabras.append(NUMEROS[int(m.group(2))])
        elif len(w) == 1 and w in LETRAS:
            palabras.append(LETRAS[w])
        else:
            palabras.append(w)
    return [w.replace("v", "b") for w in palabras]  # en español b y v suenan igual


def errores(esperado: str, oido: str) -> int:
    a, b = normalizar(esperado), normalizar(oido)
    sm = difflib.SequenceMatcher(None, a, b)
    # "al fil" = "alfil", "ja que" = "jaque": si al juntar las palabras coinciden, no es error
    return sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes()
               if op != "equal" and "".join(a[i1:i2]) != "".join(b[j1:j2]))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--guion", required=True, help="archivo .txt con el texto")
    p.add_argument("--salida", required=True, help="ruta sin extensión")
    p.add_argument("--voz", default=str(VOZ_POR_DEFECTO))
    p.add_argument("--idioma", default="es")
    p.add_argument("--exageracion", type=float, default=0.35, help="emoción: 0.35 sobria (tu tono), 0.5 normal, 0.8 enérgica")
    p.add_argument("--cfg", type=float, default=0.4, help="más bajo = más pausado")
    p.add_argument("--temperatura", type=float, default=0.8)
    p.add_argument("--semilla", type=int, default=42, help="misma semilla = mismo resultado")
    p.add_argument("--pausa", type=float, default=0.30, help="segundos entre frases")
    p.add_argument("--pausa-parrafo", type=float, default=0.70)
    p.add_argument("--intentos", type=int, default=4, help="reintentos por frase si la revisión detecta fallos")
    p.add_argument("--sin-revision", action="store_true", help="no revisar con Whisper (más rápido)")
    a = p.parse_args()

    texto = Path(a.guion).read_text(encoding="utf-8")
    parrafos = [x for x in re.split(r"\n\s*\n", texto) if x.strip()]

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)
    model.prepare_conditionals(a.voz, exaggeration=a.exageracion)
    sr = model.sr
    whisper = None
    if not a.sin_revision:
        from faster_whisper import WhisperModel
        whisper = WhisperModel("small", device="cuda" if device == "cuda" else "cpu",
                               compute_type="float16" if device == "cuda" else "int8")

    def revisar(wav, esperado):
        import torchaudio.functional as AF
        w16 = AF.resample(wav.cpu(), sr, 16000)[0].numpy()
        segs, _ = whisper.transcribe(w16, language=a.idioma, beam_size=5)
        oido = " ".join(x.text for x in segs)
        return errores(esperado, oido), oido

    def silencio(s):
        return torch.zeros(1, int(s * sr))

    partes = []
    total = sum(len(trocear(x)) for x in parrafos)
    n = 0
    avisos = []
    for i, parrafo in enumerate(parrafos):
        for j, trozo in enumerate(trocear(parrafo)):
            n += 1
            print(f"[{n}/{total}] {trozo}")
            mejor = None
            for intento in range(a.intentos if whisper else 1):
                torch.manual_seed(a.semilla + n + 1000 * intento)
                wav = model.generate(trozo, language_id=a.idioma, exaggeration=a.exageracion,
                                     cfg_weight=a.cfg, temperature=a.temperatura)
                if not whisper:
                    mejor = (0, wav)
                    break
                err, oido = revisar(wav, trozo)
                print(f"    intento {intento + 1}: {err} palabra(s) mal" + ("" if err == 0 else f" -> oído: {oido.strip()}"))
                if mejor is None or err < mejor[0]:
                    mejor = (err, wav)
                if err == 0:
                    break
            if mejor[0] > 0:
                avisos.append(f"[{n}] {trozo}")
            wav = mejor[1]
            partes += [wav.cpu(), silencio(a.pausa)]
        partes[-1] = silencio(a.pausa_parrafo)
    audio = torch.cat(partes[:-1], dim=1)

    base = str(Path(a.salida).with_suffix("")) if a.salida.endswith((".wav", ".mp3")) else a.salida
    wav_out, mp3_out = Path(base + ".wav"), Path(base + ".mp3")
    salida = wav_out
    salida.parent.mkdir(parents=True, exist_ok=True)
    bruto = Path(base + ".raw.wav")
    ta.save(str(bruto), audio, sr)
    # Volumen estándar para vídeo/redes (-16 LUFS) + mp3
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(bruto), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "44100", str(wav_out)], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav_out), "-b:a", "192k",
                    str(mp3_out)], check=True)
    bruto.unlink()
    if avisos:
        print("REVISA a oído estas frases (pueden ser fallos de Whisper, no de la voz):")
        print("\n".join(avisos))
    print(f"Listo: {wav_out} y {mp3_out} ({audio.shape[-1] / sr:.1f} s)")


if __name__ == "__main__":
    main()
