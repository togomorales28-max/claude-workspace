import * as THREE from 'three';
import {rand} from './anim';

const cache = new Map<string, THREE.Texture>();

const mk = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, pixel = true) => {
  const k = key;
  const hit = cache.get(k);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixel) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  }
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(k, tex);
  return tex;
};

const shadeHex = (hex: string, amt: number) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return '#' + c.getHexString();
};

/** Textura de "pixeles" estilo bloque: color base con variacion por pixel */
export const pixelTex = (base: string, variation = 0.06, size = 16, seed = 1) =>
  mk(`px-${base}-${variation}-${size}-${seed}`, size, size, (c) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const r = rand(x * 31 + y * 17 + seed * 101);
        c.fillStyle = shadeHex(base, (r - 0.5) * 2 * variation);
        c.fillRect(x, y, 1, 1);
      }
  });

export const asphaltTex = () =>
  mk('asphalt', 32, 32, (c) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const r = rand(x * 13 + y * 57);
        c.fillStyle = shadeHex('#4a4a52', (r - 0.5) * 0.12 + (r > 0.97 ? 0.15 : 0));
        c.fillRect(x, y, 1, 1);
      }
  });

export const grassTex = () =>
  mk('grass', 16, 16, (c) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = rand(x * 7 + y * 91 + 3);
        c.fillStyle = r > 0.85 ? '#8a9a3a' : r > 0.4 ? '#6f8a35' : '#5f7a2f';
        c.fillRect(x, y, 1, 1);
      }
  });

export const dirtTex = () =>
  mk('dirt', 16, 16, (c) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = rand(x * 17 + y * 3 + 9);
        c.fillStyle = r > 0.8 ? '#a0703f' : r > 0.3 ? '#8b5e34' : '#7a512c';
        c.fillRect(x, y, 1, 1);
      }
  });

export const sidewalkTex = () =>
  mk('sidewalk', 16, 16, (c) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = rand(x * 5 + y * 77 + 21);
        c.fillStyle = shadeHex('#b9b2a6', (r - 0.5) * 0.08);
        c.fillRect(x, y, 1, 1);
      }
    c.fillStyle = '#9a948a';
    c.fillRect(0, 0, 16, 1);
    c.fillRect(0, 0, 1, 16);
  });

/** Pared de estuco con borde (para casas de colores) */
export const stuccoTex = (base: string, seed = 1) =>
  mk(`stucco-${base}-${seed}`, 16, 16, (c) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = rand(x * 23 + y * 41 + seed * 7);
        c.fillStyle = shadeHex(base, (r - 0.5) * 0.07 - (y > 13 ? 0.06 : 0));
        c.fillRect(x, y, 1, 1);
      }
  });

type SignOpts = {
  bg: string;
  fg: string;
  font?: string;
  border?: string;
  w?: number;
  h?: number;
  sub?: string;
  size?: number;
};

/** Letrero con texto (canvas) */
export const signTex = (text: string, o: SignOpts) =>
  mk(
    `sign-${text}-${JSON.stringify(o)}`,
    o.w ?? 512,
    o.h ?? 128,
    (c) => {
      const w = o.w ?? 512;
      const h = o.h ?? 128;
      c.fillStyle = o.bg;
      c.fillRect(0, 0, w, h);
      if (o.border) {
        c.strokeStyle = o.border;
        c.lineWidth = h * 0.08;
        c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
      }
      c.fillStyle = o.fg;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const size = o.size ?? h * 0.55;
      c.font = `${size}px ${o.font ?? 'Luckiest Guy'}`;
      if (o.sub) {
        c.fillText(text, w / 2, h * 0.4);
        c.font = `${size * 0.42}px ${o.font ?? 'Luckiest Guy'}`;
        c.fillText(o.sub, w / 2, h * 0.78);
      } else {
        c.fillText(text, w / 2, h * 0.55);
      }
    },
    false,
  );

/** Etiqueta flotante estilo videojuego */
export const noAcc = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const labelTex = (text: string, color = '#ffffff', bg = 'rgba(0,0,0,0.72)', w = 512, h = 96) =>
  mk(
    `label-${text}-${color}-${bg}-${w}`,
    w,
    h,
    (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = color;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `${h * 0.36}px 'Press Start 2P'`;
      c.fillText(noAcc(text), w / 2, h / 2 + 3);
    },
    false,
  );

/** Signo "!" de alerta */
export const alertTex = (color: string) =>
  mk(
    `alert-${color}`,
    64,
    128,
    (c) => {
      c.fillStyle = '#000';
      c.fillRect(20, 4, 24, 84);
      c.fillRect(20, 96, 24, 28);
      c.fillStyle = color;
      c.fillRect(24, 8, 16, 76);
      c.fillRect(24, 100, 16, 20);
    },
    true,
  );

export const clearTextureCache = () => cache.clear();
