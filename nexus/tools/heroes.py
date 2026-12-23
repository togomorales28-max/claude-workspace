"""Definición visual de los personajes de NEXUS (diseños originales)."""
import sys, os
import numpy as np
from PIL import Image
from body import build, norm, vnormals
from glb import GLB
from costume import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'characters')
os.makedirs(OUT, exist_ok=True)

def save(glb, name, ratio=.32):
    raw = f'/tmp/nexus_{name}.glb'; glb.save(raw); import subprocess
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'optimize.mjs'), raw, f'{OUT}/{name}.glb', str(ratio)], check=True)

def poly(pts):
    """distancia con signo a polígono convexo en (|x|,y)"""
    P = np.array(pts, float); c = P.mean(0); Q = np.roll(P, -1, 0); e = Q - P; n = norm(np.stack([-e[:, 1], e[:, 0]], 1)); n *= np.sign(((c - P) * n).sum(1))[:, None]
    return lambda u, v: np.min([(u - p[0]) * m[0] + (v - p[1]) * m[1] for p, m in zip(P, n)], 0)
band = lambda x, a, b: np.minimum(x - a, b - x)
def front(k=0.): return lambda N: (N[:, 2] - k) * .12
def regions(B, W):
    I = B['idx']; s = lambda *n: sum(W[:, I[k]] for k in B['names'] if k.startswith(n))
    return dict(torso=s('hips', 'spine', 'neck', 'shoulder'), head=s('head'), arm=s('upper_arm', 'forearm'), hand=s('hand', 'f_', 'thumb'), leg=s('thigh', 'shin'), foot=s('foot', 'toe'), upper=s('upper_arm'), fore=s('forearm'), shoulder=s('shoulder'))

def start(targets, helmet=False, **k):
    B = build(targets, **k); T, UV = B['grab'](lambda g: g == 'body')
    P = B['P']; I = B['idx']; L = lambda n: P[I[n]]
    B['m'] = m = dict(sh=L('upper_arm_L'), el=L('forearm_L'), wr=L('hand_L'), hip=L('thigh_L'), kn=L('shin_L'), an=L('foot_L'), neck=L('neck'), head=L('head'),
                      eye=B['mark']('eye.L____head'), top=B['V'][T].reshape(-1, 3)[:, 1].max())
    if helmet:
        t, V, idx = compact(T, B['V'], np.arange(len(B['V']))); V2 = smooth(V, t, 60, .6); e = m['eye']
        ear = (V[:, 1] > e[1] - .085) & (V[:, 1] < e[1] + .05) & (V[:, 2] < e[2] - .06) & (V[:, 2] > e[2] - .16) & (np.abs(V[:, 0]) < .2); lim = .071; V[ear, 0] = np.clip(V[ear, 0], -lim, lim); V2 = smooth(V, t, 60, .6)
        k = sm(.0, .03, e[2] - .035 - V[:, 2]) * sm(e[1] - .11, e[1] - .06, V[:, 1]); B['V'][idx] = V * (1 - k[:, None]) + V2 * k[:, None]
    return B, T, UV

def body_prim(glb, B, T, UV, mat, keep=None):
    """vértices únicos (posición,uv)"""
    N = vnormals(B['V'], T)
    if keep is not None: q = keep[T].any(1); T, UV = T[q], UV[q]
    k = np.c_[T.reshape(-1), (UV.reshape(-1, 2) * 1e5).round()]; u, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = T.reshape(-1)[first]
    return glb.prim(B['V'][v], N[v], inv.reshape(-1, 3), mat, UV=np.c_[UV.reshape(-1, 2)[first][:, 0], 1 - UV.reshape(-1, 2)[first][:, 1]], W=B['W'][v])

def eyes(glb, B, iris, glow=0.):
    T, _ = B['grab'](lambda g: g in ('helper-l-eye', 'helper-r-eye')); T, V, W = compact(T, B['V'], B['W']); T, V, W = subdivide(T, V, W); C = np.ones((len(V), 3)); e = B['m']['eye'].copy()
    for s in (1, -1):
        c = e * [s, 1, 1]; m = V[:, 0] * s > 0; o = V[m].mean(0); r = np.linalg.norm((V[m] - o)[:, :2], axis=1); fr = V[m, 2] > o[2]
        col = np.where((r < .0062)[:, None], iris, (.8, .78, .76)); col = np.where((r < .0026)[:, None], (.01, .01, .01), col); C[m] = np.where(fr[:, None], col, (.8, .78, .76))
    glb.material('ojos', rough=.08); return glb.prim(V, vnormals(V, T), T, 'ojos', W=W, C=C)

def skin_paint(B, bk, P, N, tone, lips, brow, seed=3):
    """piel con variación, labios, cejas y rubor"""
    m = B['m']; e = m['eye']; mo = (B['mark']('oris01____tail') + B['mark']('oris05____tail')) / 2; ax = np.abs(P[:, 0])
    c = np.tile(hexc(tone), (len(P), 1)) * (.86 + .28 * fbm(P, 60, 4, seed))[:, None]
    red = np.exp(-((ax - .042) ** 2 + (P[:, 1] - (e[1] - .035)) ** 2) / .0004) * (N[:, 2] > 0) + .7 * np.exp(-(ax ** 2 + (P[:, 1] - e[1] + .035) ** 2) / .0002) * (N[:, 2] > 0)
    c = mix(c, c * [1.12, .78, .74], np.clip(red, 0, 1) * .5)
    lip = sm(1.15, .8, np.sqrt((ax / .0225) ** 2 + ((P[:, 1] - mo[1]) / .0078) ** 2)) * (P[:, 2] > mo[2] - .03) * (N[:, 2] > -.2)
    c = mix(c, hexc(lips), lip * .5)
    by = e[1] + .0215 + .006 * np.sin(np.clip((ax - .012) / .045, 0, 1) * 2.4); b = sm(.0052, .002, np.abs(P[:, 1] - by) * (1 + .5 * sm(.04, .06, ax))) * sm(.012, .018, ax) * sm(.060, .048, ax) * (P[:, 2] > e[2] - .03)
    c = mix(c, hexc(brow), b * (.55 + .45 * noise3(P * [3, 1, 1], 420)))
    lid = np.exp(-(((ax - e[0]) / .017) ** 2 + ((P[:, 1] - e[1]) / .008) ** 2) ** 2) * (P[:, 2] > e[2]); c = mix(c, hexc(brow) * .6, lid * .55)
    return c, lip

def finish_body(glb, B, bk, mat, base, rough, metal, h, em, aov, nstr=1., sizes=(2048, 1024), estr=1.):
    P = bk.P; a = bk.li(aov[:, None])[:, 0]; b = glb.image(bk.rgb(base * (.55 + .45 * a)[:, None]).resize((sizes[0],) * 2, 3), 86)
    n = glb.image(bk.normal(h, nstr).resize((sizes[0],) * 2, 3), 90); o = glb.image(bk.rgb(np.stack([a, np.clip(rough, .04, 1), metal], 1), False).resize((sizes[1],) * 2, 3), 86); tex = dict(base=b, normal=n, orm=o)
    if em is not None: tex['emissive'] = glb.image(bk.rgb(em).resize((sizes[1],) * 2, 3), 86)
    glb.material(mat, metal=1, rough=1, emissive=(1, 1, 1) if em is not None else (0, 0, 0), strength=estr, tex=tex)

