#!/usr/bin/env bash
# Full pipeline: narration (Piper TTS) -> music/SFX mix -> Remotion+Three.js render -> FFmpeg mux for TikTok
set -euo pipefail
cd "$(dirname "$0")/.."
BX=${BX:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
mkdir -p out
[ -f audio/mix.wav ] || { python3 scripts/tts.py; python3 scripts/audio.py; }
npx remotion render src/index.ts NogalesNPC out/video_silent.mp4 \
  --browser-executable="$BX" --gl=angle --concurrency=${CONC:-4} --muted \
  --codec=h264 --crf=16 --timeout=120000
ffmpeg -y -v error -i out/video_silent.mp4 -i audio/mix.wav \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high -level 4.2 -r 30 \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/nogales_npc_tiktok.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of compact out/nogales_npc_tiktok.mp4
