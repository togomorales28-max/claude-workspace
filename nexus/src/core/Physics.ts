import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
export const G = { STATIC: 1, CHAR: 2, DYN: 4, DEBRIS: 8 };
export const groups = (m: number, f: number) => (m << 16) | f;
export class Physics {
  world!: RAPIER.World; kcc!: RAPIER.KinematicCharacterController; R = RAPIER; gravity = -24; private ray!: RAPIER.Ray;
  async init() {
    await RAPIER.init(); this.world = new RAPIER.World({ x: 0, y: this.gravity, z: 0 });
    this.kcc = this.world.createCharacterController(.04); this.kcc.enableAutostep(.45, .2, false); this.kcc.enableSnapToGround(.35); this.kcc.setMaxSlopeClimbAngle(.9); this.kcc.setApplyImpulsesToDynamicBodies(true); this.kcc.setCharacterMass(120);
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  }
  setGravity(g: number) { this.world.gravity = { x: 0, y: g, z: 0 }; }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, rot = 0) {
    const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(groups(G.STATIC, 0xffff)).setFriction(.9); if (rot) d.setRotation({ x: 0, y: Math.sin(rot / 2), z: 0, w: Math.cos(rot / 2) }); return this.world.createCollider(d);
  }
  cylinder(x: number, y: number, z: number, hh: number, r: number) { return this.world.createCollider(RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z).setCollisionGroups(groups(G.STATIC, 0xffff))); }
  character(pos: THREE.Vector3, r: number, h: number) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y + h / 2, pos.z));
    const col = this.world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(.05, h / 2 - r), r).setCollisionGroups(groups(G.CHAR, G.STATIC | G.DYN | G.DEBRIS)), body); return { body, col };
  }
  dynamic(pos: THREE.Vector3, h: THREE.Vector3, density: number, debris = false, q?: THREE.Quaternion) {
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(q ?? { x: 0, y: 0, z: 0, w: 1 }).setAngularDamping(.6).setLinearDamping(.08));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setDensity(density).setFriction(.7).setRestitution(.15).setCollisionGroups(debris ? groups(G.DEBRIS, G.STATIC) : groups(G.DYN, 0xffff)), b); return b;
  }
  /** distancia al primer sólido estático (o Infinity) */
  cast(o: THREE.Vector3, d: THREE.Vector3, max: number, mask = G.STATIC, normal?: THREE.Vector3) {
    this.ray.origin = o; this.ray.dir = d; const h = this.world.castRayAndGetNormal(this.ray, max, true, undefined, groups(0xffff, mask)); if (!h) return Infinity; normal?.copy(h.normal as any); return h.timeOfImpact;
  }
  clear(a: THREE.Vector3, b: THREE.Vector3) { const d = b.clone().sub(a), l = d.length(); return l < .01 || this.cast(a, d.divideScalar(l), l) === Infinity; }
  ground(x: number, y: number, z: number) { const t = this.cast(new THREE.Vector3(x, y + 1.2, z), new THREE.Vector3(0, -1, 0), 400); return t === Infinity ? 0 : y + 1.2 - t; }
  step(dt: number) { this.world.timestep = Math.max(1 / 240, Math.min(dt, 1 / 24)); this.world.step(); }
}
