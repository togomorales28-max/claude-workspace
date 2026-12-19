"""Ajusta cada locución a su duración objetivo con atempo (conserva el tono)."""
import subprocess, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
TARGET = {"s1":3.85,"s2":5.7,"s3":8.1,"s4":7.3,"s5":8.3,"s6":7.8,"s7":5.6}
out = {}
for k, tgt in TARGET.items():
    f = ROOT / f"public/audio/vo/{k}.wav"
    d = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(f)]))
    r = d / tgt
    if r > 1.0:
        tmp = f.with_suffix(".f.wav")
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(f),"-af",f"atempo={r:.4f}",str(tmp)], check=True)
        tmp.replace(f)
    d2 = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(f)]))
    out[k] = {"tempo": round(max(r,1),3), "dur": round(d2,3)}
print(json.dumps(out))
