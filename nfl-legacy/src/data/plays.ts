// Playbook for the 7-on-7 format. Coordinates are [downfield, lateral] in yards;
// lateral > 0 is the quarterback's right. Formation spots are relative to the ball,
// route points are relative to the player's own starting spot (run paths: relative to the ball).
//
// Offense: QB, C (center), G (left guard), X (split end, left), Z (flanker, right), Y (tight end), H (running back)
// Defense: DL1, DL2, LB1, LB2, CB1 (covers X side), CB2 (covers Z side), S

export type OffSlot = 'QB' | 'C' | 'G' | 'X' | 'Z' | 'Y' | 'H';
export type DefSlot = 'DL1' | 'DL2' | 'LB1' | 'LB2' | 'CB1' | 'CB2' | 'S';
export type ReceiverSlot = 'X' | 'Z' | 'Y' | 'H';
export const OFF_SLOTS: OffSlot[] = ['QB', 'C', 'G', 'X', 'Z', 'Y', 'H'];
export const DEF_SLOTS: DefSlot[] = ['DL1', 'DL2', 'LB1', 'LB2', 'CB1', 'CB2', 'S'];
export const RECEIVER_SLOTS: ReceiverSlot[] = ['X', 'Z', 'Y', 'H'];
export const LINE_SLOTS: OffSlot[] = ['C', 'G'];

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
  /** Runs: who carries, his path (relative to the ball) and how he gets the ball. */
  runner?: 'H' | 'QB';
  runPath?: Pt[];
  handoff?: 'hand' | 'pitch';
  /** Draw plays: the back waits this long (selling pass) before taking the handoff. */
  runDelay?: number;
  playAction?: boolean;
  /** 0 = quick game, 1 = standard, 2 = deep drop */
  drop: number;
}

export type Assignment =
  | { kind: 'rush' }
  | { kind: 'man'; target: ReceiverSlot }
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

const LINE = { C: [-0.7, 0] as Pt, G: [-0.7, -1.5] as Pt };
const GUN: Record<OffSlot, Pt> = { QB: [-5, 0], ...LINE, X: [-0.8, -15], Z: [-0.8, 14], Y: [-0.9, 3], H: [-5, -1.8] };
const GUN_FLEX: Record<OffSlot, Pt> = { ...GUN, Y: [-1.2, 8], H: [-5, 1.8] };
const PISTOL: Record<OffSlot, Pt> = { QB: [-4, 0], ...LINE, X: [-0.8, -13], Z: [-0.8, 13], Y: [-0.9, 3], H: [-7, 0] };
const SINGLEBACK: Record<OffSlot, Pt> = { QB: [-1.3, 0], ...LINE, X: [-0.8, -14], Z: [-0.8, 13], Y: [-0.9, 2.2], H: [-5.5, 0] };

const blockAt = (dx: number, dl: number): Route => ({ pts: [[dx, dl]], end: 'settle', block: true });

