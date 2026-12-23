"""Herramientas de vestuario: placas por isolíneas, piezas duras y horneado de texturas."""
import numpy as np
from scipy import sparse, ndimage
from scipy.spatial import cKDTree
from PIL import Image
from body import norm, vnormals

# ---------- malla ----------
def weld_adj(T, n):
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
    A = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A.data[:] = 1; return A

def smooth(V, T, it=10, lam=.5):
    A = weld_adj(T, len(V)); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1); L = sparse.diags(1 / d) @ A
    for _ in range(it):
        V = V + lam * (L @ V - V); V = V - (lam + .02) * (L @ V - V)
    return V

def subdivide(T, *attrs):
    """Loop: la primera attr se suaviza, todas se interpolan"""
    n = len(attrs[0]); e = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); m = len(T)
    opp = np.concatenate([T[:, 2], T[:, 0], T[:, 1]]); cnt = np.bincount(inv, minlength=len(u))
    a, b, c = n + inv[:m], n + inv[m:2 * m], n + inv[2 * m:]
    T2 = np.vstack([np.stack([T[:, 0], a, c], 1), np.stack([a, T[:, 1], b], 1), np.stack([c, b, T[:, 2]], 1), np.stack([a, b, c], 1)])
    out = []
    A = weld_adj(T, n); deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); bnd = np.zeros(n, bool); bnd[u[cnt == 1].ravel()] = True
    beta = np.where(deg == 3, 3 / 16, 3 / (8 * deg))
    for q, X in enumerate(attrs):
        mid = (X[u[:, 0]] + X[u[:, 1]]) / 2; old = X
        if q == 0:
            s = np.zeros_like(mid); np.add.at(s, inv, X[opp]); i = cnt == 2; mid = np.where(i[:, None], .375 * 2 * mid + .125 * s, mid)
            old = np.where(bnd[:, None], X, (1 - deg * beta)[:, None] * X + beta[:, None] * (A @ X))
        out.append(np.vstack([old, mid]))
    return (T2, *out)

def split(T, f, attrs, level):
    """inserta vértices en la isolínea f=level"""
    s = f > level; k = s[T].sum(1); keep = T[(k == 0) | (k == 3)]; mix = T[(k == 1) | (k == 2)]
    new = {}; add = []; n = len(f); out = []
    def cut(a, b):
        key = (min(a, b), max(a, b))
        if key not in new: t = (level - f[a]) / (f[b] - f[a]); new[key] = n + len(add); add.append((a, b, np.clip(t, .001, .999)))
        return new[key]
    for t in mix:
        a, b, c = t
        while not (s[a] != s[b] and s[a] != s[c]): a, b, c = b, c, a
        p, q = cut(a, b), cut(a, c); out += [[a, p, q], [p, b, c], [p, c, q]]
    if not add: return T, f, attrs
    A = np.array([x[0] for x in add]); B = np.array([x[1] for x in add]); t = np.array([x[2] for x in add])
    li = lambda X: np.concatenate([X, X[A] * (1 - t.reshape(-1, *[1] * (X.ndim - 1))) + X[B] * t.reshape(-1, *[1] * (X.ndim - 1))])
    f2 = li(f); f2[n:] = level
    return np.vstack([keep, np.array(out)]), f2, [li(X) for X in attrs]

def compact(T, *attrs):
    u, i = np.unique(T, return_inverse=True); return (i.reshape(T.shape), *[a[u] for a in attrs])

class Parts:
    """acumula primitivas con piel por material"""
    def __init__(s, B): s.B = B; s.p = {}; s.nb = len(B['names'])
    def add(s, mat, V, T, W=None, bone=None, N=None, C=None):
        if len(T) == 0: return
        if W is None: W = np.zeros((len(V), s.nb)); W[:, s.B['idx'][bone]] = 1
        s.p.setdefault(mat, []).append((V, vnormals(V, T) if N is None else N, T, W, np.ones((len(V), 3)) if C is None else C))
    def emit(s, glb, name='armadura'):
        pr = []
        for mat, L in s.p.items():
            o = 0; Vs, Ns, Ts, Ws, Cs = [], [], [], [], []
            for V, N, T, W, C in L: Vs.append(V); Ns.append(N); Ts.append(T + o); Ws.append(W); Cs.append(C); o += len(V)
            pr.append(glb.prim(np.vstack(Vs), np.vstack(Ns), np.vstack(Ts), mat, W=np.vstack(Ws), C=np.vstack(Cs)))
        glb.mesh(name, pr)

