"""Genera la narración de cada escena con TU voz clonada (Chatterbox multilingüe).

Uso:
  python tools/voz_clonada.py [--voz tools/voices/mi_voz/referencia_15s.wav] [--solo s3,s7]
Después: tools/trim.sh && python3 tools/fit.py && python3 tools/align.py && python3 tools/audio.py

Cada frase se revisa con Whisper y se repite (otra semilla) si alguna palabra sale mal.
"""
import argparse, difflib, re, unicodedata, pathlib
import torch, torchaudio as ta, torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Texto escrito como se pronuncia. (exageración: más alta en gancho y cierre)
LINES = {
 "s1": ("¿Y si te dijera que mañana podríamos estar viendo el Super Bowl... dos meses antes?", 0.6),
 "s2": ("Búfalo y Chicago llegan con exactamente el mismo récord. Once victorias y solamente dos derrotas.", 0.5),
 "s3": ("Chicago lleva ocho victorias consecutivas. La racha activa más larga de toda la ene efe ele. Y mañana podría asegurar su lugar en playoffs.", 0.5),
 "s4": ("Pero Búfalo viene de hacer algo brutal. Perdía treinta a trece contra Green Bay y terminó ganando cuarenta a treinta y siete.", 0.6),
 "s5": ("Y aquí viene lo interesante. Como pertenecen a conferencias diferentes, si vuelven a enfrentarse esta temporada después del sábado... tendría que ser en el Super Bowl.", 0.5),
 "s6": ("Uno quiere conquistar su división. El otro quiere prolongar su racha y asegurar los playoffs. Pero solamente uno puede llevarse la victoria.", 0.6),
 "s7": ("Te quedan cinco segundos para dejar tu predicción. ¿Búfalo o Chicago? Y dime el marcador exacto.", 0.6),
}
NUM = {"once": "11", "dos": "2", "ocho": "8", "treinta": "30", "trece": "13", "cuarenta": "40", "siete": "7", "cinco": "5", "nfl": "ene efe ele"}

def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    w = re.findall(r"[a-z0-9ñ]+", t)
    w = [NUM.get(x, x) for x in w]
    s = " ".join(w).replace("30 y 7", "37").replace("40 37", "40 a 37").replace("bufalo", "buffalo").replace("ele", "l")
    return [x.replace("v", "b") for x in s.split()]

def errores(a, b):
    a, b = norm(a), norm(b)
    return sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b).get_opcodes()
               if op != "equal" and "".join(a[i1:i2]) != "".join(b[j1:j2]))

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--voz", default=str(ROOT / "tools/voices/mi_voz/referencia_15s.wav"))
    p.add_argument("--solo", default="")
    p.add_argument("--cfg", type=float, default=0.5)
    p.add_argument("--intentos", type=int, default=4)
    a = p.parse_args()
    keys = [k for k in LINES if not a.solo or k in a.solo.split(",")]
    torch.set_num_threads(4)
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    whisper = WhisperModel("small", device="cpu", compute_type="int8")
    sr = model.sr
    out = ROOT / "public/audio/vo"; out.mkdir(parents=True, exist_ok=True)
    for k in keys:
        text, exa = LINES[k]
        model.prepare_conditionals(a.voz, exaggeration=exa)
        best = None
        for i in range(a.intentos):
            torch.manual_seed(42 + 1000 * i + int(k[1]))
            wav = model.generate(text, language_id="es", exaggeration=exa, cfg_weight=a.cfg).cpu()
            segs, _ = whisper.transcribe(AF.resample(wav, sr, 16000)[0].numpy(), language="es", beam_size=5)
            heard = " ".join(s.text for s in segs).strip()
            e = errores(text, heard)
            print(f"{k} intento {i+1}: {e} error(es), {wav.shape[1]/sr:.2f}s -> {heard}", flush=True)
            if best is None or e < best[0]: best = (e, wav)
            if e == 0: break
        ta.save(str(out / f"{k}.wav"), best[1], sr)
        if best[0]: print(f"  AVISO {k}: revisar a oído", flush=True)

if __name__ == "__main__":
    main()
