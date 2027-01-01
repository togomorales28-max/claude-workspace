"""Guion: (id, texto en pantalla, texto hablado, exageración, CFG, pausa después en s, silencio interno máx en s).
En pantalla, *palabra* va resaltada. Lo hablado se escribe como se pronuncia en México.
Exageración: .50 normal, .65 emoción, .35 sarcasmo. CFG .45."""
N, E, S, C = .50, .65, .35, .45
L = [
 # 1 · contador de Año Nuevo
 ("a1", "Mientras tú estabas pensando en tus propósitos de *Año* *Nuevo,*", "Mientras tú estabas pensando en tus propósitos de Año Nuevo,", N, C, .05, .15),
 ("a2", "los *Baltimore* *Ravens* estaban buscando una nueva manera de *decepcionar* a su afición.", "los Báltimor Réivens estaban buscando una nueva manera de decepcionar a su afición.", N, C, .30, .15),
 ("a3", "Y vaya que la *encontraron.*", "Y vaya que la encontraron.", S, C, .38, .2),
 # 2 · los equipos
 ("b1", "Anoche, *Cincinnati* tenía la oportunidad de terminar el año siendo *campeón* de la *AFC* *Norte.*", "Anoche, Cincinati tenía la oportunidad de terminar el año siendo campeón de la a, efe, ce, Norte.", N, C, .16, .14),
 ("b2", "Pero *Baltimore* decidió que, si ellos no podían celebrar, por lo menos iban a intentar *arruinarle* la *fiesta* a alguien más.", "Pero Báltimor decidió que, si ellos no podían celebrar, por lo menos iban a intentar arruinarle la fiesta a alguien más.", S, C, .24, .14),
 # 3 · el partido
 ("c1", "Y durante buena parte del partido parecía que lo *conseguirían.*", "Y durante buena parte del partido, parecía que lo conseguirían.", N, C, .24, .12),
 ("c2", "Hasta que apareció un *pequeño* inconveniente llamado *Ja'Marr* *Chase.*", "Hasta que apareció un pequeño inconveniente llamado, Yamár Cheis.", S, C, .30, .28),
 # 4 · Chase
 ("d1", "*Doce* recepciones,", "¡Doce recepciones!", E, C, .10, .15),
 ("d2", "*ciento* *ochenta* *y* *cinco* yardas", "¡Ciento ochenta y cinco yardas!", E, C, .08, .15),
 ("d3", "y *tres* touchdowns.", "¡Y tres tóchdauns!", E, C, .34, .15),
 ("d4", "Hermano, eso ya no es un receptor.", "Hermano, eso ya no es un receptor.", S, C, .24, .15),
 ("d5", "Es una *demanda* *colectiva* contra la secundaria de Baltimore.", "Es una demanda colectiva contra la secundaria de Báltimor.", S, C, .40, .15),
 ("e1", "Faltando aproximadamente *tres* *minutos,* Chase consiguió su *tercera* anotación y *empató* el partido a *treinta.*", "Faltando aproximadamente tres minutos, Cheis consiguió su tercera anotación, y empató el partido a treinta.", E, C, .25, .12),
 # 5 · tiempo extra
 ("f1", "Nos fuimos a *tiempo* *extra.*", "Nos fuimos a tiempo extra.", E, C, .42, .2),
 ("f2", "Y aquí es donde comienza lo *verdaderamente* *interesante.*", "Y aquí es donde comienza lo verdaderamente interesante.", N, C, .26, .15),
 # 6 · touchdown
 ("g1", "*Joe* *Burrow* encontró a *Andrei* *Iosivas* para conseguir el *touchdown*", "Yo Bárrou encontró a Andréi Yosívas, para conseguir el tóchdaun", E, C, .03, .12),
 ("g2", "que puso a *Cincinnati* arriba *treinta* *y* *siete* a *treinta.*", "que puso a Cincinati arriba, treinta y siete a treinta.", E, C, .26, .12),
 # 7 · las dos capturas
 ("h1", "Pero Baltimore *todavía* tenía una oportunidad.", "Pero Báltimor todavía tenía una oportunidad.", N, C, .14, .15),
 ("h2", "Solamente necesitaban avanzar por el campo y conseguir una *anotación.*", "Solamente necesitaban avanzar por el campo y conseguir una anotación.", N, C, .24, .12),
 ("h3", "¿El *problema?*", "¿El problema?", S, C, .36, .2),
 ("h4", "*Dexter* *Lawrence.*", "Dékster Lórens.", E, C, .34, .2),
 ("i1", "*Primera* captura.", "¡Primera captura!", E, C, .62, .2),
 ("i2", "Bueno, todavía queda *otra* oportunidad.", "Bueno, todavía queda otra oportunidad.", S, C, .34, .2),
 ("i3", "*Segunda* captura.", "¡Segunda captura!", E, C, .92, .2),
 ("i4", "Se *acabó* el partido.", "Se acabó el partido.", S, C, .34, .2),
 ("j1", "*Dos* capturas consecutivas para terminar el encuentro y asegurar el *campeonato* de la división.", "Dos capturas consecutivas para terminar el encuentro, y asegurar el campeonato de la división.", E, C, .24, .12),
 ("j2", "Imagínate terminar el año viendo al *mismo* señor de más de *ciento* *cincuenta* *kilos* caer *encima* de ti *dos* *veces* seguidas.", "Imagínate terminar el año viendo al mismo señor, de más de ciento cincuenta kilos, caer encima de ti dos veces seguidas.", S, C, .36, .14),
 # 8 · propósitos
 ("k1", "En fin.", "En fin.", S, C, .30, .2),
 ("k2", "*Cincinnati* comienza el dos mil veintisiete siendo *campeón* de la AFC Norte,", "Cincinati comienza el dos mil veintisiete siendo campeón de la a, efe, ce, Norte,", N, C, .08, .12),
 ("k3", "Joe Burrow consigue su *tercer* campeonato divisional", "Yo Bárrou consigue su tercer campeonato divisional,", N, C, .08, .12),
 ("k4", "y Baltimore ya puede empezar a pensar en sus *propósitos* de Año Nuevo.", "y Báltimor ya puede empezar a pensar en sus propósitos de Año Nuevo.", S, C, .30, .12),
 ("k5", "Yo les recomiendo *uno.*", "Yo les recomiendo uno.", S, C, .55, .2),
 ("k6", "*Bloquear* a *Dexter* *Lawrence.*", "Bloquear, a Dékster Lórens.", S, C, 1.85, .25),
]
CORTE = set()
if __name__ == "__main__":
    print(len(L), "líneas", sum(len(l[1].split()) for l in L), "palabras", sum(l[5] for l in L), "s de pausas")