class Plater:
    def __init__(s, B, T, iters=14):
        V = B['V']; T, V, W = compact(T, V, B['W']); T, V, W = subdivide(T, V, W)
        s.T, s.W = T, W; s.raw = V; s.V = smooth(V, T, iters); s.N = vnormals(s.V, T); s.Nraw = vnormals(V, T)
        W2 = W; A = weld_adj(T, len(V)); d = np.asarray(A.sum(1)).ravel()
        for _ in range(3): W2 = .5 * W2 + .5 * (sparse.diags(1 / d) @ A @ W2)
        s.W = W2
    def soft(s, it):
        """superficie muy relajada (sin orejas, dedos ni ojos) para cascos y botas"""
        A = weld_adj(s.T, len(s.raw)); L = sparse.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; V = s.raw
        for _ in range(it): V = .4 * V + .6 * (L @ V)
        return V, vnormals(V, s.T)
    def plate(s, parts, field, h=.012, mat='placa', trim=None, trimw=.007, bevel=.004, base=-.004, region=None, dome=0., gap=None, raw=False, src=None):
        """field(P,N)->distancia con signo al borde (m, positivo dentro)"""
        V = s.raw if raw else s.V; N = s.Nraw if raw else s.N
        if src is not None: V, N = src
        f = field(V, N).astype(float)
        if region is not None: f = np.where(region, f, -1)
        T = s.T[(f[s.T] > 0).any(1)]
        if not len(T): print('placa vacía', mat); return
        T, f, V, N, W = compact(T, f, V, N, s.W); at = [V, N, W]
        for lv in (0, bevel * .45, bevel, trimw + bevel):
            T, f, at = split(T, f, at, lv)
        T = T[f[T].min(1) >= -1e-9]; T = T[f[T].max(1) > 1e-9]
        T, f, V, N, W = compact(T, f, *at); N = norm(N)
        p = np.interp(f, [0, bevel * .45, bevel, bevel + 1e-4], [0, .78, 1, 1]); off = base + (h - base) * p + dome * np.clip((f - bevel) / .05, 0, 1) ** .6
        P = V + N * off[:, None]; n = vnormals(P, T); top = f >= bevel - 1e-9; n[top] = N[top] if not dome else norm(N[top] + .5 * n[top]); ao = np.interp(f, [0, bevel, .02], [.35, .8, 1])[:, None] * np.ones(3)
        if gap:  # cara trasera para piezas flotantes
            P2 = V + N * (off * .0 + gap)[:, None]; parts.add(mat, P2, T[:, ::-1], W, C=np.full((len(P2), 3), .35))
        if trim:
            m = f[T].max(1) <= trimw + bevel + 1e-6
            for q, mt in ((T[m], trim), (T[~m], mat)):
                if len(q): t, a, b, c, d = compact(q, P, n, W, ao); parts.add(mt, a, t, c, N=b, C=d)
        else: parts.add(mat, P, T, W, N=n, C=ao)

# ---------- piezas duras ----------
def grid_tris(a, b, wrap_a=False, wrap_b=False):
    T = []
    for i in range(a if wrap_a else a - 1):
        for j in range(b if wrap_b else b - 1):
            p, q, r, s = i * b + j, ((i + 1) % a) * b + j, ((i + 1) % a) * b + (j + 1) % b, i * b + (j + 1) % b; T += [[p, q, r], [p, r, s]]
    return np.array(T)
def torus(R, prof, n=48, arc=(0, 2 * np.pi)):
    """revoluciona perfil [(r,y)] cerrado alrededor de Y"""
    prof = np.array(prof); full = abs(arc[1] - arc[0] - 2 * np.pi) < 1e-6; a = np.linspace(*arc, n, endpoint=not full)
    V = np.array([[(R + r) * np.cos(t), y, (R + r) * np.sin(t)] for t in a for r, y in prof]); return V, grid_tris(n, len(prof), full, True)
def fix_winding(V, T):
    vol = np.einsum('ij,ij->i', V[T[:, 0]], np.cross(V[T[:, 1]], V[T[:, 2]])).sum(); return T if vol > 0 else T[:, ::-1]
def flat(V, T):
    P = V[T].reshape(-1, 3); return P, np.arange(len(P)).reshape(-1, 3)
def crystal(base, d, L, r, rng, sides=6):
    d = norm(np.asarray(d, float)); a = norm(np.cross(d, [.31, .8, .52])); b = np.cross(d, a); V = []
    for h, k in ((-.15, .75), (.0, 1), (.62, .8)):
        for i in range(sides):
            t = 2 * np.pi * i / sides + .2; q = r * k * (1 + rng.uniform(-.14, .14)); V.append(base + d * h * L + (a * np.cos(t) + b * np.sin(t)) * q)
    V.append(base + d * L + a * r * rng.uniform(-.4, .4)); V = np.array(V); T = list(grid_tris(3, sides, False, True)); m = 2 * sides
    T += [[m + i, m + (i + 1) % sides, 3 * sides] for i in range(sides)]; T = np.array(T); c = V.mean(0); T = fix_winding(V - c, T); return flat(V, T)
