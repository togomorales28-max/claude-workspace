// Imagen realista convertida en escena con profundidad: malla desplazada por mapa de profundidad, respiración, vaho y partículas.
import {useMemo} from 'react';
import * as THREE from 'three';
import {staticFile} from 'remotion';
import {azar, cl} from '../lib';
import {ruido3} from './sdf';
export const FOTOS = ['leon', 'oso', 'duelo', 'rugido', 'estadio', 'terapia', 'cuervo', 'vaquero', 'bisonte', 'perro', 'velas', 'nervioso'] as const;
export type NFoto = (typeof FOTOS)[number];
const TX: Record<string, THREE.Texture> = {};
export const cargarFotos = () => Promise.all(FOTOS.flatMap((n) => [n, n + '_p']).map(async (n) => { const t = await new THREE.TextureLoader().loadAsync(staticFile(`fotos/${n}.jpg`)); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; TX[n] = t; }));
type V = [number, number, number];
const VS = `uniform sampler2D uP; uniform float uA, uR, uT, uV; uniform vec2 uC; varying vec2 vUv;
void main(){ vUv = uv; float h = texture2D(uP, uv).r; vec3 p = position; vec2 q = (uv - uC) * vec2(.571, 1.); float g = exp(-dot(q, q) * 9.);
 p.xy += (uv - uC) * vec2(3.9, 6.83) * uR * g; p.x += uV * h * sin(uv.y * 14. + uT * 2.6) * cos(uv.x * 9. + uT * 1.7) * .02; p.z += h * uA + uR * g * 1.5;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const FS = `uniform sampler2D uM; uniform float uL, uB, uS; uniform vec3 uTinte; uniform vec4 uOjo; varying vec2 vUv;
