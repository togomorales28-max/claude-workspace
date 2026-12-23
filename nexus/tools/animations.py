"""animations.glb: clips CC0 de Quaternius + clips originales de NEXUS por poses clave."""
import os, numpy as np
from scipy.spatial.transform import Rotation as Rot, Slerp
from body import ual, acc, norm, frame, rot_between
from glb import GLB
U = ual(); N = U['names']; I = {n: i for i, n in enumerate(N)}; PAR = U['parent']; G0 = U['G']; T0 = U['T']; FPS = 24
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'characters')
PICK = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Punch_Jab', 'Punch_Cross', 'Roll', 'Hit_Chest', 'Hit_Head', 'Death01', 'Sword_Attack', 'Spell_Simple_Shoot', 'Spell_Simple_Idle_Loop', 'Idle_Talking_Loop', 'Crouch_Idle_Loop']
E = lambda y=0, p=0, r=0: Rot.from_euler('YXZ', [y, p, r], degrees=True)   # yaw, pitch(+ = adelante), roll
V = lambda *a: norm(np.array(a, float))

def pose(hips=(0, 0, 0), pos=(0, 0, 0), spine=(0, 0, 0), head=(0, 0, 0), la=(.35, -.9, .0), lf=(.15, -.9, .35), ra=None, rf=None, lt=(.08, -1, .05), ls=(.02, -1, -.08), rt=None, rs=None, foot=(0, 0), curl=(.5, .5), armw=False):
    """direcciones de brazos en espacio del pecho (o mundo si armw), piernas en espacio de la pelvis"""
    mir = lambda v: (-v[0], v[1], v[2]); ra = ra or mir(la); rf = rf or mir(lf); rt = rt or mir(lt); rs = rs or mir(ls)
    G = [None] * len(N); G[0] = G0[0]; h = E(*hips); G[I['hips']] = h * G0[I['hips']]; c = h
    for k in ('spine_001', 'spine_002', 'spine_003'): c = c * E(*[x / 3 for x in spine]); G[I[k]] = c * G0[I[k]]
    hd = c
    for k in ('neck', 'head'): hd = hd * E(*[x / 2 for x in head]); G[I[k]] = hd * G0[I[k]]
    for s, sg, a, f, t, sh, fp, cu in (('L', 1, la, lf, lt, ls, foot[0], curl[0]), ('R', -1, ra, rf, rt, rs, foot[1], curl[1])):
        a, f, t, sh = map(lambda v: norm(np.array(v, float)), (a, f, t, sh)); W = Rot.identity() if armw else c
        up = rot_between(np.array([sg, 0, 0]), norm(np.array([sg, 0, 0]) + .35 * (a - [sg, 0, 0]) * [.6, 1, 1])); G[I[f'shoulder_{s}']] = W * Rot.from_rotvec(up.as_rotvec() * .5) * G0[I[f'shoulder_{s}']]
        pole = f - a * (f @ a); d = np.linalg.norm(pole); df = np.array([-sg * .6, .25, .6]); df = df - a * (df @ a); pole = norm(pole + norm(df) * max(0, .25 - d)); n = np.cross(a, pole)
        r0 = np.array([sg, 0, 0.]); p0 = np.array([0, 0, 1.]); B0 = frame(r0, p0).inv(); RU = W * frame(a, pole) * B0; fp_ = norm(pole * abs(a @ f) - a * (pole @ f) + 1e-6); RF = W * frame(f, fp_) * B0
        G[I[f'upper_arm_{s}']] = RU * G0[I[f'upper_arm_{s}']]; G[I[f'forearm_{s}']] = RF * G0[I[f'forearm_{s}']]; G[I[f'hand_{s}']] = RF * G0[I[f'hand_{s}']]
        ax = np.array([0, 0, -sg])  # cerrar dedos hacia la palma (-Y)
        for k in ('f_index', 'f_middle', 'f_ring', 'f_pinky', 'thumb'):
            q = RF
            for j in (1, 2, 3):
                ang = cu * (80 if k != 'thumb' else 28); q = q * Rot.from_rotvec(ax * np.radians(ang) if k != 'thumb' else np.array([.5, -sg * .8, 0]) * np.radians(ang) * -1); G[I[f'{k}_0{j}_{s}']] = q * G0[I[f'{k}_0{j}_{s}']]
        pole = sh - t * (sh @ t); d = np.linalg.norm(pole); df = np.array([0, .1, -1.]); df = df - t * (df @ t); pole = norm(pole + norm(df) * max(0, .2 - d)); B0 = frame(np.array([0, -1., 0]), np.array([0, 0, -1.])).inv()
        RT = h * frame(t, pole) * B0; sp = norm(pole * abs(t @ sh) - t * (pole @ sh) + 1e-6); RS = h * frame(sh, sp) * B0; G[I[f'thigh_{s}']] = RT * G0[I[f'thigh_{s}']]; G[I[f'shin_{s}']] = RS * G0[I[f'shin_{s}']]
        G[I[f'foot_{s}']] = RS * E(0, fp, 0) * G0[I[f'foot_{s}']]; G[I[f'toe_{s}']] = RS * E(0, fp, 0) * G0[I[f'toe_{s}']]
    q = np.array([(G[i] if PAR[i] < 0 else G[PAR[i]].inv() * G[i]).as_quat() for i in range(len(N))])
    # apoyo: baja la cadera hasta que el pie más bajo toca el suelo (pos y = desplazamiento extra)
    P = np.zeros((len(N), 3)); P[I['hips']] = T0[I['hips']]
    for i in range(2, len(N)): P[i] = P[PAR[i]] + G[PAR[i]].apply(G0[PAR[i]].inv().apply(T0[i] - T0[PAR[i]]))
    low = min(min(P[I['foot_' + s]][1] - .104, P[I['toe_' + s]][1] - .015) for s in 'LR'); hp = T0[I['hips']] + np.array(pos) - [0, low, 0]
    return q, G0[0].inv().apply(hp)

