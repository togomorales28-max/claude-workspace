import {Easing, interpolate} from 'remotion';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** 0->1 entre frames a y b con easing */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

export const easeOutBack = Easing.out(Easing.back(1.8));
export const easeOutExpo = Easing.out(Easing.exp);
export const easeInOut = Easing.inOut(Easing.cubic);

/** resorte simple determinista (respuesta a escalon en frame f desde start) */
export const spring01 = (f: number, start: number, stiffness = 0.35, damping = 0.18) => {
  const t = f - start;
  if (t <= 0) return 0;
  const w = stiffness * 1.0;
  return 1 - Math.exp(-damping * t * 1.6) * Math.cos(w * t);
};

/** PRNG determinista */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** ruido 1D suave */
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const a = rand(i + seed * 1000);
  const b = rand(i + 1 + seed * 1000);
  return lerp(a, b, smooth(f)) * 2 - 1;
};

export type V3 = [number, number, number];

export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export type CamKey = {f: number; pos: V3; look: V3; fov?: number; roll?: number};

/** Interpola keyframes de camara con easing por tramo */
export const camAt = (keys: CamKey[], f: number, ease: (t: number) => number = easeInOut) => {
  if (f <= keys[0].f) return {...keys[0], fov: keys[0].fov ?? 40, roll: keys[0].roll ?? 0};
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f >= a.f && f <= b.f) {
      const t = ease((f - a.f) / Math.max(1, b.f - a.f));
      return {
        f,
        pos: mix3(a.pos, b.pos, t),
        look: mix3(a.look, b.look, t),
        fov: lerp(a.fov ?? 40, b.fov ?? 40, t),
        roll: lerp(a.roll ?? 0, b.roll ?? 0, t),
      };
    }
  }
  const l = keys[keys.length - 1];
  return {...l, fov: l.fov ?? 40, roll: l.roll ?? 0};
};

/** sacudida de camara */
export const shake = (f: number, amt: number, speed = 0.9, seed = 1): V3 => [
  noise1(f * speed, seed) * amt,
  noise1(f * speed, seed + 7) * amt,
  noise1(f * speed, seed + 13) * amt * 0.5,
];