def extrude(poly, th, bevel=.003):
    """polígono convexo XY -> pieza biselada en ±Z"""
    P = np.array(poly, float); c = P.mean(0); n = len(P); inn = c + (P - c) * (1 - bevel / np.linalg.norm(P - c, axis=1, keepdims=True) * 1.4)
    rings = [(inn, -th / 2), (P, -th / 2 + bevel), (P, th / 2 - bevel), (inn, th / 2)]
    V = np.vstack([np.c_[p, np.full(n, z)] for p, z in rings]); T = list(grid_tris(4, n, False, True))
    T += [[0, i, i + 1] for i in range(1, n - 1)] + [[3 * n, 3 * n + i + 1, 3 * n + i] for i in range(1, n - 1)]; T = np.array(T)
    return flat(V, fix_winding(V - V.mean(0), T))
def box(c, s, R=None):
    h = s[0] / 2, s[1] / 2; V, T = extrude([(-h[0], -h[1]), (h[0], -h[1]), (h[0], h[1]), (-h[0], h[1])], s[2], min(s) * .08)
    return (V if R is None else V @ np.asarray(R).T) + c, T

# ---------- horneado ----------
class Bake:
    def __init__(s, B, T, UV, size=2048, ss=1):
        s.n = size; V = B['V']; N = vnormals(V, T); s.T = T; tid = np.full((size, size), -1, np.int32); bc = np.zeros((size, size, 3), np.float32); U = np.stack([UV[..., 0], 1 - UV[..., 1]], -1) * size - .5
        for t, u in enumerate(U):
            lo = np.maximum(np.floor(u.min(0)).astype(int), 0); hi = np.minimum(np.ceil(u.max(0)).astype(int) + 1, size)
            if (hi <= lo).any(): continue
            x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); d = (u[1, 1] - u[2, 1]) * (u[0, 0] - u[2, 0]) + (u[2, 0] - u[1, 0]) * (u[0, 1] - u[2, 1])
            if abs(d) < 1e-9: continue
            a = ((u[1, 1] - u[2, 1]) * (x - u[2, 0]) + (u[2, 0] - u[1, 0]) * (y - u[2, 1])) / d; b = ((u[2, 1] - u[0, 1]) * (x - u[2, 0]) + (u[0, 0] - u[2, 0]) * (y - u[2, 1])) / d; c = 1 - a - b
            m = (a >= -.02) & (b >= -.02) & (c >= -.02); tid[y[m], x[m]] = t; bc[y[m], x[m]] = np.stack([a[m], b[m], c[m]], -1)
        s.mask = tid >= 0; s.fill = ndimage.distance_transform_edt(~s.mask, return_distances=False, return_indices=True)
        q = T[tid[s.mask]]; w = bc[s.mask][..., None]; li = lambda X: (X[q] * w).sum(1)
        s.P = li(V); s.N = norm(li(N)); s.W = lambda names: li(B['W'][:, [B['idx'][k] for k in names]]).sum(1); s.li = li
        s.px = np.sqrt(np.maximum(np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1), 1e-12) / np.maximum(np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0])), 1e-9))[tid[s.mask]]
    def img(s, a):
        o = np.zeros((s.n, s.n) + a.shape[1:], np.float32); o[s.mask] = a; return o[s.fill[0], s.fill[1]]
    def normal(s, h, strength=1.):
        H = s.img(h); gy, gx = np.gradient(H); px = s.img(s.px); n = np.stack([-gx / px * strength, gy / px * strength, np.ones_like(H)], -1); return Image.fromarray(((norm(n) * .5 + .5) * 255).round().astype(np.uint8))
    def rgb(s, c, srgb=True):
        c = np.clip(s.img(c), 0, 1); c = np.where(c <= .0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - .055) if srgb else c; return Image.fromarray((c * 255).round().astype(np.uint8))

def noise3(P, freq, seed=0):
    r = np.random.default_rng(seed).random((64, 64, 64)).astype(np.float32); return ndimage.map_coordinates(r, ((P * freq) % 64).T, order=1, mode='grid-wrap')
def fbm(P, freq, oct=4, seed=0): return sum(noise3(P, freq * 2 ** i, seed + i) * .5 ** i for i in range(oct)) / sum(.5 ** i for i in range(oct))
def voronoi(P, pts, k=2):
    d, i = cKDTree(pts).query(P, k=k); return d, i
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return np.asarray(a) * (1 - np.asarray(t)[:, None]) + np.asarray(b) * np.asarray(t)[:, None]
def hexc(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def ao(B, T, n=48, dist=.25):
    """oclusión ambiental por vértice con BVH de Blender"""
    import bpy  # noqa: debe importarse antes que mathutils
    from mathutils.bvhtree import BVHTree
    V = B['V']; N = vnormals(V, T); t = BVHTree.FromPolygons(V.tolist(), T.tolist()); rng = np.random.default_rng(1); D = norm(rng.normal(size=(n, 3))); o = np.ones(len(V))
    for i in np.unique(T):
        p, m = V[i], N[i]; h = 0
        for d in D:
            if d @ m < 0: d = -d
            r = t.ray_cast(p + m * .004, d, dist)
            if r[0] is not None: h += 1 - r[3] / dist
        o[i] = 1 - h / n
    return o
