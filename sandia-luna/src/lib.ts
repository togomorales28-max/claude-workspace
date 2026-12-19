// Utilidades deterministas: azar con semilla, ruido, curvas y fotogramas clave.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const range = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
// Resorte amortiguado (0 -> 1 con rebote), para animaciones "satisfactorias".
export const spring = (t: number, freq = 9, damp = 6) => {
  if (t <= 0) return 0;
  return 1 - Math.exp(-damp * t) * Math.cos(freq * t);
};
export const backOut = (t: number, s = 1.9) => {
  t = clamp(t) - 1;
  return t * t * ((s + 1) * t + s) + 1;
};

export const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hash2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
export const noise2 = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
};
export const fbm = (x: number, y: number, oct = 5) => {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += amp * noise2(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return v;
};

export type V3 = [number, number, number];
export type CamKey = {t: number; pos: V3; look: V3; fov?: number};
// Cámara por tramos con aceleración/desaceleración suave entre fotogramas clave.
export const sampleKeys = (keys: CamKey[], t: number) => {
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const k = easeInOut((t - a.t) / (b.t - a.t));
      const mix = (p: V3, q: V3) => p.map((v, j) => lerp(v, q[j], k)) as V3;
      return {t, pos: mix(a.pos, b.pos), look: mix(a.look, b.look), fov: lerp(a.fov ?? 40, b.fov ?? 40, k)};
    }
  }
  return keys[keys.length - 1];
};
