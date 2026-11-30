// Playbook for the 5-on-5 format. Coordinates are [downfield, lateral] in yards;
// lateral > 0 is the quarterback's right. Formation spots are relative to the ball,
// route points are relative to the player's own starting spot.

export type OffSlot = 'QB' | 'C' | 'X' | 'Z' | 'H';
export type DefSlot = 'DL' | 'LB' | 'CB1' | 'CB2' | 'S';
export const OFF_SLOTS: OffSlot[] = ['QB', 'C', 'X', 'Z', 'H'];
export const DEF_SLOTS: DefSlot[] = ['DL', 'LB', 'CB1', 'CB2', 'S'];
export const RECEIVER_SLOTS: ('X' | 'Z' | 'H')[] = ['X', 'Z', 'H'];

export type Pt = [number, number];

export interface Route { pts: Pt[]; end: 'continue' | 'settle'; block?: boolean }

export interface OffPlay {
  id: string;
  name: string;
  type: 'pass' | 'run';
  tag: string;
  desc: string;
  formation: Record<OffSlot, Pt>;
  routes: Partial<Record<OffSlot, Route>>;
  /** For runs: the ball carrier and his path (relative to the ball spot). */
  runner?: 'H';
  runPath?: Pt[];
  playAction?: boolean;
  /** 0 = quick game, 1 = standard, 2 = deep drop */
  drop: number;
}

export type Assignment =
  | { kind: 'rush' }
  | { kind: 'man'; target: 'X' | 'Z' | 'H' }
  | { kind: 'zone'; anchor: Pt; radius: number }
  | { kind: 'spy' };

export interface DefCall {
  id: string;
  name: string;
  tag: string;
  desc: string;
  align: Record<DefSlot, Pt>;
  assign: Record<DefSlot, Assignment>;
  blitz: boolean;
}

const GUN: Record<OffSlot, Pt> = { QB: [-5, 0], C: [-0.7, 0], X: [-0.8, -14], Z: [-0.8, 13], H: [-5, 1.8] };
const TRIPS: Record<OffSlot, Pt> = { QB: [-5, 0], C: [-0.7, 0], X: [-0.8, -14], Z: [-0.8, 15], H: [-1.2, 8] };
const PISTOL: Record<OffSlot, Pt> = { QB: [-4, 0], C: [-0.7, 0], X: [-0.8, -12], Z: [-0.8, 12], H: [-7, 0] };

export const OFF_PLAYS: OffPlay[] = [
  {
    id: 'slants', name: 'Quick Slants', type: 'pass', tag: 'CORTO', drop: 0, formation: GUN,
    desc: 'Pase rápido. Los abiertos cortan hacia dentro a 4 yardas.',
    routes: { X: { pts: [[4, 0], [10, 6]], end: 'continue' }, Z: { pts: [[4, 0], [10, -6]], end: 'continue' }, H: { pts: [[0.5, 4], [2, 10]], end: 'continue' } },
  },
  {
    id: 'curlflat', name: 'Curl Flat', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'Curls a 10 yardas con el corredor saliendo al flat.',
    routes: { X: { pts: [[11, 0], [9, 1.5]], end: 'settle' }, Z: { pts: [[11, 0], [9, -1.5]], end: 'settle' }, H: { pts: [[0.5, -4], [2, -11]], end: 'continue' } },
  },
  {
    id: 'verts', name: 'Verticals', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: TRIPS,
    desc: 'Tres rutas verticales para estirar la defensa.',
    routes: { X: { pts: [[40, 1]], end: 'continue' }, Z: { pts: [[40, -1]], end: 'continue' }, H: { pts: [[3, -1], [40, -3]], end: 'continue' } },
  },
  {
    id: 'postcorner', name: 'Post Corner', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: GUN,
    desc: 'Post por la izquierda, corner por la derecha, check-down del HB.',
    routes: { X: { pts: [[12, 0], [30, 10]], end: 'continue' }, Z: { pts: [[12, 0], [24, 9]], end: 'continue' }, H: { pts: [[4, -1.5]], end: 'settle' } },
  },
  {
    id: 'mesh', name: 'Mesh Wheel', type: 'pass', tag: 'CORTO', drop: 1, formation: TRIPS,
    desc: 'Cruces cortos que generan bloqueos de rutas y un wheel profundo.',
    routes: { X: { pts: [[3, 0], [5, 26]], end: 'continue' }, Z: { pts: [[5, 0], [6, -26]], end: 'continue' }, H: { pts: [[1, 3], [7, 4], [35, 4]], end: 'continue' } },
  },
  {
    id: 'pashot', name: 'PA Deep Shot', type: 'pass', tag: 'PLAY ACTION', drop: 2, formation: PISTOL, playAction: true,
    desc: 'Finta de carrera para atraer al linebacker; post profundo y comeback.',
    routes: { X: { pts: [[16, 0], [36, 9]], end: 'continue' }, Z: { pts: [[15, 0], [12, 2.5]], end: 'settle' }, H: { pts: [[2.5, 0.8], [3, -3], [6, -8]], end: 'continue' } },
  },
  {
    id: 'dive', name: 'HB Dive', type: 'run', tag: 'CARRERA', drop: 0, formation: PISTOL, runner: 'H',
    desc: 'Carrera por dentro detrás del centro. Los abiertos bloquean.',
    runPath: [[-3, 0.6], [1, 1.2], [6, 1.5]],
    routes: { X: { pts: [[4, 2]], end: 'settle', block: true }, Z: { pts: [[4, -2]], end: 'settle', block: true } },
  },
  {
    id: 'toss', name: 'HB Toss', type: 'run', tag: 'CARRERA', drop: 0, formation: GUN, runner: 'H',
    desc: 'Carrera al exterior. Gana la esquina antes que la defensa.',
    runPath: [[-5.5, 5], [-2.5, 11], [4, 14]],
    routes: { X: { pts: [[6, 5]], end: 'settle', block: true }, Z: { pts: [[3, -2]], end: 'settle', block: true } },
  },
];

