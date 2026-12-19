#!/bin/bash
# Descarga la voz Piper es_MX "ald" (masculina, español de México). Licencia: ver la ficha del modelo en Hugging Face.
set -e
cd "$(dirname "$0")/voices"
for ext in onnx onnx.json; do
  curl -sSL -o es_MX-ald-medium.$ext "https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_MX/ald/medium/es_MX-ald-medium.$ext"
done
echo "Voz lista en tools/voices/"
