"""Modela el casco en Blender y lo exporta a public/modelos/casco.glb.
  .blender/bin/python scripts/casco_blender.py [prueba.png]
Ejes de trabajo: x derecha, y arriba, z al frente (los de Three.js)."""
import bpy, bmesh, math, sys
import numpy as np
from pathlib import Path
from mathutils import Vector
R = Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
B = lambda p: Vector((p[0], -p[2], p[1])); T = lambda v: np.array([v[0], v[2], -v[1]])
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
C0 = np.array([0, -.05, -.05])

# ── concha: cráneo ovalado, laterales casi verticales y nuca recogida ──
def base(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    baja = ss(.05, -.9, y); ax = .87 - .045 * baja; az = np.where(z > 0, 1.08, 1.13 - .20 * ss(-.25, -.95, y))
    v = np.where(y > 0, (np.abs(y) / .97) ** 2.25, (np.abs(y) / 1.62) ** 2.6)
    return (np.abs(x) / ax) ** 2.3 + (np.abs(z) / az) ** 2.2 + v - 1
def relieve(p):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    cresta = .024 * (1 - ss(.27, .33, x)) * ss(.30, .52, y) * ss(-1.02, -.80, z)                       # meseta central
    quijada = .020 * ss(-.02, .05, -(y + .37 + .20 * z)) * ss(-.55, -.25, z)                             # panel de la quijada
    ala = .022 * np.exp(-((y - .22 - .22 * z) / .17) ** 2) * ss(.35, .75, x) * (1 - ss(.15, .65, z))      # nervio lateral
    return cresta + quijada + ala
def radio(d):
    lo, hi = np.zeros(d.shape[:-1]), np.full(d.shape[:-1], 2.5)
    for _ in range(34): m = (lo + hi) / 2; f = base(C0 + d * m[..., None]); lo = np.where(f < 0, m, lo); hi = np.where(f < 0, hi, m)
    return lo + relieve(C0 + d * lo[..., None])
un = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
sup = lambda d: C0 + d * radio(d)[..., None]
def normal(d, e=.006):
    a = un(np.cross(d, np.where(np.abs(d[..., :1]) < .9, [1., 0, 0], [0, 1., 0]))); b = np.cross(d, a); return un(np.cross(sup(un(d + a * e)) - sup(un(d - a * e)), sup(un(d + b * e)) - sup(un(d - b * e))))
def lado(z, y):   # punto del costado con esas z, y
    p = np.array([0, y, z], float); lo, hi = 0, 1.
    for _ in range(40): m = (lo + hi) / 2; p[0] = m; lo, hi = (m, hi) if base(p) < 0 else (lo, m)
    return p
def frente(x, y, s=1):
    p = np.array([x, y, 0], float); lo, hi = 0, 1.4
    for _ in range(40): m = (lo + hi) / 2; p[2] = s * m; lo, hi = (m, hi) if base(p) < 0 else (lo, m)
    return p
# borde: ceja, sien, quijada, base y nuca
bd = [frente(0, .13), frente(.2, .125), frente(.4, .10), frente(.56, .05), lado(.66, -.02), lado(.59, -.12), lado(.53, -.26), lado(.53, -.42), lado(.61, -.56), lado(.69, -.69), lado(.68, -.82), lado(.54, -.905), lado(.28, -.915), lado(0, -.86), lado(-.25, -.82), lado(-.5, -.82), frente(.45, -.84, -1), frente(.2, -.85, -1), frente(0, -.85, -1)]
bd = np.array(bd + [p * [-1, 1, 1] for p in bd[-2:0:-1]])
def spline(P, n, cerrada=False):
    P = np.asarray(P, float); m = len(P); seg = m if cerrada else m - 1; out = []
    for t in np.linspace(0, seg, n, endpoint=not cerrada):
        i = min(int(t), seg - 1); u = t - i; g = (lambda k: P[k % m]) if cerrada else (lambda k: P[max(0, min(m - 1, k))])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)
