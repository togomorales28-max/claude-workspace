// Low-poly articulated football player with procedural animation (run cycle, stances, throw,
// catch, block, tackle fall, dive, juke, spin, slide, kick, celebration).
import * as THREE from 'three';
import type { Uniform } from '../data/teams';
import type { PlayerView } from '../sim/types';

export interface UniformMaterials {
  jersey: THREE.MeshLambertMaterial;
  pants: THREE.MeshLambertMaterial;
  helmet: THREE.MeshLambertMaterial;
  trim: THREE.MeshLambertMaterial;
  mask: THREE.MeshLambertMaterial;
  shoe: THREE.MeshLambertMaterial;
  skins: THREE.MeshLambertMaterial[];
  uniform: Uniform;
}

export function makeUniformMaterials(u: Uniform): UniformMaterials {
  return {
    jersey: new THREE.MeshLambertMaterial({ color: u.jersey }),
    pants: new THREE.MeshLambertMaterial({ color: u.pants }),
    helmet: new THREE.MeshLambertMaterial({ color: u.helmet, emissive: new THREE.Color(u.helmet).multiplyScalar(0.12) }),
    trim: new THREE.MeshLambertMaterial({ color: u.trim }),
    mask: new THREE.MeshLambertMaterial({ color: 0xd8dbe0 }),
    shoe: new THREE.MeshLambertMaterial({ color: 0x15171b }),
    skins: ['#8d5a3b', '#c58c64', '#6b4128', '#e0b48f', '#a86f4a'].map((c) => new THREE.MeshLambertMaterial({ color: c })),
    uniform: u,
  };
}

// Shared geometries (created once)
const G = {
  torso: new THREE.BoxGeometry(0.56, 0.58, 0.34),
  pads: new THREE.BoxGeometry(0.78, 0.16, 0.42),
  helmet: new THREE.SphereGeometry(0.175, 12, 10),
  mask: new THREE.BoxGeometry(0.2, 0.12, 0.05),
  stripe: new THREE.BoxGeometry(0.05, 0.03, 0.34),
  upperArm: new THREE.BoxGeometry(0.14, 0.32, 0.14),
  foreArm: new THREE.BoxGeometry(0.12, 0.3, 0.12),
  hand: new THREE.BoxGeometry(0.11, 0.1, 0.09),
  thigh: new THREE.BoxGeometry(0.2, 0.47, 0.21),
  shin: new THREE.BoxGeometry(0.16, 0.45, 0.17),
  shoe: new THREE.BoxGeometry(0.15, 0.09, 0.3),
  number: new THREE.PlaneGeometry(0.36, 0.3),
};
for (const k of ['upperArm', 'foreArm', 'thigh', 'shin'] as const) G[k].translate(0, -(G[k].parameters.height / 2), 0);
G.hand.translate(0, -0.05, 0);
G.shoe.translate(0, -0.045, 0.06);

