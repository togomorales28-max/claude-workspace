"""
Clonar MI voz y hacerla leer cualquier guion (Coqui XTTS-v2).

1. Pon una o varias grabaciones tuyas en la carpeta  mi_voz/
   (.wav, .mp3, .m4a, .ogg o .flac; en total 10 a 60 s, sin música).
2. Escribe tu guion en  guion.txt
3. Ejecuta:  python clonar_voz.py
   El audio sale en  salida/

Más opciones:
    python clonar_voz.py -g otro_guion.txt -o salida/video1.wav
    python clonar_voz.py "Texto directo sin archivo"
    python clonar_voz.py --por-linea      # un audio por cada línea del guion
    python clonar_voz.py --velocidad 1.2 --idioma es
"""

import argparse
import os
import sys

os.environ.setdefault("COQUI_TOS_AGREED", "1")

AQUI = os.path.dirname(os.path.abspath(__file__))
EXTENSIONES = (".wav", ".mp3", ".m4a", ".ogg", ".flac")


def buscar_muestras(ruta):
    if os.path.isfile(ruta):
        return [ruta]
    if not os.path.isdir(ruta):
        sys.exit(f"No existe: {ruta}")
    muestras = sorted(
        os.path.join(ruta, f) for f in os.listdir(ruta)
        if f.lower().endswith(EXTENSIONES)
    )
    if not muestras:
        sys.exit(f"Pon al menos una grabación de tu voz en la carpeta: {ruta}")
    return muestras


def main():
    p = argparse.ArgumentParser(description="Clona tu voz y lee un guion")
    p.add_argument("texto", nargs="?", help="Texto directo (opcional)")
    p.add_argument("-g", "--guion", default=os.path.join(AQUI, "guion.txt"))
    p.add_argument("-o", "--salida", default=os.path.join(AQUI, "salida", "narracion.wav"))
    p.add_argument("--voz", default=os.path.join(AQUI, "mi_voz"),
                   help="Carpeta o archivo con tu(s) grabación(es)")
    p.add_argument("--velocidad", type=float, default=1.0, help="0.5 a 2.0")
    p.add_argument("--idioma", default="es", help="es, en, pt, fr, it, de...")
    p.add_argument("--por-linea", action="store_true",
                   help="Generar un archivo por cada línea del guion")
    a = p.parse_args()

    if a.texto:
        texto = a.texto
    else:
        if not os.path.isfile(a.guion):
            sys.exit(f"No encuentro el guion: {a.guion}")
        with open(a.guion, encoding="utf-8") as f:
            texto = f.read().strip()
    if not texto:
        sys.exit("El guion está vacío.")

    muestras = buscar_muestras(a.voz)
    print("Muestras de voz:", ", ".join(os.path.basename(m) for m in muestras))

    import torch
    from TTS.api import TTS

    disp = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Cargando modelo en {disp} (la primera vez descarga ~1.8 GB)...")
    tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(disp)

    os.makedirs(os.path.dirname(os.path.abspath(a.salida)), exist_ok=True)

    def generar(t, destino):
        tts.tts_to_file(text=t, speaker_wav=muestras, language=a.idioma,
                        file_path=destino, speed=a.velocidad,
                        split_sentences=True)
        print("Listo:", destino)

    if a.por_linea:
        base, ext = os.path.splitext(a.salida)
        lineas = [l.strip() for l in texto.splitlines() if l.strip()]
        for i, linea in enumerate(lineas, 1):
            generar(linea, f"{base}_{i:03d}{ext or '.wav'}")
    else:
        generar(texto, a.salida)


if __name__ == "__main__":
    main()
