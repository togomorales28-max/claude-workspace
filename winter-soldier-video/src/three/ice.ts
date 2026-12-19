import * as THREE from "three";
import { rng } from "../lib/time";

const cache = new Map<string, unknown>();
const once = <T,>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };

/** Escarcha procedural: cristales ramificados + grietas finas (semilla fija). */
export const frostTexture = () => once("frost", () => {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d")!;
  const r = rng(17);
  g.fillStyle = "#6c6c6c"; g.fillRect(0, 0, 1024, 1024);
  const branch = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
    if (depth <= 0 || len < 4) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(255,255,255,${0.15 + depth * 0.08})`; g.lineWidth = w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    branch(x2, y2, a + (r() - 0.5) * 0.6, len * 0.82, w * 0.8, depth - 1);
    if (r() < 0.7) branch(x2, y2, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.5), len * 0.55, w * 0.7, depth - 2);
  };
  for (let i = 0; i < 70; i++) branch(r() * 1024, r() * 1024, r() * Math.PI * 2, 30 + r() * 60, 2.4, 7);
  for (let i = 0; i < 25000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.25})`; g.fillRect(r() * 1024, r() * 1024, 1.5, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});

/** Hielo translúcido (bloques, pared). */
export const iceMaterial = (tint = "#cfe9ff", opacity = 0.82) => once("ice" + tint + opacity, () => {
  const f = frostTexture();
  return new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0.1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08,
    transparent: true, opacity, bumpMap: f, bumpScale: 1.6, roughnessMap: f, emissive: new THREE.Color("#2a6bb0"), emissiveIntensity: 0.18, envMapIntensity: 1.6 });
});

/** Metal congelado (tipografía y número 17). */
export const frozenMetal = (color = "#dfe9f3") => once("fm" + color, () => {
  const f = frostTexture();
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0.95, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, bumpMap: f, bumpScale: 1.2, roughnessMap: f, envMapIntensity: 1.8 });
});
