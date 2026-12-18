import {Easing, interpolate, spring} from 'remotion';
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const lerp = (f: number, i: number[], o: number[], ease = Easing.bezier(0.22, 1, 0.36, 1)) =>
  interpolate(f, i, o, {...clamp, easing: ease});
export const sp = (frame: number, delay = 0, cfg: {damping?: number; stiffness?: number; mass?: number} = {}) =>
  spring({frame: frame - delay, fps: 30, config: {damping: 18, stiffness: 140, mass: 0.9, ...cfg}});
export const easeIO = Easing.bezier(0.65, 0, 0.35, 1);
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeIn = Easing.bezier(0.55, 0, 1, 0.45);
// pseudo-aleatorio determinista
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
