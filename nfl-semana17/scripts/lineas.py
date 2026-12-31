"""Guion: (id, texto en pantalla, texto hablado, exageración, pausa después en s [, silencio interno máx en s]).
En pantalla, *palabra* va en amarillo. Lo hablado se escribe como se pronuncia en México.
Exageración: .45 natural, .60 emoción, .35 sarcasmo. CFG .45."""
N, E, S, C = .45, .60, .35, .45
L = [
 # 1 gancho
 ("a1", "Esta semana tenemos equipos peleando por los *playoffs,* otros peleando por el *Draft*", "Esta semana tenemos equipos peleando por los pléiofs, otros peleando por el Draft,", E, .05),
 ("a2", "y a mí peleando por conservar mi *estabilidad* *emocional*", "y a mí peleando por conservar mi estabilidad emocional,", S, .08),
 ("a3", "porque *Detroit* se juega la *división* contra *Chicago.*", "porque Ditróit se juega la división contra Chicago.", E, .30),
 ("a4", "Bienvenidos a la semana *diecisiete* de la *NFL.*", "Bienvenidos a la semana diecisiete de la ene efe ele.", E, .25),
 ("a5", "Y sí, esto ya se puso bastante *interesante.*", "Y sí, esto ya se puso bastante interesante.", S, .35),
 # 2 jueves
 ("b1", "Terminamos el año con *Baltimore* contra *Cincinnati.*", "Terminamos el año con Báltimor contra Cincinati.", N, .22),
 ("b2", "Los *Bengals* llegan con *diez* *victorias* y pueden proclamarse *campeones* de la *AFC* *Norte* si ganan.", "Los Bénguls llegan con diez victorias, y pueden proclamarse campeones de la a, efe, ce, Norte, si ganan.", N, .22),
 ("b3", "Mientras tanto, *Baltimore* tiene una oportunidad de *arruinarle* la *fiesta* a uno de sus mayores *rivales.*", "Mientras tanto, Báltimor tiene una oportunidad de arruinarle la fiesta a uno de sus mayores rivales.", N, .28),
 ("b4", "Porque si *tú* no puedes ser *feliz,* por lo menos que *tampoco* lo sea tu *vecino.*", "Porque si tú no puedes ser feliz, por lo menos que tampoco lo sea tu vecino.", S, .50, .25),
 # 3 sábado
 ("c1", "El *sábado,* *Washington* visita a *Jacksonville.*", "El sábado, Wáshington visita a Yáksonvil.", N, .20),
 ("c2", "Los *Jaguars* ya aseguraron su *división,* pero todavía tienen razones para seguir *ganando.*", "Los Yáguars ya aseguraron su división, pero todavía tienen razones para seguir ganando.", N, .20),
 ("c3", "Y *Washington* necesita mantenerse con *vida* en la pelea por la *NFC* *Este.*", "Y Wáshington necesita mantenerse con vida en la pelea por la ene, efe, ce, Este.", N, .32),
 ("d1", "Después tenemos a *Kansas* *City* contra los *Chargers.*", "Después tenemos a Kánsas Síti contra los Chárllers.", N, .20),
 ("d2", "Los *Chiefs* vienen de derrotar al equipo que tenía el *mejor* *récord* de toda la liga", "Los Chifs vienen de derrotar al equipo que tenía el mejor récord de toda la liga,", N, .06),
 ("d3", "y ahora enfrentan a uno que solamente ha ganado *tres* *partidos.*", "y ahora enfrentan a uno que solamente ha ganado tres partidos.", N, .30),
 ("d4", "O sea, *exactamente* el tipo de partido que en la *NFL* termina saliendo *completamente* al *revés.*", "O sea, exactamente el tipo de partido que en la ene efe ele termina saliendo completamente al revés.", S, .35),
 ("d5", "Si *Kansas* *City* gana, asegura su *boleto* a *playoffs.*", "Si Kánsas Síti gana, asegura su boleto a pléiofs.", N, .35),
 # 4 domingo por la mañana
 ("e1", "Los *Rams* visitan a *Tampa* *Bay* con prácticamente *cero* *margen* para andar *regalando* partidos.", "Los Rams visitan a Tampa Bei con prácticamente cero margen para andar regalando partidos.", N, .28),
 ("e2", "*Nueva* *Orleans* contra *Atlanta.*", "Nueva Orleans contra Atlanta.", N, .18),
 ("e3", "Una *rivalidad* que sigue siendo *interesante* incluso cuando *ninguno* de los dos equipos está peleando por el *campeonato.*", "Una rivalidad que sigue siendo interesante, incluso cuando ninguno de los dos equipos está peleando por el campeonato.", S, .35),
 ("e4", "*Seattle* visita a *Carolina* y con una *victoria* asegura su *clasificación* a *playoffs.*", "Siátol visita a Carolina, y con una victoria asegura su clasificación a pléiofs.", N, .22),
 ("e5", "Aunque después de ver lo que están haciendo las *Panteras* últimamente, yo *no* llegaría tan *confiado.*", "Aunque después de ver lo que están haciendo las Panteras últimamente, yo no llegaría tan confiado.", S, .32),
 ("e6", "*Indianapolis* visita a *Cleveland.*", "Indianápolis visita a Clívelan.", N, .16),
 ("e7", "Los *Browns* todavía tienen posibilidades de meterse en *enero.*", "Los Brauns todavía tienen posibilidades de meterse en enero.", N, .55),
 ("e8", "Sí, escuchaste *bien.* Los *Browns.*", "Sí, escuchaste bien. Los Brauns.", S, .50, .45),
 ("e9", "Y *ojo* con este *partido.*", "Y ojo con este partido.", E, .18),
 ("f1", "Los *Giants* podrían coronarse *campeones* de la *NFC* *Este* en la *mismísima* casa de *Dallas*", "Los Yáyants podrían coronarse campeones de la ene, efe, ce, Este, en la mismísima casa de Dálas,", N, .05),
 ("f2", "si *ganan* y *Washington* no consigue la *victoria.*", "si ganan y Wáshington no consigue la victoria.", N, .30),
 ("f3", "Imagínate pagar un *boleto* para ver a los *Cowboys* y terminar viendo cómo tu *rival* celebra el *campeonato* divisional en *tu* *estadio.*", "Imagínate pagar un boleto para ver a los Cáuboys, y terminar viendo cómo tu rival celebra el campeonato divisional en tu estadio.", S, .35),
 ("f4", "*Cine* *absoluto.*", "Cine, absoluto.", S, .55),
 # 5 Buffalo
 ("g1", "*Buffalo* visita a *Miami* con *trece* victorias y solamente *dos* derrotas.", "Búfalo visita a Mayami con trece victorias y solamente dos derrotas.", N, .22),
 ("g2", "Si los *Bills* ganan, conseguirán *catorce* *victorias* por *primera* *vez* en la *historia* de la franquicia.", "Si los Bils ganan, conseguirán catorce victorias por primera vez en la historia de la franquicia.", E, .22),
 ("g3", "Además, asegurarían el *primer* *sembrado* de la conferencia *americana* y *descansarían* durante la primera ronda de *playoffs.*", "Además, asegurarían el primer sembrado de la conferencia americana, y descansarían durante la primera ronda de pléiofs.", N, .25),
 ("g4", "Y *todo* lo que tienen que hacer es *vencer* a *Miami.*", "Y todo lo que tienen que hacer es vencer a Mayami.", N, .60),
 ("g5", "*Bueno…* mejor *no* digo *nada,* porque luego *pasan* *cosas.*", "Bueno, mejor no digo nada, porque luego pasan cosas.", S, .45, .40),
 ("h1", "*Minnesota* necesita *ganar* o *empatar* para asegurar su *clasificación.*", "Minesota necesita ganar o empatar para asegurar su clasificación.", N, .20),
 ("h2", "El *pequeño* *problema* es que los *Jets* vienen de *humillar* *treinta* *y* *cuatro* a *cero* a los *Patriots.*", "El pequeño problema es que los Yets vienen de humillar treinta y cuatro a cero a los Péitriots.", N, .30),
 ("h3", "Todavía estoy *procesando* ese *resultado.*", "Todavía estoy procesando ese resultado.", S, .45),
 ("i1", "*Pittsburgh* visita a *Tennessee* buscando *acercarse* a los *playoffs.*", "Pítsburg visita a Ténesi buscando acercarse a los pléiofs.", N, .22),
 ("i2", "Y por *favor,* Pittsburgh, esta vez intenten anotar *más* de *seis* *puntos.*", "Y por favor, Pítsburg, esta vez intenten anotar más de seis puntos.", S, .45),
 # 6 domingo por la tarde
 ("j1", "*Las* *Vegas* contra *Arizona.*", "Las Vegas contra Arizona.", N, .22),
 ("j2", "Si eres *aficionado* de alguno de estos equipos, déjame decirte que admiro *profundamente* tu *lealtad.*", "Si eres aficionado de alguno de estos equipos, déjame decirte que admiro profundamente tu lealtad.", S, .42),
 ("k1", "*San* *Francisco* recibe a *Philadelphia* después de *volver* a perder contra *Kansas* *City.*", "San Francisco recibe a Filadelfia después de volver a perder contra Kánsas Síti.", N, .22),
 ("k2", "Los *Niners* todavía buscan asegurar el *primer* *lugar* de la conferencia *nacional.*", "Los Náiners todavía buscan asegurar el primer lugar de la conferencia nacional.", N, .20),
 ("k3", "Pero para conseguirlo *esta* semana necesitan *ganar* y que *Detroit* y *Chicago* *empaten.*", "Pero para conseguirlo esta semana, necesitan ganar, y que Ditróit y Chicago empaten.", N, .30),
 ("k4", "Así que probablemente haya *más* gente en *San* *Francisco* deseando un *empate* que en *toda* la *historia* de la NFL.", "Así que probablemente haya más gente en San Francisco deseando un empate que en toda la historia de la ene efe ele.", S, 1.15),
 # 7 Lions vs Bears
 ("l1", "Y ahora *sí…*", "Y ahora sí.", S, .55),
 ("l2", "*Señoras* y *señores.*", "Señoras y señores.", N, 1.45),
 ("l3", "*Detroit* contra *Chicago.*", "¡Ditróit, contra Chicago!", E, 1.25),
 ("l4", "*Doce* victorias y *tres* derrotas para *cada* *uno.*", "Doce victorias y tres derrotas para cada uno.", N, .55),
 ("l5", "El *ganador* se convierte en *campeón* de la *NFC* *Norte.*", "¡El ganador se convierte en campeón de la ene, efe, ce, Norte!", E, .40),
 ("l6", "Sin *calculadoras,* sin esperar *otros* resultados", "Sin calculadoras, sin esperar otros resultados,", N, .06),
 ("l7", "y sin tener que volver a apoyar a *Green* *Bay,* gracias a *Dios.*", "y sin tener que volver a apoyar a Grin Bei, gracias a Dios.", S, .35),
 ("l8", "*Chicago* quiere defender su *casa* y mis *Lions* llegan con *cuatro* victorias *consecutivas.*", "Chicago quiere defender su casa, y mis Láions llegan con cuatro victorias consecutivas.", E, .40),
 ("m1", "¿Estoy *nervioso?*", "¿Estoy nervioso?", N, .50),
 ("m2", "*No.*", "No, para nada.", S, .80),
 ("m3", "*Bueno,* *sí.*", "Bueno, sí.", S, .45),
 ("m4", "*Muchísimo.*", "Muchísimo.", E, .45),
 ("m5", "Pero *confío* en mis *muchachos.*", "Pero confío en mis muchachos.", N, .35),
 ("m6", "*Chicago,* nos vemos el *domingo.*", "Chicago, nos vemos el domingo.", E, .65),
 # 8 domingo noche
 ("n1", "Por la *noche,* *Denver* visita a *Nueva* *Inglaterra.*", "Por la noche, Dénver visita a Nueva Inglaterra.", N, .20),
 ("n2", "Los *Broncos* quieren quedarse con la *AFC* *Oeste*", "Los Broncos quieren quedarse con la a, efe, ce, Oeste,", N, .05),
 ("n3", "y los *Patriots* necesitan recuperarse de la *vergüenza* que pasaron contra los *Jets.*", "y los Péitriots necesitan recuperarse de la vergüenza que pasaron contra los Yets.", N, .28),
 ("n4", "Porque después de perder *treinta* *y* *cuatro* a *cero,* lo *mínimo* sería presentarse a *jugar* esta semana.", "Porque después de perder treinta y cuatro a cero, lo mínimo sería presentarse a jugar esta semana.", S, .45),
 # 9 lunes
 ("o1", "Y cerramos el *lunes* con *Houston* contra *Green* *Bay.*", "Y cerramos el lunes con Jiúston contra Grin Bei.", N, .20),
 ("o2", "Los *Packers* siguen peleando por mantenerse con *vida* en la carrera por los *playoffs.*", "Los Pákers siguen peleando por mantenerse con vida en la carrera por los pléiofs.", N, .25),
 ("o3", "Y después de haberlos *apoyado* la semana pasada para que *perdieran* contra Chicago,", "Y después de haberlos apoyado la semana pasada para que perdieran contra Chicago,", S, .06),
 ("o4", "oficialmente anuncio que se *terminó* nuestra *amistad.*", "oficialmente anuncio que se terminó nuestra amistad.", S, .40),
 ("o5", "*Vamos,* *Houston.*", "¡Vamos, Jiúston!", E, .45),
 # 10 despedida
 ("p1", "Quedan solamente *dos* *semanas* de temporada regular y todavía hay *muchísimo* por *decidir.*", "Quedan solamente dos semanas de temporada regular, y todavía hay muchísimo por decidir.", N, .25),
 ("p2", "Ahora quiero que me digas *tres* *cosas.*", "Ahora quiero que me digas tres cosas.", E, .22),
 ("p3", "¿Quién dará la *sorpresa?*", "¿Quién dará la sorpresa?", E, .25),
 ("p4", "¿Qué equipo se quedará *fuera* de *playoffs?*", "¿Qué equipo se quedará fuera de pléiofs?", E, .28),
 ("p5", "Y lo más *importante…*", "Y lo más importante.", S, .55),
 ("p6", "¿*Detroit* o *Chicago?*", "¿Ditróit o Chicago?", E, .40),
 ("p7", "Te leo en los *comentarios.*", "Te leo en los comentarios.", N, 1.7),
]
# m2: "No, para nada" se genera completo (una sola sílaba sale inestable) y se corta en "No"
CORTE = {"m2": "no"}
L = [(x[0], x[1], x[2], x[3], C, x[4], x[5] if len(x) > 5 else .16) for x in L]
if __name__ == "__main__":
    print(len(L), "frases,", sum(len(x[2].split()) for x in L), "palabras habladas, pausas", round(sum(x[5] for x in L), 1), "s")
