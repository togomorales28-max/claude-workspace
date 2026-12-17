import { random } from "remotion";

export type Vec3 = [number, number, number];

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutExpo = (x: number) => {
  const t = clamp01(x);
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
};
export const easeInQuart = (x: number) => Math.pow(clamp01(x), 4);
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/** progress of t inside [a, b] */
export const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

export const rnd = (seed: string | number) => random(seed);

/** Cheap smooth 1D value noise, deterministic. */
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const a = random(`n${seed}-${i}`) * 2 - 1;
  const b = random(`n${seed}-${i + 1}`) * 2 - 1;
  return lerp(a, b, f * f * (3 - 2 * f));
};

export const rotY = (p: Vec3, a: number): Vec3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
export const rotX = (p: Vec3, a: number): Vec3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const len3 = (p: Vec3) => Math.hypot(p[0], p[1], p[2]);
