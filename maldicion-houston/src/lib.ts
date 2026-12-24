import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import T from './tiempos.json';

export const FPS = 60;
export const AMARILLO = '#FFD60A', ROJO = '#E4002B', MARINO = '#03202F', VERDE = '#004C54', LED = '#FFB000', TINTA = '#05070b';
export const ANTON = 'Anton', BC = 'Barlow Condensed';
loadFont({family: ANTON, url: staticFile('fonts/anton.woff2')});
loadFont({family: BC, url: staticFile('fonts/bc600.woff2'), weight: '600'});
loadFont({family: BC, url: staticFile('fonts/bc700.woff2'), weight: '700'});
loadFont({family: BC, url: staticFile('fonts/bc800.woff2'), weight: '800'});

export type Palabra = {w: string; clave: boolean; linea: string; ini: number; fin: number};
export const palabras = T.palabras as Palabra[];
export const DUR = T.dur;
export const G = T.golpes;
export type IdPlano = keyof typeof T.planos;
export const PLANOS = (Object.entries(T.planos) as [IdPlano, number][]).map(([id, ini], i, a) => ({id, ini, fin: a[i + 1]?.[1] ?? T.dur + 1}));

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0→1 entre a y a+d */
export const r = (t: number, a: number, d: number) => cl((t - a) / d);
export const out = (x: number) => 1 - (1 - x) ** 3;
export const inn = (x: number) => x ** 3;
export const io = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const back = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
export const elas = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-9 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** sacudida que se apaga: n = desfase */
export const tiembla = (t: number, a: number, d = 0.5, f = 34, n = 0) => (t < a || t > a + d ? 0 : Math.sin((t - a) * f + n) * (1 - (t - a) / d) ** 2);
export const azar = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
