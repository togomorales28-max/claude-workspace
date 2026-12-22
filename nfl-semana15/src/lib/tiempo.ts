import {useCurrentFrame} from 'remotion';
import TIEMPOS from '../data/tiempos.json';
import {FPS} from './marca';

export type Palabra = {w: string; ini: number; fin: number; clave: boolean; linea: number};
export type Seg = {dur: number; palabras: Palabra[]};
const T = TIEMPOS as unknown as Record<string, Seg | undefined>;

export const segmento = (id: string): Seg | undefined => T[id];
export const frames = (id: string) => Math.round((T[id]?.dur ?? 0) * FPS);

const limpia = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Segundo en que se pronuncia la n-ésima aparición de una palabra. Falla si no existe: así un cambio de guion no desincroniza en silencio. */
export const cue = (id: string, palabra: string, n = 0, borde: 'ini' | 'fin' = 'ini'): number => {
  const hits = (T[id]?.palabras ?? []).filter((p) => limpia(p.w) === limpia(palabra));
  if (!hits[n]) throw new Error(`cue: "${palabra}" #${n} no existe en ${id}`);
  return hits[n][borde];
};

export const useT = () => useCurrentFrame() / FPS;

/** Cortes de cámara: inicio de palabra más cercano a cada ~2 s. */
export const cortes = (id: string, paso = 2): number[] => {
  const s = T[id];
  if (!s) return [0];
  const out = [0];
  let obj = paso;
  while (obj < s.dur - 0.9) {
    const ini = s.palabras.map((p) => p.ini).filter((x) => x > out[out.length - 1] + 1.1);
    const c = ini.length ? ini.reduce((a, b) => (Math.abs(b - obj) < Math.abs(a - obj) ? b : a)) : obj;
    const usar = Math.abs(c - obj) < 0.7 ? c : obj;
    if (usar < s.dur - 0.8) out.push(usar);
    obj = usar + paso;
  }
  return out;
};