void main(){ vec3 c = texture2D(uM, vUv).rgb; c = mix(vec3(dot(c, vec3(.299,.587,.114))), c, uS); c = (c - .5) * uB + .5; c *= uTinte * uL;
 if (uOjo.w > 0.) { vec2 q = (vUv - uOjo.xy) * vec2(1., 1.75); c *= mix(1., smoothstep(uOjo.z, uOjo.z * .25, length(q * vec2(.55, 1.6))), uOjo.w); }
 gl_FragColor = vec4(c, 1.); }`;
/** plano de 3.9 x 6.83 unidades; con la cámara en z = 8.2 y fov 40 llena la pantalla con margen */
export const Foto: React.FC<{n: NFoto; amp?: number; resp?: number; centro?: [number, number]; viento?: number; t?: number; luz?: number; contraste?: number; sat?: number; tinte?: string; ojo?: [number, number, number, number]; p?: V; s?: number; espejo?: boolean}> = ({n, amp = 0.9, resp = 0, centro = [0.5, 0.5], viento = 0, t = 0, luz = 1, contraste = 1.06, sat = 1.05, tinte = '#fff', ojo = [0, 0, 1, 0], p = [0, 0, 0], s = 1, espejo}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: {uM: {value: null}, uP: {value: null}, uA: {value: 0}, uR: {value: 0}, uT: {value: 0}, uV: {value: 0}, uC: {value: new THREE.Vector2()}, uL: {value: 1}, uB: {value: 1}, uS: {value: 1}, uTinte: {value: new THREE.Color()}, uOjo: {value: new THREE.Vector4()}}}), []);
  const U = m.uniforms; U.uM.value = TX[n]; U.uP.value = TX[n + '_p']; U.uA.value = amp; U.uR.value = resp; U.uT.value = t; U.uV.value = viento; U.uC.value.set(...centro); U.uL.value = luz; U.uB.value = contraste; U.uS.value = sat; U.uTinte.value.set(tinte).convertLinearToSRGB(); U.uOjo.value.set(...ojo);
  return <mesh material={m} position={[p[0], p[1], p[2] - amp * 0.5]} scale={[espejo ? -s : s, s, 1]}><planeGeometry args={[3.9, 6.83, 190, 330]} /></mesh>;
};
const lienzo = (f: (x: number, y: number) => number) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, im = g.createImageData(128, 128); for (let i = 0; i < 16384; i++) im.data.set([255, 255, 255, 255 * cl(f((i % 128) / 63.5 - 1, Math.floor(i / 128) / 63.5 - 1))], i * 4); g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); };
let VAHO: THREE.Texture | null = null, MOTA: THREE.Texture | null = null;
/** vaho de la respiración: una nubecita cada `ciclo` segundos */
export const Vaho: React.FC<{t: number; p: V; dir?: [number, number]; ciclo?: number; op?: number; e?: number; color?: string}> = ({t, p, dir = [0.15, 0.12], ciclo = 2.2, op = 0.5, e = 1, color = '#dfeaff'}) => {
  VAHO ??= lienzo((x, y) => { const d = Math.max(0, 1 - Math.hypot(x, y)); return d ** 1.3 * (0.75 + 0.9 * ruido3(x * 2.6 + 4, y * 2.6, 3) + 0.35 * ruido3(x * 6, y * 6, 8)); });
  return <>{Array.from({length: 14}, (_, i) => { const q = (((t - i * 0.045) % ciclo) + ciclo) % ciclo / (ciclo * 0.85), k = Math.floor((t - i * 0.045) / ciclo) * 17 + i; if (q > 1) return null; const v = 1 - (1 - q) ** 2; return <sprite key={i} position={[p[0] + (dir[0] * 4 + (azar(k) - 0.5) * 1.1) * v * e, p[1] + (dir[1] * 4 + (azar(k + 3) - 0.5) * 0.8) * v * e, p[2] + 0.4 * v]} scale={(0.3 + v * (1.3 + azar(k + 5))) * e}><spriteMaterial map={VAHO} color={color} transparent opacity={op * Math.min(1, q * 9) * (1 - q) ** 1.6} depthWrite={false} depthTest={false} rotation={azar(k) * 6 + q} /></sprite>; })}</>;
};
/** motas/escarcha flotando delante de cámara */
export const Motas: React.FC<{t: number; n?: number; c?: string[]; op?: number; sube?: number; tam?: number}> = ({t, n = 70, c = ['#cfe6ff'], op = 0.8, sube = -0.25, tam = 0.05}) => {
  MOTA ??= lienzo((x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 2);
  return <>{Array.from({length: n}, (_, i) => { const v = 0.4 + azar(i + 2), z = azar(i + 9) * 5, y = ((((azar(i) * 8 + t * sube * v) % 8) + 8) % 8) - 4; return <sprite key={i} position={[(azar(i + 5) - 0.5) * 5 + 0.25 * Math.sin(t * v + i), y, z]} scale={tam * (0.4 + azar(i + 13) * 1.8)}><spriteMaterial map={MOTA} color={c[i % c.length]} transparent opacity={op * (0.35 + 0.65 * Math.abs(Math.sin(t * v * 1.4 + i)))} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} /></sprite>; })}</>;
};
/** física de un balón: gravedad, rebote con pérdida y giro que cambia en cada bote (la forma ovalada lo desvía) */
export const rebote = (u: number, o: {x?: number; y?: number; vx?: number; vy?: number; piso?: number; g?: number; e?: number; sem?: number} = {}) => {
  let {x = 0, y = 3, vx = 0.6, vy = 0} = o, a = 0, w = 5, b = 0; const {piso = -1, g = 9, e = 0.62, sem = 1} = o, h = 1 / 240;
  for (let i = 0; i < Math.floor(Math.max(0, u) / h); i++) { vy -= g * h; x += vx * h; y += vy * h; a += w * h; const rad = 0.2 + 0.16 * Math.abs(Math.cos(a)); if (y < piso + rad && vy < 0) { y = piso + rad; b++; vy = Math.abs(vy) * e * (0.75 + 0.5 * azar(b + sem)); vx = vx * 0.75 + (azar(b * 3 + sem) - 0.5) * 1.3 * Math.min(1, vy); w = -w * 0.5 + (azar(b * 5 + sem) - 0.5) * 11 * Math.min(1, vy / 2); if (vy < 0.25) { vy = 0; vx *= 0.96; w *= 0.9; } } }
  return {x, y, a, b};
};
