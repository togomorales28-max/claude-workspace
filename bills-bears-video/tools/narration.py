"""Genera la narración por escena con Piper (es_MX, voz masculina 'ald')."""
import subprocess, wave, json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
MODEL = ROOT / "tools/voices/es_MX-ald-medium.onnx"
OUT = ROOT / "public/audio/vo"
OUT.mkdir(parents=True, exist_ok=True)
# Texto escrito tal como debe pronunciarse ("Súper Bóul" para la pronunciación anglófona).
LINES = {
 "s1": "¿Y si te dijera que mañana podríamos estar viendo el Súper Bóul... dos meses antes?",
 "s2": "Búfalo y Chicago llegan con exactamente el mismo récord. Once victorias y solamente dos derrotas.",
 "s3": "Chicago lleva ocho victorias consecutivas. La racha activa más larga de toda la NFL. Y mañana podría asegurar su lugar en playoffs.",
 "s4": "Pero Búfalo viene de hacer algo brutal. Perdía treinta a trece contra Green Bay y terminó ganando cuarenta a treinta y siete.",
 "s5": "Y aquí viene lo interesante. Como pertenecen a conferencias diferentes, si vuelven a enfrentarse esta temporada después del sábado... tendría que ser en el Súper Bóul.",
 "s6": "Uno quiere conquistar su división. El otro quiere prolongar su racha y asegurar los playoffs. Pero solamente uno puede llevarse la victoria.",
 "s7": "Te quedan cinco segundos para dejar tu predicción. ¿Búfalo o Chicago? Y dime el marcador exacto.",
}
scale = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
res = {}
for k, t in LINES.items():
    f = OUT / f"{k}.wav"
    subprocess.run(["piper", "-m", str(MODEL), "-f", str(f), "--length-scale", str(scale.get(k, 1.0)),
                    "--sentence-silence", "0.18", "--noise-scale", "0.6", "--noise-w-scale", "0.7"],
                   input=t.encode(), check=True, capture_output=True)
    with wave.open(str(f)) as w: res[k] = round(w.getnframes() / w.getframerate(), 2)
print(json.dumps(res))
