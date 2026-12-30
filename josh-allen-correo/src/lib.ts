import gsap from 'gsap';
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import T from './tiempos.json';
import LISTA from './planos.json';

export const FPS = 60;
export const AZUL = '#0B2A6B', ROJO = '#D5202E', BLANCO = '#F4F6FA', ORO = '#E9B95A', NEGRO = '#04060B';
export const F = 'Archivo';
loadFont({family: F, url: staticFile('fonts/archivo.woff2'), weight: '100 900', stretch: '62% 125%'});

export type Palabra = {w: string; clave: boolean; linea: string; ini: number; fin: number};
export const palabras = T.palabras as Palabra[];
export const lineas = T.lineas as unknown as Record<string, [number, number]>;
export const DUR = T.dur;
const limpia = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
/** segundo en que se dice una palabra (o empieza la línea) */
export const di = (l: string, pal?: string | null, d = 0) => {
  if (!pal) return lineas[l][0] + d;
  const q = palabras.find((p) => p.linea === l && limpia(p.w) === pal); if (!q) throw new Error(`no encuentro «${pal}» en ${l}`); return q.ini + d;
};
export const PLANOS = (LISTA as [string, string, string | null, number][]).filter(([, l]) => l in lineas).map(([id, l, p, d]) => ({id, ini: id === LISTA[0][0] ? 0 : di(l, p, d)})).map((p, i, a) => ({...p, fin: a[i + 1]?.ini ?? DUR + 1}));
export const inicio = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini]));

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const r = (t: number, a: number, d: number) => cl((t - a) / d);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const sua = (x: number) => { const q = cl(x); return q * q * (3 - 2 * q); };
export const azar = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** curvas de GSAP evaluadas por fotograma (render determinista) */
const EASE: Record<string, (x: number) => number> = {};
export const gs = (t: number, a: number, d: number, e = 'power3.out') => (EASE[e] ??= gsap.parseEase(e) as (x: number) => number)(cl((t - a) / d));
/** respiración de cámara en mano, muy leve */
export const mano = (t: number, n = 0, a = 1) => a * (Math.sin(t * 0.71 + n) * 0.5 + Math.sin(t * 1.31 + n * 2.3) * 0.3 + Math.sin(t * 2.17 + n * 4.1) * 0.12);
export const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
/** línea de tiempo de GSAP en pausa, colocada en el segundo del fotograma */
export const lineaGsap = <S extends Record<string, number>>(s0: S, construir: (tl: gsap.core.Timeline, s: S) => void) => {
  let c: {s: S; tl: gsap.core.Timeline} | null = null;
  return (t: number): S => { if (!c) { const s = {...s0}, tl = gsap.timeline({paused: true}); construir(tl, s); c = {s, tl}; } c.tl.seek(Math.max(0.0001, t)); return {...c.s}; };
};
