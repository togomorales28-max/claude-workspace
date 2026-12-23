import * as THREE from 'three';
import type { Physics } from '../core/Physics';
import { save } from '../core/Save';
/** Cámara en tercera persona con colisión, sacudida por trauma y control cinematográfico. */
export class CameraRig {
  cam = new THREE.PerspectiveCamera(62, 1, .1, 1600); yaw = Math.PI; pitch = .16; dist = 5.2; private d = 5.2; private focus = new THREE.Vector3(); private trauma = 0; private fov = 62; cine: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number } | null = null; private t = 0; kick = 0; idle = 0;
  constructor(private phys: Physics) { }
  get pos() { return this.cam.position; }
  flat() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  dir() { const c = Math.cos(this.pitch); return new THREE.Vector3(-Math.sin(this.yaw) * c, -Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  addShake(k: number) { this.trauma = Math.min(1, this.trauma + k * save.settings.shake); }
  snap(p: THREE.Vector3) { this.focus.copy(p); this.d = this.dist; }
  update(real: number, target: THREE.Vector3, h: number, look: { x: number; y: number }, speed: number, lock: THREE.Vector3 | null, big = 1) {
    this.t += real; this.trauma = Math.max(0, this.trauma - real * 1.5); const s = this.trauma ** 2, n = (a: number) => Math.sin(this.t * a) * .6 + Math.sin(this.t * a * 2.3 + 1.7) * .4;
    if (this.cine) { const c = this.cine; this.cam.position.copy(c.pos); this.cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); this.cam.lookAt(c.look); this.cam.up.set(0, 1, 0); this.cam.rotateX(n(31) * s * .03); this.cam.rotateY(n(37) * s * .03); if (this.cam.fov !== c.fov) { this.cam.fov = c.fov; this.cam.updateProjectionMatrix(); } this.focus.copy(target); return; }
    const inv = save.settings.invertY ? -1 : 1; this.yaw -= look.x; this.pitch = Math.max(-1.1, Math.min(1.25, this.pitch + look.y * inv)); if (Math.abs(look.x) + Math.abs(look.y) > .0005) this.idle = 0; else this.idle += real;
    if (lock) { const dx = lock.x - target.x, dz = lock.z - target.z, dist = Math.hypot(dx, dz); if (dist > 1.6 && this.idle > .25) { const ty = Math.atan2(-dx, -dz); let e = ty - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); this.yaw += e * Math.min(1, real * 2.6); const tp = Math.max(-.55, Math.min(.6, .16 - Math.atan2(lock.y - target.y - 1, dist) * .75)); this.pitch += (tp - this.pitch) * Math.min(1, real * 2); } }
    const f = new THREE.Vector3(target.x, target.y + h * .86, target.z); this.focus.x += (f.x - this.focus.x) * Math.min(1, real * 22); this.focus.z += (f.z - this.focus.z) * Math.min(1, real * 22); this.focus.y += (f.y - this.focus.y) * Math.min(1, real * 14); const dir = this.dir(), right = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), pivot = this.focus.clone().addScaledVector(right, .55 * big); const want = (this.dist + Math.min(4.5, speed * .085)) * big; const hit = this.phys.cast(pivot, dir.clone().negate(), want + .3); const lim = Math.max(.9, Math.min(want, hit - .3)); this.d += (lim - this.d) * (lim < this.d ? 1 : Math.min(1, real * 5));
    this.cam.position.copy(pivot).addScaledVector(dir, -this.d); if (this.cam.position.y < .35) this.cam.position.y = .35; this.cam.lookAt(pivot.addScaledVector(dir, 6)); this.kick = Math.max(0, this.kick - real * 3); const tf = 62 + Math.min(20, speed * .42) + this.kick * 9; this.fov += (tf - this.fov) * Math.min(1, real * 6); this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.cam.rotateZ(n(29) * s * .06); this.cam.rotateX(n(33) * s * .05); this.cam.rotateY(n(41) * s * .05); this.cam.updateMatrixWorld();
  }
}
