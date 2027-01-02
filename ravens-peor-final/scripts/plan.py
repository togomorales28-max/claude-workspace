"""Qué palabra dispara cada plano y cada golpe: (id, línea, palabra | None = inicio | '$fin', desfase s)."""
PLANOS = [
 ("exterior", "a1", None, 0), ("uvas", "a1", "atragantándote", 0), ("buscando", "a2", None, 0), ("cuenta", "a2", "decepcionar", -.35), ("cero", "a3", "encontraron", 0),
 ("casco_cin", "b1", None, 0), ("afcnorte", "b1", "campeón", 0), ("casco_bal", "b2", None, 0), ("frente", "b2", "podían", 0), ("choque", "b2", "intentar", 0),
 ("henry", "c1", None, 0), ("ventaja", "c1", "parecía", 0), ("inconveniente", "c2", None, 0), ("chase", "c2", "ja'marr", 0),
 ("doce", "d1", None, 0), ("yardas", "d2", None, 0), ("tds", "d3", None, 0), ("tarjeta", "d4", None, 0), ("demanda", "d5", None, 0),
 ("reloj", "e1", None, 0), ("tercertd", "e1", "chase", 0), ("empate", "e1", "empató", 0),
 ("apagon", "f1", None, 0), ("overtime", "f2", None, 0),
 ("bolsillo", "g1", None, 0), ("pase", "g1", "andrei", -.1), ("arriba", "g2", None, .1),
 ("serie", "h1", None, 0), ("avance", "h2", None, 0), ("problema", "h3", None, 0), ("dexter", "h4", None, 0),
 ("captura1", "i1", None, -.15), ("otra", "i2", None, 0), ("captura2", "i3", None, -.15), ("negro", "i3", "$fin", -.02), ("seacabo", "i3", "$fin", .38),
 ("campeones", "j1", None, 0), ("asegurar", "j1", "asegurar", 0), ("kilos", "j2", None, 0), ("encima", "j2", "caer", -.1),
 ("enfin", "k1", None, 0), ("escritorio", "k2", None, 0), ("banderines", "k3", None, 0),
 ("cartel", "m1", None, 0), ("sebusca", "m2", None, 0), ("ultimavez", "m3", None, 0), ("recompensa", "m4", None, 0), ("sorpresa", "m4", "$fin", .02),
]
# golpes: nombre -> (línea, palabra, desfase)
GOLPES = dict(
 cero=("a3", "encontraron", 0), corona=("b1", "campeón", 0), impacto=("b2", "fiesta", 0), nombre=("c2", "ja'marr", 0), demanda=("d5", "demanda", 0), colectiva=("d5", "colectiva", 0),
 tercera=("e1", "tercera", 0), treinta=("e1", "treinta", 0), extra=("f1", "tiempo", 0), interesante=("f2", "verdaderamente", 0), suelta=("g1", "encontró", 0), td=("g1", "touchdown", 0), treintaysiete=("g2", "treinta", 0),
 dexter=("h4", "dexter", 0), sack1=("i1", "captura", .12), sack2=("i3", "captura", .18), acabo=("i4", "acabó", 0), cae1=("j2", "encima", 0), cae2=("j2", "veces", 0),
 pega=("m1", "pegaron", 0), busca=("m2", "busca", 0), ultima=("m3", "última", 0), encimaq=("m3", "quarterback", -.1), bloquee=("m4", "bloquéenlo", 0), salto=("m4", "$fin", .1),
)
# versión de 65-75 s: bloques de planos completos que se quitan (del primero al último, inclusive)
CORTES = [("henry", "ventaja"), ("overtime", "overtime"), ("avance", "avance"), ("campeones", "asegurar"), ("banderines", "banderines")]
MINI = CORTES  # la ligera lleva los mismos cortes, con menos peso