def clip(keys, loop=False):
    """keys: (t, pose, ease) ease: 's' suave, 'o' salida rápida, 'i' aceleración, 'l' lineal"""
    ts = [k[0] for k in keys]; n = int(round(ts[-1] * FPS)) + 1; t = np.linspace(0, ts[-1], n); Q = np.zeros((n, len(N), 4)); H = np.zeros((n, 3)); ea = dict(s=lambda u: u * u * (3 - 2 * u), o=lambda u: 1 - (1 - u) ** 3, i=lambda u: u ** 2.4, l=lambda u: u)
    for a, x in enumerate(t):
        k = min(max(np.searchsorted(ts, x, 'right') - 1, 0), len(ts) - 2); u = np.clip((x - ts[k]) / (ts[k + 1] - ts[k]), 0, 1); u = ea[keys[k + 1][2] if len(keys[k + 1]) > 2 else 's'](u); (q0, h0), (q1, h1) = keys[k][1], keys[k + 1][1]
        q1 = q1 * np.where((q0 * q1).sum(1) < 0, -1, 1)[:, None]; q = q0 * (1 - u) + q1 * u; Q[a] = q / np.linalg.norm(q, axis=1, keepdims=True); H[a] = h0 * (1 - u) + h1 * u
    return t, Q, H

