import * as THREE from "three";
import { rng } from "../lib/time";

const cache = new Map<string, THREE.Texture>();
const once = (key: string, make: () => THREE.Texture) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};
const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** Césped: miles de hojas dibujadas proceduralmente (semilla fija). */
export const grassTexture = () => once("grass", () => {
  const [c, g] = canvas(1024, 1024);
  const r = rng(7);
  g.fillStyle = "#1f5a1c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { // manchas de tono
    const x = r() * 1024, y = r() * 1024, s = 10 + r() * 60;
    g.fillStyle = `rgba(${20 + r() * 40},${70 + r() * 50},${15 + r() * 25},0.18)`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 90000; i++) { // hojas
    const x = r() * 1024, y = r() * 1024, len = 3 + r() * 9, a = -Math.PI / 2 + (r() - 0.5) * 0.9;
    const l = r();
    g.strokeStyle = `rgba(${30 + l * 70},${85 + l * 90},${20 + l * 35},${0.55 + r() * 0.45})`;
    g.lineWidth = 0.6 + r() * 1.1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});

/** Marcas del campo (yardas, hash marks, zonas de anotación con colores de cada equipo). */
export const fieldLinesTexture = (leftColor: string, rightColor: string) => once("lines" + leftColor + rightColor, () => {
  const W = 4096, H = 1820; // 120 x 53.3 yardas
  const [c, g] = canvas(W, H);
  const px = W / 120;
  g.clearRect(0, 0, W, H);
  g.globalAlpha = 0.55; g.fillStyle = leftColor; g.fillRect(0, 0, 10 * px, H);
  g.fillStyle = rightColor; g.fillRect(110 * px, 0, 10 * px, H); g.globalAlpha = 1;
  g.fillStyle = "rgba(255,255,255,0.92)";
  for (let y = 10; y <= 110; y += 5) g.fillRect(y * px - 3, 0, 6, H);
  for (let y = 11; y < 110; y++) { if (y % 5 === 0) continue;
    for (const hy of [1, H / px - 1, 23.6, 29.7]) g.fillRect(y * px - 2, hy * px - 14, 4, 28); }
  g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
  g.font = `bold ${2.2 * px}px 'Bebas', sans-serif`; g.textAlign = "center";
  for (let y = 20; y <= 100; y += 10) {
    const n = y <= 60 ? y - 10 : 110 - y;
    g.fillText(String(n), y * px, 12 * px); g.save(); g.translate(y * px, H - 12 * px); g.rotate(Math.PI); g.fillText(String(n), 0, 0); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
});

/** Cuero granulado para el balón. */
export const leatherTexture = () => once("leather", () => {
  const [c, g] = canvas(1024, 512);
  const r = rng(11);
  const grd = g.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, "#5a2a14"); grd.addColorStop(0.5, "#6e3418"); grd.addColorStop(1, "#5a2a14");
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60000; i++) { const x = r() * 1024, y = r() * 512; g.fillStyle = `rgba(${r() > 0.5 ? 0 : 255},${r() > 0.5 ? 0 : 200},0,${0.05 + r() * 0.06})`; g.fillRect(x, y, 2, 2); }
  // costuras laterales
  g.strokeStyle = "rgba(20,8,2,0.8)"; g.lineWidth = 4;
  for (const x of [0, 256, 512, 768]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
});

/** Sprite redondo suave para partículas. */
export const dotTexture = () => once("dot", () => {
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.4, "rgba(255,255,255,0.6)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
});

/** Pelaje: ruido direccional para los animales (rugosidad/bump). */
export const furTexture = () => once("fur", () => {
  const [c, g] = canvas(512, 512);
  const r = rng(23);
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40000; i++) {
    const x = r() * 512, y = r() * 512, l = 4 + r() * 10, v = Math.floor(60 + r() * 140);
    g.strokeStyle = `rgba(${v},${v},${v},0.5)`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return t;
});

/** Texto en textura (etiquetas 3D, fichas numeradas). */
export const textTexture = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => once("txt" + key, () => {
  const [c, g] = canvas(w, h); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});
