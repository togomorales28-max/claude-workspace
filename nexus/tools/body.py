"""Cuerpo humano base (MakeHuman, CC0) reposado sobre el esqueleto de la
Universal Animation Library (Quaternius, CC0). Todo en metros, Y arriba, mira a +Z."""
import json, os, re, functools
import numpy as np
from scipy.spatial.transform import Rotation as Rot

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'sources')
UAL = os.path.join(SRC, 'AnimationLibrary_Godot_Standard.gltf')

def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

@functools.lru_cache(None)
def ual():
    g = json.load(open(UAL)); buf = open(os.path.join(SRC, 'AnimationLibrary_Godot_Standard.bin'), 'rb').read()
    nodes = g['nodes']; joints = g['skins'][0]['joints']
    parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
    order = []
    def visit(i, p):
        if i not in joints: return
        order.append((i, p)); me = len(order) - 1
        for c in nodes[i].get('children', []): visit(c, me)
    visit([i for i, n in enumerate(nodes) if n.get('name') == 'root'][0], -1)
    names = [nodes[i]['name'].replace('DEF-', '').replace('.', '_') for i, _ in order]
    par = [p for _, p in order]
    G, T, L = [], [], []
    for (i, p) in order:
        r = Rot.from_quat(nodes[i].get('rotation', [0, 0, 0, 1])); t = np.array(nodes[i].get('translation', [0, 0, 0]))
        L.append(r)
        if p < 0: G.append(r); T.append(t)
        else: G.append(G[p] * r); T.append(T[p] + G[p].apply(t))
    return dict(g=g, buf=buf, names=names, parent=par, G=G, T=np.array(T), L=L, node_index={i: k for k, (i, _) in enumerate(order)})

def acc(g, buf, i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    assert a['componentType'] == 5126
    return np.frombuffer(buf, np.float32, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)

def mh_map(b):
    s = '_L' if b.endswith('.L') else '_R' if b.endswith('.R') else ''
    n = re.sub(r'\.[LR]$', '', b)
    fing = {'1': 'thumb', '2': 'f_index', '3': 'f_middle', '4': 'f_ring', '5': 'f_pinky'}
    m = re.match(r'finger(\d)-(\d)', n)
    if m: return f'{fing[m[1]]}_0{m[2]}{s}'
    if n.startswith('toe'): return 'toe' + s
    for k, v in dict(clavicle='shoulder', shoulder01='shoulder', upperarm01='upper_arm', upperarm02='upper_arm', lowerarm01='forearm', lowerarm02='forearm',
                     wrist='hand', upperleg01='thigh', upperleg02='thigh', lowerleg01='shin', lowerleg02='shin', foot='foot').items():
        if n == k: return v + s
    if n.startswith('metacarpal'): return 'hand' + s
    for k, v in dict(root='hips', pelvis='hips', spine05='hips', spine04='spine_001', spine03='spine_002', spine02='spine_003', spine01='spine_003', breast='spine_003',
                     neck01='neck', neck02='neck').items():
        if n == k: return v
    return 'head'

HEADS = {'hips': 'spine05', 'spine_001': 'spine04', 'spine_002': 'spine03', 'spine_003': 'spine02', 'neck': 'neck01', 'head': 'neck03'}
for s in 'LR':
    HEADS |= {f'shoulder_{s}': f'clavicle.{s}', f'upper_arm_{s}': f'upperarm01.{s}', f'forearm_{s}': f'lowerarm01.{s}', f'hand_{s}': f'wrist.{s}',
              f'thigh_{s}': f'upperleg01.{s}', f'shin_{s}': f'lowerleg01.{s}', f'foot_{s}': f'foot.{s}', f'toe_{s}': f'toe2-1.{s}'}
    for k, v in {'thumb': 1, 'f_index': 2, 'f_middle': 3, 'f_ring': 4, 'f_pinky': 5}.items():
        for j in (1, 2, 3): HEADS[f'{k}_0{j}_{s}'] = f'finger{v}-{j}.{s}'

@functools.lru_cache(None)
def obj():
    V, VT, F, FT, G = [], [], [], [], []; grp = ''
    for l in open(os.path.join(SRC, 'base.obj')):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): grp = l[2:].strip()
        elif l.startswith('f '):
            c = [x.split('/') for x in l.split()[1:]]
            F.append([int(x[0]) - 1 for x in c]); FT.append([int(x[1]) - 1 for x in c]); G.append(grp)
    return np.array(V), np.array(VT), F, FT, G

def target(name):
    p = os.path.join(SRC, 'targets', name.replace('/', '_')); d = np.zeros((19158, 3))
    for l in open(p):
        if l.startswith('#') or not l.strip(): continue
        a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d

def rot_between(a, b):
    a = norm(a); b = norm(b); v = np.cross(a, b); c = a @ b; s = np.linalg.norm(v)
    return Rot.identity() if s < 1e-8 else Rot.from_rotvec(v / s * np.arctan2(s, c))