fino = spline(bd, 2400, True); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fino, axis=0), axis=1))]; NB, NT = 168, 46
fino = fino[np.searchsorted(s, np.linspace(0, s[-1], NB, endpoint=False))]; DB = un(fino - C0); polo = un(np.array([0, .38, -1.]))
om = np.arccos(np.clip(DB @ polo, -1, 1))[:, None]; G = 1.0; EPS = .045
def objeto(nom, verts, caras, mat):
    me = bpy.data.meshes.new(nom); me.from_pydata([B(v) for v in verts], [], [list(map(int, c)) for c in caras]); me.update(); o = bpy.data.objects.new(nom, me); bpy.context.collection.objects.link(o); o.data.materials.append(MAT[mat]); return o
MAT = {}
for k, col, met, ru in (("pintura", (.02, .12, .4, 1), .3, .25), ("mascara", (.75, .77, .8, 1), .2, .3), ("goma", (.02, .02, .022, 1), 0, .7), ("metal", (.7, .72, .75, 1), 1, .3), ("blanco", (.9, .9, .9, 1), 0, .4), ("tela", (.05, .05, .055, 1), 0, .95)):
    m = MAT[k] = bpy.data.materials.new(k); m.use_nodes = True; q = m.node_tree.nodes["Principled BSDF"]; q.inputs["Base Color"].default_value = col; q.inputs["Metallic"].default_value = met; q.inputs["Roughness"].default_value = ru
    if k == "pintura": q.inputs["Coat Weight"].default_value = 1; q.inputs["Coat Roughness"].default_value = .04
D = [polo[None]]
for j in range(1, NT + 1): t = j / NT; D.append((np.sin((1 - t) * om) * polo + np.sin(t * om) * DB) / np.sin(om))
D = un(np.concatenate(D)); n = len(D); ext = sup(D); nor = normal(D); nor *= np.sign((nor * D).sum(-1))[:, None]; inn = ext - nor * EPS
idx = lambda j, i: 0 if j == 0 else 1 + (j - 1) * NB + i % NB
F = []
for i in range(NB):
    F.append((0, idx(1, i), idx(1, i + 1)))
    for j in range(1, NT): F.append((idx(j, i), idx(j + 1, i), idx(j + 1, i + 1), idx(j, i + 1)))
f0 = F[60]; q = np.cross(ext[f0[1]] - ext[f0[0]], ext[f0[2]] - ext[f0[0]])
if q @ nor[f0[0]] < 0: F = [f[::-1] for f in F]
C = F + [tuple(v + n for v in f[::-1]) for f in F]; borde = [idx(NT, i) for i in range(NB)]
for i in range(NB):
    a, b = borde[i], borde[(i + 1) % NB]; fc = (a, a + n, b + n, b); C.append(fc if q @ nor[f0[0]] < 0 else fc[::-1])
concha = objeto("concha", np.r_[ext, inn], C, "pintura"); bm = bmesh.new(); bm.from_mesh(concha.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(concha.data); bm.free()
# huecos reales: oídos y ventilas
def ranura(c, d, largo, r, eje):
    d = un(np.array(d, float)); e = un(np.array(eje, float)); e = un(e - d * (e @ d)); o = np.cross(d, e); P = []
    for k in range(40): a = k / 40 * 2 * math.pi; P.append(e * (r * math.cos(a) + (largo if math.cos(a) > 0 else -largo)) + o * r * math.sin(a))
    P = np.array(P); V = np.r_[P + c - d * .16, P + c + d * .16]; K = [tuple(range(40))[::-1], tuple(range(40, 80))] + [(k, (k + 1) % 40, 40 + (k + 1) % 40, 40 + k) for k in range(40)]
    o_ = objeto("corte", V, K, "goma"); bm = bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o_.data); bm.free(); return o_
dirs = []
for sx in (1, -1):
    for (d, l, r, e) in (((1, -.26, .02), 0, .098, (0, 1, 0)), ((.27, .88, .46), .085, .030, (.1, 0, 1)), ((.40, .98, -.10), .085, .030, (.1, 0, 1)), ((.42, .62, -.92), .075, .028, (0, 1, .4)), ((.93, .18, -.66), .06, .026, (0, .35, 1))):
        d = un(np.array(d, float) * [sx, 1, 1]); c = sup(d[None])[0]; nn = normal(d[None])[0]; nn = nn * np.sign(nn @ d); dirs.append((c, nn, l, r, np.array(e, float) * [sx, 1, 1]))
        k = ranura(c, nn, l, r, dirs[-1][4]); m = concha.modifiers.new("b", "BOOLEAN"); m.object = k; m.operation = "DIFFERENCE"; m.solver = "EXACT"; bpy.context.view_layer.objects.active = concha; bpy.ops.object.modifier_apply(modifier="b"); bpy.data.objects.remove(k)