const BASE_ALIGN = (cbDepth: number, sDepth: number): Record<DefSlot, Pt> => ({
  DL: [1, 0.4], LB: [5, 0], CB1: [cbDepth, -14], CB2: [cbDepth, 13], S: [sDepth, 0],
});

export const DEF_CALLS: DefCall[] = [
  {
    id: 'cover1', name: 'Cover 1 Man', tag: 'MAN', blitz: false, desc: 'Marcaje individual con un safety profundo de ayuda.',
    align: BASE_ALIGN(5, 13),
    assign: { DL: { kind: 'rush' }, LB: { kind: 'man', target: 'H' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'zone', anchor: [16, 0], radius: 16 } },
  },
  {
    id: 'cover3', name: 'Cover 3 Zone', tag: 'ZONA', blitz: false, desc: 'Tercios profundos. Fuerte contra el pase largo.',
    align: BASE_ALIGN(8, 13),
    assign: { DL: { kind: 'rush' }, LB: { kind: 'zone', anchor: [6, 0], radius: 10 }, CB1: { kind: 'zone', anchor: [15, -15], radius: 11 }, CB2: { kind: 'zone', anchor: [15, 15], radius: 11 }, S: { kind: 'zone', anchor: [17, 0], radius: 12 } },
  },
  {
    id: 'cover2', name: 'Cover 2 Invert', tag: 'ZONA', blitz: false, desc: 'Dos esquinas en mitades profundas; LB y safety cierran por debajo.',
    align: { DL: [1, 0.4], LB: [5, -2], CB1: [7, -13], CB2: [7, 12], S: [7, 3] },
    assign: { DL: { kind: 'rush' }, LB: { kind: 'zone', anchor: [6, -6], radius: 9 }, CB1: { kind: 'zone', anchor: [16, -11], radius: 13 }, CB2: { kind: 'zone', anchor: [16, 11], radius: 13 }, S: { kind: 'zone', anchor: [7, 6], radius: 9 } },
  },
  {
    id: 'blitz', name: 'Zero Blitz', tag: 'BLITZ', blitz: true, desc: 'El linebacker presiona. Todo en marcaje sin ayuda.',
    align: { DL: [1, 0.4], LB: [3, -1.5], CB1: [3, -14], CB2: [3, 13], S: [7, 0] },
    assign: { DL: { kind: 'rush' }, LB: { kind: 'rush' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'man', target: 'H' } },
  },
  {
    id: 'runstop', name: 'Run Stop', tag: 'CARRERA', blitz: false, desc: 'Safety en la caja y LB espía. Contra la carrera.',
    align: { DL: [1, 0.4], LB: [4, 0], CB1: [5, -14], CB2: [5, 13], S: [7, 2] },
    assign: { DL: { kind: 'rush' }, LB: { kind: 'spy' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'zone', anchor: [5, 0], radius: 9 } },
  },
  {
    id: 'prevent', name: 'Prevent', tag: 'ZONA', blitz: false, desc: 'Todos profundos. No permitas el big play.',
    align: { DL: [1, 0.4], LB: [8, 0], CB1: [10, -14], CB2: [10, 13], S: [20, 0] },
    assign: { DL: { kind: 'rush' }, LB: { kind: 'zone', anchor: [11, 0], radius: 12 }, CB1: { kind: 'zone', anchor: [22, -13], radius: 12 }, CB2: { kind: 'zone', anchor: [22, 13], radius: 12 }, S: { kind: 'zone', anchor: [30, 0], radius: 14 } },
  },
];

export const playById = (id: string) => OFF_PLAYS.find((p) => p.id === id) ?? OFF_PLAYS[0];
export const defById = (id: string) => DEF_CALLS.find((p) => p.id === id) ?? DEF_CALLS[0];
