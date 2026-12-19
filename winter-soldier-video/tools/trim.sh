#!/bin/bash
# Recorta silencios de inicio/fin y normaliza a 48 kHz
for f in public/audio/vo/s?.wav; do
  ffmpeg -y -loglevel error -i "$f" -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=48000" "${f%.wav}.t.wav" && mv "${f%.wav}.t.wav" "$f"
  printf "%s %s\n" "$(basename $f)" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f)"
done
