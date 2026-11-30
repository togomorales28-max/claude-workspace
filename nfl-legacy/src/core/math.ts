// Small, dependency-free math helpers shared by simulation and rendering.
// Field space: x = along the field (yards, -60..60 incl. end zones), z = across (yards, -26.67..26.67).

export interface V2 { x: number; z: number }

export const v2 = (x = 0, z = 0): V2 => ({ x, z });
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (a: V2, b: V2) => Math.hypot(a.x - b.x, a.z - b.z);
export const len = (x: number, z: number) => Math.hypot(x, z);

export function norm(x: number, z: number): V2 {
  const l = Math.hypot(x, z);
  return l > 1e-6 ? { x: x / l, z: z / l } : { x: 0, z: 0 };
}

/** Facing angle so that a model built looking down +z faces (x, z). Matches Object3D.rotation.y. */
export const angleOf = (x: number, z: number) => Math.atan2(x, z);

export function wrapAngle(a: number) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function turnToward(cur: number, target: number, maxStep: number) {
  const d = wrapAngle(target - cur);
  return Math.abs(d) <= maxStep ? target : wrapAngle(cur + Math.sign(d) * maxStep);
}

/** Exponential smoothing factor that is frame-rate independent. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Deterministic PRNG (mulberry32). */
export class Rng {
  private s: number;
  constructor(seed = Date.now() & 0xffffffff) { this.s = seed >>> 0; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(arr: readonly T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  gauss() { return (this.next() + this.next() + this.next() - 1.5) * 1.15; }
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const FIELD = {
  halfLength: 50,      // goal line at x = ±50
  endLine: 60,         // back of end zone
  halfWidth: 160 / 6,  // 53.33 yd wide
  hash: 3.08,          // NFL hash marks (18'6" apart)
};
