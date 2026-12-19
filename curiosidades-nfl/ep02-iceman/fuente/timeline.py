"""Lee las duraciones de cada frase de voz y construye la línea de tiempo del episodio."""
import json, sys
from pathlib import Path
import soundfile as sf
from faster_whisper import WhisperModel

D = Path(__file__).parent
caps = [l for l in (D / "caps.txt").read_text().splitlines() if l.strip()]
dur = []
for n in range(1, 16):
    info = sf.info(str(D / f"clips_fast/{n:02d}.wav"))
    dur.append(info.frames / info.samplerate)

wm = WhisperModel("small", device="cpu", compute_type="int8")
def words(n):
    import numpy as np
    from scipy.signal import resample_poly
    w, sr = sf.read(str(D / f"clips_fast/{n:02d}.wav"))
    w = resample_poly(w, 16000, sr).astype(np.float32)
    segs, _ = wm.transcribe(w, language="es", word_timestamps=True)
    return [(w.word.strip().lower(), w.start, w.end) for s in segs for w in s.words]

w10 = words(10); w12 = words(12)
print("L10:", w10); print("L12:", w12)

PAUSA = 0.15
start = [0.0] * 15
t = 0.3
def put(i, gap):
    global t
    t += gap; start[i] = t; t += dur[i]
ev = {}
put(0, 0)
ev["freeze"] = t + 0.02
put(1, 0.35)
ev["s2"] = t + 0.2; t = ev["s2"]
put(2, 0.25)
ev["s3"] = t + 0.25; t = ev["s3"]
put(3, 0.15); ev["l4"] = start[3]
put(4, PAUSA); ev["l5"] = start[4]
put(5, PAUSA); ev["l6"] = start[5]
ev["s4"] = t + 0.25; t = ev["s4"]
put(6, 0.15)
put(7, PAUSA)
ev["pass1"] = start[7] + dur[7] * 0.45
ev["td1"] = t + 0.75            # silencio dramático
t = ev["td1"] + 0.55
put(8, 0); ev["l9"] = start[8]
ev["run2"] = start[8] + dur[8] * 0.55
ev["td2"] = t + 0.75
ev["s5"] = ev["td2"] + 2.1; t = ev["s5"]
put(9, 0.15)
ice = [s for (w, s, e) in w10 if "ice" in w or "ais" in w or "áis" in w]
if len(ice) >= 2:
    ev["ice1"] = start[9] + ice[-2] - .05; ev["ice3"] = start[9] + ice[-1] - .05
    ev["ice2"] = (ev["ice1"] + ev["ice3"]) / 2
else:
    e = start[9] + dur[9]
    ev["ice1"], ev["ice2"], ev["ice3"] = e - 1.3, e - .95, e - .6
put(10, PAUSA + .15); ev["l11"] = start[10]
ev["s6"] = t + 0.25; t = ev["s6"]
put(11, 0.15)
dj = [s for (w, s, e) in w12 if w.startswith(("di", "dj", "yei", "mur", "moore"))]
ev["dj"] = start[11] + (dj[0] if dj else dur[11] * .6) - .3
ev["s7"] = t + 0.25; t = ev["s7"]
put(12, 0.15)
put(13, PAUSA); ev["l14"] = start[13]
ev["titles"] = start[13] + dur[13] * .5
put(14, 0.35); ev["l15"] = start[14]
ev["crack"] = t + 0.4
ev["end"] = ev["crack"] + 2.3
lines = [{"t": start[i], "d": dur[i], "cap": caps[i]} for i in range(15)]
json.dump({"lines": lines, "ev": ev}, open(D / "tl.json", "w"), indent=1)
print(json.dumps(ev, indent=1)); print("TOTAL", ev["end"])
