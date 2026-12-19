import { useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 60;
export const DURATION_S = 65;

/** Tiempos (segundos) de cada escena: fuente única para imagen y sonido. */
export const SCENES = {
  s1: [0, 6],
  s2: [6, 16.5],
  s3: [16.5, 26.6],
  s4: [26.6, 37.2],
  s5: [37.2, 50.6],
  s6: [50.6, 60],
  s7: [60, 65],
} as const;

/** Segundos absolutos del vídeo. */
export const useTime = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Progreso 0..1 de t entre a y b. */
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOutBack = (x: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const easeInExpo = (x: number) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10));
export const easeOutExpo = (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));

/** PRNG determinista (mulberry32): mismo resultado en cada fotograma y cada render. */
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Vibración de cámara controlada y determinista. */
export const shake = (t: number, amp: number, freq = 9) => ({
  x: amp * (Math.sin(t * freq * 6.1) * 0.6 + Math.sin(t * freq * 13.7 + 1.3) * 0.4),
  y: amp * (Math.sin(t * freq * 7.3 + 2.1) * 0.6 + Math.sin(t * freq * 11.9 + 0.4) * 0.4),
});