def weave(P, bk):
    """micro-tejido técnico de 5 mm"""
    s = 2 * np.pi / .0065; return .00035 * (np.sin(P[:, 0] * s + P[:, 1] * s) * np.sin(P[:, 0] * s * .5 - P[:, 1] * s * .5 + P[:, 2] * s))
def groove(f, w=.0018): return np.exp(-(f / w) ** 2)
def cached_ao(name, B, T):
    p = f'/tmp/nexus_ao_{name}.npy'
    if os.path.exists(p): return np.load(p)
    a = ao(B, T); np.save(p, a); return a

def boot_src(B, pl, it=10):
    """empuja los dedos del pie a la envolvente convexa para obtener una bota"""
    from scipy.spatial import ConvexHull
    V = pl.raw.copy(); an = B['m']['an']
    for s in (1, -1):
        m = (V[:, 0] * s > 0) & (V[:, 1] < an[1] + .01); q = V[m]; eq = ConvexHull(q).equations; c = np.stack([np.full(len(q), an[0] * s + .008 * s), np.full(len(q), .028), np.clip(q[:, 2], -.05, .16)], 1)
        d = q - c; nd = d @ eq[:, :3].T; num = -(c @ eq[:, :3].T + eq[:, 3]); t = np.where(nd > 1e-6, num / np.maximum(nd, 1e-6), 9).min(1); k = sm(an[1] + .01, an[1] - .03, q[:, 1])[:, None]; V[m] = q + d * (np.clip(t, 1, 6)[:, None] - 1) * k
    raw = pl.raw; pl.raw = V; r = pl.soft(it); pl.raw = raw; return r

