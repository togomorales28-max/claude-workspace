"""Genera la narración (Piper TTS), la coloca en su ventana de tiempo y extrae
marcas de tiempo por palabra (faster-whisper) para los subtítulos."""
import json, subprocess, sys, os, re, numpy as np, wave
VOICE = sys.argv[1]
VDIR = sys.argv[2]
OUT = sys.argv[3]  # carpeta de salida
SR = 48000
LINES = [
  # (texto, inicio s, máx dur s, length_scale)
  ("¿Tienes un negocio, pero todavía gestionas todo por mensajes?", 0.30, 3.55, 0.92),
  ("Responder clientes, organizar citas y tomar pedidos puede quitarte demasiado tiempo.", 4.15, 4.95, 0.92),
  ("Yo desarrollo páginas web y microapps personalizadas que hacen que tu negocio funcione mejor.", 9.35, 6.40, 0.95),
  ("Desde restaurantes que reciben pedidos en línea, hasta barberías con citas automáticas, y negocios con páginas web profesionales.", 16.30, 10.2, 1.0),
  ("Tu negocio merece dar el siguiente paso. Escríbeme, y hagamos realidad tu proyecto.", 27.45, 6.9, 0.98),
]
os.makedirs(OUT, exist_ok=True)
tmp = os.path.join(OUT, "tmp"); os.makedirs(tmp, exist_ok=True)
def read(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; return x
total = np.zeros(int(35 * SR), np.float32)
placed = []
for i, (txt, start, maxd, ls) in enumerate(LINES):
    raw = f"{tmp}/l{i}.wav"
    subprocess.run([sys.executable, "-m", "piper", "-m", f"{VDIR}/{VOICE}.onnx", "--length-scale", str(ls),
                    "--sentence-silence", "0.22", "-f", raw], input=txt.encode(), check=True, stderr=subprocess.DEVNULL)
    # remuestrear a 48k
    r48 = f"{tmp}/l{i}_48.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-ar", str(SR), "-ac", "1", r48], check=True)
    x = read(r48)
    env = np.convolve(np.abs(x), np.ones(480) / 480, "same")
    idx = np.where(env > 0.01)[0]
    x = x[max(0, idx[0] - 960): idx[-1] + 2400]
    dur = len(x) / SR
    if dur > maxd:
        tempo = dur / maxd
        np.save(f"{tmp}/x.npy", x)
        wave_p = f"{tmp}/l{i}_trim.wav"
        with wave.open(wave_p, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
        st = f"{tmp}/l{i}_st.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wave_p, "-filter:a", f"atempo={tempo:.4f}", st], check=True)
        x = read(st); dur = len(x) / SR
        print(f"línea {i+1}: acelerada x{tempo:.3f}")
    s = int(start * SR)
    total[s:s + len(x)] += x
    placed.append((txt, start, dur))
    print(f"línea {i+1}: {start:.2f}s → {start+dur:.2f}s")
# normalizar a -1.5 dBFS pico
total *= 0.84 / np.abs(total).max()
with wave.open(f"{OUT}/voice.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((total * 32767).astype(np.int16).tobytes())

# Marcas de tiempo por palabra
from faster_whisper import WhisperModel
model = WhisperModel("small", device="cpu", compute_type="int8")
words_out = []
for li, (txt, start, dur) in enumerate(placed):
    seg = total[int(start * SR): int((start + dur) * SR)]
    # whisper espera 16k
    seg16 = np.interp(np.arange(0, len(seg), 3), np.arange(len(seg)), seg).astype(np.float32)
    segs, _ = model.transcribe(seg16, language="es", word_timestamps=True, initial_prompt=txt, beam_size=5)
    ww = [w for s in segs for w in s.words]
    script_words = txt.split()
    if len(ww) == len(script_words):
        times = [(start + w.start, start + w.end) for w in ww]
    else:
        print(f"  aviso línea {li+1}: whisper {len(ww)} vs guion {len(script_words)}; reparto proporcional dentro de lo detectado")
        # alinear por caracteres acumulados contra la secuencia detectada
        det = [(w.word.strip(), start + w.start, start + w.end) for w in ww]
        dchars = np.cumsum([len(re.sub(r'\W', '', d[0])) or 1 for d in det]); dchars = dchars / dchars[-1]
        schars = np.cumsum([len(re.sub(r'\W', '', s)) or 1 for s in script_words]); schars = schars / schars[-1]
        starts_d = [d[1] for d in det]; ends_d = [d[2] for d in det]
        times = []
        prev = 0.0
        for c in schars:
            # interpolar posición
            t0 = np.interp(prev, np.concatenate([[0], dchars[:-1]]), starts_d)
            t1 = np.interp(c, dchars, ends_d)
            times.append((float(t0), float(t1))); prev = c
    for w, (a, b) in zip(script_words, times):
        words_out.append({"text": w, "start": round(a, 3), "end": round(b, 3), "line": li})
json.dump({"voice": VOICE, "lines": [{"text": t, "start": s, "end": round(s + d, 3)} for t, s, d in placed], "words": words_out},
          open(f"{OUT}/captions.json", "w"), ensure_ascii=False, indent=1)
print("ok", len(words_out), "palabras")