me = concha.data; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
co = np.array([T(v.co) for v in me.vertices]); d = un(co - C0); An = normal(d); An *= np.sign((An * d).sum(-1))[:, None]; NL = []
for p in me.polygons:
    fn = T(p.normal); vs = list(p.vertices); s = np.mean([fn @ An[v] for v in vs])
    for v in vs: NL.append(B(An[v] if s > .75 else -An[v] if s < -.75 else fn))
me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.normals_split_custom_set(NL)
# ── tubos, cintas y piezas ──
def tubo(nom, P, r, mat, n=40, k=10, cerrado=False, plano=None):
    P = spline(P, n, cerrado); t = un(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if cerrado else un(np.gradient(P, axis=0)); V, K = [], []; u = np.array([0, 1., 0]) if abs(t[0][1]) < .8 else np.array([1., 0, 0]); u = un(u - t[0] * (u @ t[0]))
    for i in range(n):
        u = un(u - t[i] * (u @ t[i])); w = np.cross(t[i], u)
        for j in range(k): a = j / k * 2 * math.pi; V.append(P[i] + r * (math.cos(a) * u + math.sin(a) * w))
    for i in range(n if cerrado else n - 1):
        for j in range(k): K.append((i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + (j + 1) % k, i * k + (j + 1) % k))
    if not cerrado: K += [tuple(range(k)), tuple(range((n - 1) * k, n * k))[::-1]]
    return suave(objeto(nom, V, K, mat))
def suave(o, ang=50):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons)); o.data.set_sharp_from_angle(angle=math.radians(ang)); return o
med = ext[borde] - nor[borde] * EPS / 2; tubo("canto", med, EPS / 2 + .006, "pintura", 200, 8, True)
for c, nn, l, r, e in dirs:   # aro de goma en cada hueco
    e = un(e - nn * (e @ nn)); o = np.cross(nn, e); q = []
    for k in range(28):
        a = k / 28 * 2 * math.pi; p = c + e * (r * math.cos(a) + (l if math.cos(a) > 0 else -l)) + o * r * math.sin(a); q.append(sup(un(p - C0)[None])[0] - nn * .006)
    tubo("aro", q, .012 if l else .017, "goma", 40, 6, True)
esp = lambda P: [np.array(p) * [-1, 1, 1] for p in P]
sim = lambda P: esp(P[:0:-1]) + [np.array(p, float) for p in P]
RB = .034
tubo("mascara", sim([(0, .03, 1.19), (.34, .02, 1.12), (.62, -.03, .90), (.80, -.10, .66), (.875, -.14, .46)]), RB, "mascara", 60)
tubo("mascara", sim([(0, -.40, 1.44), (.30, -.40, 1.38), (.60, -.41, 1.13), (.80, -.43, .82), (.88, -.45, .44)]), RB, "mascara", 60)
tubo("mascara", sim([(0, -.62, 1.44), (.28, -.62, 1.38), (.55, -.63, 1.14), (.73, -.65, .88), (.86, -.60, .58), (.88, -.50, .43)]), RB, "mascara", 60)
tubo("mascara", sim([(0, -.86, 1.32), (.24, -.86, 1.26), (.45, -.83, 1.08), (.60, -.76, .96), (.70, -.66, .91)]), RB, "mascara", 50)
tubo("mascara", [(0, -.40, 1.44), (0, -.63, 1.45), (0, -.86, 1.32)], RB, "mascara", 16)
for s in (1, -1):
    X = lambda P: [np.array(p) * [s, 1, 1] for p in P]
    tubo("mascara", X([(.30, -.40, 1.38), (.29, -.63, 1.375), (.24, -.86, 1.26)]), RB, "mascara", 16)
    tubo("mascara", X([(.67, -.045, .85), (.74, -.22, .93), (.72, -.42, .96), (.66, -.64, .98)]), RB, "mascara", 26)
