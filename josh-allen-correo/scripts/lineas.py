"""Guion: (id, texto en pantalla, texto hablado, exageración, cfg, pausa después en s, corte corto).
*palabra* = énfasis en subtítulos. Lo hablado se escribe como se pronuncia. CFG .40 en todo.
M introducción misteriosa .35 · N narración emocional .40 · K clímax .65 · F reflexión final .35"""
M, N, K, F, C = .35, .40, .65, .35, .40
L = [
 # 1 el correo
 ("1a", "En dos mil catorce, un joven de *dieciocho* *años* envió un correo electrónico a *más* *de* *mil* *personas.*",
        "En dos mil catorce, un joven de dieciocho años envió un correo electrónico a más de mil personas.", M, .45, 1),
 ("1b", "Solamente estaba pidiendo *una* *oportunidad* para jugar fútbol americano.",
        "Solamente estaba pidiendo una oportunidad para jugar fútbol americano.", M, .45, 1),
 ("1c", "Diez años después, sería el *jugador* *más* *valioso* de toda la *NFL.*",
        "Diez años después, sería el jugador más valioso de toda la ene efe ele.", M, .55, 1),
 ("1d", "Esta es la historia de *Josh* *Allen.*", "Esta es la historia de Yosh Álen.", M, 1.0, 1),
 # 2 Firebaugh
 ("2a", "Un chico que creció entre *campos* *de* *cultivo* en *Firebaugh,* California, trabajando junto a su familia en una granja.",
        "Un chico que creció entre campos de cultivo en Fáirbo, California, trabajando junto a su familia en una granja.", N, .40, 1),
 ("2b", "Mientras otros jugadores de su generación recibían ofertas de *grandes* *universidades,*",
        "Mientras otros jugadores de su generación recibían ofertas de grandes universidades,", N, .12, 1),
 ("2c", "Josh terminó la preparatoria *sin* *una* *sola* *oferta* de beca de la primera división universitaria.",
        "Yosh terminó la preparatoria sin una sola oferta de beca de la primera división universitaria.", N, .45, 1),
 ("2d", "Terminó jugando en *Reedley* *College,* una pequeña institución de California.",
        "Terminó jugando en Rídli Cólech, una pequeña institución de California.", N, .40, 0),
 # 3 la decisión
 ("3a", "Pero Josh tomó una *decisión* que cambiaría su *historia.*",
        "Pero Yosh tomó una decisión que cambiaría su historia.", N, .35, 1),
 ("3b", "Si los entrenadores no iban a *buscarlo,* él mismo se encargaría de *encontrarlos.*",
        "Si los entrenadores no iban a buscarlo, él mismo se encargaría de encontrarlos.", N, .40, 1),
 ("3c", "Consiguió las *direcciones* *de* *correo* de entrenadores y coordinadores de *todo* *el* *país.*",
        "Consiguió las direcciones de correo de entrenadores y coordinadores de todo el país.", N, .30, 0),
 ("3d", "Les envió sus *mejores* *jugadas* y les pidió *una* *oportunidad.*",
        "Les envió sus mejores jugadas, y les pidió una oportunidad.", N, .60, 1),
 # 4 Wyoming
 ("4a", "Finalmente, la *Universidad* *de* *Wyoming* decidió *apostar* por él.",
        "Finalmente, la Universidad de Waióming decidió apostar por él.", N, .35, 1),
 ("4b", "Ahí comenzó a demostrar que tenía algo *especial.*",
        "Ahí comenzó a demostrar que tenía algo especial.", N, .30, 0),
 ("4c", "Un brazo *descomunal,* una *potencia* física impresionante y una capacidad extraordinaria para *improvisar* cuando todo parecía *perdido.*",
        "Un brazo descomunal, una potencia física impresionante, y una capacidad extraordinaria para improvisar cuando todo parecía perdido.", N, .40, 0),
 ("4d", "Sin embargo, muchos seguían cuestionando su *precisión* y su *futuro* como quarterback profesional.",
        "Sin embargo, muchos seguían cuestionando su precisión, y su futuro como cuórterbac profesional.", N, .55, 0),
 # 5 el draft
 ("5a", "Hasta que llegó el *veintiséis* *de* *abril* de dos mil dieciocho.",
        "Hasta que llegó el veintiséis de abril de dos mil dieciocho.", K, .40, 1),
 ("5b", "Los *Buffalo* *Bills* tenían la selección *número* *doce* del Draft,",
        "Los Búfalo Bils tenían la selección número doce del draft,", N, .10, 1),
 ("5c", "pero decidieron entregar *tres* *selecciones* para subir hasta la *séptima* posición y elegir a *Josh* *Allen.*",
        "pero decidieron entregar tres selecciones para subir hasta la séptima posición, y elegir a Yosh Álen.", K, .70, 1),
 ("5d", "*Piénsalo* por un momento.", "Piénsalo por un momento.", F, .60, 0),
 ("5e", "Cuatro años antes, Josh tenía que *convencer* a las universidades de que le dieran una *oportunidad.*",
        "Cuatro años antes, Yosh tenía que convencer a las universidades de que le dieran una oportunidad.", N, .35, 0),
 ("5f", "Ahora, una franquicia estaba dispuesta a *sacrificar* parte de su *futuro* para conseguirlo.",
        "Ahora, una franquicia estaba dispuesta a sacrificar parte de su futuro para conseguirlo.", N, .55, 0),
 # 6 los primeros años
 ("6a", "Sus primeros años estuvieron llenos de *errores,* *críticas* e *intercepciones.*",
        "Sus primeros años estuvieron llenos de errores, críticas, e intercepciones.", N, .40, 0),
 ("6b", "Pero Josh siguió *trabajando.*", "Pero Yosh siguió trabajando.", N, 1.3, 0),
 # 7 el MVP
 ("7a", "Y en la temporada *dos* *mil* *veinticuatro,* aquel chico que tantas universidades habían *pasado* *por* *alto* consiguió algo *extraordinario.*",
        "Y en la temporada dos mil veinticuatro, aquel chico que tantas universidades habían pasado por alto, consiguió algo extraordinario.", K, 1.8, 1),
 ("7b", "El premio al *jugador* *más* *valioso* de la *NFL.*",
        "El premio al jugador más valioso de la ene efe ele.", K, 1.2, 1),
 ("7c", "Hoy, Josh Allen es una de las *mayores* *amenazas* para cualquier defensiva",
        "Hoy, Yosh Álen es una de las mayores amenazas para cualquier defensiva,", N, .10, 0),
 ("7d", "y la *esperanza* de *toda* *una* *ciudad* que sueña con levantar su primer trofeo *Vince* *Lombardi.*",
        "y la esperanza de toda una ciudad que sueña con levantar su primer trofeo Vins Lombardi.", N, .70, 0),
 # 8 el correo, otra vez
 ("8a", "Pero hay algo que siempre me parecerá *increíble* de esta historia.",
        "Pero hay algo que siempre me parecerá increíble de esta historia.", F, .45, 1),
 ("8b", "Que alguna vez, entrenadores de *todo* *Estados* *Unidos* tuvieron en su *bandeja* *de* *entrada* el correo de un *futuro* *MVP.*",
        "Que alguna vez, entrenadores de todo Estados Unidos tuvieron en su bandeja de entrada el correo de un futuro em vi pi.", F, .70, 1),
 ("8c", "Imagínate abrir tu correo *doce* *años* después…",
        "Imagínate abrir tu correo doce años después.", F, .75, 1),
 ("8d", "Y darte cuenta de a quién *dejaste* *en* *visto.*",
        "Y darte cuenta de a quién dejaste en visto.", F, 2.3, 1),
 ("8e", "*Josh* *Allen.*", "Yosh Álen.", F, .55, 1),
 ("8f", "El número *diecisiete.*", "El número diecisiete.", F, .55, 1),
 ("8g", "El *orgullo* de *Buffalo.*", "El orgullo de Búfalo.", F, 3.3, 1),
]
# versión mínima: frase -> pausa después
MINI = {"1a": .35, "1b": .35, "1c": .45, "1d": .7, "2c": .4, "4a": .4, "5b": .08, "5c": .6, "7a": 1.6, "7b": 1.1, "8c": .6, "8d": 2.2, "8e": .4, "8f": .4, "8g": 2.9}
if __name__ == "__main__":
    for n, X in (("completa", L), ("corta", [x for x in L if x[5]])):
        print(n, len(X), "frases,", sum(len(x[2].split()) for x in X), "palabras, pausas", round(sum(x[4] for x in X), 1), "s")
