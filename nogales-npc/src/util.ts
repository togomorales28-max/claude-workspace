import * as THREE from 'three';
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeOutBack = (t: number) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const lerpV = (a: number[], b: number[], t: number) => a.map((x, i) => lerp(x, b[i], t)) as [number, number, number];
const texCache = new Map<string, THREE.CanvasTexture>();
export function textTex(text: string, o: {color?: string; bg?: string; stroke?: string; size?: number; w?: number; h?: number; radius?: number; border?: string} = {}) {
  const key = JSON.stringify([text, o]);
  if (texCache.has(key)) return texCache.get(key)!;
  const w = o.w ?? 512, h = o.h ?? 128, c = document.createElement('canvas');
  c.width = w; c.height = h; const g = c.getContext('2d')!;
  if (o.bg) { g.fillStyle = o.bg; const r = o.radius ?? 20; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, r); g.fill(); if (o.border) { g.lineWidth = 8; g.strokeStyle = o.border; g.stroke(); } }
  g.font = `${o.size ?? 80}px "Lilita One"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.stroke) { g.lineWidth = 12; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(text, w / 2, h / 2 + 4); }
  g.fillStyle = o.color ?? '#fff'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
export function faceTex(skin: string, kind: 'npc' | 'hero' | 'sad') {
  const key = 'face' + skin + kind; if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = skin; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1b1b';
  if (kind === 'npc') { g.fillRect(36, 48, 12, 16); g.fillRect(80, 48, 12, 16); g.fillRect(48, 88, 32, 6); }
  else {
    g.fillRect(34, 46, 16, 20); g.fillRect(78, 46, 16, 20); g.fillStyle = '#fff'; g.fillRect(40, 49, 5, 6); g.fillRect(84, 49, 5, 6); g.fillStyle = '#1b1b1b';
    g.save(); g.translate(42, 36); g.rotate(kind === 'sad' ? -0.35 : 0.3); g.fillRect(-14, -4, 28, 7); g.restore();
    g.save(); g.translate(86, 36); g.rotate(kind === 'sad' ? 0.35 : -0.3); g.fillRect(-14, -4, 28, 7); g.restore();
    g.lineWidth = 6; g.strokeStyle = '#1b1b1b'; g.beginPath();
    if (kind === 'sad') g.arc(64, 104, 16, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(64, 78, 18, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; texCache.set(key, t); return t;
}
