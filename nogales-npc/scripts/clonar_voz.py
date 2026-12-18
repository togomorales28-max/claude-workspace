"""
Clonar la voz del narrador con Coqui XTTS-v2 (gratis, corre en tu PC).

Usa `referencia.wav` (18 s de voz sacados del video) como muestra y
habla cualquier texto en español con esa voz.

Instalar (Python 3.10–3.12):
    pip install coqui-tts
    # con tarjeta NVIDIA va mucho más rápido; sin GPU también funciona

Usar:
    python clonar_voz.py "Este chico vendió 200 hamburguesas en 5 minutos"
    python clonar_voz.py -f guion.txt -o historia.wav
    python clonar_voz.py "texto" --ref otra_muestra.wav --velocidad 1.2

La primera vez descarga el modelo (~1.8 GB) y pide aceptar su licencia
(CPML, uso no comercial). Escribe "y" cuando lo pregunte.
"""

import argparse
import os

os.environ.setdefault("COQUI_TOS_AGREED", "1")

import torch
from TTS.api import TTS

AQUI = os.path.dirname(os.path.abspath(__file__))


def main():
    p = argparse.ArgumentParser(description="Clonar voz con XTTS-v2")
    p.add_argument("texto", nargs="?")
    p.add_argument("-f", "--archivo", help="Texto desde un .txt")
    p.add_argument("-o", "--salida", default="voz_clonada.wav")
    p.add_argument("--ref", default=os.path.join(AQUI, "referencia.wav"),
                   help="Audio de muestra de la voz (6–30 s, limpio)")
    p.add_argument("--velocidad", type=float, default=1.1)
    p.add_argument("--idioma", default="es")
    a = p.parse_args()

    if a.archivo:
        with open(a.archivo, encoding="utf-8") as f:
            texto = f.read()
    elif a.texto:
        texto = a.texto
    else:
        p.error("Pasa un texto o usa -f guion.txt")

    dispositivo = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Cargando XTTS-v2 en {dispositivo}...")
    tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(dispositivo)

    tts.tts_to_file(
        text=texto,
        speaker_wav=a.ref,
        language=a.idioma,
        file_path=a.salida,
        speed=a.velocidad,
        split_sentences=True,
    )
    print(f"Listo: {a.salida}")


if __name__ == "__main__":
    main()
