import gsap from 'gsap';
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import T from './tiempos.json';

export const FPS = 60;
/** paleta: carbón, naranja Cincinnati, morado Baltimore, blanco cálido, amarillo para datos */
export const CARBON = '#0c0c0f', NARANJA = '#fb4f14', MORADO = '#4a22a8', CALIDO = '#fff6e6', AMARILLO = '#ffd60a', ROJO = '#e5172f';
export const ANTON = 'Anton', BC = 'Barlow Condensed', MANO = 'Caveat', PLUMON = 'Permanent Marker';
loadFont({family: ANTON, url: staticFile('fonts/anton.woff2')});
loadFont({family: BC, url: staticFile('fonts/bc600.woff2'), weight: '600'});
loadFont({family: BC, url: staticFile('fonts/bc700.woff2'), weight: '700'});
loadFont({family: BC, url: staticFile('fonts/bc800.woff2'), weight: '800'});
loadFont({family: MANO, url: staticFile('fonts/caveat.woff2'), weight: '700'});
loadFont({family: PLUMON, url: staticFile('fonts/marcador.woff2')});

export type V = [number, number, number];
export type Palabra = {w: string; clave: boolean; linea: string; ini: number; fin: number};
export const palabras = T.palabras as Palabra[];
export const DUR = T.dur as number;
export const G = T.golpes as Record<string, number>;
export const PLANOS = (Object.entries(T.planos) as [string, number][]).map(([id, ini], i, a) => ({id, ini, fin: a[i + 1]?.[1] ?? (T.dur as number)}));
export const ini = (id: string) => PLANOS.find((p) => p.id === id)!.ini;

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0→1 entre a y a+d */
export const r = (t: number, a: number, d: number) => cl((t - a) / d);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const azar = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const suave = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
/** sacudida que se apaga */
export const tiembla = (t: number, a: number, d = 0.5, f = 34, n = 0) => (t < a || t > a + d ? 0 : Math.sin((t - a) * f + n) * (1 - (t - a) / d) ** 2);
/** cámara en mano: ruido lento de tres frecuencias */
export const mano = (t: number, n = 0) => 0.5 * Math.sin(t * 1.1 + n) + 0.3 * Math.sin(t * 2.3 + n * 2.1) + 0.2 * Math.sin(t * 3.7 + n * 3.3);

/** curvas de GSAP evaluadas por fotograma: gs(u, inicio, duración, 'back.out(2)') */
const EASE: Record<string, (x: number) => number> = {};
export const gs = (t: number, a: number, d: number, e = 'power3.out') => (EASE[e] ??= gsap.parseEase(e) as (x: number) => number)(cl((t - a) / d));
/** línea de tiempo de GSAP en pausa, colocada en el segundo exacto del fotograma (render determinista) */
export const lineaGsap = <S extends Record<string, number>>(s0: S, construir: (tl: gsap.core.Timeline, s: S) => void) => {
  let c: {s: S; tl: gsap.core.Timeline} | null = null;
  return (t: number): S => { if (!c) { const s = {...s0}, tl = gsap.timeline({paused: true}); construir(tl, s); c = {s, tl}; } c.tl.seek(Math.max(0.0001, t)); return {...c.s}; };
};
/** recorrido suave por puntos de control (Catmull-Rom) con k en 0..1 */
export const ruta = (P: V[], k: number): V => {
  const n = P.length - 1, x = cl(k) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, g = (j: number) => P[cl(j, 0, n)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return [0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)) as V;
};