# ============================================================ HELION
def helion():
    B, T, UV = start({'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-averageweight': .72, 'macrodetails/universal-male-young-averagemuscle-averageweight': .28,
                      'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions': .8, 'macrodetails/height/male-young-maxmuscle-averageweight-maxheight': .22}, helmet=True, head_scale=.96)
    m = B['m']; sh, el, wr, hip, kn, an, e = (m[k] for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an', 'eye')); S = sh[1]; H = hip[1]
    glb = GLB(); glb.skeleton(B); parts = Parts(B); pl = Plater(B, T); R = regions(B, pl.W)
    glb.material('ceramica', hexc('#f1ede4'), 0, .26, clearcoat=1.); glb.material('oro', hexc('#d99a3a'), 1, .27); glb.material('plasma', hexc('#ff9a2e'), 0, .4, hexc('#ff8a1c'), 5.)
    glb.material('visor', hexc('#ffb347'), 1, .1, hexc('#ff7a10'), .9); glb.material('grafito', hexc('#23262e'), .75, .42)
    t = lambda f: (lambda P, N: f(np.abs(P[:, 0]), P[:, 1], P[:, 2], N))
    tors = R['torso'] > .5; F = lambda N, k=.05: (N[:, 2] - k) * .1; K = lambda N, k=.05: (-N[:, 2] - k) * .1
    c0 = np.array([0, S - .115]); core = lambda ax, y: np.hypot(ax, y - c0[1])
    pec = poly([(.008, S - .02), (.008, S - .19), (.075, S - .205), (.155, S - .150), (.168, S - .06), (.115, S + .012), (.05, S + .02)])
    pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([pec(x, y), core(x, y) - .046, F(N, -.1)])), .017, 'ceramica', 'oro', .005, .0045, region=tors | (R['shoulder'] > .3), dome=.004)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.036 - core(x, y), F(N))), .02, 'plasma', 'oro', .006, .003, region=tors)
    for i, (a, b, w) in enumerate(((.215, .275, .072), (.283, .338, .064), (.346, .405, .058))):
        q = poly([(.006, S - a - .004), (w, S - a + .006), (w - .006, S - b + .012), (.006, S - b)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q(x, y), F(N, .0))), .011, 'ceramica', None, .004, .0035, region=tors, dome=.003)
        q2 = poly([(w + .012, S - a + .008), (w + .085, S - a + .045), (w + .075, S - b + .045), (w + .006, S - b + .014)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q2(x, y), F(N, -.55))), .009, 'grafito', None, .004, .0035, region=tors)
    q = poly([(0, H + .055), (.10, H + .105), (.155, H + .125), (.15, H + .085), (.055, H - .01), (0, H - .045)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q(x, y), F(N, -.3))), .013, 'ceramica', 'oro', .005, region=(R['torso'] + R['leg']) > .5)
    # espalda
    q3 = poly([(.022, S + .005), (.022, S - .17), (.09, S - .215), (.15, S - .12), (.165, S - .02), (.10, S + .025)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q3(x, y), K(N, -.1))), .016, 'ceramica', 'oro', .005, region=tors, dome=.004)
    for i in range(7):
        y0 = S - .03 - i * .054; q4 = poly([(-.02, y0), (.017, y0), (.013, y0 - .044), (-.02, y0 - .044)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q4(x, y), K(N, .1))), .012, 'plasma' if i in (1, 3, 5) else 'oro', None, bevel=.003, region=tors)
    q5 = poly([(.03, S - .24), (.105, S - .235), (.11, S - .33), (.035, S - .36)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q5(x, y), K(N, -.2))), .010, 'ceramica', None, region=tors)
    q6 = poly([(0, H + .09), (.13, H + .12), (.145, H + .04), (.07, H - .03), (0, H - .01)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q6(x, y), K(N, -.1))), .011, 'ceramica', 'oro', .004, region=(R['torso'] + R['leg']) > .5)
    # cuello
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y + (z - m['neck'][2]) * .45, S + .035, S + .085), .1)), .012, 'grafito', 'oro', .004, region=(R['torso'] + R['head']) > .5)
    # hombreras flotantes: tres segmentos concéntricos
    for k, (a, b, off) in enumerate(((-.075, .005, .034), (.012, .058, .027), (.065, .105, .02))):
        pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([band(x - sh[0] + (y - S) * -.35, a, b), (N[:, 1] + .30) * .09])), off, 'ceramica', 'oro' if k == 0 else None, .005, .0045, base=off - .012, region=(R['torso'] + R['arm']) > .5, gap=off - .013, dome=.004)
    # brazos
    aw = R['arm'] + R['hand'] > .5; L = wr[0] - el[0]
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x + np.abs(z - el[2]) * .4, el[0] + .055, wr[0] - .012), (N[:, 1] + .62) * .08)), .014, 'ceramica', 'oro', .005, region=aw, dome=.004)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x, el[0] + .08, wr[0] - .04), (-N[:, 1] - .74) * .08)), .008, 'plasma', None, region=aw)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.036 - np.hypot(x - el[0], (y - S) * 1.) , (-N[:, 2] - .1) * .08)), .014, 'oro', None, region=aw)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x, wr[0] + .025, wr[0] + .085), (N[:, 1] - .35) * .06)), .008, 'ceramica', None, region=R['hand'] > .5)
    # piernas
    lg = R['leg'] > .5; hx = hip[0]
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y - (x - hx) * .7, kn[1] + .085, H - .085), (N[:, 2] + .25 + np.where(x > hx, .5, 0)) * .09)), .013, 'ceramica', 'oro', .005, region=lg, dome=.005)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.05 - np.hypot(x - hx, (y - kn[1] - .01) * .85), F(N, .1))), .02, 'oro', None, region=lg, dome=.006)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y + np.abs(x - hx) * .5, an[1] + .05, kn[1] - .045), (N[:, 2] + .35) * .09)), .014, 'ceramica', 'oro', .005, region=lg, dome=.004)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y, an[1] + .10, kn[1] - .08), (-N[:, 2] - .72) * .08)), .008, 'plasma', None, region=lg)
    ft = R['foot'] + R['leg'] > .5; bs = boot_src(B, pl)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(an[1] + .046 - y, y + .02)), .017, 'ceramica', 'oro', .004, region=ft, src=bs)
    pl.plate(parts, t(lambda x, y, z, N: (-N[:, 1] - .6) * .05), .021, 'grafito', None, region=R['foot'] > .5, src=bs)
    # yelmo solar
    hd = R['head'] + R['torso'] > .5; ey = e[1]; ez = e[2]
    face = lambda x, y, z: np.minimum.reduce([(ey + .043 + x * .25) - y, z - (ez - .062) - x * .1, .2 - x])
    hv = pl.soft(26)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(-face(x, y, z), y - (ey - .098) + (z - ez + .1) * .30)), .019, 'ceramica', 'oro', .003, .004, region=hd, src=hv)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y - x * .10, ey - .024, ey + .036), z - (ez - .075))), .013, 'visor', None, .004, .004, region=hd, src=hv)
    jaw = pl.soft(12); pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([band(y - x * .35, ey - .125, ey - .034 - 0 * x), z - (ez - .085), np.maximum(x - .026, ey - .088 - y + x * .35)])), .010, 'ceramica', 'oro', .003, .004, region=hd, src=jaw)
    q7 = poly([(-.02, ey + .055), (.008, ey + .055), (.004, ey + .2), (-.02, ey + .2)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q7(x, y), (N[:, 2] + .5) * .1)), .029, 'oro', None, bevel=.003, region=hd, src=hv)
    # corona solar flotante tras los hombros
    halo = Parts(B); n = 9
    for i in range(n):
        a = np.pi * (i / (n - 1)) * 1.24 - np.pi * .12; big = 1.0 if i % 2 == 0 else .72
        V, t2 = extrude([(-.020, .0), (.020, .0), (.030, .045), (.0, .14 * big), (-.030, .045)], .014, .004); c, s = np.cos(a - np.pi / 2), np.sin(a - np.pi / 2); V = V * 1.15 + [0, .235, 0]; V = np.stack([V[:, 0] * c - V[:, 1] * s, V[:, 0] * s + V[:, 1] * c, V[:, 2]], 1); halo.add('ceramica' if i % 2 == 0 else 'oro', V, t2, bone='spine_003')
    V, t2 = torus(.215, [(-.004, -.004), (.004, -.004), (.004, .004), (-.004, .004)], 48, (-.35, np.pi + .35)); V = V[:, [0, 2, 1]]; halo.add('plasma', V, fix_winding(V, t2), bone='spine_003')
    # textura del traje
    bk = Bake(B, T, UV); P, N = bk.P, bk.N; ax = np.abs(P[:, 0]); y = P[:, 1]; a = cached_ao('helion', B, T); W = {k: bk.W(v) for k, v in dict(head=['head', 'neck'], hand=[f'hand_{s}' for s in 'LR']).items()}
    skin, lip = skin_paint(B, bk, P, N, '#c98d68', '#a9604f', '#5a3c22'); isk = sm(S + .055, S + .062, y) * (ax < .16)
    base = np.tile(hexc('#1b1e26'), (len(P), 1)) * (.8 + .4 * fbm(P, 30))[:, None]; alt = hexc('#343946'); st = sm(.004, .0, np.abs(((y * 1. + ax * .35) % .05) - .025) - .018); base = mix(base, alt, st * .6)
    lines = np.maximum.reduce([groove(ax - .19 - .02 * np.sin(y * 9), .002) * (y < H), groove(np.abs(P[:, 2] - sh[2] - .004) - .0, .002) * (ax > sh[0] + .06) * (N[:, 1] < 0)])
    side = groove(P[:, 2] - .01 - .02 * np.sin(y * 7), .0032) * (ax > .09) * (y < S - .06) * (y > an[1] + .06) * (ax < .22); em = np.outer(side, hexc('#ff8a1c'))
    base = mix(base, hexc('#ffb566'), side); h = weave(P, bk) * (1 - side) - .0012 * lines - .001 * side; rough = .62 - .1 * st; metal = .15 + 0 * y
    base = mix(base, skin, isk); rough = rough * (1 - isk) + (.5 - .15 * lip + .1 * noise3(P, 200)) * isk; metal = metal * (1 - isk); h = h * (1 - isk) + isk * (.00025 * fbm(P, 500, 2)); em *= (1 - isk)[:, None]
    finish_body(glb, B, bk, 'traje', base, rough, metal, h, em, a, estr=3.)
    glb.mesh('cuerpo', [body_prim(glb, B, T, UV, 'traje')]); parts.emit(glb)
    # nodo rígido giratorio/flotante
    bone = B['idx']['spine_003']; Rb = B['Grot'][bone].inv(); pos = np.array([0, S - .02, sh[2] - .20]); hn = []
    for mt, L in halo.p.items():
        o = 0; v, nn, tt = [], [], []
        for V, N_, T_, _, _ in L: v.append(V); nn.append(N_); tt.append(T_ + o); o += len(V)
        hn.append(glb.prim(np.vstack(v), np.vstack(nn), np.vstack(tt), mt))
    glb.mesh('float_halo', hn, False, glb.bones[bone], translation=Rb.apply(pos - B['P'][bone]).tolist(), rotation=Rb.as_quat().tolist())
    save(glb, 'helion')


def rigid(glb, B, parts, name, bone, pos, **k):
    """nodo rígido animable en juego, hijo de un hueso, alineado al mundo en pose T"""
    i = B['idx'][bone]; Rb = B['Grot'][i].inv(); pr = []
    for mt, L in parts.p.items():
        o = 0; v, n, t, c = [], [], [], []
        for V, N, T, _, C in L: v.append(V); n.append(N); t.append(T + o); c.append(C); o += len(V)
        pr.append(glb.prim(np.vstack(v), np.vstack(n), np.vstack(t), mt, C=np.vstack(c)))
    glb.mesh(name, pr, False, glb.bones[i], translation=Rb.apply(np.asarray(pos) - B['P'][i]).tolist(), rotation=Rb.as_quat().tolist(), **k)

