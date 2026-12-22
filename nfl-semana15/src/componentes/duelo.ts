import type gsap from 'gsap';
import {useEstado} from '../lib/gsap';
import {useT} from '../lib/tiempo';
import type {Equipo} from '../data/equipos';

const INI = {ax: -5, ay: 0, as: 1.05, ary: 1.05, arx: 0, arz: 0, bx: 5, by: 0, bs: 1.05, bry: -1.05, brx: 0, brz: 0};
export type Duelo = typeof INI;
type TL = gsap.core.Timeline;

/** Entran, chocan y rebotan. */
export const choque = (tl: TL, s: Duelo, t = 0.1) => {
  tl.to(s, {ax: -1.12, arz: -0.14, duration: 0.34, ease: 'power3.in'}, t)
    .to(s, {bx: 1.12, brz: 0.14, duration: 0.34, ease: 'power3.in'}, t)
    .to(s, {ax: -1.42, bx: 1.42, arz: 0, brz: 0, duration: 0.5, ease: 'elastic.out(1,0.5)'}, t + 0.34);
};
/** El ganador ocupa el centro; el perdedor sale rodando. */
export const gana = (tl: TL, s: Duelo, quien: 'a' | 'b', t: number, fin: Partial<Duelo> & {duration?: number} = {}) => {
  const [g, p, sg] = quien === 'a' ? (['a', 'b', 1] as const) : (['b', 'a', -1] as const);
  tl.to(s, {[`${g}x`]: 0.35 * sg, [`${g}rz`]: -0.2 * sg, duration: 0.16, ease: 'power3.in'}, t)
    .to(s, {[`${p}x`]: 5.2 * sg, [`${p}y`]: 0.9, [`${p}rz`]: -5 * sg, duration: 0.7, ease: 'power1.out'}, t + 0.13)
    .to(s, {[`${g}x`]: 0, [`${g}rz`]: 0, [`${g}s`]: 1.3, [`${g}ry`]: 0.55 * sg, duration: 0.55, ease: 'back.out(1.5)', ...fin}, t + 0.18);
};
/** Aparta los cascos para dejar el escenario al chiste. */
export const aparta = (tl: TL, s: Duelo, t: number, a: Partial<Duelo> = {ax: -4.6, bx: 4.6}, d = 0.4) => tl.to(s, {...a, duration: d, ease: 'power3.inOut'}, t);

export const useDuelo = (construir: (tl: TL, s: Duelo) => void) => useEstado(INI, construir);

export const poses = (s: Duelo, a: Equipo, b: Equipo, t: number) => [
  {equipo: a, pose: {x: s.ax, y: s.ay + Math.sin(t * 3.1) * 0.035, ry: s.ary + Math.sin(t * 1.7) * 0.06, rx: s.arx, rz: s.arz, s: Math.abs(s.ax) > 4.4 ? 0 : s.as}},
  {equipo: b, pose: {x: s.bx, y: s.by + Math.sin(t * 2.8 + 1) * 0.035, ry: s.bry + Math.sin(t * 1.9 + 2) * 0.06, rx: s.brx, rz: s.brz, s: Math.abs(s.bx) > 4.4 ? 0 : s.bs}},
];
export {useT};
