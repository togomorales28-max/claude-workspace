"""Qué palabra dispara cada plano y cada golpe: (id, línea, palabra | None = inicio | '$fin', desfase s)."""
PLANOS = [
 ("exterior", "a1", None, 0), ("torre", "a1", "propósitos", 0), ("buscando", "a2", None, 0), ("cuenta", "a2", "decepcionar", -.35), ("cero", "a3", "encontraron", 0),
 ("casco_cin", "b1", None, 0), ("afcnorte", "b1", "campeón", 0), ("casco_bal", "b2", None, 0), ("frente", "b2", "podían", 0), ("choque", "b2", "intentar", 0),
 ("henry", "c1", None, 0), ("ventaja", "c1", "parecía", 0), ("inconveniente", "c2", None, 0), ("chase", "c2", "ja'marr", 0),
 ("doce", "d1", None, 0), ("yardas", "d2", None, 0), ("tds", "d3", None, 0), ("tarjeta", "d4", None, 0), ("demanda", "d5", None, 0),
 ("reloj", "e1", None, 0), ("tercertd", "e1", "chase", 0), ("empate", "e1", "empató", 0),
 ("apagon", "f1", None, 0), ("overtime", "f2", None, 0),
 ("bolsillo", "g1", None, 0), ("pase", "g1", "andrei", -.1), ("arriba", "g2", None, .1),
 ("serie", "h1", None, 0), ("avance", "h2", None, 0), ("problema", "h3", None, 0), ("dexter", "h4", None, 0),
 ("captura1", "i1", None, -.15), ("otra", "i2", None, 0), ("captura2", "i3", None, -.15), ("negro", "i3", "$fin", -.02), ("seacabo", "i3", "$fin", .38),
 ("campeones", "j1", None, 0), ("asegurar", "j1", "asegurar", 0), ("kilos", "j2", None, 0), ("encima", "j2", "caer", -.1),
 ("enfin", "k1", None, 0), ("escritorio", "k2", None, 0), ("banderines", "k3", None, 0), ("libreta", "k4", None, 0), ("uno", "k5", None, 0), ("bloquear", "k6", None, 0),
]
# golpes: nombre -> (línea, palabra, desfase)
GOLPES = dict(
 cero=("a3", "encontraron", 0), corona=("b1", "campeón", 0), impacto=("b2", "fiesta", 0), nombre=("c2", "ja'marr", 0), demanda=("d5", "demanda", 0), colectiva=("d5", "colectiva", 0),
 tercera=("e1", "tercera", 0), treinta=("e1", "treinta", 0), extra=("f1", "tiempo", 0), interesante=("f2", "verdaderamente", 0), suelta=("g1", "encontró", 0), td=("g1", "touchdown", 0), treintaysiete=("g2", "treinta", 0),
 dexter=("h4", "dexter", 0), sack1=("i1", "captura", .12), sack2=("i3", "captura", .18), acabo=("i4", "acabó", 0), cae1=("j2", "encima", 0), cae2=("j2", "veces", 0),
 p1=("k4", "puede", 0), p2=("k4", "propósitos", 0), p3=("k6", "bloquear", 0), dex2=("k6", "dexter", 0), law2=("k6", "lawrence", 0), subraya=("k6", "$fin", .2),
)
# versión de 65-75 s: bloques de planos completos que se quitan (del primero al último, inclusive)
CORTES = [("henry", "ventaja"), ("overtime", "overtime"), ("avance", "avance"), ("campeones", "asegurar"), ("banderines", "banderines")]
# versión mini: además se va la frase "Cincinnati comienza el dos mil veintisiete..."
MINI = CORTES[:-1] + [("escritorio", "banderines")]
