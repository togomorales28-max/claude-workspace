import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { Assets } from '../core/Assets';
export interface PlayOpts { fade?: number; speed?: number; loop?: boolean; from?: number; hold?: boolean; restart?: boolean }
/** Modelo modular: cualquier personaje del canal de recursos comparte esqueleto y biblioteca de clips. */
export class CharacterModel {
  root = new THREE.Group(); inner: THREE.Object3D; mixer: THREE.AnimationMixer; cur?: THREE.AnimationAction; curName = ''; bones: Record<string, THREE.Object3D> = {}; private cache = new Map<string, THREE.AnimationAction>(); private spins: { o: THREE.Object3D; i: number }[] = []; private halo?: THREE.Object3D; private haloY = 0; mats: THREE.MeshStandardMaterial[] = []; private base: { e: THREE.Color; i: number; c: THREE.Color }[] = []; flash = 0; flashColor = new THREE.Color(1, 1, 1); private ratio = 1; private hipRest = new THREE.Vector3(); private spinHolder = new THREE.Group(); private time = Math.random() * 10; ownMats: boolean;
  constructor(private assets: Assets, id: string, public scale = 1, ownMats = true) {
    this.inner = SkeletonUtils.clone(assets.models[id]); this.root.add(this.inner); this.root.scale.setScalar(scale); this.ownMats = ownMats; const map = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    this.inner.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { const s = m.material as THREE.MeshStandardMaterial; if (ownMats) { let c = map.get(s); if (!c) { c = s.clone(); rimLight(c, id); map.set(s, c); this.mats.push(c); this.base.push({ e: c.emissive.clone(), i: c.emissiveIntensity, c: c.color.clone() }); } m.material = c; } m.castShadow = true; } if (o.name && !(o.name in this.bones)) this.bones[o.name] = o; if (o.name.startsWith('spin_') && !(o as any).isSkinnedMesh && !o.parent?.name.startsWith('spin_')) this.spins.push({ o, i: this.spins.length }); if (o.name === 'float_halo') { this.halo = o; this.haloY = o.position.y; } });
    // los anillos de Tempest flotan con orientación propia, desligados de la cadera
    for (const s of this.spins) { this.spinHolder.add(s.o); s.o.position.set(0, 0, 0); s.o.quaternion.identity(); } if (this.spins.length) this.root.add(this.spinHolder);
    this.hipRest.copy(this.bones.hips.position); this.ratio = this.hipRest.length() / .918; this.mixer = new THREE.AnimationMixer(this.inner);
  }
  private action(name: string) {
    let a = this.cache.get(name); if (a) return a; const src = this.assets.clips.get(name); if (!src) throw new Error('Clip inexistente: ' + name);
    const key = `${name}|${this.ratio.toFixed(3)}`; let c = this.assets.clips.get(key); if (!c) { c = src.clone(); c.name = key; for (const t of c.tracks) if (t.name.endsWith('.position')) { t.values = t.values.map(v => v * this.ratio) as any; } this.assets.clips.set(key, c); } a = this.mixer.clipAction(c); this.cache.set(name, a); return a;
  }
  duration(name: string) { return this.assets.clips.get(name)!.duration; }
  play(name: string, o: PlayOpts = {}) {
    if (this.curName === name && this.cur && !o.restart) { this.cur.timeScale = o.speed ?? 1; return this.cur; }
    const a = this.action(name), f = o.fade ?? .14; const prev = this.cur; a.reset(); a.enabled = true; a.setLoop(o.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = o.speed ?? 1; a.time = o.from ?? 0; a.setEffectiveWeight(1); a.play(); if (prev && prev !== a) prev.crossFadeTo(a, f, false); else if (!prev) a.fadeIn(.01); this.cur = a; this.curName = name; return a;
  }
  point(bone: string, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out); }
  hands(out = new THREE.Vector3()) { const b = new THREE.Vector3(); this.point('hand_L', out); return out.add(this.point('hand_R', b)).multiplyScalar(.5); }
  hit(c = 0xffffff) { this.flash = 1; this.flashColor.set(c); }
  tint(e: number | null, k = 1) { this.mats.forEach((m, i) => { m.emissive.copy(this.base[i].e); if (e !== null && this.base[i].i > 0 && m.emissive.getHex() !== 0) m.emissive.lerp(new THREE.Color(e), k); }); }
  power = 1; dissolve = 0;
  update(dt: number) {
    this.time += dt; this.mixer.update(dt); if (this.flash > 0 || this.power !== 1 || this.dirty) { this.flash = Math.max(0, this.flash - dt * 7); this.dirty = this.flash > 0 || this.power !== 1; this.mats.forEach((m, i) => { const b = this.base[i]; m.color.copy(b.c).lerp(this.flashColor, this.flash * .7); m.emissiveIntensity = b.i * this.power * (1 + this.flash * 1.2); }); }
    if (this.spins.length) { this.bones.hips.getWorldPosition(this.spinHolder.position); this.root.worldToLocal(this.spinHolder.position); this.spinHolder.position.y += .06; for (const s of this.spins) { const w = this.time * (s.i ? -1.5 : 1.15) * this.power; s.o.rotation.set((s.i ? -.34 : .30) + Math.sin(this.time * .9 + s.i) * .07, 0, s.i ? .30 : -.24, 'XYZ'); s.o.rotateY(w); } }
    if (this.halo) { this.halo.position.y = this.haloY + Math.sin(this.time * 1.7) * .012; }
  }
  private dirty = false;
  dispose() { this.mixer.stopAllAction(); this.root.removeFromParent(); if (this.ownMats) this.mats.forEach(m => m.dispose()); this.inner.traverse(o => { const s = (o as THREE.SkinnedMesh).skeleton; s?.dispose?.(); }); }
}

/** contorno de cómic: borde luminoso según la inclinación de la superficie */
const RIM: Record<string, [number, number]> = { helion: [0xffc27a, .55], tempest: [0x6fc4ff, .95], coloso: [0xff9a5a, .8], custodio: [0x9a7aff, .35] };
function rimLight(m: THREE.MeshStandardMaterial, id: string) { const [c, k] = RIM[id] ?? [0x7ad8ff, .5], u = { value: new THREE.Color(c).multiplyScalar(k) }; m.onBeforeCompile = s => { s.uniforms.uRim = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float rf=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);totalEmissiveRadiance+=uRim*pow(rf,3.)*(.45+.55*clamp(normal.y+.3,0.,1.));}'); }; m.customProgramCacheKey = () => 'rim'; }
