"""Narración con la voz clonada del usuario (Chatterbox multilingüe).
Cada frase tiene su propia energía según su función en el guion; se generan
varias tomas, se revisan con Whisper y se elige la mejor que quepa en su escena.
Salida: out_mivoz/voice.wav (48 kHz) y out_mivoz/captions.json"""
import json, os, sys, subprocess, numpy as np, torch, torchaudio as ta, torchaudio.functional as AF
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

VOZ_DIR = sys.argv[1]                       # carpeta mi-voz-clonada
sys.path.insert(0, VOZ_DIR)
from guion import errores                   # misma revisión que usa tu herramienta
REF = os.path.join(VOZ_DIR, "mi_voz", "referencia_15s.wav")
OUT = "out_mivoz"; os.makedirs(f"{OUT}/tomas", exist_ok=True)
SR_OUT = 48000; TOTAL = 35.0
# (texto, inicio, duración máxima, exageración, cfg, intención)
LINES = [
    ("¿Tienes un negocio, pero todavía gestionas todo por mensajes?", 0.20, 3.85, 0.60, 0.55, "gancho: pregunta directa, con energía"),
    ("Responder clientes, organizar citas y tomar pedidos puede quitarte demasiado tiempo.", 4.10, 5.10, 0.45, 0.55, "problema: tono más serio, empático"),
    ("Yo desarrollo páginas web y microapps personalizadas que hacen que tu negocio funcione mejor.", 9.30, 6.70, 0.55, 0.55, "solución: seguro, afirmativo"),
    ("Desde restaurantes que reciben pedidos en línea, hasta barberías con citas automáticas, y negocios con páginas web profesionales.", 16.20, 10.6, 0.60, 0.55, "demo: enumeración con ritmo"),
    ("Tu negocio merece dar el siguiente paso. Escríbeme, y hagamos realidad tu proyecto.", 27.40, 7.20, 0.65, 0.45, "cierre: cálido y motivador"),
]
TAKES = 5
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
sr = model.sr
wh = WhisperModel("small", device="cpu", compute_type="int8")

def trim(w, umbral=0.012):
    v = (w.abs()[0] > umbral).nonzero()
    if len(v) == 0: return w
    return w[:, max(0, int(v[0]) - int(0.03 * sr)): min(w.shape[1], int(v[-1]) + int(0.10 * sr))]

def oir(w, prompt=None):
    segs, _ = wh.transcribe(AF.resample(w, sr, 16000)[0].numpy(), language="es", beam_size=5,
                            word_timestamps=True, initial_prompt=prompt)
    return list(segs)

pista = np.zeros(int(TOTAL * SR_OUT), np.float32)
placed = []
for n, (txt, start, maxd, exa, cfg, why) in enumerate(LINES, 1):
    model.prepare_conditionals(REF, exaggeration=exa)
    print(f"[{n}] {why}\n    {txt}")
    best = None
    for k in range(TAKES):
        torch.manual_seed(100 * n + k)
        w = trim(model.generate(txt, language_id="es", exaggeration=exa, cfg_weight=cfg).cpu())
        oido = " ".join(s.text for s in oir(w)).strip()
        err = errores(txt, oido); dur = w.shape[1] / sr
        nota = (err, max(0.0, dur / maxd - 1.0))
        print(f"    toma {k+1}: {err} error(es), {dur:.2f}s" + (f" -> {oido}" if err else ""))
        ta.save(f"{OUT}/tomas/{n}_{k+1}.wav", w, sr)
        if best is None or nota < best[0]: best = (nota, w, k + 1)
        if err == 0 and dur <= maxd * 1.12: break
    (err, _), w, k = best
    w48 = AF.resample(w, sr, SR_OUT)[0].numpy()
    dur = len(w48) / SR_OUT
    if dur > maxd:
        f = min(dur / maxd, 1.3)
        np.save("/tmp/_x.npy", w48)
        ta.save(f"{OUT}/_tmp.wav", torch.from_numpy(w48)[None], SR_OUT)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{OUT}/_tmp.wav", "-af", f"atempo={f:.4f}", f"{OUT}/_fast.wav"], check=True)
        w48 = ta.load(f"{OUT}/_fast.wav")[0][0].numpy(); dur = len(w48) / SR_OUT
        print(f"    elegida toma {k}, acelerada x{f:.2f}")
    else:
        print(f"    elegida toma {k}")
    s = int(start * SR_OUT)
    pista[s:s + len(w48)] += w48[: len(pista) - s]
    placed.append((txt, start, dur))
    print(f"    {start:.2f}s → {start + dur:.2f}s")

pista *= 0.84 / np.abs(pista).max()
ta.save(f"{OUT}/voice.wav", torch.from_numpy(pista)[None], SR_OUT, bits_per_sample=16, encoding="PCM_S")

# marcas de tiempo por palabra para los subtítulos
import re
words_out = []
for li, (txt, start, dur) in enumerate(placed):
    seg = torch.from_numpy(pista[int(start * SR_OUT): int((start + dur) * SR_OUT)].copy())[None]
    seg16 = AF.resample(seg, SR_OUT, 16000)[0].numpy()
    ww = [w for s in wh.transcribe(seg16, language="es", word_timestamps=True, initial_prompt=txt, beam_size=5)[0] for w in s.words]
    sw = txt.split()
    if len(ww) == len(sw):
        times = [(start + w.start, start + w.end) for w in ww]
    else:
        print(f"  línea {li+1}: whisper {len(ww)} palabras vs guion {len(sw)} -> reparto por caracteres")
        dc = np.cumsum([len(re.sub(r'\W', '', w.word)) or 1 for w in ww]); dc = dc / dc[-1]
        sc = np.cumsum([len(re.sub(r'\W', '', s)) or 1 for s in sw]); sc = sc / sc[-1]
        st = [start + w.start for w in ww]; en = [start + w.end for w in ww]
        times, prev = [], 0.0
        for c in sc:
            times.append((float(np.interp(prev, np.concatenate([[0], dc[:-1]]), st)), float(np.interp(c, dc, en)))); prev = c
    for w, (a, b) in zip(sw, times):
        words_out.append({"text": w, "start": round(a, 3), "end": round(b, 3), "line": li})
json.dump({"voice": "mivoz", "lines": [{"text": t, "start": s, "end": round(s + d, 3)} for t, s, d in placed],
           "words": words_out}, open(f"{OUT}/captions.json", "w"), ensure_ascii=False, indent=1)
print("ok", len(words_out), "palabras")
