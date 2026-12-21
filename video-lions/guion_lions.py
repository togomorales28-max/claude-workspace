"""Guion del video: genera las frases (texto en pantalla + texto hablado) a partir de datos.json.

Si un dato esta sin confirmar (null), la frase usa una version que no lo afirma.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).parent

UNIDADES = ("cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince "
            "dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro "
            "veinticinco veintiséis veintisiete veintiocho veintinueve").split()
DECENAS = {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta"}


def en_letras(n: int) -> str:
    if n < 30:
        return UNIDADES[n]
    d, u = divmod(n, 10)
    return DECENAS[d] + ("" if u == 0 else " y " + UNIDADES[u])


def record_hablado(r: str) -> str:
    """'10-3' -> 'diez victorias y tres derrotas'."""
    g, p = (int(x) for x in r.split("-"))
    v = "una victoria" if g == 1 else f"{en_letras(g)} victorias"
    d = "una derrota" if p == 1 else f"{en_letras(p)} derrotas"
    return f"{v} y {d}"


def record_texto(r: str) -> str:
    g, p = (int(x) for x in r.split("-"))
    return f"{g} victorias y {p} derrotas"


def cargar_datos():
    return json.loads((RAIZ / "datos.json").read_text(encoding="utf-8"))


def construir(d=None):
    d = d or cargar_datos()
    L = []

    def frase(escena, texto, voz=None, exag=0.55, **kw):
        L.append({"id": f"{len(L) + 1:02d}", "escena": escena, "texto": texto, "voz": voz or texto,
                  "exag": exag, **kw})

    frase("gancho", "¡Cuidado con Detroit! Los Lions acaban de dar un golpe sobre la mesa en uno de los partidos más importantes de su temporada.", exag=0.7)

    rp = d["partido"]["record_previo"]
    if rp["DET"] == rp["MIN"]:
        frase("contexto",
              f"Los dos con {record_texto(rp['DET'])}, frente a frente en Minneapolis. El liderato de la NFC Norte, en juego.",
              f"Los dos con {record_hablado(rp['DET'])}, frente a frente en Mineápolis. El liderato de la ene efe ce Norte, en juego.")
    else:
        frase("contexto",
              f"Detroit con {record_texto(rp['DET'])}, Minnesota con {record_texto(rp['MIN'])}. El liderato de la NFC Norte, en juego.",
              f"Detroit con {record_hablado(rp['DET'])}, Minnesota con {record_hablado(rp['MIN'])}. El liderato de la ene efe ce Norte, en juego.")

    m = d["marcador_final"]
    if m["DET"] is not None and m["MIN"] is not None:
        frase("marcador", f"Marcador final: Detroit {m['DET']}, Minnesota {m['MIN']}.",
              f"Marcador final: Detroit {en_letras(m['DET'])}, Minnesota {en_letras(m['MIN'])}.", exag=0.75)
    else:
        frase("marcador", "Y cuando el reloj llegó a cero, Detroit celebraba en casa ajena.", exag=0.7)

    nombres = ["Uno", "Dos", "Tres"]
    pendientes = []
    for i, j in enumerate(d["jugadas"]):
        if j["confirmada"]:
            if i == 0 and j["diagrama"] == "flea_flicker":
                frase("jugada", "Uno: Minnesota pegó primero. Jugada de engaño y touchdown de Jordan Addison. Detroit tuvo que reaccionar.",
                      jugada=i)
            else:
                frase("jugada", f"{nombres[i]}: {j['titulo'].capitalize()}. {j['detalle']}.", jugada=i)
        else:
            pendientes.append(i)
    if pendientes:
        frase("jugada", "Dos y tres: las que le dieron la vuelta, pendientes del box score oficial.",
              "Dos y tres: las que le dieron la vuelta, pendientes de las estadísticas oficiales.",
              jugada=pendientes[0], pendientes=pendientes)

    jc = d["jugador_clave"]
    if jc.get("estadisticas"):
        partes = ", ".join(f"{v} {k}" for k, v in jc["estadisticas"].items())
        frase("jugador", f"El jugador determinante: {jc['nombre'].title()}. {partes}.", exag=0.65)
    else:
        frase("jugador", "Ojo: Jahmyr Gibbs volvió de su lesión de tobillo y encabezó la primera serie de Detroit.", exag=0.6)

    nn = {x["equipo"]: x["record"] for x in d["nfc_norte"]}
    frase("nfc_norte",
          f"¿La NFC Norte? Detroit sube a {record_texto(nn['LIONS'])}, iguala a Chicago pero sigue segundo, y hunde a Minnesota a {record_texto(nn['VIKINGS'])}.",
          f"¿La ene efe ce Norte? Detroit sube a {record_hablado(nn['LIONS'])}, iguala a Chicago pero sigue segundo, y hunde a Minnesota a {record_hablado(nn['VIKINGS'])}.")
    frase("nfc_norte", "Y con la serie ganada 2-0, el desempate ante Minnesota es de Detroit.",
          "Y con la serie ganada dos a cero, el desempate ante Minnesota es de Detroit.", paso=2)

    frase("super_bowl", "¿Super Bowl? Con la ofensiva que más puntos anota, Detroit ya no es sorpresa: es amenaza real.",
          "¿Súper Bowl? Con la ofensiva que más puntos anota, Detroit ya no es sorpresa: es amenaza real.", exag=0.65)

    frase("cierre", "Detroit no quiere simplemente llegar a los playoffs. Quiere conquistar la NFC.",
          "Detroit no quiere simplemente llegar a los pléiofs. Quiere conquistar la ene efe ce.", exag=0.7)
    frase("cierre", "¿Crees que este equipo puede llegar al Super Bowl?",
          "¿Crees que este equipo puede llegar al Súper Bowl?", exag=0.65, paso=2)
    return L


if __name__ == "__main__":
    for f in construir():
        print(f["id"], f["escena"], "|", f["voz"])
