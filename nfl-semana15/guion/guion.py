"""Guion del episodio. Fuente única para voz y subtítulos.

{pantalla|como se pronuncia}  -> el subtítulo muestra lo primero, la voz lee lo segundo
*palabra*                     -> palabra importante (amarillo en el subtítulo)
Cada línea: (texto, exageración, pausa posterior en segundos)
"""

N = "{NFL|ene efe ele}"

GUION = {
    "gancho": [
        ("Los {*Cowboys*|cáuboys} haciendo cosas de {*Cowboys*|cáuboys},", 0.65, 0.10),
        ("{Baltimore|báltimor} y {Pittsburgh|pítsburg} olvidando cómo *ganar* un partido,", 0.6, 0.08),
        ("y mis queridos {*Lions*|láions}, dándome otro domingo de *sufrimiento*.", 0.65, 0.22),
        ("Bienvenidos al resumen de la Semana {*15*|quince} de la " + N + ".", 0.6, 0.20),
    ],
    "sf_lac": [
        ("Arrancamos el jueves con San Francisco, que llegó, hizo su trabajo, y le metió {*31*|treinta y un} puntos a los {Chargers|chárgers}.", 0.55, 0.16),
        ("Los de Los Ángeles seguramente habrían preferido que ya fuera *viernes*.", 0.6, 0.25),
    ],
    "sea_phi": [
        ("El sábado tuvimos una *batalla* de *pájaros*.", 0.6, 0.18),
        ("Y resulta que esta vez, el *águila* terminó siendo la *presa*.", 0.55, 0.45),
    ],
    "buf_chi": [
        ("Después llegó el enfrentamiento entre el *Soldado* del *Invierno* y el *Hombre* de *Hielo*.", 0.6, 0.12),
        ("Chicago ganaba {*catorce*|catorce} a *cero*, pero {Buffalo|búfalo} recordó que estaba jugando en *casa*.", 0.6, 0.12),
        ("Los {Bills|bills} terminaron *remontando*, conquistaron su división, y acabaron con {*ocho*|ocho} victorias consecutivas de Chicago.", 0.6, 0.30),
        ("*Gracias*, {Buffalo|búfalo}.", 0.5, 0.28),
        ("Atentamente, un aficionado de {*Detroit*|ditróit}.", 0.5, 0.50),
    ],
    "car_cin": [
        ("¿Alguien me puede explicar qué *desayunaron* las Panteras?", 0.7, 0.14),
        ("Porque le metieron {*45*|cuarenta y cinco} puntos a {Cincinnati|cincináti}, y terminaron coronándose *campeones* de su división.", 0.6, 0.16),
    ],
    "no_tb": [
        ("Y para eso, también tuvieron que agradecerle a los {*Saints*|séints}, que se encargaron de *hundir* el *barco* de Tampa {Bay|béi}.", 0.6, 0.30),
    ],
    "gb_mia": [
        ("Miami consiguió su *derrota* número {*trece*|trece}.", 0.5, 0.20),
        ("A estas alturas, encontrar una victoria de los {Dolphins|dólfins} ya debería contar como *descubrimiento* *científico*.", 0.6, 0.20),
    ],
    "jax_hou": [
        ("{Jacksonville|yáksonvil} derrotó a {Houston|jiúston} y aseguró la {AFC|a efe ce} Sur.", 0.55, 0.12),
        ("Pocos puntos, pero suficientes para estrenar *gorrita* de *campeón* divisional.", 0.6, 0.18),
    ],
    "nyg_cle": [
        ("Los {*Giants*|yáiants} derrotaron a {Cleveland|clívland}.", 0.55, 0.15),
        ("Y sí, aficionados de los {Giants|yáiants}, pueden *sonreír* tranquilamente.", 0.6, 0.18),
    ],
    "bal_pit": [
        ("*Espera*...", 0.6, 0.30),
        ("¿{*trece*|trece} a {*trece*|trece}?", 0.7, 2.0),
        ("Dos de los rivales que más se *odian* en toda la " + N + ", y decidieron *repartirse* los puntos como buenos *amigos*.", 0.6, 0.45),
    ],
    "ten_ind": [
        ("{Tennessee|ténesi} derrotó a Indianápolis, y les recordó que los partidos divisionales nunca son un *trámite*.", 0.55, 0.16),
    ],
    "atl_wsh": [
        ("Atlanta finalmente recordó cómo se *gana* un partido, después de {*seis*|seis} derrotas consecutivas.", 0.6, 0.14),
        ("Aunque por un *puntito*, tampoco había que *exagerar*.", 0.6, 0.25),
    ],
    "nyj_ari": [
        ("Los {*Jets*|yets} anotaron {*35*|treinta y cinco} puntos.", 0.6, 0.20),
        ("Repito, los {*Jets*|yets}.", 0.6, 0.22),
        ("Revisé el marcador *dos* veces, porque pensé que estaba viendo *otra* liga.", 0.65, 0.20),
    ],
    "dal_lar": [
        ("Y llegamos a {*Dallas*|dálas}, donde seguramente alguien ya está preparando el *discurso* de que el *próximo* *año* sí será su *año*.", 0.65, 0.35),
    ],
    "den_lv": [
        ("{Denver|dénver} *sobrevivió* en Las Vegas por un *solo* punto.", 0.6, 0.14),
        ("Si eres aficionado de los Broncos, espero que hayas tenido una tarde *tranquila*...", 0.55, 0.30),
        ("aunque lo *dudo* bastante.", 0.5, 0.30),
    ],
    "det_min": [
        ("Y finalmente llegaron mis {*Detroit*|ditróit} {*Lions*|láions}.", 0.75, 0.16),
        ("Porque aparentemente, ganar un partido sin provocarme *tres* *infartos* está estrictamente *prohibido*.", 0.65, 0.20),
        ("{Detroit|ditróit} derrotó a Minnesota, completó la *barrida* de la temporada contra los {Vikings|váikings}, y alcanzó las {*once*|once} *victorias*.", 0.7, 0.35),
        ("*Chicago*, tenemos que *hablar*.", 0.5, 1.1),
    ],
    "ne_kc": [
        ("Y el lunes, los {*Chiefs*|chifs} ya tenían el partido en la *bolsa*.", 0.6, 0.25),
        ("Pero a *ocho* segundos del final, los {*Patriots*|péitriots} anotaron, y les apagaron la *fiesta*.", 0.65, 0.25),
        ("{Mahomes|majóums} lanzó *cero* pases de anotación.", 0.55, 0.16),
        ("Y Tommy {DeVito|devíto} lanzó *dos*.", 0.6, 0.30),
        ("Sí, *Tommy* {*DeVito*|devíto}.", 0.6, 0.45),
    ],
    "despedida": [
        ("Y así *sobrevivimos* a otra semana de " + N + ".", 0.6, 0.14),
        ("Ahora dime, ¿qué equipo hizo el *ridículo* esta semana?", 0.65, 0.40),
        ("Y aficionados de {*Dallas*|dálas}, también pueden participar.", 0.5, 1.9),
    ],
}