GUARD = dict(hips=(-25, 6, 0), spine=(-8, 8, 0), head=(28, 0, 0), la=(.3, -.62, .72), lf=(-.35, .55, .76), ra=(-.35, -.85, .35), rf=(.25, .62, .74), lt=(.12, -.88, .42), ls=(.05, -.95, -.25), rt=(-.22, -.92, -.18), rs=(-.05, -.86, -.5), curl=(1, 1))
def g(**k): return pose(**{**GUARD, **k})
def clips():
    c = {}; g0 = g()
    c['guard'] = clip([(0, g0), (.6, g(pos=(0, -.018, 0), spine=(-8, 11, 0))), (1.2, g0)])
    c['hook'] = clip([(0, g0), (.13, g(hips=(28, 8, 0), spine=(25, 8, 0), head=(-40, 0, 0), la=(.85, -.35, -.35), lf=(.35, .3, .85)), 's'), (.24, g(hips=(-42, 10, 0), spine=(-38, 10, 0), head=(55, 0, 0), la=(.45, -.02, .9), lf=(-.92, .05, .38)), 'o'), (.34, g(hips=(-46, 10, 0), spine=(-42, 10, 0), head=(60, 0, 0), la=(.25, .0, .96), lf=(-.96, .02, .2))), (.58, g0)])
    c['uppercut'] = clip([(0, g0), (.16, g(hips=(-45, 22, 0), pos=(0, -.12, 0), spine=(-25, 18, 0), head=(50, -20, 0), ra=(-.5, -.8, -.3), rf=(-.1, -.6, .8), lt=(.2, -.7, .68), ls=(.0, -.85, -.5), rt=(-.25, -.75, .1), rs=(0, -.6, -.8))), (.29, g(hips=(35, -8, 0), pos=(0, .10, 0), spine=(28, -14, 0), head=(-30, -15, 0), ra=(.05, .35, .93), rf=(.12, .98, .1), la=(.5, -.8, -.2), lf=(.1, -.2, .95), foot=(0, 25)), 'o'), (.42, g(hips=(38, -10, 0), pos=(0, .12, 0), spine=(30, -16, 0), head=(-30, -20, 0), ra=(.08, .75, .65), rf=(.1, .99, -.1), la=(.5, -.8, -.2), lf=(.1, -.2, .95), foot=(0, 30))), (.72, g0)])
    c['kick'] = clip([(0, g0), (.14, g(hips=(20, -4, 0), rt=(-.2, -.1, .97), rs=(-.05, -.95, -.3), lt=(.05, -1, 0), ls=(0, -1, -.05))), (.25, g(hips=(75, -14, 18), spine=(-10, -6, 0), head=(-55, 0, 0), rt=(-.93, .28, .25), rs=(-.93, .3, .2), lt=(.0, -1, -.05), ls=(0, -1, -.05), la=(.7, -.5, .4), lf=(.0, .3, .95), foot=(0, 35)), 'o'), (.36, g(hips=(95, -14, 20), spine=(-14, -6, 0), head=(-65, 0, 0), rt=(-.95, .25, .1), rs=(-.95, .28, .0), lt=(0, -1, -.05), ls=(0, -1, -.05), foot=(0, 35))), (.52, g(hips=(40, 0, 0), rt=(-.3, -.6, .7), rs=(0, -.9, -.4))), (.72, g0)])
    up = dict(la=(.28, .92, -.12), lf=(-.3, .85, -.45), ra=(-.28, .92, -.12), rf=(.3, .85, -.45))
    c['heavy'] = clip([(0, g0), (.28, g(hips=(0, -12, 0), pos=(0, .04, 0), spine=(0, -22, 0), head=(0, 10, 0), **up)), (.42, g(hips=(0, 30, 0), pos=(0, -.12, 0), spine=(0, 42, 0), head=(0, -30, 0), la=(.18, -.35, .92), lf=(-.25, -.75, .6), ra=(-.18, -.35, .92), rf=(.25, -.75, .6), lt=(.2, -.6, .75), ls=(.02, -.9, -.45), rt=(-.2, -.8, -.1), rs=(0, -.6, -.8)), 'i'), (.62, g(hips=(0, 34, 0), pos=(0, -.14, 0), spine=(0, 44, 0), head=(0, -32, 0), la=(.18, -.45, .88), lf=(-.25, -.8, .5), ra=(-.18, -.45, .88), rf=(.25, -.8, .5), lt=(.2, -.6, .75), ls=(.02, -.9, -.45), rt=(-.2, -.8, -.1), rs=(0, -.6, -.8))), (.95, g0)])
    cr = dict(hips=(0, 38, 0), spine=(0, 40, 0), head=(0, -45, 0), la=(.35, -.85, .38), lf=(.05, -.98, .18), lt=(.35, -.25, .9), ls=(.05, -.8, -.6), rt=(-.3, -.75, -.2), rs=(0, -.35, -.93), curl=(1, 1))
    c['slam'] = clip([(0, g0), (.34, g(hips=(0, -14, 0), pos=(0, .1, 0), spine=(0, -26, 0), **up)), (.48, pose(**cr), 'i'), (.8, pose(**cr)), (1.15, g0)])
    c['stomp'] = clip([(0, g0), (.24, g(hips=(0, -6, 0), rt=(-.25, .1, .95), rs=(-.05, -.98, -.1), lt=(.05, -1, 0), ls=(0, -1, -.05), la=(.9, .1, .1), lf=(.7, .6, .3), ra=(-.9, .1, .1), rf=(-.7, .6, .3))), (.36, g(hips=(0, 14, 0), pos=(0, -.1, 0), spine=(0, 16, 0), rt=(-.25, -.75, .62), rs=(-.02, -.95, -.3), lt=(.25, -.85, -.1), ls=(0, -.75, -.65), la=(.8, -.5, -.2), lf=(.5, -.7, .4), ra=(-.8, -.5, -.2), rf=(-.5, -.7, .4)), 'i'), (.6, g(hips=(0, 14, 0), pos=(0, -.1, 0), spine=(0, 16, 0), rt=(-.25, -.75, .62), rs=(-.02, -.95, -.3), lt=(.25, -.85, -.1), ls=(0, -.75, -.65), la=(.8, -.5, -.2), lf=(.5, -.7, .4), ra=(-.8, -.5, -.2), rf=(-.5, -.7, .4))), (.9, g0)])
    push = dict(hips=(0, 10, 0), spine=(0, 8, 0), head=(0, -8, 0), la=(.18, -.02, .98), lf=(-.08, .04, .99), ra=(-.18, -.02, .98), rf=(.08, .04, .99), curl=(.1, .1))
    c['cast2'] = clip([(0, g0), (.2, g(hips=(0, -6, 0), spine=(0, -12, 0), head=(0, 5, 0), la=(.75, -.45, -.45), lf=(.1, .1, .98), ra=(-.75, -.45, -.45), rf=(-.1, .1, .98), curl=(.3, .3))), (.31, g(**push), 'o'), (.55, g(**push)), (.85, g0)])
    c['beam_loop'] = clip([(0, g(**push)), (.12, g(**{**push, 'spine': (1, 6, .5)})), (.24, g(**push))])
    c['bolt_r'] = clip([(0, g0), (.1, g(hips=(-35, 4, 0), spine=(-20, 0, 0), ra=(-.7, -.4, -.5), rf=(-.1, .3, .9))), (.18, g(hips=(18, 8, 0), spine=(22, 6, 0), head=(-20, 0, 0), ra=(.12, .02, .99), rf=(.05, .03, 1), curl=(1, .1)), 'o'), (.3, g(hips=(18, 8, 0), spine=(22, 6, 0), head=(-20, 0, 0), ra=(.12, .05, .99), rf=(.05, .08, 1), curl=(1, .1))), (.5, g0)])
    c['bolt_l'] = clip([(0, g0), (.1, g(hips=(20, 4, 0), spine=(18, 0, 0), la=(.7, -.4, -.5), lf=(.1, .3, .9))), (.18, g(hips=(-40, 8, 0), spine=(-22, 6, 0), head=(45, 0, 0), la=(-.1, .02, .99), lf=(-.05, .03, 1), curl=(.1, 1)), 'o'), (.3, g(hips=(-40, 8, 0), spine=(-22, 6, 0), head=(45, 0, 0), la=(-.1, .05, .99), lf=(-.05, .08, 1), curl=(.1, 1))), (.5, g0)])
    c['cast_up'] = clip([(0, g0), (.28, g(hips=(0, -10, 0), spine=(0, -16, 0), head=(0, -22, 0), ra=(-.12, .98, .05), rf=(-.02, 1, .08), la=(.7, -.65, .1), lf=(.4, -.5, .75), curl=(.4, 0))), (.5, g(hips=(0, -10, 0), spine=(0, -18, 0), head=(0, -24, 0), ra=(-.12, .98, -.05), rf=(-.02, 1, .0), la=(.7, -.65, .1), lf=(.4, -.5, .75), curl=(.4, 0))), (.62, g(hips=(0, 16, 0), spine=(0, 22, 0), head=(0, -14, 0), ra=(-.1, -.1, .98), rf=(.02, -.25, .95), la=(.6, -.7, -.4), lf=(.4, -.8, .2), curl=(.4, .1)), 'i'), (.8, g(hips=(0, 16, 0), spine=(0, 22, 0), head=(0, -14, 0), ra=(-.1, -.2, .97), rf=(.02, -.3, .95), la=(.6, -.7, -.4), lf=(.4, -.8, .2), curl=(.4, .1))), (1.1, g0)])
    ball = dict(hips=(0, 30, 0), pos=(0, .1, 0), spine=(0, 42, 0), head=(0, 25, 0), la=(.35, -.6, .7), lf=(-.75, .45, .5), lt=(.15, -.2, .97), ls=(0, -.7, -.7), rt=(-.15, -.45, .88), rs=(0, -.7, -.7), curl=(1, 1)); star = dict(hips=(0, -14, 0), pos=(0, .1, 0), spine=(0, -26, 0), head=(0, -22, 0), la=(.88, .4, -.2), lf=(.9, .4, .1), lt=(.25, -.95, -.15), ls=(.1, -.8, -.6), rt=(-.15, -.98, .1), rs=(-.02, -.95, -.3), curl=(.0, .0), foot=(45, 45))
    c['ult'] = clip([(0, g0), (.35, pose(**ball)), (1.0, pose(**{**ball, 'spine': (0, 50, 0)})), (1.14, pose(**star), 'o'), (1.7, pose(**{**star, 'spine': (0, -32, 0)})), (2.1, g0)])
    c['block'] = clip([(0, g(hips=(0, 10, 0), pos=(0, -.05, 0), spine=(0, 16, 0), head=(0, 0, 0), la=(.32, -.35, .88), lf=(-.62, .76, .15), ra=(-.32, -.3, .9), rf=(.62, .76, .05))), (.7, g(hips=(0, 10, 0), pos=(0, -.06, 0), spine=(0, 18, 0), head=(0, 0, 0), la=(.32, -.35, .88), lf=(-.62, .76, .15), ra=(-.32, -.3, .9), rf=(.62, .76, .05))), (1.4, g(hips=(0, 10, 0), pos=(0, -.05, 0), spine=(0, 16, 0), head=(0, 0, 0), la=(.32, -.35, .88), lf=(-.62, .76, .15), ra=(-.32, -.3, .9), rf=(.62, .76, .05)))])
    dash = dict(hips=(0, 48, 0), spine=(0, 8, 0), head=(0, -42, 0), la=(.35, -.55, -.75), lf=(.25, -.6, -.75), lt=(.1, -.6, .8), ls=(0, -.7, -.7), rt=(-.1, -.92, -.35), rs=(0, -.75, -.65), curl=(.6, .6)); c['dash'] = clip([(0, pose(**dash)), (.4, pose(**{**dash, 'hips': (0, 42, 0)}))])
    th = dict(la=(.35, .9, -.1), lf=(-.2, .97, -.1), ra=(-.35, .9, -.1), rf=(.2, .97, -.1), curl=(.3, .3)); c['throw'] = clip([(0, g0), (.25, g(hips=(0, 45, 0), pos=(0, -.18, 0), spine=(0, 35, 0), la=(.3, -.8, .5), lf=(.0, -.85, .5), ra=(-.3, -.8, .5), rf=(.0, -.85, .5), lt=(.25, -.4, .85), ls=(0, -.85, -.5), rt=(-.25, -.4, .85), rs=(0, -.85, -.5))), (.62, g(hips=(0, -8, 0), spine=(0, -20, 0), **th)), (.76, g(hips=(0, 22, 0), spine=(0, 34, 0), head=(0, -25, 0), la=(.2, .05, .98), lf=(.0, -.2, .98), ra=(-.2, .05, .98), rf=(0, -.2, .98), curl=(.1, .1)), 'i'), (.95, g(hips=(0, 24, 0), spine=(0, 36, 0), head=(0, -25, 0), la=(.2, -.2, .95), lf=(.0, -.4, .9), ra=(-.2, -.2, .95), rf=(0, -.4, .9), curl=(.1, .1))), (1.25, g0)])
    hv = lambda y, s: pose(hips=(0, 6 + s, 0), pos=(0, y, 0), spine=(0, -4, 0), head=(0, 4, 0), la=(.62, -.75, -.05), lf=(.35, -.78, .5), lt=(.10, -.80, .58), ls=(.02, -.72, -.70), rt=(-.06, -.99, .08), rs=(-.02, -.93, -.35), foot=(42, 48), curl=(.45, .45)); c['fly_idle'] = clip([(0, hv(.02, 0)), (1.0, hv(-.02, 2)), (2.0, hv(.02, 0))])
    ff = lambda s: pose(hips=(0, 74, s), spine=(0, -8, -s), head=(0, -58, 0), la=(.30, -.92, -.22), lf=(.18, -.96, -.18), lt=(.05, -1, -.02), ls=(.0, -.99, -.10), rt=(-.08, -.98, .18), rs=(-.02, -.95, -.30), foot=(60, 60), curl=(.9, .9)); c['fly_fwd'] = clip([(0, ff(2)), (.6, ff(-2)), (1.2, ff(2))])
    fs = lambda s: pose(hips=(0, 52, s), spine=(0, -14, 0), head=(0, -34, 0), la=(.86, -.32, -.40), lf=(.72, -.30, -.62), lt=(.08, -.99, -.08), ls=(0, -.95, -.32), rt=(-.05, -.93, .32), rs=(0, -.75, -.66), foot=(55, 55), curl=(.1, .1)); c['fly_storm'] = clip([(0, fs(4)), (.8, fs(-4)), (1.6, fs(4))])
    kn = dict(hips=(0, -62, 0), pos=(0, .05, 0), spine=(0, 26, 0), head=(0, 25, 0), la=(.75, .25, .6), lf=(.5, .1, .85), lt=(.2, -.6, .78), ls=(.05, -.95, -.2), rt=(-.2, -.8, .5), rs=(-.05, -.9, -.4), curl=(.2, .2)); c['knock'] = clip([(0, g0), (.12, pose(**kn), 'o'), (.45, pose(**{**kn, 'hips': (0, -80, 0)})), (.75, pose(**cr)), (1.15, g0)])
    land = dict(hips=(12, 46, 0), spine=(-14, 24, 0), head=(0, -52, 0), la=(.35, -.90, .25), lf=(-.12, -.98, .1), ra=(-.62, .25, -.72), rf=(-.7, .55, -.45), lt=(.35, -.12, .93), ls=(.02, -.92, -.38), rt=(-.32, -.72, -.28), rs=(-.05, -.18, -.98), curl=(1, .6)); st = dict(hips=(-12, 0, 0), spine=(0, -5, 0), head=(12, -4, 0), la=(.38, -.92, -.02), lf=(.12, -.95, .28), lt=(.16, -.98, .1), ls=(.05, -.99, -.06), rt=(-.16, -.98, -.06), rs=(-.05, -.99, -.1), curl=(.8, .8))
    c['entrada'] = clip([(0, pose(hips=(0, 10, 0), pos=(0, .1, 0), la=(.6, .6, -.2), lf=(.3, .9, .1), lt=(.15, -.8, .55), ls=(0, -.8, -.6), rt=(-.1, -.95, -.1), rs=(0, -.7, -.7), foot=(30, 30))), (.14, pose(**land), 'i'), (.95, pose(**{**land, 'head': (0, -60, 0)})), (1.6, pose(**st))])
    c['heroic'] = clip([(0, pose(**st)), (1.5, pose(**{**st, 'spine': (0, -8, 0), 'pos': (0, .004, 0), 'la': (.42, -.9, -.02)})), (3.0, pose(**st))])
    vic = dict(hips=(-15, -2, 0), spine=(-6, -12, 0), head=(10, -14, 0), ra=(-.22, .96, .1), rf=(.06, .99, .05), la=(.55, -.8, -.1), lf=(-.62, -.5, .55), lt=(.2, -.97, .12), ls=(.04, -.99, -.08), rt=(-.2, -.97, -.05), rs=(-.05, -.98, -.12), curl=(.7, 1)); c['victory'] = clip([(0, pose(**st)), (.3, pose(**{**st, 'pos': (0, -.06, 0), 'spine': (0, 16, 0), 'lt': (.2, -.85, .45), 'ls': (0, -.88, -.45)})), (.62, pose(**vic), 'o'), (1.6, pose(**{**vic, 'spine': (-6, -15, 0)})), (2.6, pose(**vic))])
    c['charge'] = clip([(0, g(hips=(-55, 22, 0), pos=(0, -.1, 0), spine=(-10, 14, 0), head=(62, -10, 0), la=(.55, -.4, .72), lf=(-.7, .3, .6))), (.5, g(hips=(-55, 24, 0), pos=(0, -.12, 0), spine=(-10, 16, 0), head=(62, -10, 0), la=(.55, -.4, .72), lf=(-.7, .3, .6)))])
    return c

