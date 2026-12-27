"""Guion: (id, texto en pantalla, texto hablado, exageración, cfg, pausa después en s).
En pantalla, *palabra* va en amarillo. Lo hablado se escribe como se pronuncia en México.
Exageración: .55 narración, .65 emoción, .35 remate sarcástico. CFG .45."""
N, E, S, C = .55, .65, .35, .45
L = [
 # 1 gancho
 ("1a", "Imagínate tener *trece* *victorias,* solamente *una* *derrota* y ser uno de los mejores equipos de la *NFL.*",
        "Imagínate tener trece victorias, solamente una derrota, y ser uno de los mejores equipos de la ene efe ele.", N, C, .08),
 ("1b", "Pero tenerle *miedo* a un equipo que lleva más de *doce* *años* sin perder contra ti.",
        "Pero tenerle miedo a un equipo que lleva más de doce años sin perder contra ti.", E, C, .55),
 ("1c", "Bienvenidos a la relación más *tóxica* de la *NFL.*",
        "Bienvenidos a la relación más tóxica de la ene efe ele.", S, C, .30),
 # 2 origen
 ("2a", "Esta historia comenzó en *1971,* cuando *Kansas* *City* derrotó a San Francisco *26* a *17.*",
        "Esta historia comenzó en mil novecientos setenta y uno, cuando Kánsas Síti derrotó a San Francisco veintiséis a diecisiete.", N, C, .08),
 ("2b", "Después, los *Niners* ganaron *cuatro* seguidos.",
        "Después, los Náiners ganaron cuatro seguidos.", N, C, .08),
 ("2c", "Todo parecía normal... hasta que mandaron a una de sus mayores *leyendas* a *Kansas* *City.*",
        "Todo parecía normal, hasta que mandaron a una de sus mayores leyendas a Kánsas Síti.", E, C, .16),
 # 3 Montana
 ("3a", "En *1993,* San Francisco intercambió a *Joe* *Montana,* el quarterback que les dio *cuatro* *Super* *Bowls.*",
        "En mil novecientos noventa y tres, San Francisco intercambió a Yo Montana, el cuórterbac que les dio cuatro Súper Bouls.", N, C, .10),
 ("3b", "¿Y qué hizo *Montana* cuando los enfrentó en el *94?*",
        "¿Y qué hizo Montana cuando los enfrentó en el noventa y cuatro?", N, C, .18),
 ("3c", "Les ganó *24* a *17.*",
        "Les ganó veinticuatro a diecisiete.", E, C, .55),
 ("3d", "Para que aprendan a *valorar.*",
        "Para que aprendan a valorar.", S, C, .38),
 # 4 última victoria
 ("4a", "Pero anoten esta fecha: *5* de *octubre* de *2014.*",
        "Pero anoten esta fecha: cinco de octubre de dos mil catorce.", N, C, .10),
 ("4b", "Fue la *última* *vez* que San Francisco le ganó a *Kansas* *City.*",
        "Fue la última vez que San Francisco le ganó a Kánsas Síti.", N, C, .12),
 ("4c", "Hay *niños* en *secundaria* que *nunca* han visto a los Niners ganarle a los *Chiefs.*",
        "Hay niños en secundaria que nunca han visto a los Náiners ganarle a los Chifs.", S, C, .30),
 # 5 Super Bowl 54
 ("5a", "Y entonces llegó *febrero* de *2020.*",
        "Y entonces llegó febrero de dos mil veinte.", N, C, .10),
 ("5b", "San Francisco ganaba el *Super* *Bowl* *20* a *10* entrando al último *cuarto.*",
        "San Francisco ganaba el Súper Boul veinte a diez, entrando al último cuarto.", N, C, .08),
 ("5c", "Sus aficionados seguramente ya buscaban la *camiseta* de *campeones.*",
        "Sus aficionados seguramente ya buscaban la camiseta de campeones.", S, C, .60),
 ("5d", "Pero *Patrick* *Mahomes* tenía otros *planes.*",
        "Pero Pátrik Majoms tenía otros planes.", E, C, .20),
 ("5e", "En los últimos *seis* *minutos* y pico, Kansas City anotó *21* puntos *seguidos* y ganó *31* a *20.*",
        "En los últimos seis minutos y pico, Kánsas Síti anotó veintiún puntos seguidos, y ganó treinta y uno a veinte.", E, C, .30),
 ("5f", "Bueno, al menos algún día tendrían su *revancha...* *¿verdad?*",
        "Bueno, al menos algún día tendrían su revancha... ¿verdad?", S, C, .35),
 # 6 Super Bowl 58
 ("6a", "*Cuatro* *años* después, el destino les dio *otra* *oportunidad.*",
        "Cuatro años después, el destino les dio otra oportunidad.", N, C, .08),
 ("6b", "En tiempo *extra,* un gol de campo puso a San Francisco *22* a *19.*",
        "En tiempo extra, un gol de campo puso a San Francisco veintidós a diecinueve.", N, C, .10),
 ("6c", "Y entonces *Mahomes* conectó con *Mecole* *Hardman* para el *touchdown* del *campeonato.*",
        "Y entonces Majoms conectó con Micoul Járdman, para el tochdaun del campeonato.", E, C, .50),
 ("6d", "*Dos* Super Bowls. *Dos* derrotas. El *mismo* *responsable.*",
        "Dos Súper Bouls. Dos derrotas. El mismo responsable.", S, C, .18),
 ("6e", "Yo siendo aficionado de *San* *Francisco* ya hubiera *bloqueado* a Kansas City de todas mis *redes.*",
        "Yo siendo aficionado de San Francisco, ya hubiera bloqueado a Kánsas Síti de todas mis redes.", S, C, .30),
 # 7 hoy
 ("7a", "Y *hoy,* después de *cinco* *derrotas* seguidas contra Kansas City, San Francisco regresa a *Arrowhead.*",
        "Y hoy, después de cinco derrotas seguidas contra Kánsas Síti, San Francisco regresa a Árroujed.", N, C, .10),
 ("7b", "Llega con *siete* triunfos *consecutivos.*",
        "Llega con siete triunfos consecutivos.", E, C, .08),
 ("7c", "Pero enfrente está el equipo que les quitó *dos* *campeonatos* y más de una *década* de *tranquilidad.*",
        "Pero enfrente está el equipo que les quitó dos campeonatos, y más de una década de tranquilidad.", N, C, .25),
 # 8 final
 ("8a", "Porque una cosa es ser el *mejor* *equipo* de la temporada...",
        "Porque una cosa es ser el mejor equipo de la temporada.", N, C, .50),
 ("8b", "Y otra muy diferente es *ganarle* a tu *dolor* de *cabeza.*",
        "Y otra muy diferente, es ganarle a tu dolor de cabeza.", S, C, .28),
 ("8c", "¿Hoy se termina la *maldición* o *Kansas* *City* vuelve a cobrar la *renta?*",
        "¿Hoy se termina la maldición, o Kánsas Síti vuelve a cobrar la rrenta?", E, C, .18),
 ("8d", "Déjame tu *marcador.*",
        "Déjame tu marcador.", E, C, .95),
]
if __name__ == "__main__":
    print(len(L), "frases,", sum(len(x[2].split()) for x in L), "palabras habladas, pausas", round(sum(x[5] for x in L), 1), "s")
