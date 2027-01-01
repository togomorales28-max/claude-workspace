// Jugadas: formación 11 contra 11, movimiento por rutas y fichas. z crece hacia la zona de anotación (dir = 1).
import {azar, cl, mix, suave, type V} from '../lib';
import {Ficha, type Eq, type PFicha} from './Objetos';

export type J = {id: string; eq: Eq; x: number; z: number; n?: string; P?: [number, number][]; /** retraso y duración en k */ k0?: number; kd?: number; aro?: number; lado?: number; aroC?: string};
const OF: [string, number, number][] = [['LT', -3.6, -1], ['LG', -1.8, -0.9], ['C', 0, -0.8], ['RG', 1.8, -0.9], ['RT', 3.6, -1], ['TE', 5.6, -1.1], ['QB', 0, -5.2], ['RB', -2, -5.6], ['X', -15, -1], ['Z', 15.5, -1.6], ['S', -9, -1.6]];
const DF: [string, number, number][] = [['DE1', -4.6, 1], ['DT1', -1.5, 1], ['DT2', 1.4, 1], ['DE2', 5, 1], ['LB1', -3.4, 4.6], ['LB2', 0.5, 4.8], ['LB3', 4.6, 4.4], ['CB1', -15, 6], ['CB2', 15.5, 6.4], ['N', -9, 5], ['SF', 2, 11]];
/** arma la formación en la yarda los; M da número, ruta (relativa a los) y énfasis por jugador */
export const formacion = (at: Eq, los: number, M: Record<string, Partial<J>> = {}, sin: string[] = []): J[] => {
  const df: Eq = at === 'CIN' ? 'BAL' : 'CIN';
  return [...OF.map(([id, x, z]) => ({id, eq: at, x, z})), ...DF.map(([id, x, z]) => ({id, eq: df, x, z}))].filter((j) => !sin.includes(j.id)).map((j) => { const m = M[j.id] ?? {}, x = m.x ?? j.x, z = m.z ?? j.z; return {...j, ...m, x, z: los + z, P: m.P?.map(([a, b]) => [a, los + b] as [number, number])} as J; });
};
/** posición con k 0..1: sale con inercia y frena al llegar */
export const pos = (j: J, k: number): {p: V; a: number} => {
  const base = j.eq; const P: [number, number][] = [[j.x, j.z], ...(j.P ?? [])]; const q = cl((k - (j.k0 ?? 0)) / (j.kd ?? 1 - (j.k0 ?? 0))), e = q < 0.25 ? 2 * q * q * 1.143 : 0.1429 + (q - 0.25) * 1.143;
  let L = 0; const S = P.slice(1).map((b, i) => { const l = Math.hypot(b[0] - P[i][0], b[1] - P[i][1]); L += l; return l; }); let d = cl(e) * L, i = 0; while (i < S.length - 1 && d > S[i]) { d -= S[i]; i++; }
  const a = P[i], b = P[i + 1] ?? a, u = S[i] ? cl(d / S[i]) : 0, nx = P[i + 2] ?? b, w = suave((u - 0.7) / 0.3) * 0.5; // giro anticipado
  const dx = b[0] - a[0] + (nx[0] - b[0]) * w, dz = b[1] - a[1] + (nx[1] - b[1]) * w, t = Math.sin(k * 60 + azar(j.x) * 9) * 0.02;
  return {p: [mix(a[0], b[0], u) + t, 0, mix(a[1], b[1], u)], a: q > 0 && q < 1 && (dx || dz) ? Math.atan2(dx, dz) : S.length && q >= 1 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : j.aroC === 'mira' ? 0 : base === j.eq && j.z <= 999 ? (j as J & {a0?: number}).a0 ?? 0 : 0};
};
/** dibuja todas las fichas; los defensivos sin ruta miran hacia la ofensiva */
export const Fichas: React.FC<{F: J[]; k: number; s?: number; extra?: (j: J, p: V) => Partial<PFicha> | null; at: Eq}> = ({F, k, s = 0.72, extra, at}) => <>{F.map((j) => { const q = pos(j, k), quieto = !j.P || k <= (j.k0 ?? 0), e = extra?.(j, q.p); if (e === null) return null;
  return <Ficha key={j.id} eq={j.eq} p={q.p} giro={quieto ? (j.eq === at ? 0 : Math.PI) : q.a} s={s} n={j.n} aro={j.aro} lado={j.lado} {...e} />; })}</>;
