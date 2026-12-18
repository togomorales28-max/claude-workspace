import json, subprocess, sys, os
M = "/tmp/claude-0/s/844452013145/scratchpad/tts/es_MX-ald-medium.onnx"
lines = [
 ("En Nogales, Sonora, todos son ene pe cés... excepto yo.", "En Nogales, Sonora, todos son NPC, excepto yo."),
 ("Todos los días, hacen fila para cruzar a Estados Unidos.", "Todos los días hacen fila para cruzar a Estados Unidos."),
 ("Todos dicen que van al oxo... pero nunca regresan rápido.", "Todos dicen que van al Oxxo, pero nunca regresan rápido."),
 ("Y cuando llueve, toda la ciudad se convierte en un mapa de parkur.", "Y cuando llueve, toda la ciudad se convierte en un mapa de parkour."),
 ("Pero yo... soy diferente.", "Pero yo soy diferente."),
 ("Mientras todos esperan para cruzar la línea, yo entreno, para desbloquear Arizona.", "Mientras todos esperan para cruzar la línea, yo entreno para desbloquear Arizona."),
 ("¡Jus! ¡Jus! ¡Jus!", "¡Huss, huss, huss!"),
 ("Finalmente, llegué a la frontera... pero me faltaba desbloquear la visa.", "Finalmente llegué a la frontera, pero me faltaba desbloquear la visa."),
]
out=[]
for i,(t,sub) in enumerate(lines):
    raw=f"audio/raw_{i}.wav"; fin=f"audio/vo_{i}.wav"
    ls = "0.9" if i==6 else "1.08"
    subprocess.run(["python3","-m","piper","-m",M,"-f",raw,"--length-scale",ls],input=t.encode(),check=True,capture_output=True)
    # pitch up ~2.5 semitones (juvenile), keep tempo; trim silence
    subprocess.run(["ffmpeg","-y","-v","error","-i",raw,"-af",
      "asetrate=22050*1.155,aresample=44100,atempo=0.92,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,acompressor=threshold=-18dB:ratio=3,volume=1.6",
      "-ac","1","-ar","44100",fin],check=True)
    d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",fin]))
    out.append({"text":sub,"file":fin,"dur":round(d,3)}); print(i,d)
json.dump(out,open("audio/vo.json","w"),indent=1,ensure_ascii=False)