def tube(path, w, th, sides=5, side_dir=None):
    path = np.asarray(path); n = len(path); V = []; tg = norm(np.gradient(path, axis=0))
    for i, p in enumerate(path):
        o = side_dir[i] if side_dir is not None else np.array([0, 0, 1.]); a = norm(np.cross(tg[i], o)); b = np.cross(a, tg[i])
        for j in range(sides): t = 2 * np.pi * j / sides; V.append(p + a * np.cos(t) * w[i] + b * np.sin(t) * th[i])
    V = np.array(V); T = grid_tris(n, sides, False, True); e = V[T]; f = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); c = path[np.minimum(T[:, 0] // sides, n - 1)]
    if (f * (e.mean(1) - c)).sum() < 0: T = T[:, ::-1]
    return V, T

# ============================================================ TEMPEST
def tempest():
    B, T, UV = start({'macrodetails/asian-female-young': .75, 'macrodetails/caucasian-female-young': .25, 'macrodetails/universal-female-young-maxmuscle-averageweight': .42, 'macrodetails/universal-female-young-averagemuscle-averageweight': .58,
                      'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions': .7, 'macrodetails/height/female-young-averagemuscle-averageweight-maxheight': .18}, head_scale=.97)
    m = B['m']; sh, el, wr, hip, kn, an, e = (m[k] for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an', 'eye')); S = sh[1]; H = hip[1]; rng = np.random.default_rng(5)
    glb = GLB(); glb.skeleton(B); parts = Parts(B); pl = Plater(B, T, 18); R = regions(B, pl.W); t = lambda f: (lambda P, N: f(np.abs(P[:, 0]), P[:, 1], P[:, 2], N)); ts = lambda f: (lambda P, N: f(P[:, 0], P[:, 1], P[:, 2], N))
    glb.material('placa', hexc('#27406e'), .85, .3, clearcoat=.6); glb.material('cobre', hexc('#c9783f'), 1, .28); glb.material('rayo', hexc('#9fe8ff'), 0, .4, hexc('#4cc9ff'), 6.); glb.material('cabello', (1, 1, 1), 0, .38, double=True); glb.material('tela', hexc('#16284d'), .1, .7, double=True)
    F = lambda N, k=.05: (N[:, 2] - k) * .1; K = lambda N, k=.05: (-N[:, 2] - k) * .1; tors = R['torso'] > .5; aw = R['arm'] + R['hand'] > .5; lg = R['leg'] > .5; hx = hip[0]
    # peto asimétrico, gorguera, cinturón
    q = poly([(0, S + .012), (0, S - .20), (.06, S - .215), (.135, S - .15), (.14, S - .05), (.09, S + .012)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([q(x, y), F(N, -.15), np.hypot(x, y - S + .075) - .030])), .010, 'placa', 'cobre', .005, .004, region=(R['torso'] + R['arm']) > .5, dome=.002)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.022 - (x + np.abs(y - S + .075) * .8), F(N))), .014, 'rayo', 'cobre', .004, .003, region=tors)
    q = poly([(0, S - .235), (.055, S - .245), (.05, S - .40), (0, S - .43)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q(x, y), F(N, -.1))), .007, 'placa', 'cobre', .003, region=tors)
    q = poly([(0, S + .03), (0, S - .22), (.05, S - .25), (.115, S - .13), (.13, S - .02), (.08, S + .03)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q(x, y), K(N, -.1))), .010, 'placa', 'cobre', .004, region=tors)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y + x * .28 * np.sign(z + .02) * .4, H + .055, H + .095), .1 - 0 * x)), .012, 'cobre', None, region=(R['torso'] + R['leg']) > .5)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.03 - np.hypot(x, y - H - .072), F(N))), .02, 'rayo', 'cobre', .006, region=(R['torso'] + R['leg']) > .5)
    pl.plate(parts, t(lambda x, y, z, N: band(y + (z - m['neck'][2]) * .5, S + .022, S + .088 - np.clip(z - m['neck'][2], 0, 1) * .5) * (x < .5) - np.clip(x - .085, 0, 1) * 1.5), .014, 'placa', 'cobre', .004, region=(R['torso'] + R['head']) > .5)
    # hombrera única (izq.) y brazaletes conductores
    for a, b, o in ((-.06, .012, .024), (.018, .06, .016)): pl.plate(parts, ts(lambda x, y, z, N: np.minimum.reduce([band(x - sh[0] + (y - S) * -.3, a, b), (N[:, 1] + .35) * .08, y - S + .075])), o, 'placa', 'cobre', .005, region=(R['torso'] + R['arm']) > .5, gap=o - .014, base=o - .012)
    for a, b in ((.035, .06), (.075, .135), (.15, .175)): pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x - el[0], a, b), .1 + 0 * x)), .012, 'cobre' if b - a < .03 else 'placa', None if b - a < .03 else 'cobre', .004, region=aw)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x - el[0], .062, .073), .1 + 0 * x)), .008, 'rayo', None, bevel=.002, region=aw)
    # piernas: musleras exteriores, botas altas
    pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([band(y + z * .4, kn[1] + .13, H - .10), (N[:, 0] * np.sign(1) * 0 + (x - hx) - .012)])), .009, 'placa', 'cobre', .004, region=lg)
    bs = boot_src(B, pl); ft = R['foot'] + R['leg'] > .5
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(kn[1] + .035 + np.clip(z, -.04, .1) * .8 - y, y - an[1] - .035)), .009, 'placa', 'cobre', .005, region=ft)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(an[1] + .04 - y, y + .02)), .014, 'placa', 'cobre', .004, region=ft, src=bs); pl.plate(parts, t(lambda x, y, z, N: (-N[:, 1] - .6) * .05), .018, 'cobre', None, region=R['foot'] > .5, src=bs)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([.012 - np.abs(x - hx), band(y, an[1] + .1, kn[1] - .03), F(N, .2)])), .013, 'rayo', None, bevel=.003, region=ft)
    # faldones de tormenta
    for s in (1, -1):
        u = np.linspace(0, 1, 9); v = np.linspace(0, 1, 16); G = []; Wt = []
        for vv in v:
            for uu in u:
                a = np.radians(np.interp(uu, [0, 1], [172, 78])) ; r = .135 + .10 * vv ** 1.2 + .010 * np.sin(uu * 12 + s) * vv; G.append([s * np.sin(a) * r * 1.12, H + .065 - vv * (.60 - .22 * uu + .05 * (1 if s > 0 else 0)), np.cos(a) * r - .01]); w = np.zeros(len(B['names'])); kk = min(.62, vv * 1.1); w[B['idx']['hips']] = 1 - kk; w[B['idx']['thigh_' + ('L' if s > 0 else 'R')]] = kk; Wt.append(w)
        G = np.array(G); Tt = grid_tris(16, 9); Tt = Tt if s > 0 else Tt[:, ::-1]; parts.add('tela', G, Tt, np.array(Wt)); parts.add('cobre', *tube(np.array([G[15 * 9 + i] for i in range(9)]), np.full(9, .006), np.full(9, .003)), W=np.array([Wt[15 * 9 + i] for i in range(9) for _ in range(5)]))
    # cabello: media melena asimétrica con puntas eléctricas
    hv = pl.soft(18); hd = R['head'] > .5; ez, ey = e[2], e[1]
    hl = lambda P: np.minimum.reduce([P[:, 1] - (ey + .048 - np.clip(ez - .02 - P[:, 2], 0, .06) * 1.3 - np.clip(ez - .10 - P[:, 2], 0, .1) * 1.2), np.full(len(P), .2)])
    pl.plate(parts, lambda P, N: hl(P), .013, 'capelo', None, bevel=.006, region=hd, src=hv) if False else None
    glb.material('capelo', hexc('#0b0d16'), 0, .5); pl.plate(parts, lambda P, N: hl(P), .011, 'capelo', None, bevel=.008, region=hd, src=hv)
    V, N = hv; q = np.where(hd & (hl(V) > .002))[0]; c = np.array([0, ey + .02, ez - .085]); roots = []
    for i in rng.permutation(q):
        if all(np.linalg.norm(V[i] - r) > .0125 for r in roots): roots.append(V[i])
    tree = cKDTree(V[hd]); Vh, Nh = V[hd], N[hd]; part_x = .022
    for r in roots:
        sd = 1 if r[0] > part_x else -1; long = .195 if sd < 0 else .145; long *= rng.uniform(.85, 1.1); back = np.clip((ez - .06 - r[2]) / .08, 0, 1)
        d = norm(np.array([sd * .9 * (1 - back * .6), .25, .25 * (1 - back) - back])); p = r + norm(r - c) * .006; path = [p]; L = long + max(0, r[1] - ey) * .75; n = 11
        for k in range(n - 1):
            d = norm(d + np.array([0, -.42, 0]) + rng.normal(0, .07, 3) + (np.array([-sd * .18, -.1, .10 * (1 - back)]) if k > 6 else 0)); p = p + d * L / n
            dd, j = tree.query(p); out = (p - Vh[j]) @ Nh[j]
            if out < .015 and p[1] > ey - .12: p = p + Nh[j] * (.015 - out)
            if p[2] > ez - .012 and p[1] < ey + .045: p[2] = ez - .012  # no tapa la cara
            path.append(p)
        path = np.array(path); u = np.linspace(0, 1, n); w = .0125 * (1 - u ** 3 * .93); V2, T2 = tube(path, w, w * .42, 5, norm(path - c)); tip = sm(.5, 1., np.repeat(u, 5)); C = mix(np.full((len(V2), 3), .0) + hexc('#0c0f1c') * rng.uniform(.8, 1.9), hexc('#1a9cff'), tip * (.95 if rng.random() < .55 else .25)); parts.add('cabello', V2, T2, bone='head', C=C)
    # textura
    bk = Bake(B, T, UV); P, N = bk.P, bk.N; ax = np.abs(P[:, 0]); y = P[:, 1]; a = cached_ao('tempest', B, T)
    skin, lip = skin_paint(B, bk, P, N, '#d7a27c', '#a8485a', '#17131a'); isk = sm(S + .055, S + .062, y) * (ax < .16); fing = sm(wr[0] + .10, wr[0] + .107, ax); isk = np.maximum(isk, fing)
    warp = np.stack([fbm(P, 9, 3, 11), fbm(P, 9, 3, 12), fbm(P, 9, 3, 13)], 1) - .5; n1 = fbm(P + warp * .12, 7, 3, 21) - .5; bolt = sm(.010, .0, np.abs(n1)) * sm(.45, .6, fbm(P, 5, 2, 31)) * (1 - isk)
    base = np.tile(hexc('#101a33'), (len(P), 1)) * (.8 + .4 * fbm(P, 30))[:, None]; pan = sm(.0, .002, ax - .105 + .03 * np.sin(y * 10)) * (y < S - .02); base = mix(base, hexc('#1f3666'), pan * .8); em = np.outer(bolt, hexc('#38b6ff')); base = mix(base, hexc('#bfefff'), bolt)
    h = weave(P, bk) * (1 - bolt) - .001 * groove(ax - .105 + .03 * np.sin(y * 10)) * (y < S - .02); mark = sm(.0022, .001, np.abs(np.abs(P[:, 1] - (e[1] - .022 - (ax - .03) * .25)) - .0)) * sm(.028, .034, ax) * sm(.066, .052, ax) * (P[:, 2] > e[2] - .05); skin = mix(skin, hexc('#2aa8ff'), mark); em = mix(em, hexc('#38b6ff') * .8, mark)
    base = mix(base, skin, isk); rough = .55 * (1 - isk) + (.48 - .2 * lip) * isk; metal = .2 * (1 - isk); h = h * (1 - isk)
    finish_body(glb, B, bk, 'traje', base, rough, metal, h, em, a, estr=3.); glb.mesh('cuerpo', [body_prim(glb, B, T, UV, 'traje'), eyes(glb, B, hexc('#2f9be0'))]); parts.emit(glb)
    for k, (rad, y0) in enumerate(((.60, -.02), (.52, .06))):
        r = Parts(B)
        for j in range(3):
            a0 = j * 2 * np.pi / 3; V, T2 = torus(rad, [(-.016, -.010), (-.008, -.017), (.010, -.017), (.018, 0), (.010, .017), (-.008, .017), (-.016, .010)], 26, (a0 + .06, a0 + 2 * np.pi / 3 - .06)); r.add('cobre' if k else 'placa', V, fix_winding(V, T2), bone='hips')
        V, T2 = torus(rad, [(-.019, -.005), (-.009, -.005), (-.009, .005), (-.019, .005)], 64); r.add('rayo', V, fix_winding(V, T2), bone='hips'); rigid(glb, B, r, f'spin_anillo{k + 1}', 'spine_001', [0, B['P'][B['idx']['spine_001']][1] + y0, 0])
    save(glb, 'tempest', .42)

