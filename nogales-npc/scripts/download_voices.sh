#!/usr/bin/env bash
# Descarga las voces Piper (licencias abiertas) usadas en el video.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p voices
BASE=https://huggingface.co/rhasspy/piper-voices/resolve/main/es
for p in es_MX/ald/medium/es_MX-ald-medium es_MX/claude/high/es_MX-claude-high \
         es_ES/sharvard/medium/es_ES-sharvard-medium es_ES/davefx/medium/es_ES-davefx-medium; do
  n=$(basename "$p")
  [ -f "voices/$n.onnx" ] || curl -sSL -o "voices/$n.onnx" "$BASE/$p.onnx"
  [ -f "voices/$n.onnx.json" ] || curl -sSL -o "voices/$n.onnx.json" "$BASE/$p.onnx.json"
done
echo "Voces listas en ./voices"
