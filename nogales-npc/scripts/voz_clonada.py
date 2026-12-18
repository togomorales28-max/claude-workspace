"""Re-narra el guion con tu voz clonada (XTTS-v2) y la ajusta a los tiempos del video.

Uso:  python scripts/voz_clonada.py ruta/a/tu_voz.wav
Luego: python scripts/audio.py && bash scripts/render.sh
"""
import json, os, subprocess, sys, shutil
os.environ.setdefault("COQUI_TOS_AGREED", "1")
import torch
from TTS.api import TTS

REF_IN = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
T = json.load(open("scripts/timeline.json"))

# 1) limpiar la muestra: mono 22.05 kHz, sin silencios largos, máx 30 s, volumen normalizado
REF = "audio/referencia.wav"
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", REF_IN, "-t", "30", "-af",
    "highpass=f=70,silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.6:stop_threshold=-45dB,loudnorm=I=-18",
    "-ac", "1", "-ar", "22050", REF], check=True)

# texto pensado para pronunciarse bien (subtítulo = texto exacto del guion)
LINES = [
 ("En Nogales, Sonora, todos son ene pe cés, excepto yo.", "En Nogales, Sonora, todos son NPC, excepto yo."),
 ("Todos los días hacen fila para cruzar a Estados Unidos.", "Todos los días hacen fila para cruzar a Estados Unidos."),
 ("Todos dicen que van al Oxo, pero nunca regresan rápido.", "Todos dicen que van al Oxxo, pero nunca regresan rápido."),
 ("Y cuando llueve, toda la ciudad se convierte en un mapa de parkur.", "Y cuando llueve, toda la ciudad se convierte en un mapa de parkour."),
 ("Pero yo... soy diferente.", "Pero yo soy diferente."),
 ("Mientras todos esperan para cruzar la línea, yo entreno para desbloquear Arizona.", "Mientras todos esperan para cruzar la línea, yo entreno para desbloquear Arizona."),
 ("¡Jus! ¡Jus! ¡Jus!", "¡Huss, huss, huss!"),
 ("Finalmente llegué a la frontera, pero me faltaba desbloquear la visa.", "Finalmente llegué a la frontera, pero me faltaba desbloquear la visa."),
]
# hueco disponible para cada frase (hasta la siguiente escena)
ends = {0: 5.0, 1: 9.8, 2: 13.8, 3: 19.4, 4: 21.6, 5: 26.8, 7: 36.6}
start = {v["i"]: v["at"] for v in T["vo"]}

dev = "cuda" if torch.cuda.is_available() else "cpu"
tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(dev)

def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))

def gen(text, out, speed=1.05):
    raw = out.replace(".wav", "_raw.wav")
    tts.tts_to_file(text=text, speaker_wav=REF, language="es", file_path=raw, speed=speed, split_sentences=False)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
        "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-16",
        "-ac", "1", "-ar", "44100", out], check=True)
    os.remove(raw)

out = []
for i, (say, sub) in enumerate(LINES):
    f = f"audio/vo_{i}.wav"
    gen(say, f)
    d = dur(f)
    if i in ends:
        room = ends[i] - start[i] - 0.1
        if d > room:  # acelerar sin cambiar el tono para que quepa en su escena
            tmp = f + ".tmp.wav"; shutil.move(f, tmp)
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"atempo={min(d / room, 1.6):.4f}", f], check=True)
            os.remove(tmp); d = dur(f)
    out.append({"text": sub, "file": f, "dur": round(d, 3)})
    print(i, round(d, 2), "s", sub)

gen("¡Jus!", "audio/vo_huss.wav", speed=1.0)
for p in ("audio/vo.json", "src/vo.json"):
    json.dump(out, open(p, "w"), indent=1, ensure_ascii=False)
print("Listo. Ahora: python scripts/audio.py && bash scripts/render.sh")
