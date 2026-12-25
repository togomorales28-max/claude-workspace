"""Guion del episodio. Fuente única para voz y subtítulos.

{pantalla|como se pronuncia}  -> el subtítulo muestra lo primero, la voz lee lo segundo
*palabra*                     -> palabra importante (amarillo en el subtítulo)
Cada línea: (texto, exageración, pausa posterior en segundos)
Base 0.60; los remates cómicos suben un poco y las frases "secas" bajan.
"""

NFL = "{NFL|ene efe ele}"

GUION = {
    "gancho": [
        ("Hoy es *Navidad*, y la " + NFL + " nos trajo *tres* *regalos*.", 0.65, 0.20),
        ("Así que avísale a tu familia, que hoy la *tele* ya tiene *dueño*.", 0.70, 0.45),
    ],
    "gb_chi": [
        ("Y comenzamos con uno de los clásicos más *antiguos* de toda la liga.", 0.60, 0.15),
        ("{Green|Grín} {Bay|Bey} visita a *Chicago*.", 0.60, 0.12),
        ("Los {Packers|pákers} necesitan mantenerse en la pelea por los {*playoffs*|pléiofs},", 0.60, 0.05),
        ("mientras los {Bears|bers} quieren *defender* su posición en la división.", 0.60, 0.15),
        ("Llevan más de *cien* *años* jugando, y todavía no se caen *bien*.", 0.70, 0.45),
    ],
    "buf_den": [
        ("Después tenemos un partido que tranquilamente podría ser una *final* de *conferencia*.", 0.60, 0.15),
        ("{Buffalo|Búfalo} contra {Denver|dénver}.", 0.65, 0.12),
        ("Entre los dos suman *veintitrés* victorias, y solamente *cinco* derrotas.", 0.60, 0.15),
        ("Los {Bills|bils} vienen de terminar con la *racha* de Chicago,", 0.60, 0.05),
        ("mientras {Denver|dénver} acaba de *sobrevivir* a los {Raiders|réiders}, por un miserable *puntito*.", 0.68, 0.22),
        ("Así que si te toca lavar los *platos*, ve *negociando* desde ahorita,", 0.68, 0.05),
        ("porque este partido no te lo puedes *perder*.", 0.62, 0.30),
    ],
    "lar_sea": [
        ("Y para cerrar, tenemos a los {*Rams*|rams} visitando a los {*Seahawks*|síjoks}.", 0.60, 0.15),
        ("San Francisco ya se quedó con la *división*,", 0.60, 0.05),
        ("así que estos dos equipos están peleando por conseguir un boleto de *comodín*.", 0.60, 0.18),
        ("Pero aquí viene lo *interesante*.", 0.65, 0.25),
        ("Estos dos equipos todavía tienen que enfrentarse *otra* vez, en la *última* semana de la temporada.", 0.60, 0.20),
        ("O sea, si hoy terminan *odiándose*,", 0.66, 0.08),
        ("en dos semanas tienen la oportunidad de arreglar sus *diferencias*.", 0.68, 0.40),
    ],
    "despedida": [
        ("En resumen, tenemos *tres* partidazos, *seis* equipos,", 0.60, 0.05),
        ("y *cero* excusas para levantarse del *sillón*.", 0.70, 0.35),
        ("Ahora dime tus *tres* *ganadores*.", 0.62, 0.15),
        ("Te leo en los *comentarios*.", 0.62, 1.60),
    ],
}
