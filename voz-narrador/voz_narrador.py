"""
Voz de narrador estilo "historias animadas" de TikTok.

Genera narración en español con una voz neural genérica (Microsoft Edge TTS),
ajustada al estilo del video de referencia: rápida, aguda y con energía
(tono medio ~230 Hz, ritmo acelerado). NO es un clon de la voz de nadie.

También genera subtítulos .srt palabra por palabra, como los del video.

Instalar:
    pip install edge-tts

Usar:
    python voz_narrador.py "Este chico vendió 200 hamburguesas en 5 minutos"
    python voz_narrador.py -f guion.txt -o historia.mp3
    python voz_narrador.py --voces          # lista voces en español
"""

import argparse
import asyncio
import sys

import edge_tts

# Ajustes que imitan el estilo del narrador del video
VOZ = "es-MX-JorgeNeural"   # alternativas: es-ES-AlvaroNeural, es-AR-TomasNeural
VELOCIDAD = "+25%"          # narración rápida
TONO = "+20Hz"              # más agudo y enérgico
VOLUMEN = "+0%"


async def narrar(texto, salida, voz, velocidad, tono, srt):
    com = edge_tts.Communicate(
        texto, voz, rate=velocidad, pitch=tono, volume=VOLUMEN,
        boundary="WordBoundary",
    )
    subs = edge_tts.SubMaker()
    with open(salida, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                subs.feed(chunk)
    if srt:
        with open(srt, "w", encoding="utf-8") as f:
            f.write(subs.get_srt())


async def listar_voces():
    for v in await edge_tts.list_voices():
        if v["Locale"].startswith("es-"):
            print(f'{v["ShortName"]:28} {v["Gender"]}')


def main():
    p = argparse.ArgumentParser(description="Narrador estilo TikTok en español")
    p.add_argument("texto", nargs="?", help="Texto a narrar")
    p.add_argument("-f", "--archivo", help="Leer el texto de un archivo .txt")
    p.add_argument("-o", "--salida", default="narracion.mp3")
    p.add_argument("--voz", default=VOZ)
    p.add_argument("--velocidad", default=VELOCIDAD, help='ej. "+25%%"')
    p.add_argument("--tono", default=TONO, help='ej. "+20Hz"')
    p.add_argument("--sin-srt", action="store_true", help="No generar subtítulos")
    p.add_argument("--voces", action="store_true", help="Listar voces en español")
    a = p.parse_args()

    if a.voces:
        asyncio.run(listar_voces())
        return

    if a.archivo:
        with open(a.archivo, encoding="utf-8") as f:
            texto = f.read()
    elif a.texto:
        texto = a.texto
    else:
        p.error("Pasa un texto o usa -f guion.txt")

    srt = None if a.sin_srt else a.salida.rsplit(".", 1)[0] + ".srt"
    asyncio.run(narrar(texto, a.salida, a.voz, a.velocidad, a.tono, srt))
    print(f"Audio: {a.salida}" + (f"\nSubtítulos: {srt}" if srt else ""))


if __name__ == "__main__":
    sys.exit(main())