# ============================================================ COLOSO
def coloso():
    B, T, UV = start({'macrodetails/african-male-young': .6, 'macrodetails/caucasian-male-young': .4, 'macrodetails/universal-male-young-maxmuscle-maxweight': .7, 'macrodetails/universal-male-young-maxmuscle-averageweight': .65, 'torso/torso-vshape-incr': .5, 'head/head-square': .8, 'macrodetails/height/male-young-maxmuscle-averageweight-maxheight': .3}, head_scale=.9)
    m = B['m']; sh, el, wr, hip, kn, an, e = (m[k] for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an', 'eye')); S = sh[1]; H = hip[1]; rng = np.random.default_rng(8)
    # celdas volcánicas: semillas repartidas por la superficie
    ut = np.unique(T); V0 = B['V'][ut]; N0 = vnormals(B['V'], T)[ut]; seeds = []; dens = np.where((V0[:, 1] > e[1] - .10) & (np.abs(V0[:, 0]) < .13), .026, np.where(np.abs(V0[:, 0]) > wr[0] + .02, .022, .062))
    for i in rng.permutation(len(V0)):
        if not seeds or np.min(np.linalg.norm(np.array([s[0] for s in seeds]) - V0[i], axis=1)) > dens[i]: seeds.append((V0[i],))
    seeds = np.array([s[0] for s in seeds])
    def cells(P):
        wp = P + .012 * (np.stack([fbm(P, 22, 2, 41), fbm(P, 22, 2, 42), fbm(P, 22, 2, 43)], 1) - .5); d, i = cKDTree(seeds).query(wp, k=2); return d[:, 1] - d[:, 0], i[:, 0]
    pants = lambda P: sm(.004, -.004, np.maximum(P[:, 1] - (H + .06), (H - .24 + .02 * np.sin(P[:, 0] * 60)) - P[:, 1])) * (np.abs(P[:, 0]) < .4)
    ed, ci = cells(V0); fc = 1 - .75 * ((V0[:, 1] > e[1] - .1) & (np.abs(V0[:, 0]) < .13)) - .8 * (np.abs(V0[:, 0]) > wr[0]); tilt = rng.uniform(.5, 1.25, len(seeds))
    B['V'][ut] = V0 + N0 * ((sm(0, .016, ed) * .020 * tilt[ci] - .006) * fc * (1 - pants(V0)))[:, None]
    glb = GLB(); glb.skeleton(B); parts = Parts(B); pl = Plater(B, T, 6); R = regions(B, pl.W); t = lambda f: (lambda P, N: f(np.abs(P[:, 0]), P[:, 1], P[:, 2], N))
    glb.material('basalto', hexc('#35302f'), .1, .85); glb.material('obsidiana', hexc('#15121c'), .35, .08, clearcoat=1.); glb.material('bronce', hexc('#8a5a2b'), 1, .42); glb.material('magma', hexc('#ff6a1c'), 0, .5, hexc('#ff4a08'), 5.)
    F = lambda N, k=.05: (N[:, 2] - k) * .1; K = lambda N, k=.05: (-N[:, 2] - k) * .1; tors = R['torso'] > .5
    pl.plate(parts, t(lambda x, y, z, N: band(y + np.abs(z) * -.15, H + .035, H + .105)), .020, 'bronce', None, bevel=.006, region=(R['torso'] + R['leg']) > .5)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(.055 - (x + np.abs(y - H - .07)) * .75, F(N))), .034, 'bronce', None, bevel=.006, region=(R['torso'] + R['leg']) > .5); pl.plate(parts, t(lambda x, y, z, N: np.minimum(.030 - (x + np.abs(y - H - .07)) * .75, F(N))), .040, 'magma', None, bevel=.004, region=(R['torso'] + R['leg']) > .5)
    pl.plate(parts, t(lambda x, y, z, N: band(x, wr[0] - .13, wr[0] - .03)), .018, 'bronce', None, bevel=.006, region=R['arm'] + R['hand'] > .5); pl.plate(parts, t(lambda x, y, z, N: band(x, wr[0] - .088, wr[0] - .072)), .022, 'magma', None, bevel=.004, region=R['arm'] + R['hand'] > .5)
    pl.plate(parts, t(lambda x, y, z, N: band(y, an[1] + .06, an[1] + .14)), .016, 'bronce', None, bevel=.006, region=R['leg'] + R['foot'] > .5)
    # cristales de obsidiana: hombros, espalda, antebrazos
    Va, Na = B['V'], vnormals(B['V'], T); used = ut
    def shard(pred, n, L, r, up=(0, .6, -.4), mat='obsidiana', md=.05):
        q = used[pred(Va[used], Na[used])]; got = []
        for i in rng.permutation(q):
            if len(got) >= n: break
            if got and np.min(np.linalg.norm(np.array(got) - Va[i], axis=1)) < md: continue
            got.append(Va[i]); l = L * rng.uniform(.55, 1.15); V, T2 = crystal(Va[i] - Na[i] * .01, Na[i] + np.array(up) + rng.normal(0, .16, 3), l, r * rng.uniform(.7, 1.2), rng); parts.add(mat, V, T2, W=np.repeat(B['W'][i][None], len(V), 0))
    for s in (1, -1):
        shard(lambda P, N: (P[:, 1] > H + .1) & (P[:, 0] * s > sh[0] - .05) & (P[:, 0] * s < sh[0] + .09) & (N[:, 1] > .45), 8, .19, .030, (s * .25, .35, -.25)); shard(lambda P, N: (P[:, 0] * s > el[0] + .02) & (P[:, 0] * s < wr[0] - .14) & (N[:, 2] < -.3), 4, .11, .02, (-s * .8, 0, -.2))
    shard(lambda P, N: (np.abs(P[:, 0]) < .13) & (P[:, 1] > H + .22) & (P[:, 1] < S + .02) & (N[:, 2] < -.5), 9, .16, .028, (0, .7, -.2)); shard(lambda P, N: (np.abs(P[:, 0]) < .055) & (P[:, 1] > e[1] + .06) & (N[:, 1] > .2), 7, .085, .016, (0, .5, -.7), md=.025)
    slab = lambda P: .9 * (fbm(P, 9, 3, 77) - .42) * .1
    pl.plate(parts, lambda P, N: np.minimum(band(np.abs(P[:, 0]) - sh[0] + (P[:, 1] - S) * -.4, -.075, .085), (N[:, 1] + .15) * .1) + slab(P) * .25, .040, 'basalto', None, bevel=.012, region=(P0 := (pl.V[:, 1] > H + .15)), dome=.02, raw=True)
    pl.plate(parts, lambda P, N: np.minimum(band(np.abs(P[:, 0]), el[0] + .02, wr[0] - .145), (N[:, 1] + .3) * .1) + slab(P) * .2, .026, 'basalto', None, bevel=.010, region=P0, dome=.012, raw=True)
    pl.plate(parts, lambda P, N: np.minimum(.055 - np.hypot(np.abs(P[:, 0]) - hip[0], P[:, 1] - kn[1]), (N[:, 2] - .1) * .1) + slab(P) * .2, .024, 'basalto', None, bevel=.010, region=~P0, dome=.01, raw=True)
    # tela frontal
    for z0, sg in ((1, 1), (-1, -1)):
        G = []; Wt = []
        for vv in np.linspace(0, 1, 10):
            for uu in np.linspace(-1, 1, 7): G.append([uu * (.095 - .02 * vv), H + .05 - vv * .36, z0 * (.175 + .02 * vv + .012 * np.cos(uu * 7)) + (0 if z0 > 0 else .0)]); w = np.zeros(len(B['names'])); w[B['idx']['hips']] = 1; Wt.append(w)
        T2 = grid_tris(10, 7); glb.mats.get('lona') or glb.material('lona', hexc('#3a1712'), 0, .85, double=True); parts.add('lona', np.array(G), T2[:, ::-1] if z0 > 0 else T2, np.array(Wt))
    bk = Bake(B, T, UV); P, N = bk.P, bk.N; a = cached_ao('coloso', B, T); ed, ci = cells(P); pt = pants(P); r1 = np.random.default_rng(2); shade = r1.uniform(.65, 1.35, len(seeds))[ci]
    head = (P[:, 1] > e[1] - .11) & (np.abs(P[:, 0]) < .14); hand = np.abs(P[:, 0]) > wr[0] + .01; wd = np.where(head | hand, .0022, .0050) * (.2 + 1.1 * fbm(P, 9, 2, 50)); heat = np.clip(sm(.46, .64, fbm(P, 5.5, 2, 52)) + np.exp(-(P[:, 0] ** 2 + (P[:, 1] - S + .12) ** 2) / .012) * (N[:, 2] > 0) + .9 * np.exp(-(np.abs(P[:, 0]) - wr[0]) ** 2 / .006), 0, 1); gr = sm(1.6, .3, ed / wd) * (1 - pt); hot = sm(1.1, .15, ed / wd) * (1 - pt) * heat; fbv = fbm(P, 45, 5, 60); crack = sm(.018, .0, np.abs(fbm(P, 28, 3, 61) - .5)) * .5
    rock = mix(np.tile(hexc('#3d3837'), (len(P), 1)), hexc('#5f5856'), sm(.35, .75, fbv)) * shade[:, None] * (1 - .8 * gr)[:, None]; rock = mix(rock, hexc('#2a2430'), crack); ash = sm(.3, .8, N[:, 1]) * sm(.4, .6, fbm(P, 20, 3, 70)); rock = mix(rock, hexc('#a49c95'), ash * .35); glow = sm(5, .5, ed / wd) * (1 - pt) * heat; rock = mix(rock, hexc('#7a2408'), glow * .5)
    base = mix(rock, hexc('#ff9a3a'), hot); em = np.outer(hot ** 1.5, hexc('#ff5a10')) + np.outer(glow * .10, hexc('#ff3a00')); cl = hexc('#241c1e') * (.8 + .4 * fbm(P, 50))[:, None]; base = mix(base, cl, pt)
    ey2 = np.exp(-(((np.abs(P[:, 0]) - e[0]) / .016) ** 2 + ((P[:, 1] - e[1]) / .0085) ** 2) ** 2) * (P[:, 2] > e[2] - .01); em = mix(em, hexc('#ffb040') * 1.2, ey2)
    h = (sm(0, .012, ed) * .006 + (fbv - .5) * .006 - crack * .002) * (1 - pt) + pt * np.sin(P[:, 0] * 900) * np.sin(P[:, 1] * 900) * .0005; finish_body(glb, B, bk, 'roca', base, .88 - .35 * hot + 0 * h, 0 * h, h, em, a, estr=4.)
    glb.material('ojo', hexc('#ffc060'), 0, .4, hexc('#ffa030'), 6.); T3, _ = B['grab'](lambda g: g in ('helper-l-eye', 'helper-r-eye')); T3, V3, W3 = compact(T3, B['V'], B['W']); glb.mesh('cuerpo', [body_prim(glb, B, T, UV, 'roca'), glb.prim(V3, vnormals(V3, T3), T3, 'ojo', W=W3)]); parts.emit(glb); save(glb, 'coloso', .75)