def bloque(nom, c, ej, tam, mat, bis=.012):   # caja con aristas redondeadas orientada con la superficie
    n_, u_ = un(np.array(ej[0], float)), np.array(ej[1], float); u_ = un(u_ - n_ * (u_ @ n_)); w_ = np.cross(n_, u_); V = [np.array(c) + u_ * a * tam[0] + w_ * b * tam[1] + n_ * g * tam[2] for a in (-1, 1) for b in (-1, 1) for g in (-1, 1)]
    o = objeto(nom, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); m = o.modifiers.new("v", "BEVEL"); m.width = bis; m.segments = 3; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="v"); return suave(o, 40)
def disco(c, nn, r, h, mat): return suave(tubo("tornillo", [np.array(c) - nn * h, np.array(c), np.array(c) + nn * h], r, mat, 3, 18), 40)
def enlado(z, y, k=0): p = lado(z, y); d = un(p - C0)[None]; p = sup(d)[0]; nn = normal(d)[0]; nn = nn * np.sign(nn @ d[0]); return p + nn * k, nn
for s in (1, -1):
    M = np.array([s, 1, 1.])
    for z, y in ((.44, -.135), (.40, -.475)):   # abrazaderas laterales
        p, nn = enlado(z, y, .03); bloque("clip", p * M, (nn * M, (0, .12, 1)), (.095, .052, .030), "goma"); disco((p + enlado(z, y)[1] * .03 - np.array([0, 0, .035])) * M, nn * M, .026, .010, "metal")
    p = frente(.30, .165); d_ = un(p - C0)[None]; p = sup(d_)[0]; nn = normal(d_)[0]; nn = nn * np.sign(nn @ d_[0])  # abrazaderas de la ceja
    bloque("clip", (p + nn * .035 - np.array([0, .055, 0])) * M, (nn * M, (0, 1, 0)), (.085, .05, .028), "goma"); disco((p + nn * .068) * M, nn * M, .024, .010, "metal")
# banda frontal y trasera pegadas a la concha
def banda(xs, y0, y1, frente_, mat, e=.020):
    U, V = 40, 7; P = []
    for k in (0, 1):
        for a in np.linspace(-xs, xs, U):
            for b in np.linspace(0, 1, V):
                y = y0 + (y1 - y0) * b - (.05 * (a / .5) ** 2 if frente_ > 0 else 0); p = frente(a, y, frente_); d_ = un(p - C0)[None]; nn = normal(d_)[0]; nn = nn * np.sign(nn @ d_[0]); P.append(sup(d_)[0] + nn * ((e if 0 < b < 1 and abs(a) < xs else e * .55) if k else -.01))
    q = lambda k, i, j: k * U * V + i * V + j; K = [(q(k, i, j), q(k, i + 1, j), q(k, i + 1, j + 1), q(k, i, j + 1)) for k in (0, 1) for i in range(U - 1) for j in range(V - 1)]
    K += [(q(0, i, j), q(0, i + 1, j), q(1, i + 1, j), q(1, i, j)) for i in range(U - 1) for j in (0, V - 1)] + [(q(0, i, j), q(0, i, j + 1), q(1, i, j + 1), q(1, i, j)) for i in (0, U - 1) for j in range(V - 1)]
    return suave(objeto("banda", P, K, mat), 60)
banda(.235, .135, .275, 1, "goma"); banda(.34, -.80, -.60, -1, "goma")
# barbiquejo: copa y correas con broche
def elip(nom, c, r, mat, corte=None, rot=0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1); o = bpy.data.objects.new(nom, bpy.data.meshes.new(nom)); V = [v for v in bm.verts]
    for v in V:
        p = T(v.co); q = np.array([p[0] * r[0], p[1] * r[1], p[2] * r[2]]); a = rot; q = np.array([q[0], q[1] * math.cos(a) - q[2] * math.sin(a), q[1] * math.sin(a) + q[2] * math.cos(a)]); v.co = B(q + np.array(c))
    bm.to_mesh(o.data); bm.free(); bpy.context.collection.objects.link(o); o.data.materials.append(MAT[mat]); return suave(o, 80)
