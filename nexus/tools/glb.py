"""Escritor GLB mínimo: mallas con piel, materiales PBR, texturas y nodos rígidos."""
import json, struct, io
import numpy as np

class GLB:
    def __init__(s):
        s.j = dict(asset=dict(version='2.0', generator='NEXUS character pipeline'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[],
                   textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], skins=[], animations=[])
        s.b = bytearray(); s.mats = {}
    def view(s, data, target=None):
        while len(s.b) % 4: s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(data)); s.b += data
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, typ, norm=False, target=None, mm=False):
        a = np.ascontiguousarray(a); ct = {'float32': 5126, 'uint16': 5123, 'uint32': 5125, 'uint8': 5121, 'int16': 5122, 'int8': 5120}[str(a.dtype)]
        d = dict(bufferView=s.view(a.tobytes(), target), componentType=ct, count=len(a), type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def node(s, name, parent=None, **k):
        k['name'] = name; s.j['nodes'].append(k); i = len(s.j['nodes']) - 1
        (s.j['nodes'][parent].setdefault('children', []) if parent is not None else s.j['scenes'][0]['nodes']).append(i); return i
    def image(s, pil, q=88, fmt='WEBP'):
        f = io.BytesIO(); pil.save(f, fmt, quality=q)
        s.j['images'].append(dict(bufferView=s.view(f.getvalue()), mimeType='image/' + fmt.lower()))
        s.j['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.j['images']) - 1))) if fmt == 'WEBP' else dict(sampler=0, source=len(s.j['images']) - 1))
        return len(s.j['textures']) - 1
    def material(s, name, color=(1, 1, 1), metal=0., rough=.5, emissive=(0, 0, 0), strength=1., alpha=1., double=False, clearcoat=0., tex=None):
        m = dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*color, alpha], metallicFactor=metal, roughnessFactor=rough), emissiveFactor=list(emissive), doubleSided=double)
        ext = {}
        if strength != 1: ext['KHR_materials_emissive_strength'] = dict(emissiveStrength=strength)
        if clearcoat: ext['KHR_materials_clearcoat'] = dict(clearcoatFactor=clearcoat, clearcoatRoughnessFactor=.12)
        if ext: m['extensions'] = ext
        if alpha < 1: m['alphaMode'] = 'BLEND'
        if tex:
            p = m['pbrMetallicRoughness']
            if 'base' in tex: p['baseColorTexture'] = dict(index=tex['base'])
            if 'orm' in tex: p['metallicRoughnessTexture'] = dict(index=tex['orm']); m['occlusionTexture'] = dict(index=tex['orm'])
            if 'normal' in tex: m['normalTexture'] = dict(index=tex['normal'])
            if 'emissive' in tex: m['emissiveTexture'] = dict(index=tex['emissive'])
        s.j['materials'].append(m); s.mats[name] = len(s.j['materials']) - 1
    def skeleton(s, B):
        """nodos de hueso con rotación de reposo UAL y posiciones propias"""
        s.bones = []
        base = s.root = s.node('rig')
        for i, n in enumerate(B['names']):
            p = B['parent'][i]
            if p < 0: r, t = B['Grot'][i], B['P'][i]
            else:
                inv = B['Grot'][p].inv(); r = inv * B['Grot'][i]; t = inv.apply(B['P'][i] - B['P'][p])
            q = r.as_quat(); s.bones.append(s.node(n, base if p < 0 else s.bones[p], rotation=q.tolist(), translation=np.asarray(t, float).tolist()))
        ibm = np.zeros((len(s.bones), 4, 4), np.float32)
        for i in range(len(s.bones)):
            R = B['Grot'][i].as_matrix(); ibm[i, :3, :3] = R.T; ibm[i, :3, 3] = -R.T @ B['P'][i]; ibm[i, 3, 3] = 1
        s.j['skins'].append(dict(joints=s.bones, skeleton=s.bones[0], inverseBindMatrices=s.acc(ibm.transpose(0, 2, 1).reshape(-1, 16), 'MAT4')))
    def prim(s, V, N, T, mat, UV=None, W=None, C=None):
        at = dict(POSITION=s.acc(V.astype(np.float32), 'VEC3', target=34962, mm=True), NORMAL=s.acc(N.astype(np.float32), 'VEC3', target=34962))
        if UV is not None: at['TEXCOORD_0'] = s.acc(UV.astype(np.float32), 'VEC2', target=34962)
        if C is not None:
            c = np.ones((len(C), 4)); c[:, :3] = C; at['COLOR_0'] = s.acc((np.clip(c, 0, 1) * 255).astype(np.uint8), 'VEC4', True, 34962)
        if W is not None:
            k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w = w / w.sum(1, keepdims=True); k = np.where(w > 0, k, 0)
            wi = np.round(w * 65535).astype(int); wi[:, 0] += 65535 - wi.sum(1)
            at['JOINTS_0'] = s.acc(k.astype(np.uint8), 'VEC4', target=34962); at['WEIGHTS_0'] = s.acc(wi.astype(np.uint16), 'VEC4', True, 34962)
        T = T.reshape(-1).astype(np.uint16 if len(V) < 65535 else np.uint32)
        return dict(attributes=at, indices=s.acc(T, 'SCALAR', target=34963), material=s.mats[mat])
    def mesh(s, name, prims, skinned=True, parent=None, **k):
        s.j['meshes'].append(dict(name=name, primitives=prims)); d = dict(mesh=len(s.j['meshes']) - 1, **k)
        if skinned: d['skin'] = 0
        return s.node(name, parent, **d)
    def save(s, path):
        s.j['buffers'] = [dict(byteLength=len(s.b))]
        ext = set()
        for m in s.j['materials']: ext |= set(m.get('extensions', {}))
        if s.j['images']: ext.add('EXT_texture_webp')
        if ext: s.j['extensionsUsed'] = sorted(ext)
        for k in [k for k, v in s.j.items() if v == []]: del s.j[k]
        js = json.dumps(s.j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); b = bytes(s.b) + b'\0' * (-len(s.b) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x4E4942) + b)
        print(path, round((len(js) + len(b)) / 1e6, 2), 'MB', sum(s.j['accessors'][p['indices']]['count'] // 3 for m in s.j.get('meshes', []) for p in m['primitives']), 'tris')