def main():
    glb = GLB(); order = []
    nodes = [glb.node(n) for n in N]; g_ = U['g']; res = {}
    for a in g_['animations']:
        if a['name'] not in PICK: continue
        smp = a['samplers']; dur = max(g_['accessors'][s['input']]['max'][0] for s in smp); n = int(round(dur * FPS)) + 1; t = np.linspace(0, dur, n); Q = np.repeat(np.array([l.as_quat() for l in U['L']])[None], n, 0); H = np.repeat(G0[0].inv().apply(T0[1])[None], n, 0)
        for ch in a['channels']:
            k = U['node_index'].get(ch['target']['node']);
            if k is None: continue
            s = smp[ch['sampler']]; x = acc(g_, U['buf'], s['input'])[:, 0]; y = acc(g_, U['buf'], s['output'])
            if ch['target']['path'] == 'rotation':
                y = y.astype(float).copy()
                for j in range(1, len(y)):
                    if y[j] @ y[j - 1] < 0: y[j] *= -1
                q = np.stack([np.interp(t, x, y[:, c]) for c in range(4)], 1); Q[:, k] = q / np.linalg.norm(q, axis=1, keepdims=True)
            elif ch['target']['path'] == 'translation' and N[k] == 'hips': H = np.stack([np.interp(t, x, y[:, c]) for c in range(3)], 1)
        res[a['name']] = (t, Q, H)
    res |= clips()
    for name, (t, Q, H) in res.items():
        inp = glb.acc(t.astype(np.float32), 'SCALAR', mm=True); A = dict(name=name, samplers=[], channels=[]); one = glb.acc(t[[0]].astype(np.float32), 'SCALAR', mm=True)
        for k in range(len(N)):
            q = Q[:, k].copy()
            for j in range(1, len(q)):
                if q[j] @ q[j - 1] < 0: q[j] *= -1
            still = np.abs(q - q[0]).max() < 2e-3; A['samplers'].append(dict(input=one if still else inp, output=glb.acc(np.round((q[:1] if still else q) * 32767).astype(np.int16), 'VEC4', True), interpolation='LINEAR')); A['channels'].append(dict(sampler=len(A['samplers']) - 1, target=dict(node=nodes[k], path='rotation')))
        A['samplers'].append(dict(input=inp, output=glb.acc(H.astype(np.float32), 'VEC3'), interpolation='LINEAR')); A['channels'].append(dict(sampler=len(A['samplers']) - 1, target=dict(node=nodes[1], path='translation'))); glb.j['animations'].append(A)
    os.makedirs(OUT, exist_ok=True); glb.save(f'{OUT}/animations.glb'); print(len(res), 'clips')
main()
