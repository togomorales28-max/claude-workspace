import sys, torch, torchaudio as ta, torchaudio.functional as AF
from pathlib import Path
sys.path.insert(0, sys.argv[1])  # carpeta mi-voz-clonada
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
from guion_video import recortar_silencios
voz = Path(sys.argv[1]) / "mi_voz/referencia_15s.wav"
out = Path(sys.argv[2]); out.mkdir(exist_ok=True)
solo = {int(x) for x in sys.argv[3].split(",")} if len(sys.argv) > 3 else None
seed0 = int(sys.argv[4]) if len(sys.argv) > 4 else 42
lineas = [l.split("\t") for l in Path("lineas.tsv").read_text().splitlines() if l.strip()]
torch.set_num_threads(4)
m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
w = WhisperModel("small", device="cpu", compute_type="int8")
for n, (ex, txt) in enumerate(lineas, 1):
    if solo and n not in solo: continue
    m.prepare_conditionals(str(voz), exaggeration=float(ex))
    torch.manual_seed(seed0 + n)
    wav = m.generate(txt, language_id="es", exaggeration=float(ex), cfg_weight=0.5)
    wav = recortar_silencios(wav.cpu(), m.sr)
    ta.save(str(out / f"{n:02d}.wav"), wav, m.sr)
    segs, _ = w.transcribe(AF.resample(wav, m.sr, 16000)[0].numpy(), language="es", beam_size=5)
    print(f"[{n}] {wav.shape[1]/m.sr:.2f}s | {txt}\n     oído: {' '.join(s.text for s in segs).strip()}", flush=True)
