import * as THREE from 'three';
import {clamp, fbm, mulberry32, noise2, smooth} from './lib';

const memo = new Map<string, THREE.Texture>();
const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts?: (t: THREE.CanvasTexture) => void) => {
  if (memo.has(key)) return memo.get(key)!;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  opts?.(tex);
  memo.set(key, tex);
  return tex;
};

const pixels = (ctx: CanvasRenderingContext2D, w: number, h: number, f: (x: number, y: number) => [number, number, number, number?]) => {
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [r, g, b, a = 255] = f(x, y);
      const i = (y * w + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = a;
    }
  ctx.putImageData(img, 0, 0);
};

// Corteza de sandía: verde claro con franjas oscuras onduladas de polo a polo.
export const melonTexture = () =>
  make('melon', 1024, 512, (ctx, w, h) => {
    pixels(ctx, w, h, (x, y) => {
      const u = x / w, v = y / h;
      const stripes = 16;
      const wob = 0.018 * Math.sin(v * 38 + u * 9) + 0.012 * fbm(u * 30, v * 12, 3);
      const s = (u + wob) * stripes;
      const d = Math.abs(s - Math.round(s));
      const edge = 0.22 + 0.06 * noise2(u * 80, v * 40);
      const dark = 1 - smooth(edge - 0.06, edge + 0.04, d);
      const speck = 0.08 * fbm(u * 120, v * 60, 3);
      const pole = smooth(0.0, 0.1, v) * smooth(1.0, 0.9, v);
      const light = [146, 190, 92], dk = [26, 78, 34];
      const k = dark * (0.35 + 0.65 * pole);
      return [0, 1, 2].map((i) => clamp((light[i] * (1 - k) + dk[i] * k) * (1 + speck), 0, 255)) as [number, number, number];
    });
  });

// Tierra: océanos, continentes, hielo polar.
export const earthTexture = () =>
  make('earth', 1024, 512, (ctx, w, h) => {
    pixels(ctx, w, h, (x, y) => {
      const u = x / w, v = y / h;
      const lat = Math.abs(v - 0.5) * 2;
      const n = fbm(u * 6 + 3, v * 5 + 1, 6) + 0.15 * fbm(u * 20, v * 20, 3);
      if (lat > 0.86 + 0.05 * n) return [235, 242, 250];
      if (n > 0.13) {
        const dry = smooth(0.1, 0.35, fbm(u * 9 + 7, v * 9, 4) + (0.45 - Math.abs(lat - 0.35)) * 0.6);
        const g = [58, 110, 52], d = [176, 150, 98];
        return [0, 1, 2].map((i) => g[i] * (1 - dry) + d[i] * dry) as [number, number, number];
      }
      const deep = smooth(-0.3, 0.06, n);
      return [12 + 20 * deep, 46 + 50 * deep, 110 + 60 * deep];
    });
  });

export const cloudTexture = () =>
  make('clouds', 1024, 512, (ctx, w, h) => {
    pixels(ctx, w, h, (x, y) => {
      const u = x / w, v = y / h;
      const n = fbm(u * 10 + 11, v * 8 + 4, 6);
      const a = smooth(0.02, 0.35, n) * 255;
      return [255, 255, 255, a];
    });
  });

// Detalle granular del regolito (se repite muchas veces).
export const regolithTexture = () =>
  make(
    'regolith',
    512,
    512,
    (ctx, w, h) => {
      const r = mulberry32(5);
      pixels(ctx, w, h, (x, y) => {
        const n = 0.5 + 0.25 * noise2(x / 9, y / 9) + 0.15 * noise2(x / 3, y / 3) + 0.1 * (r() - 0.5);
        const c = 120 + 90 * n;
        return [c, c * 0.98, c * 0.95];
      });
      // pequeñas piedras
      for (let i = 0; i < 140; i++) {
        const px = r() * w, py = r() * h, s = 1 + r() * 4;
        ctx.fillStyle = `rgba(${60 + r() * 40},${60 + r() * 40},${60 + r() * 40},0.8)`;
        ctx.beginPath();
        ctx.ellipse(px, py, s, s * 0.7, r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(90, 90);
    }
  );

// Cara del corte transversal: capas de regolito, roca y lecho.
export const strataTexture = () =>
  make(
    'strata',
    2048,
    512,
    (ctx, w, h) => {
      pixels(ctx, w, h, (x, y) => {
        const u = x / w, v = y / h; // v = 0 arriba (superficie), 1 = 3 m de profundidad
        const b1 = 0.05 + 0.012 * fbm(u * 20, 1, 3);
        const b2 = 0.42 + 0.04 * fbm(u * 8, 3, 4);
        const b3 = 0.72 + 0.04 * fbm(u * 6, 7, 4);
        if (v > 0.9) return [58, 55, 53];
        const g = 0.12 * fbm(u * 200, v * 50, 3) + 0.06 * noise2(u * 900, v * 220);
        let c: number[];
        if (v < b1) c = [172, 168, 162];
        else if (v < b2) c = [122, 116, 108];
        else if (v < b3) c = [92, 86, 80];
        else c = [62, 58, 56];
        const layerLine = Math.abs(v - b2) < 0.004 || Math.abs(v - b3) < 0.004 ? 0.75 : 1;
        return c.map((k) => clamp(k * (1 + g) * layerLine, 0, 255)) as [number, number, number];
      });
      const r = mulberry32(9);
      for (let i = 0; i < 2600; i++) {
        const v = 0.06 + r() * 0.82;
        const px = r() * w, py = v * h, s = (0.6 + Math.pow(r(), 3) * 6) * (0.5 + v);
        const g = 70 + r() * 70;
        ctx.fillStyle = `rgba(${g},${g * 0.97},${g * 0.93},0.9)`;
        ctx.beginPath();
        ctx.ellipse(px, py, s * 1.3, s, r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    (t) => {
      t.wrapS = THREE.RepeatWrapping;
    }
  );

// Sustrato nutritivo (tierra oscura y húmeda) del invernadero.
export const soilTexture = () =>
  make('soil', 512, 256, (ctx, w, h) => {
    const r = mulberry32(21);
    pixels(ctx, w, h, (x, y) => {
      const n = 0.5 + 0.3 * noise2(x / 6, y / 6) + 0.2 * (r() - 0.5);
      return [70 * n + 25, 44 * n + 16, 26 * n + 10];
    });
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(220,230,160,0.55)' : 'rgba(140,170,90,0.5)';
      ctx.beginPath();
      ctx.arc(r() * w, r() * h, 1 + r() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

// Punto suave para partículas (vapor, polen, estrellas brillantes).
export const dotTexture = () =>
  make('dot', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
