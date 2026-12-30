"""Planos y golpes del video: (id, línea, palabra que lo dispara o None = inicio de la línea [, desfase])."""
PLANOS = [
 ("jets", "g1", None), ("papa", "g1", "san"), ("error", "g2", None), ("green", "g2", "confiar"), ("titulo", "g3", None), ("semana", "g3", "semana"),
 ("jueves", "h1", None), ("acabo", "h1", "acabó"), ("texans", "h2", None), ("serie", "h2", "primera"), ("mHOU", "h2", "17", -.3), ("anos", "h3", None),
 ("viernes", "c1", None), ("queso", "c1", "primera"), ("busca", "c2", None), ("mCHI", "c3", None), ("nada", "c4", None),
 ("allen", "b1", None), ("noventa", "b1", "noventa"), ("tarde", "b1", "arruinarle"), ("mBUF", "b2", None),
 ("mSEA", "s1", None), ("revancha", "s1", "todavía"),
 ("sabado", "i1", None), ("p45", "i1", "recibir"), ("venganza", "i2", None), ("mCIN", "i2", "metiéndole"),
 ("mWSH", "w1", None), ("tutorial", "w2", None),
 ("domingo", "t1", None), ("mTB", "t1", "tampa"), ("mCAR", "t2", None),
 ("mBAL", "r1", None), ("mLAC", "r2", None), ("sotano", "r3", None), ("mNO", "a1", None),
 ("pizarra", "j1", None), ("jets2", "j2", None), ("p34", "j2", "treinta"), ("cero", "j2", "y", -.05), ("empate", "j3", None), ("sillon", "j3", "y"),
 ("mLV", "l1", None), ("creditos", "l2", None),
 ("sf13", "k1", None), ("sfuna", "k1", "solamente"), ("quepaso", "k2", None), ("siempre", "k3", None), ("mKC", "k4", None), ("seis", "k5", None), ("suscripcion", "k6", None),
 ("mJAX", "d1", None), ("tranquilos", "d2", None), ("proximo", "d2", "próximo"),
 ("lions", "z1", None), ("rugido", "z1", "detroit"), ("mDET", "z2", None), ("balanza", "z3", None), ("doce", "z4", None), ("frente", "z5", None), ("norte", "z5", "campeonato"), ("chat", "z6", None),
 ("ridiculo", "q1", None), ("voto", "q2", None),
]
# instantes exactos dentro de los planos
GOLPES = dict(papa=("g1", "papá"), error=("g2", "error"), bay=("g2", "bay"), acabo=("h1", "acabó"), nada=("c4", "nada"), arruina=("b1", "arruinarle"), denver=("b1", "denver"), p45=("i1", "cinco"),
 empeorar=("r3", "empeorar"), draft=("r3", "draft"), esto=("j1", "esto"), n34=("j2", "treinta"), pats=("j2", "patriots"), cero=("j2", "cero"), cero2=("j3", "cero"), casa=("j3", "casa"), termina=("l2", "terminamos"),
 trece=("k1", "trece"), una=("k1", "una"), auto=("k6", "automática"), bueno=("d2", "bueno"), lions=("z1", "lions"), record=("z3", "récord"), doce=("z4", "doce"), tres=("z4", "tres"), norte=("z5", "norte"), pendiente=("z6", "pendiente"),
 ridiculo=("q1", "ridículo"), votoA=("q2", "patriots"), votoB=("q2", "yo"), quien=("q1", "quién"), noventa=("b1", "noventa"), suscr=("k6", "suscripción"), dieciseis=("g3", "dieciséis"),
 # primer y segundo número de cada marcador
 HOU=("h2", "17"), HOU2=("h2", "13"), CHI=("c3", "21"), CHI2=("c3", "19"), BUF=("b2", "24"), BUF2=("b2", "20"), SEA=("s1", "20"), SEA2=("s1", "13"), CIN=("i2", "cuarenta"), CIN2=("i2", "uno"), WSH=("w1", "17"), WSH2=("w1", "10"),
 TB=("t1", "26"), TB2=("t1", "9"), CAR=("t2", "16"), CAR2=("t2", "6"), BAL=("r1", "23"), BAL2=("r1", "20"), LAC=("r2", "22"), LAC2=("r2", "20"), NO=("a1", "cuarenta"), NO2=("a1", "uno"), LV=("l1", "16"), LV2=("l1", "10"),
 KC=("k4", "20"), KC2=("k4", "9"), JAX=("d1", "30"), JAX2=("d1", "24"), DET=("z2", "17"), DET2=("z2", "10"))