def frame(d, up):
    d = norm(d); x = norm(np.cross(up, d)); u = np.cross(d, x); return Rot.from_matrix(np.stack([x, u, d], 1))

def build(targets, head_scale=1.0):
    V, VT, F, FT, G = obj(); V = V.copy()
    for n, w in targets.items(): V += w * target(n)
    sk = json.load(open(os.path.join(SRC, 'default.mhskel'))); wj = json.load(open(os.path.join(SRC, 'default_weights.mhw')))['weights']
    V *= 0.1
    J = {k: V[v].mean(0) for k, v in sk['joints'].items()}
    U = ual(); names = U['names']; par = U['parent']; nb = len(names); idx = {n: i for i, n in enumerate(names)}
    W = np.zeros((len(V), nb))
    for b, lst in wj.items():
        k = idx[mh_map(b)]
        for vi, w in lst: W[vi, k] += w
    # los ojos/dientes auxiliares siguen a la cabeza
    W[W.sum(1) < 1e-6, idx['head']] = 1
    W /= W.sum(1, keepdims=True)
    H = np.zeros((nb, 3))
    for n, b in HEADS.items(): H[idx[n]] = J[sk['bones'][b]['head']]
    tip = lambda b: J[sk['bones'][b]['tail']]
    # pose MH -> reposo UAL
    R = [Rot.identity()] * nb; P = H.copy(); UT = U['T']
    child = {'spine_001': 'spine_002', 'spine_002': 'spine_003', 'spine_003': 'neck', 'neck': 'head'}
    for s in 'LR': child |= {f'shoulder_{s}': f'upper_arm_{s}', f'upper_arm_{s}': f'forearm_{s}', f'forearm_{s}': f'hand_{s}', f'thigh_{s}': f'shin_{s}', f'shin_{s}': f'foot_{s}'}
    for i, n in enumerate(names):
        p = par[i]
        if n in ('root', 'hips') or p < 0: continue
        P[i] = P[p] + R[p].apply(H[i] - H[p]) if names[p] != 'root' else H[i]
        R[i] = R[p]; s = n[-2:]
        if n[:2] == 'f_' or n.startswith('thumb'):
            k = n[:-3] + str(int(n[-3]) + 1) + s if not n[-3] == '3' else None
            if k:
                R[i] = rot_between(R[p].apply(H[idx[k]] - H[i]), UT[idx[k]] - UT[i]) * R[p]
        elif n.startswith('hand'):
            m, a, b = (idx[x + s] for x in ('f_middle_01', 'f_index_01', 'f_pinky_01'))
            R[i] = frame(UT[m] - UT[i], UT[a] - UT[b]) * frame(H[m] - H[i], H[a] - H[b]).inv()
        elif n.startswith('foot'):
            t = idx['toe' + s]; flat = lambda v: v * [1, 0, 1]
            R[i] = rot_between(flat(H[t] - H[i]), flat(UT[t] - UT[i]))
        elif n.startswith('toe') or n in ('head', 'neck', 'spine_001', 'spine_002', 'spine_003'):
            R[i] = R[p] if n.startswith('toe') else Rot.identity()
        elif n.startswith('shoulder'): R[i] = Rot.identity()
        elif n in child:
            c = idx[child[n]]; R[i] = rot_between(R[p].apply(H[c] - H[i]), UT[c] - UT[i]) * R[p]
    V2 = np.zeros_like(V)
    for i in range(nb):
        m = W[:, i] > 0
        if m.any(): V2[m] += W[m, i:i + 1] * (R[i].apply(V[m] - H[i]) + P[i])
    if head_scale != 1:
        k = W[:, idx['head']][:, None]; V2 = V2 * (1 - k) + (P[idx['head']] + (V2 - P[idx['head']]) * head_scale) * k
    body = [i for i, g in enumerate(G) if g == 'body']; floor = V2[[v for i in body for v in F[i]]][:, 1].min()
    V2[:, 1] -= floor; P[:, 1] -= floor; P[idx['root']] = 0; P[idx['hips'], 0] = 0
    def grab(pred):
        q = [i for i, g in enumerate(G) if pred(g)]; T, UV = [], []
        for i in q:
            f, t = F[i], FT[i]
            for a in range(1, len(f) - 1): T.append([f[0], f[a], f[a + 1]]); UV.append([VT[t[0]], VT[t[a]], VT[t[a + 1]]])
        return np.array(T), np.array(UV)
    mark = lambda n: V2[sk['joints'][n]].mean(0)
    return dict(mark=mark, V=V2, W=W, P=P, names=names, parent=par, idx=idx, grab=grab, Grot=U['G'], height=V2[np.unique(grab(lambda g: g == 'body')[0])][:, 1].max())

def vnormals(V, T):
    n = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], f)
    return norm(n)

if __name__ == '__main__':
    b = build({'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-averageweight': 1})
    for n, p in zip(b['names'], b['P']): print(n, p.round(3), ual()['T'][b['idx'][n]].round(3))
    print(b['height'])
