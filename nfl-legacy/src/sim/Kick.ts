// Field goal / extra point / punt ball flight with real goal-post geometry.
import { FIELD } from '../core/math';
import { GRAVITY } from './Physics';

export const CROSSBAR = 3.33;    // 10 ft
export const UPRIGHT_HALF = 3.085; // 18'6" wide

export interface KickParams {
  /** World x of the holder spot */
  spotX: number;
  spotZ: number;
  dir: 1 | -1;
  /** 0..1 from the meter */
  power: number;
  /** 0..1, 0.5 = perfect */
  accuracy: number;
  kickerPower: number; // attribute 0..99
  kickerAccuracy: number;
  punt?: boolean;
}

export class KickFlight {
  p = { x: 0, y: 0.3, z: 0 };
  v = { x: 0, y: 0, z: 0 };
  t = 0;
  spin = 0;
  done = false;
  good = false;
  crossed = false;
  readonly planeX: number;
  readonly params: KickParams;

  constructor(k: KickParams) {
    this.params = k;
    this.p = { x: k.spotX, y: 0.3, z: k.spotZ };
    const kp = 0.85 + k.kickerPower * 0.0017;
    const speed = (15 + k.power * 17) * kp * (k.punt ? 0.92 : 1);
    const elev = (k.punt ? 52 : 35) * (Math.PI / 180);
    const spread = (1.25 - k.kickerAccuracy * 0.006);
    const yaw = (k.accuracy - 0.5) * 0.42 * spread;
    const horiz = Math.cos(elev) * speed;
    this.v = { x: Math.cos(yaw) * horiz * k.dir, y: Math.sin(elev) * speed, z: Math.sin(yaw) * horiz };
    this.planeX = k.dir * FIELD.endLine;
  }

  step(dt: number) {
    if (this.done) return;
    this.t += dt;
    const drag = 1 - 0.05 * dt;
    this.v.x *= drag; this.v.z *= drag;
    this.v.y -= GRAVITY * dt;
    const prev = { ...this.p };
    this.p.x += this.v.x * dt; this.p.y += this.v.y * dt; this.p.z += this.v.z * dt;
    this.spin += dt * 14;
    if (!this.params.punt && !this.crossed && (this.p.x - this.planeX) * this.params.dir >= 0) {
      this.crossed = true;
      const k = (this.planeX - prev.x) / (this.p.x - prev.x || 1e-6);
      const y = prev.y + (this.p.y - prev.y) * k, z = prev.z + (this.p.z - prev.z) * k;
      this.good = y > CROSSBAR && Math.abs(z) < UPRIGHT_HALF;
    }
    if (this.p.y <= 0.12) {
      this.p.y = 0.12;
      this.done = true;
    }
    if (this.crossed && this.t > 0.4 && (this.p.y < 1 || Math.abs(this.p.x) > 75)) this.done = true;
  }

  /** Horizontal distance from the spot when the ball lands (for punts). */
  get carry() { return (this.p.x - this.params.spotX) * this.params.dir; }
}

/** Smallest meter power that clears the crossbar from this spot (used for the "ideal" marker and CPU kicks). */
export function idealPower(spotX: number, dir: 1 | -1, kickerPower: number) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const f = new KickFlight({ spotX, spotZ: 0, dir, power: mid, accuracy: 0.5, kickerPower, kickerAccuracy: 99 });
    for (let s = 0; s < 600 && !f.done; s++) f.step(1 / 60);
    if (f.good) hi = mid; else lo = mid;
  }
  return hi;
}
