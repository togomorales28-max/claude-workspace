"""Genera la narración con la voz clonada (Chatterbox multilingüe), frase por frase.
Revisa cada frase con Whisper, recorta silencios y guarda tiempos por palabra.
Uso: python generar_voz.py --voz referencia.wav --salida ../public/voz
"""
import argparse, difflib, json, re, unicodedata
from pathlib import Path
import torch, torchaudio as ta, torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

def norm(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w.replace("v", "b") for w in re.findall(r"[a-z0-9ñ]+", t)]

def errores(a, b):
    a, b = norm(a), norm(b)
    sm = difflib.SequenceMatcher(None, a, b)
    return sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes()
               if op != "equal" and "".join(a[i1:i2]) != "".join(b[j1:j2]))

def recortar(w, sr, u=0.01):
    v = (w.abs()[0] > u).nonzero()
    if len(v) == 0: return w
    return w[:, max(0, int(v[0]) - int(0.03 * sr)): min(w.shape[1], int(v[-1]) + int(0.1 * sr))]

p = argparse.ArgumentParser()
p.add_argument("--voz", required=True); p.add_argument("--salida", required=True)
p.add_argument("--guion", default=str(Path(__file__).with_name("narracion.json")))
p.add_argument("--solo", default=""); p.add_argument("--intentos", type=int, default=4)
p.add_argument("--semilla", type=int, default=42)
a = p.parse_args()
lineas = json.loads(Path(a.guion).read_text(encoding="utf-8"))
out = Path(a.salida); out.mkdir(parents=True, exist_ok=True)
solo = {int(x) for x in a.solo.split(",") if x}
torch.set_num_threads(4)
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
wh = WhisperModel("small", device="cpu", compute_type="int8")
sr = model.sr
cond_exag = None
for n, l in enumerate(lineas, 1):
    clip = out / f"{n:02d}.wav"
    if clip.exists() and (not solo or n not in solo): continue
    exag = l.get("exag", 0.45); tts = l.get("tts", l["texto"])
    if cond_exag != exag:
        model.prepare_conditionals(a.voz, exaggeration=exag); cond_exag = exag
    mejor = None
    for i in range(a.intentos):
        torch.manual_seed(a.semilla + n + 1000 * i)
        w = recortar(model.generate(tts, language_id="es", exaggeration=exag, cfg_weight=0.5, temperature=0.8).cpu(), sr)
        segs, _ = wh.transcribe(AF.resample(w, sr, 16000)[0].numpy(), language="es", beam_size=5)
        oido = " ".join(s.text for s in segs).strip()
        err = min(errores(l["texto"], oido), errores(tts, oido))
        dur = w.shape[1] / sr
        # penaliza tomas anormalmente lentas (alucinaciones / silencios)
        nota = (err, dur / max(1, len(norm(l["texto"]))))
        print(f"[{n}] intento {i+1}: {err} err, {dur:.2f}s -> {oido}", flush=True)
        if mejor is None or nota < mejor[0]: mejor = (nota, w)
        if err == 0: break
    ta.save(str(clip), mejor[1], sr)
print("OK", flush=True)
