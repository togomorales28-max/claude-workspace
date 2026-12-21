"""Genera la narración con la voz clonada del usuario (Chatterbox multilingüe).
Uso: python generar_voz.py [--solo 3,5] [--intentos 2]
Salida: frases/NN.wav (24 kHz) + frases/NN.json (timestamps por palabra vía Whisper)."""
import argparse, json, re, unicodedata, difflib
from pathlib import Path
import torch, torchaudio as ta, torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

D = Path(__file__).parent
def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w.replace("v", "b") for w in re.findall(r"[a-z0-9ñ]+", t)]
def errores(a, b):
    sm = difflib.SequenceMatcher(None, norm(a), norm(b))
    return sum(max(i2-i1, j2-j1) for op,i1,i2,j1,j2 in sm.get_opcodes() if op != "equal")

p = argparse.ArgumentParser(); p.add_argument("--solo", default=""); p.add_argument("--intentos", type=int, default=2)
p.add_argument("--exageracion", type=float, default=0.6); p.add_argument("--cfg", type=float, default=0.5)
a = p.parse_args()
torch.set_num_threads(4)
frases = [f for e in json.loads((D/"guion.json").read_text()) for f in e["frases"]]
solo = {int(x) for x in a.solo.split(",") if x}
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
model.prepare_conditionals(str(D/"referencia.wav"), exaggeration=a.exageracion)
wh = WhisperModel("small", device="cpu", compute_type="int8")
out = D/"frases"; out.mkdir(exist_ok=True)
for n, (tts, disp) in enumerate(frases, 1):
    if solo and n not in solo: continue
    if not solo and (out/f"{n:02d}.wav").exists(): continue
    mejor = None
    for k in range(a.intentos):
        torch.manual_seed(7 + n + 1000*k)
        wav = model.generate(tts, language_id="es", exaggeration=a.exageracion, cfg_weight=a.cfg, temperature=0.8)
        w16 = AF.resample(wav.cpu(), model.sr, 16000)[0].numpy()
        segs, _ = wh.transcribe(w16, language="es", beam_size=5, word_timestamps=True)
        words = [{"w": x.word.strip(), "s": x.start, "e": x.end} for s in segs for x in s.words]
        oido = " ".join(x["w"] for x in words); err = errores(disp, oido)
        print(f"[{n}] intento {k+1}: {err} dif | {oido}", flush=True)
        if mejor is None or err < mejor[0]: mejor = (err, wav, words)
        if err <= 1: break
    ta.save(str(out/f"{n:02d}.wav"), mejor[1].cpu(), model.sr)
    (out/f"{n:02d}.json").write_text(json.dumps({"texto": disp, "palabras": mejor[2], "dif": mejor[0]}, ensure_ascii=False))
print("listo")