# ============================================================ ECOS (memorias del Archivista)
def eco(name, targets, seed, shards, ratio, tint, city=0, size=1024, big=False):
    B, T, UV = start(targets, helmet=True, head_scale=1.0); m = B['m']; sh, el, wr, hip, kn, an, e = (m[k] for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an', 'eye')); S = sh[1]; H = hip[1]; rng = np.random.default_rng(seed)
    t0, V, idx = compact(T, B['V'], np.arange(len(B['V']))); A = weld_adj(t0, len(V)); L = sparse.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; V2 = V.copy()
    for _ in range(45): V2 = .4 * V2 + .6 * (L @ V2)
    hw = B['W'][idx][:, B['idx']['head']][:, None]; c = V[hw[:, 0] > .9].mean(0); V = V * (1 - hw) + (c + (V2 - c) * [1.02, 1.12, 1.05]) * hw; B['V'][idx] = V  # rostro borrado
    glb = GLB(); glb.skeleton(B); parts = Parts(B); pl = Plater(B, T, 20); R = regions(B, pl.W); t = lambda f: (lambda P, N: f(np.abs(P[:, 0]), P[:, 1], P[:, 2], N)); F = lambda N, k=.05: (N[:, 2] - k) * .1
    glb.material('fragmento', hexc('#8d95a8'), .55, .38); glb.material('luz', hexc(tint), 0, .4, hexc(tint), 5.); glb.material('cristal', hexc(tint) * .35, .3, .08, hexc(tint), .35)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum.reduce([.007 - x, band(y, e[1] - .055, e[1] + .06), F(N, .1)])), .006, 'luz', None, bevel=.002, region=R['head'] > .5)
    if city: glb.material('fragmento', hexc('#4c5570'), .6, .45)
    q = poly([(.01, S), (.01, S - .16), (.09, S - .19), (.15, S - .1), (.11, S + .01)]); pl.plate(parts, t(lambda x, y, z, N: np.minimum(q(x, y), F(N, -.1))), .014, 'fragmento', None, region=R['torso'] > .5)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x, el[0] + .05, wr[0] - .02), (N[:, 1] + .5) * .08)), .013, 'fragmento', None, region=R['arm'] > .5); pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(y, an[1] + .08, kn[1] - .04), (N[:, 2] + .3) * .08)), .013, 'fragmento', None, region=R['leg'] > .5)
    pl.plate(parts, t(lambda x, y, z, N: np.minimum(band(x - sh[0], -.05, .06), (N[:, 1] + .2) * .08)), .024, 'fragmento', None, region=(R['torso'] + R['arm']) > .5)
    ut = np.unique(T); Va = B['V']; Na = vnormals(Va, T)
    def place(pred, n, md):
        got = []
        for i in rng.permutation(ut[pred(Va[ut], Na[ut])]):
            if len(got) >= n: break
            if got and np.min(np.linalg.norm(Va[got] - Va[i], axis=1)) < md: continue
            got.append(i)
        return got
    for pred, n, Ls, r, up in shards(sh, el, wr, S, H, e):
        for i in place(pred, n, .04): V3, T3 = crystal(Va[i], Na[i] + np.array(up) + rng.normal(0, .2, 3), Ls * rng.uniform(.5, 1.2), r * rng.uniform(.6, 1.3), rng, 5); parts.add('cristal' if rng.random() < .6 else 'fragmento', V3, T3, W=np.repeat(B['W'][i][None], len(V3), 0))
    if city:  # rascacielos de ciudades desaparecidas incrustados en el cuerpo
        glb.material('hormigon', hexc('#6c7486'), .3, .6); glb.material('ventana', hexc('#ffd9a0'), 0, .4, hexc('#ffc070'), 2.5)
        zones = [(lambda P, N, s=s: (P[:, 1] > H + .1) & (P[:, 0] * s > sh[0] - .08) & (P[:, 0] * s < sh[0] + .09) & (N[:, 1] > .4), 15, .24, (s * .15, 1.1, -.1)) for s in (1, -1)] + [(lambda P, N: (np.abs(P[:, 0]) < .14) & (P[:, 1] > S - .22) & (N[:, 2] < -.45) & (P[:, 1] < S + .03), 20, .24, (0, .9, -.3)), (lambda P, N: (P[:, 1] > e[1] + .055) & (np.abs(P[:, 0]) < .1), 13, .16, (0, 1.2, -.15))] + [(lambda P, N, s=s: (P[:, 0] * s > el[0] + .03) & (P[:, 0] * s < wr[0] - .02) & (N[:, 1] > .25), 9, .11, (-s * .3, .6, 0)) for s in (1, -1)]
        for pred, n, Lh, up in zones:
            for i in place(pred, n, .032):
                d = norm(Na[i] * .55 + np.array(up)); a = norm(np.cross(d, [.2, .1, 1])); b = np.cross(d, a); M = np.stack([a, d, b], 1); hh = Lh * rng.uniform(.45, 1.25); w = rng.uniform(.026, .046); W1 = lambda n: np.repeat(B['W'][i][None], n, 0); o = Va[i]
                for lvl, (h0, h1, k) in enumerate(((-.2, .62, 1), (.62, .86, .72), (.86, 1.0, .4))):
                    v, tt = extrude([(-w * k / 2, h0 * hh), (w * k / 2, h0 * hh), (w * k / 2, h1 * hh), (-w * k / 2, h1 * hh)], w * k, .002); parts.add('hormigon', v @ M.T + o, tt, W=W1(len(v)))
                for hh2 in np.arange(.06, .82, .085):
                    k = 1 if hh2 < .6 else .72
                    if rng.random() < .72: v, tt = extrude([(-w * k * .36, hh2 * hh), (w * k * .36, hh2 * hh), (w * k * .36, hh2 * hh + .0045), (-w * k * .36, hh2 * hh + .0045)], w * k + .0016, .0005); parts.add('ventana', v @ M.T + o, tt, W=W1(len(v)))
    bk = Bake(B, T, UV, size); P, N = bk.P, bk.N; a = cached_ao(name, B, T); sd = Va[rng.choice(ut, 420 if not city else 260)]; d, i = cKDTree(sd).query(P, k=2); ed = d[:, 1] - d[:, 0]; edge = sm(.0045, .001, ed) * sm(.35, .6, fbm(P, 6, 2, seed)) * ((1 - sm(S + .02, S + .1, P[:, 1])) if city else 1); shade = np.random.default_rng(3).uniform(.5, 1.5, len(sd))[i[:, 0]]
    base = np.outer(shade, hexc('#1a2036') if not city else hexc('#0b0d24')); em = np.outer(edge, (1, 1, 1)) * hexc(tint) * (.45 if city else 1)
    if city:
        neb = sm(.45, .75, fbm(P, 6, 4, 90)); em = em * .8 + np.outer(neb, hexc('#4a2ab8')) * .35 + np.outer(sm(.5, .8, fbm(P, 9, 3, 95)), hexc('#0c6fb0')) * .3; st = rng.uniform(P.min(0), P.max(0), (160000, 3)); ds, _ = cKDTree(st).query(P); mag = np.random.default_rng(1).random(len(st)); em += np.outer(sm(.0009 + .0032 * mag[_] ** 3, .0004, ds), (1, .95, .85)) * 1.2
    h = sm(0, .006, ed) * .003; finish_body(glb, B, bk, 'eco', base, .28 + .2 * shade, .55 + 0 * h, h, em, a, sizes=(size, size // 2 if not city else size), estr=3.); glb.mesh('cuerpo', [body_prim(glb, B, T, UV, 'eco')]); parts.emit(glb); save(glb, name, ratio)

MB = lambda a, b: {'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-averageweight': a, 'macrodetails/universal-male-young-averagemuscle-averageweight': b}
def eco_soldado(): eco('eco_soldado', MB(.3, .7), 21, lambda sh, el, wr, S, H, e: [(lambda P, N, s=s: (P[:, 1] > H + .1) & (P[:, 0] * s > sh[0] - .03) & (P[:, 0] * s < sh[0] + .08) & (N[:, 1] > .3), 5, .13, .017, (s * .3, .3, -.2)) for s in (1, -1)] + [(lambda P, N, s=s: (P[:, 0] * s > el[0]) & (P[:, 0] * s < wr[0]) & (N[:, 2] < -.2), 4, .11, .013, (s * .5, 0, -.2)) for s in (1, -1)], .13, '#28c8ff')
def eco_vigia(): eco('eco_vigia', {'macrodetails/caucasian-female-young': 1, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1, 'macrodetails/height/female-young-averagemuscle-averageweight-maxheight': .3}, 33, lambda sh, el, wr, S, H, e: [(lambda P, N: (np.abs(P[:, 0]) < .12) & (P[:, 1] > S - .25) & (P[:, 1] < S + .02) & (N[:, 2] < -.5), 10, .34, .018, (0, .5, -.3)), (lambda P, N: (P[:, 1] > e[1] + .06), 7, .15, .012, (0, 1.2, -.4))], .13, '#ff3fae')
def eco_bruto(): eco('eco_bruto', {'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-maxweight': 1.1}, 44, lambda sh, el, wr, S, H, e: [(lambda P, N, s=s: (P[:, 1] > H + .1) & (P[:, 0] * s > sh[0] - .1) & (P[:, 0] * s < sh[0] + .12) & (N[:, 1] > .2), 11, .20, .032, (s * .3, .5, -.3)) for s in (1, -1)] + [(lambda P, N, s=s: (P[:, 0] * s > el[0]) & (P[:, 0] * s < wr[0] + .04) & (N[:, 1] > -.2), 9, .13, .026, (s * .2, 0, 0)) for s in (1, -1)], .15, '#ff8a28')
def custodio(): eco('custodio', {'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-averageweight': 1.05, 'macrodetails/height/male-young-maxmuscle-averageweight-maxheight': .5, 'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions': 1}, 55, lambda sh, el, wr, S, H, e: [], .55, '#b48cff', city=1, size=2048)

if __name__ == '__main__':
    names = sys.argv[1:] or ['helion', 'tempest', 'coloso', 'eco_soldado', 'eco_vigia', 'eco_bruto', 'custodio']
    for n in names: globals()[n]()