export const OFF_PLAYS: OffPlay[] = [
  // ------------------------------------------------------------- passing
  {
    id: 'slants', name: 'Quick Slants', type: 'pass', tag: 'CORTO', drop: 0, formation: GUN,
    desc: 'Pase rápido: slants de los abiertos, stick del TE, flat del HB.',
    routes: { X: { pts: [[4, 0], [10, 6]], end: 'continue' }, Z: { pts: [[4, 0], [10, -6]], end: 'continue' }, Y: { pts: [[6, 0]], end: 'settle' }, H: { pts: [[0.5, -4], [2, -10]], end: 'continue' } },
  },
  {
    id: 'curlflat', name: 'Curl Flat', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'Curls a 10 yardas, drag del TE por debajo y HB al flat.',
    routes: { X: { pts: [[11, 0], [9, 1.5]], end: 'settle' }, Z: { pts: [[11, 0], [9, -1.5]], end: 'settle' }, Y: { pts: [[2, 0], [5, -10]], end: 'continue' }, H: { pts: [[0.5, 4], [2, 14]], end: 'continue' } },
  },
  {
    id: 'teseam', name: 'TE Seam', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'El tight end ataca la costura entre safeties; outs por fuera.',
    routes: { X: { pts: [[8, 0], [9, -5]], end: 'continue' }, Z: { pts: [[8, 0], [9, 5]], end: 'continue' }, Y: { pts: [[4, 0.5], [32, -1]], end: 'continue' }, H: { pts: [[0.5, -4], [2, -10]], end: 'continue' } },
  },
  {
    id: 'verts', name: 'Four Verticals', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: GUN_FLEX,
    desc: 'Cuatro amenazas profundas; el HB queda como check-down.',
    routes: { X: { pts: [[40, 1]], end: 'continue' }, Z: { pts: [[40, -1]], end: 'continue' }, Y: { pts: [[3, 0], [40, -2]], end: 'continue' }, H: { pts: [[3, -1]], end: 'settle' } },
  },
  {
    id: 'postcorner', name: 'Post Corner', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: GUN,
    desc: 'Post por la izquierda, corner por la derecha, out del TE.',
    routes: { X: { pts: [[12, 0], [30, 10]], end: 'continue' }, Z: { pts: [[12, 0], [24, 9]], end: 'continue' }, Y: { pts: [[8, 0], [9, 7]], end: 'continue' }, H: { pts: [[4, -1.5]], end: 'settle' } },
  },
  {
    id: 'mesh', name: 'Mesh Wheel', type: 'pass', tag: 'CORTO', drop: 1, formation: GUN_FLEX,
    desc: 'Cruces cortos, corner del TE y wheel profundo del HB.',
    routes: { X: { pts: [[3, 0], [5, 26]], end: 'continue' }, Z: { pts: [[5, 0], [6, -26]], end: 'continue' }, Y: { pts: [[10, 0], [20, 8]], end: 'continue' }, H: { pts: [[1, 4], [7, 5], [35, 5]], end: 'continue' } },
  },
  {
    id: 'pashot', name: 'PA Deep Shot', type: 'pass', tag: 'PLAY ACTION', drop: 2, formation: SINGLEBACK, playAction: true,
    desc: 'Finta de carrera: el TE se escapa cruzando y el X va profundo.',
    routes: { X: { pts: [[16, 0], [36, 9]], end: 'continue' }, Z: { pts: [[15, 0], [12, 2.5]], end: 'settle' }, Y: { pts: [[1.5, 0], [4, -7], [6, -16]], end: 'continue' }, H: { pts: [[4.5, 0.6], [4.8, 3]], end: 'settle' } },
  },
  // ------------------------------------------------------------- running
  {
    id: 'zone', name: 'Inside Zone', type: 'run', tag: 'CARRERA', drop: 0, formation: SINGLEBACK, runner: 'H', handoff: 'hand',
    desc: 'Carrera por dentro. Lee el bloqueo y corta hacia el hueco.',
    runPath: [[-2.6, 0.5], [1, 1.5], [7, 2]],
    routes: { X: blockAt(4, 2), Z: blockAt(4, -2), Y: blockAt(1, 0) },
  },
  {
    id: 'power', name: 'Power O', type: 'run', tag: 'CARRERA', drop: 0, formation: SINGLEBACK, runner: 'H', handoff: 'hand',
    desc: 'Carrera de potencia por el lado del tight end.',
    runPath: [[-2.6, 1], [0.5, 4], [8, 5]],
    routes: { X: blockAt(5, 4), Z: blockAt(3, -2), Y: blockAt(1.5, 0.5) },
  },
  {
    id: 'counter', name: 'Counter', type: 'run', tag: 'CARRERA', drop: 0, formation: PISTOL, runner: 'H', handoff: 'hand',
    desc: 'Paso falso a la izquierda y contraataque por la derecha.',
    runPath: [[-5, -1.6], [-3, 1.5], [1, 3.8], [8, 5.5]],
    routes: { X: blockAt(5, 5), Z: blockAt(3, -3), Y: blockAt(1.5, 1) },
  },
  {
    id: 'toss', name: 'HB Toss', type: 'run', tag: 'CARRERA', drop: 0, formation: GUN, runner: 'H', handoff: 'pitch',
    desc: 'Pitch al exterior. Gana la esquina antes que la defensa.',
    runPath: [[-5.5, 5], [-2.5, 11], [4, 14]],
    routes: { X: blockAt(6, 6), Z: blockAt(3, -3), Y: blockAt(2, 3) },
  },
  {
    id: 'draw', name: 'HB Draw', type: 'run', tag: 'CARRERA', drop: 1, formation: GUN, runner: 'H', handoff: 'hand', runDelay: 0.55,
    desc: 'Parece pase: los receptores se van y el HB recibe tarde por el medio.',
    runPath: [[-5.4, -0.6], [-2, -0.2], [2, 0], [9, 0.5]],
    routes: { X: { pts: [[14, 0]], end: 'continue' }, Z: { pts: [[14, 0]], end: 'continue' }, Y: blockAt(1, 0) },
  },
  {
    id: 'qbkeep', name: 'QB Bootleg', type: 'run', tag: 'QB CARRERA', drop: 0, formation: GUN, runner: 'QB',
    desc: 'Finta al HB y el QB se la queda corriendo por el lado contrario.',
    runPath: [[-4.5, -3], [-0.5, -7], [6, -9]],
    routes: { X: blockAt(5, 3), Z: blockAt(3, -3), Y: blockAt(1, -1), H: { pts: [[-4.5, 2], [0, 4]], end: 'settle', block: true } },
  },
];

const ALIGN = (cbDepth: number, sDepth: number): Record<DefSlot, Pt> => ({
  DL1: [1, -1], DL2: [1, 1.9], LB1: [5, -3], LB2: [5, 3], CB1: [cbDepth, -14], CB2: [cbDepth, 13], S: [sDepth, 0],
});
const RUSH: Assignment = { kind: 'rush' };

