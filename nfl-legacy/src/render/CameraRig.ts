// Broadcast-style camera system: behind-the-play, sideline broadcast, cinematic replay,
// kick view, celebration close-up and the menu orbit.
import * as THREE from 'three';
import { damp } from '../core/math';

export type CamMode = 'behind' | 'broadcast' | 'replay' | 'kick' | 'orbit' | 'celebrate';

export interface CamTarget {
  x: number; z: number;
  /** Direction the view faces down the field (+1 / -1). */
  dir: 1 | -1;
  ballY?: number;
  airborne?: boolean;
  /** Look-ahead point (e.g. where a pass will land). */
  ahead?: { x: number; z: number } | null;
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  mode: CamMode = 'orbit';
  private pos = new THREE.Vector3(0, 40, -90);
  private look = new THREE.Vector3();
  private t = 0;
  private shake = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.3, 900);
    this.camera.position.copy(this.pos);
  }

  setMode(m: CamMode, snap = false) {
    this.mode = m;
    if (snap) this.t = 0;
    this.snapNext = snap;
  }
  private snapNext = false;

  bump(amount: number) { this.shake = Math.min(1, this.shake + amount); }

  update(dt: number, tg: CamTarget) {
    this.t += dt;
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    let rate = 3.2;
    switch (this.mode) {
      case 'orbit': {
        const a = this.t * 0.06 + 0.6;
        desiredPos.set(Math.cos(a) * 85, 30 + Math.sin(this.t * 0.1) * 4, Math.sin(a) * 60);
        desiredLook.set(0, 2, 0);
        rate = 1.5;
        break;
      }
      case 'behind': {
        const ax = tg.ahead ? (tg.ahead.x + tg.x) / 2 : tg.x;
        const az = tg.ahead ? (tg.ahead.z + tg.z) / 2 : tg.z;
        const back = tg.airborne ? 16 : 12.5;
        const h = tg.airborne ? 11 + Math.min(6, (tg.ballY ?? 0) * 0.25) : 8.2;
        desiredPos.set(ax - tg.dir * back, h, az * 0.75);
        desiredLook.set(ax + tg.dir * 11, 0.5, az * 0.85);
        rate = tg.airborne ? 2.6 : 3.4;
        break;
      }
      case 'broadcast': {
        const ax = tg.ahead ? (tg.ahead.x + tg.x) / 2 : tg.x;
        desiredPos.set(ax + tg.dir * 4, 24, -46);
        desiredLook.set(ax + tg.dir * 4, 0, tg.z * 0.35);
        rate = 2.4;
        break;
      }
      case 'replay': {
        const a = this.t * 0.35;
        desiredPos.set(tg.x + Math.cos(a) * 9 - tg.dir * 3, 2.6 + Math.sin(this.t * 0.4) * 0.6, tg.z + Math.sin(a) * 9);
        desiredLook.set(tg.x, 1.2, tg.z);
        rate = 4;
        break;
      }
      case 'celebrate': {
        const a = this.t * 0.5;
        desiredPos.set(tg.x + Math.cos(a) * 6.5, 2.4, tg.z + Math.sin(a) * 6.5);
        desiredLook.set(tg.x, 1.3, tg.z);
        rate = 3;
        break;
      }
      case 'kick': {
        desiredPos.set(tg.x - tg.dir * 9, 3.4, tg.z * 0.5);
        desiredLook.set(tg.x + tg.dir * 30, 4, 0);
        rate = 3;
        break;
      }
    }
    const k = this.snapNext ? 1 : damp(rate, dt);
    this.snapNext = false;
    this.pos.lerp(desiredPos, k);
    this.look.lerp(desiredLook, k);
    this.camera.position.copy(this.pos);
    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.5;
      this.shake *= Math.exp(-dt * 6);
    }
    this.camera.lookAt(this.look);
  }

  /** Ground-plane basis of the camera: forward and right unit vectors in (x, z). */
  basis() {
    const f = new THREE.Vector3();
    this.camera.getWorldDirection(f);
    f.y = 0;
    if (f.lengthSq() < 1e-6) f.set(0, 0, 1);
    f.normalize();
    const right = { x: -f.z, z: f.x };
    return { fwd: { x: f.x, z: f.z }, right };
  }
}
