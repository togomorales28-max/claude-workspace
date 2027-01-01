import type {ReactNode} from 'react';
import type {Look} from '../motor/Post';
import type {V} from '../lib';
export type Toma = {p: V; m: V; fov?: number; giro?: number; sube?: number};
/** u: segundos desde el corte · d: duración del plano · t: segundo del video */
export type Plano = {cam: (u: number, d: number, t: number) => Toma; look?: (u: number, d: number, t: number) => Partial<Look>; luz?: (u: number, d: number, t: number) => {luz?: number; flash?: number; haces?: number; rojo?: number; exterior?: boolean}; sol?: (u: number, d: number, t: number) => {m?: V; dir?: V; i?: number; color?: string; radio?: number}; env?: number; a3d: (u: number, d: number, t: number) => ReactNode; dom?: (u: number, d: number, t: number) => ReactNode; sinEstadio?: boolean; sinSub?: boolean; firma?: (u: number, d: number) => number; subY?: number; entra?: 'latigo' | 'zoom' | 'corte' | 'destello' | 'arriba'};