export const DEF_CALLS: DefCall[] = [
  {
    id: 'cover1', name: 'Cover 1 Man', tag: 'MAN', blitz: false, desc: 'Marcaje individual con un safety profundo de ayuda.',
    align: ALIGN(5, 13),
    assign: { DL1: RUSH, DL2: RUSH, LB1: { kind: 'man', target: 'H' }, LB2: { kind: 'man', target: 'Y' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'zone', anchor: [16, 0], radius: 16 } },
  },
  {
    id: 'cover3', name: 'Cover 3 Zone', tag: 'ZONA', blitz: false, desc: 'Tercios profundos y dos hooks. Fuerte contra el pase largo.',
    align: ALIGN(8, 13),
    assign: { DL1: RUSH, DL2: RUSH, LB1: { kind: 'zone', anchor: [6, -7], radius: 9 }, LB2: { kind: 'zone', anchor: [6, 7], radius: 9 }, CB1: { kind: 'zone', anchor: [15, -15], radius: 11 }, CB2: { kind: 'zone', anchor: [15, 15], radius: 11 }, S: { kind: 'zone', anchor: [17, 0], radius: 12 } },
  },
  {
    id: 'cover2', name: 'Cover 2 Invert', tag: 'ZONA', blitz: false, desc: 'Esquinas en mitades profundas; LBs y safety cierran por debajo.',
    align: { DL1: [1, -1], DL2: [1, 1.9], LB1: [5, -4], LB2: [5, 4], CB1: [7, -13], CB2: [7, 12], S: [8, 0] },
    assign: { DL1: RUSH, DL2: RUSH, LB1: { kind: 'zone', anchor: [6, -7], radius: 9 }, LB2: { kind: 'zone', anchor: [6, 7], radius: 9 }, CB1: { kind: 'zone', anchor: [16, -11], radius: 13 }, CB2: { kind: 'zone', anchor: [16, 11], radius: 13 }, S: { kind: 'zone', anchor: [9, 0], radius: 9 } },
  },
  {
    id: 'blitz', name: 'Zero Blitz', tag: 'BLITZ', blitz: true, desc: 'Tres a por el QB. Todos en marcaje, sin ayuda profunda.',
    align: { DL1: [1, -1], DL2: [1, 1.9], LB1: [3, -2.5], LB2: [5, 2], CB1: [3, -14], CB2: [3, 13], S: [7, 3] },
    assign: { DL1: RUSH, DL2: RUSH, LB1: RUSH, LB2: { kind: 'man', target: 'H' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'man', target: 'Y' } },
  },
  {
    id: 'firezone', name: 'Fire Zone', tag: 'BLITZ', blitz: true, desc: 'Blitz del LB mientras un liniero cae en cobertura. Confunde al QB.',
    align: { DL1: [1, -1], DL2: [1, 1.9], LB1: [5, -3], LB2: [3.5, 2.5], CB1: [8, -14], CB2: [8, 13], S: [14, 0] },
    assign: { DL1: RUSH, DL2: { kind: 'zone', anchor: [4, 4], radius: 7 }, LB1: { kind: 'zone', anchor: [6, -6], radius: 9 }, LB2: RUSH, CB1: { kind: 'zone', anchor: [15, -15], radius: 11 }, CB2: { kind: 'zone', anchor: [15, 15], radius: 11 }, S: { kind: 'zone', anchor: [17, 0], radius: 12 } },
  },
  {
    id: 'runstop', name: 'Run Stop', tag: 'CARRERA', blitz: false, desc: 'Safety en la caja y LB espía. Contra la carrera.',
    align: { DL1: [1, -1], DL2: [1, 1.9], LB1: [4, -1.5], LB2: [4, 3], CB1: [5, -14], CB2: [5, 13], S: [7, 1] },
    assign: { DL1: RUSH, DL2: RUSH, LB1: { kind: 'spy' }, LB2: { kind: 'zone', anchor: [4, 2], radius: 8 }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, S: { kind: 'zone', anchor: [6, 0], radius: 9 } },
  },
  {
    id: 'prevent', name: 'Prevent', tag: 'ZONA', blitz: false, desc: 'Todos profundos. No permitas el big play.',
    align: { DL1: [1, -1], DL2: [1, 1.9], LB1: [8, -6], LB2: [8, 6], CB1: [10, -14], CB2: [10, 13], S: [20, 0] },
    assign: { DL1: RUSH, DL2: RUSH, LB1: { kind: 'zone', anchor: [11, -7], radius: 12 }, LB2: { kind: 'zone', anchor: [11, 7], radius: 12 }, CB1: { kind: 'zone', anchor: [22, -13], radius: 12 }, CB2: { kind: 'zone', anchor: [22, 13], radius: 12 }, S: { kind: 'zone', anchor: [30, 0], radius: 14 } },
  },
];

export const playById = (id: string) => OFF_PLAYS.find((p) => p.id === id) ?? OFF_PLAYS[0];
export const defById = (id: string) => DEF_CALLS.find((p) => p.id === id) ?? DEF_CALLS[0];