elip("barba", (0, -.985, .93), (.225, .10, .155), "blanco", rot=.35); elip("barba", (0, -.93, .985), (.15, .105, .10), "blanco", rot=.2)
def cinta(P, an, mat, g=.012, n=26):
    P = spline([p for p, _ in P], n), spline([q for _, q in P], n); t = un(np.gradient(P[0], axis=0)); V, K = [], []
    for i in range(n):
        nn = un(P[1][i] - t[i] * (P[1][i] @ t[i])); w = np.cross(t[i], nn)
        for a, b in ((-1, 0), (-.8, 1), (.8, 1), (1, 0), (.8, -1), (-.8, -1)): V.append(P[0][i] + w * a * an + nn * b * g)
    for i in range(n - 1):
        for j in range(6): K.append((i * 6 + j, (i + 1) * 6 + j, (i + 1) * 6 + (j + 1) % 6, i * 6 + (j + 1) % 6))
    return suave(objeto("correa", V, K + [tuple(range(6)), tuple(range((n - 1) * 6, n * 6))[::-1]], mat), 50)
for s in (1, -1):
    M = np.array([s, 1, 1.]); f = lambda P: [(np.array(p) * M, np.array(q) * M) for p, q in P]; a, na = enlado(.42, -.74, .022); b, nb = enlado(.14, -.60, .022); c, nc = enlado(.50, -.62, .03); e, ne = enlado(.20, -.36, .03)
    cinta(f([((.17, -.985, .95), (.5, -.6, .4)), ((.42, -.95, .86), (.7, -.5, .3)), ((.66, -.86, .68), (.9, -.3, .3)), (a, na), (b, nb)]), .036, "blanco"); disco((b + nb * .012) * M, nb * M, .042, .012, "metal")
    cinta(f([((.17, -.95, .99), (.5, -.3, .6)), ((.46, -.86, .90), (.75, -.2, .5)), ((.72, -.72, .70), (.95, -.1, .3)), (c, nc), (e, ne)]), .032, "blanco"); disco((e + ne * .012) * M, ne * M, .042, .012, "metal")
    # acolchado visible: quijada, sien y ceja
    elip("cojin", (.70 * s, -.62, .30), (.085, .235, .23), "tela"); elip("cojin", (.72 * s, -.22, .30), (.08, .16, .18), "tela")
for x in (-.40, -.135, .135, .40): p = frente(x, .17); elip("cojin", (p[0] * .90, .19, p[2] - .115), (.125, .105, .07), "tela")
# ── unir por material ──
porm = {}
for o in list(bpy.context.scene.objects): porm.setdefault(o.data.materials[0].name, []).append(o)
for k, l in porm.items():
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join() if len(l) > 1 else None; l[0].name = l[0].data.name = k
O = [o for o in bpy.context.scene.objects if o.type == "MESH"]; print({o.name: len(o.data.polygons) for o in O})
# ── oclusión ambiental calculada con Cycles y guardada en los vértices ──
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; w = sc.world = bpy.data.worlds.new("w"); w.light_settings.distance = .45
cab = elip("cabeza", (0, -.12, -.05), (.70, .72, .80), "tela")
for o in O:
    at = o.data.color_attributes.new("Color", "BYTE_COLOR", "POINT"); o.data.color_attributes.active_color = at; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in O]
bpy.ops.export_scene.gltf(filepath=str(R / "public/modelos/casco.glb"), use_selection=True, export_format="GLB", export_normals=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_materials="EXPORT", export_yup=True)
if len(sys.argv) > 1:   # vistas de comprobación
    w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.35, .4, .5, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .5
    for p, e, s in (((-3, 4, 4), 260, 2.5), ((4, 1.5, 2), 120, 2), ((0, 2, -5), 160, 3)): l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = s; a = bpy.data.objects.new("l", l); a.location = B(p); a.rotation_euler = (-a.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(a)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.lens = 70; sc.collection.objects.link(cam); sc.camera = cam; sc.render.resolution_x = sc.render.resolution_y = 520; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "Standard"
    for i, p in enumerate(((0, 0, 6.2), (4.2, .7, 4.6), (6.2, 0, .1), (-3.6, 2.2, -4.6))): cam.location = B(p); cam.rotation_euler = (B((0, -.03, .1)) - cam.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = f"{sys.argv[1]}_{i}.png"; bpy.ops.render.render(write_still=True)