const numberCache = new Map<string, THREE.MeshBasicMaterial>();
function numberMaterial(num: number, u: Uniform) {
  const key = `${num}:${u.numbers}:${u.trim}`;
  let m = numberCache.get(key);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.font = '800 92px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.strokeStyle = u.trim; ctx.strokeText(String(num), 64, 52);
  ctx.fillStyle = u.numbers; ctx.fillText(String(num), 64, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  numberCache.set(key, m);
  return m;
}

interface Limb { root: THREE.Group; mid: THREE.Group }

export class PlayerModel {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private armL: Limb; private armR: Limb; private legL: Limb; private legR: Limb;
  private phase = Math.random() * 6;
  private spinExtra = 0;
  private fall = 0;
  private bulk: number;
  readonly id: string;

  constructor(view: PlayerView, mats: UniformMaterials, castShadow: boolean) {
    this.id = view.id;
    const big = view.pos === 'OL' || view.pos === 'DL';
    this.bulk = big ? 1.18 : view.pos === 'TE' || view.pos === 'LB' ? 1.07 : 1;
    const skin = mats.skins[Math.abs(hash(view.id)) % mats.skins.length];
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = castShadow; return x; };

    // torso
    const torso = mesh(G.torso, mats.jersey); torso.position.y = 0.32;
    const pads = mesh(G.pads, mats.jersey); pads.position.y = 0.6;
    const trimL = mesh(G.stripe, mats.trim); trimL.position.set(0.26, 0.69, 0);
    const trimR = trimL.clone(); trimR.position.x = -0.26;
    const back = new THREE.Mesh(G.number, numberMaterial(view.number, mats.uniform)); back.position.set(0, 0.38, -0.175); back.rotation.y = Math.PI;
    const front = new THREE.Mesh(G.number, numberMaterial(view.number, mats.uniform)); front.position.set(0, 0.4, 0.175); front.scale.setScalar(0.7);
    this.body.add(torso, pads, trimL, trimR, back, front);

    // head
    const helmet = mesh(G.helmet, mats.helmet); helmet.scale.set(1, 1.02, 1.12);
    const mask = mesh(G.mask, mats.mask); mask.position.set(0, -0.05, 0.18);
    const stripe = mesh(G.stripe, mats.trim); stripe.position.set(0, 0.17, -0.01); stripe.scale.set(1, 1, 1.05);
    this.head.add(helmet, mask, stripe);
    this.head.position.y = 0.88;
    this.body.add(this.head);

    // limbs
    const makeArm = (side: number): Limb => {
      const root = new THREE.Group(); root.position.set(side * 0.36, 0.62, 0);
      const up = mesh(G.upperArm, mats.jersey);
      const mid = new THREE.Group(); mid.position.y = -0.32;
      const fore = mesh(G.foreArm, skin);
      const hand = mesh(G.hand, mats.shoe); hand.position.y = -0.3;
      mid.add(fore, hand); root.add(up, mid);
      this.body.add(root);
      return { root, mid };
    };
    const makeLeg = (side: number): Limb => {
      const root = new THREE.Group(); root.position.set(side * 0.13, 1.0, 0);
      const th = mesh(G.thigh, mats.pants);
      const mid = new THREE.Group(); mid.position.y = -0.47;
      const shin = mesh(G.shin, mats.pants);
      const sock = mesh(G.shoe, mats.shoe); sock.position.y = -0.45;
      mid.add(shin, sock); root.add(th, mid);
      this.root.add(root);
      return { root, mid };
    };
    this.armL = makeArm(1); this.armR = makeArm(-1);
    this.legL = makeLeg(1); this.legR = makeLeg(-1);
    this.body.position.y = 1.0;
    this.root.add(this.body);
    this.root.scale.set(this.bulk, 1 + (this.bulk - 1) * 0.3, this.bulk);
  }

  update(v: PlayerView, dt: number) {
    const r = this.root;
    r.position.set(v.x, 0, v.z);
    const sp = v.speed;
    const t = v.animT;
    // reset pose
    let lean = 0, bodyY = 1.0, roll = 0, twist = 0;
    let aL = 0, aR = 0, eL = -0.25, eR = -0.25, aLz = 0.12, aRz = -0.12;
    let lL = 0, lR = 0, kL = 0.05, kR = 0.05;
    let fallTarget = 0;
    let spin = 0;

    switch (v.anim) {
      case 'stance': {
        if (v.stance === 'line') { lean = 1.05; bodyY = 0.68; lL = -1.25; lR = -0.9; kL = 1.75; kR = 1.4; aR = -1.6; eR = 0; aL = -0.6; eL = -0.9; }
        else if (v.stance === 'qb') { lean = 0.22; bodyY = 0.92; lL = -0.35; lR = -0.35; kL = 0.7; kR = 0.7; aL = -0.9; aR = -0.9; eL = -0.9; eR = -0.9; aLz = -0.2; aRz = 0.2; }
        else if (v.stance === 'def') { lean = 0.45; bodyY = 0.86; lL = -0.55; lR = -0.45; kL = 1.0; kR = 0.9; aL = -0.6; aR = -0.6; eL = -0.8; eR = -0.8; }
        else { lean = 0.5; bodyY = 0.88; lL = -0.5; lR = 0.2; kL = 0.9; kR = 0.5; aL = -0.3; aR = 0.3; eL = -0.6; eR = -0.6; }
        break;
      }
      case 'run': case 'catch': case 'juke': case 'spin': case 'idle': case 'stiff': case 'truck': case 'hurdle': {
        const amp = Math.min(1, sp / 7.5);
        this.phase += dt * (3.2 + sp * 1.15);
        const s = Math.sin(this.phase), c = Math.cos(this.phase);
        lean = 0.08 + amp * 0.32;
        bodyY = 1.0 - amp * 0.05 + Math.abs(s) * 0.07 * amp;
        lL = s * 1.0 * amp; lR = -s * 1.0 * amp;
        kL = 0.15 + Math.max(0, -c) * 1.5 * amp; kR = 0.15 + Math.max(0, c) * 1.5 * amp;
        aL = -s * 0.9 * amp; aR = s * 0.9 * amp; eL = -0.5 - amp * 0.9; eR = -0.5 - amp * 0.9;
        if (sp < 0.4) { lean = 0.06; bodyY = 1 + Math.sin(t * 2) * 0.01; aL = aR = 0; eL = eR = -0.25; kL = kR = 0.08; }
        if (v.anim === 'catch') { aL = aR = -2.5; eL = eR = -0.25; aLz = 0.25; aRz = -0.25; }
        if (v.anim === 'juke') roll = Math.sin(Math.min(1, t / 0.3) * Math.PI) * 0.45;
        if (v.anim === 'spin') spin = Math.min(1, t / 0.45) * Math.PI * 2;
        if (v.anim === 'stiff') { aL = -1.55; eL = 0; aLz = 0.05; lean += 0.12; }
        if (v.anim === 'truck') { lean = 0.75; aL = -0.6; eL = -1.6; bodyY -= 0.08; }
        if (v.anim === 'hurdle') { const j = Math.sin(Math.min(1, t / 0.55) * Math.PI); bodyY += j * 0.75; lL = -1.3 * j; lR = 0.6 * j; kL = 0.4; kR = 1.6 * j; lean = 0.35; }
        break;
      }
      case 'block': {
        this.phase += dt * 7;
        const s = Math.sin(this.phase);
        lean = 0.5; bodyY = 0.9;
        aL = aR = -1.45; eL = eR = -0.5; aLz = -0.1; aRz = 0.1;
        lL = -0.4 + s * 0.35; lR = -0.4 - s * 0.35; kL = kR = 0.8;
        break;
      }
      case 'throw': {
        const k = Math.min(1, t / 0.32);
        lean = 0.15; twist = k < 0.45 ? -0.55 * (k / 0.45) : -0.55 + 1.1 * ((k - 0.45) / 0.55);
        aR = k < 0.45 ? -2.8 * (k / 0.45) : -2.8 + 2.0 * ((k - 0.45) / 0.55);
        eR = k < 0.45 ? -1.6 : -1.6 + 1.4 * ((k - 0.45) / 0.55);
        aRz = -0.4; aL = -1.1; eL = -0.6;
        lL = -0.4; lR = 0.25; kL = 0.35; kR = 0.2;
        break;
      }
      case 'down': fallTarget = 1; break;
      case 'dive': {
        fallTarget = 0.82;
        aL = aR = -2.9; eL = eR = 0; lL = lR = 0.2; kL = kR = 0.3;
        break;
      }
      case 'slide': {
        fallTarget = -0.75;
        aL = aR = -0.5; lL = -1.3; lR = -1.4; kL = 0.2; kR = 0.6;
        break;
      }
      case 'celebrate': {
        const j = Math.abs(Math.sin(t * 5.5));
        bodyY = 1.0 + j * 0.45;
        aL = aR = -2.9 + Math.sin(t * 11) * 0.2; eL = eR = -0.1; aLz = 0.35; aRz = -0.35;
        lL = lR = -0.3 * j; kL = kR = 0.6 * j;
        spin = t * 1.6;
        break;
      }
      case 'kick': {
        const k = Math.min(1, t / 0.5);
        lR = k < 0.5 ? 0.9 * (k / 0.5) : 0.9 - 2.6 * ((k - 0.5) / 0.5);
        kR = k < 0.5 ? 1.4 : 0.1;
        aL = -1.2; aR = 0.6; lean = 0.1;
        break;
      }
    }
    // ball carrier tuck
    if (v.hasBall && v.anim !== 'throw' && v.anim !== 'celebrate' && v.anim !== 'down') {
      if (v.pos === 'QB' && sp < 4 && v.anim !== 'juke' && v.anim !== 'spin') { aL = aR = -1.0; eL = eR = -1.1; aLz = -0.25; aRz = 0.25; }
      else { aR = -0.35; eR = -1.9; aRz = 0.2; }
      if (v.anim === 'stiff') { aL = -1.55; eL = 0; }
    }

    // falling / lying blend
    this.fall += (fallTarget - this.fall) * Math.min(1, dt * (fallTarget !== 0 ? 9 : 5));
    this.spinExtra = spin;
    const f = this.fall;
    r.rotation.order = 'YXZ';
    r.rotation.y = v.facing + this.spinExtra;
    r.rotation.x = f * (Math.PI / 2) * 0.96;
    r.rotation.z = roll;
    r.position.y = Math.abs(f) * 0.32;

    this.body.position.y = bodyY - Math.abs(f) * 0.15;
    this.body.rotation.x = lean;
    this.body.rotation.y = twist;
    const legDrop = (1.0 - bodyY);
    this.legL.root.position.y = this.legR.root.position.y = 1.0 - legDrop;
    this.legL.root.position.z = this.legR.root.position.z = -Math.sin(lean) * 0.12;
    this.armL.root.rotation.x = aL; this.armR.root.rotation.x = aR;
    this.armL.root.rotation.z = aLz; this.armR.root.rotation.z = aRz;
    this.armL.mid.rotation.x = eL; this.armR.mid.rotation.x = eR;
    this.legL.root.rotation.x = lL; this.legR.root.rotation.x = lR;
    this.legL.mid.rotation.x = kL; this.legR.mid.rotation.x = kR;
    this.head.rotation.x = -lean * 0.6;
  }
}

function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

export class BallModel {
  readonly root = new THREE.Group();
  private inner = new THREE.Group();
  constructor() {
    const leather = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshLambertMaterial({ color: 0x7a3e1d }));
    leather.scale.set(0.1, 0.1, 0.17);
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lace.position.y = 0.098;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 4, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    stripe.position.z = 0.12;
    const stripe2 = stripe.clone(); stripe2.position.z = -0.12;
    this.inner.add(leather, lace, stripe, stripe2);
    this.inner.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
    this.root.add(this.inner);
    this.root.rotation.order = 'YXZ';
  }
  update(x: number, y: number, z: number, yaw: number, pitch: number, spin: number, visible: boolean) {
    this.root.visible = visible;
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    this.root.rotation.x = pitch;
    this.inner.rotation.z = spin;
  }
}
