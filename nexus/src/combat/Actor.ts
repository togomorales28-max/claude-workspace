import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Battle } from './Battle';
import type { CharacterModel } from '../characters/CharacterModel';
import type { Element, Hit } from './types';
export abstract class Actor {
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; hp = 100; maxHp = 100; alive = true; grounded = true; body: RAPIER.RigidBody; col: RAPIER.Collider; status = { wet: 0, burn: 0, shock: 0, slow: 0, stun: 0, blind: 0 }; resist: Partial<Record<Element, number>> = {}; private burnTick = 0;
  constructor(public b: Battle, public model: CharacterModel, pos: THREE.Vector3, public radius: number, public height: number) { this.pos.copy(pos); const c = b.phys.character(pos, radius, height); this.body = c.body; this.col = c.col; b.scene.add(model.root); }
  get center() { return new THREE.Vector3(this.pos.x, this.pos.y + this.height * .55, this.pos.z); }
  get forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  face(p: THREE.Vector3, k = 1) { const t = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); let d = t - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, k); }
  teleport(p: THREE.Vector3) { this.pos.copy(p); this.vel.set(0, 0, 0); const t = { x: p.x, y: p.y + this.height / 2, z: p.z }; this.body.setTranslation(t, true); this.body.setNextKinematicTranslation(t); }
  /** desplaza la cápsula resolviendo colisiones con escenario y vehículos */
  move(dt: number, snap = true) {
    const k = this.b.phys.kcc, t = this.body.translation(); if (snap && this.vel.y <= .1) k.enableSnapToGround(.35); else k.disableSnapToGround();
    k.computeColliderMovement(this.col, { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt }, undefined, (2 << 16) | 5); const m = k.computedMovement(); this.grounded = k.computedGrounded(); const n = { x: t.x + m.x, y: Math.max(this.height / 2, t.y + m.y), z: t.z + m.z }; if (n.y <= this.height / 2 + .02) this.grounded = true;
    this.body.setNextKinematicTranslation(n); this.pos.set(n.x, n.y - this.height / 2, n.z); const want = Math.hypot(this.vel.x, this.vel.z) * dt, got = Math.hypot(m.x, m.z); return want > .02 && got < want * .3;
  }
  tickStatus(dt: number) {
    const s = this.status; for (const k of Object.keys(s) as (keyof typeof s)[]) s[k] = Math.max(0, s[k] - dt);
    if (s.burn > 0 && this.alive && (this.burnTick -= dt) <= 0) { this.burnTick = .5; this.takeHit({ dmg: 5, from: this.pos, element: 'solar', silent: true }); this.b.fx.burst(this.center, { n: 6, color: 0xff7a1a, color2: 0xffc060, speed: 1, up: 2.4, size: .55, life: .5 }); }
    if (s.wet > 0 && Math.random() < dt * 9) this.b.fx.burst(this.center, { n: 1, color: 0x7fc8ff, speed: .7, size: .12, life: .5, grav: 9, alpha: .7 });
  }
  sync() { this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw; }
  abstract takeHit(h: Hit): boolean;
  dispose() { this.model.dispose(); this.b.phys.world.removeRigidBody(this.body); }
}
