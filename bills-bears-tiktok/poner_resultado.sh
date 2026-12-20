#!/bin/bash
# Pone el resultado oficial y renderiza el vídeo final.
# Uso:
#   ./poner_resultado.sh <puntos_bills> <puntos_bears> ["<JUGADA DECISIVA>"] ["<detalle: jugador, yardas, cuarto, minuto>"]
# Ejemplo de formato (datos inventados, solo para ver el formato):
#   ./poner_resultado.sh 27 24 "TD DE 12 YARDAS DE JOSH ALLEN" "4º cuarto, 1:52 · pase de X a Y"
# Sin jugada decisiva: omite el tercer argumento (no se muestra el recuadro).
# Opción: --prueba  -> renderiza sin marcar el resultado como confirmado (archivo PRUEBA_...mp4).
set -e; cd "$(dirname "$0")"
PRUEBA=0; if [ "$1" = "--prueba" ]; then PRUEBA=1; shift; fi
BUF="$1"; CHI="$2"; JUG="$3"; DET="${4:-}"
if ! [[ "$BUF" =~ ^[0-9]{1,2}$ && "$CHI" =~ ^[0-9]{1,2}$ ]] ; then
  sed -n '2,8p' "$0"; exit 1; fi
if [ "$BUF" -le "$CHI" ]; then
  echo "ALTO: Bills $BUF - Bears $CHI. El guion y la voz están escritos para una VICTORIA de Buffalo."
  echo "Con este resultado hay que reescribir la narración; no se renderiza."; exit 2; fi
CONF=$([ $PRUEBA = 1 ] && echo false || echo true)
python3 - "$BUF" "$CHI" "$JUG" "$DET" "$CONF" <<'PY'
import json, sys
b, c, j, d, conf = sys.argv[1:]
json.dump({"_nota": "Datos oficiales tras el partido.", "marcador_bills": b, "marcador_bears": c,
           "jugada_decisiva": j.upper(), "detalle_jugada": d, "confirmado": conf == "true"},
          open("datos_partido.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
PY
./montar.sh
NOMBRE=$([ $PRUEBA = 1 ] && echo "PRUEBA_" || echo "")Bills_${BUF}-${CHI}_Bears_TikTok.mp4
mv Bills_vs_Bears_TikTok.mp4 "$NOMBRE"
NODE_PATH=$(npm root -g) node render.js preview 21.5,26 >/dev/null && echo "Comprobación visual: preview/t21.50.jpg y preview/t26.00.jpg"
echo "VÍDEO FINAL: $(pwd)/$NOMBRE"
