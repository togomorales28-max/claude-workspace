// Playbook for 11-on-11 football. Coordinates are [downfield, lateral] in yards;
// lateral > 0 is the quarterback's right. Formation spots are relative to the ball,
// route points are relative to the player's own starting spot (run paths: relative to the ball).
//
// Offense (11 personnel): QB, LT, LG, C, RG, RT, X (split end, left), Z (flanker, right), W (slot), Y (tight end), H (running back)
// Defense (4-3): DE1, DT1, DT2, DE2, LB1 (Will), LB2 (Mike), LB3 (Sam), CB1 (X side), CB2 (Z side), FS, SS

export type OffSlot = 'QB' | 'LT' | 'LG' | 'C' | 'RG' | 'RT' | 'X' | 'Z' | 'W' | 'Y' | 'H';
export type DefSlot = 'DE1' | 'DT1' | 'DT2' | 'DE2' | 'LB1' | 'LB2' | 'LB3' | 'CB1' | 'CB2' | 'FS' | 'SS';
export type ReceiverSlot = 'X' | 'Z' | 'W' | 'Y' | 'H';
export const OFF_SLOTS: OffSlot[] = ['QB', 'LT', 'LG', 'C', 'RG', 'RT', 'X', 'Z', 'W', 'Y', 'H'];
export const DEF_SLOTS: DefSlot[] = ['DE1', 'DT1', 'DT2', 'DE2', 'LB1', 'LB2', 'LB3', 'CB1', 'CB2', 'FS', 'SS'];
/** Pass targets in button order: ✕ ○ □ △ R1 */
export const RECEIVER_SLOTS: ReceiverSlot[] = ['X', 'Z', 'W', 'Y', 'H'];
export const LINE_SLOTS: OffSlot[] = ['LT', 'LG', 'C', 'RG', 'RT'];
export const RECEIVER_LABELS: Record<ReceiverSlot, string> = { X: 'WR', Z: 'WR', W: 'SLOT', Y: 'TE', H: 'RB' };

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

const LINE: Record<'LT' | 'LG' | 'C' | 'RG' | 'RT', Pt> = { LT: [-0.7, -2.6], LG: [-0.7, -1.3], C: [-0.7, 0], RG: [-0.7, 1.3], RT: [-0.7, 2.6] };
const GUN: Record<OffSlot, Pt> = { QB: [-5, 0], ...LINE, X: [-0.8, -17], Z: [-0.8, 16], W: [-1.2, -9], Y: [-0.9, 3.9], H: [-5, -1.8] };
const TRIPS: Record<OffSlot, Pt> = { ...GUN, W: [-1.2, 10], Z: [-0.8, 17], H: [-5, -1.8] };
const SINGLEBACK: Record<OffSlot, Pt> = { QB: [-1.2, 0], ...LINE, X: [-0.8, -16], Z: [-0.8, 15], W: [-1.2, -9], Y: [-0.9, 3.9], H: [-5.5, 0] };
const PISTOL: Record<OffSlot, Pt> = { QB: [-4, 0], ...LINE, X: [-0.8, -16], Z: [-0.8, 15], W: [-1.2, -9], Y: [-0.9, 3.9], H: [-6.8, 0] };

const blockAt = (dx: number, dl: number): Route => ({ pts: [[dx, dl]], end: 'settle', block: true });
const RUN_BLOCK = { X: blockAt(4, 2), Z: blockAt(4, -2), W: blockAt(3, 3), Y: blockAt(1, 0.3) };

export const OFF_PLAYS: OffPlay[] = [
  // ------------------------------------------------------------- running
  {
    id: 'zone', name: 'Inside Zone', type: 'run', tag: 'CARRERA', drop: 0, formation: SINGLEBACK, runner: 'H', handoff: 'hand',
    desc: 'La base del juego terrestre. Lee el bloqueo y corta por el hueco.',
    runPath: [[-3.1, 0.6], [1, 1.3], [7, 2]], routes: RUN_BLOCK,
  },
  {
    id: 'outzone', name: 'Outside Zone', type: 'run', tag: 'CARRERA', drop: 0, formation: SINGLEBACK, runner: 'H', handoff: 'hand',
    desc: 'Estirada hacia la banda del TE. Si se cierra el exterior, corta hacia dentro.',
    runPath: [[-3.4, 1.8], [-1, 6], [6, 8]], routes: { ...RUN_BLOCK, Y: blockAt(1, 2) },
  },
  {
    id: 'power', name: 'Power O', type: 'run', tag: 'CARRERA', drop: 0, formation: SINGLEBACK, runner: 'H', handoff: 'hand',
    desc: 'Carrera de potencia entre el guard y el tackle derechos.',
    runPath: [[-3.1, 1], [0.5, 3.2], [8, 4]], routes: RUN_BLOCK,
  },
  {
    id: 'counter', name: 'Counter', type: 'run', tag: 'CARRERA', drop: 0, formation: PISTOL, runner: 'H', handoff: 'hand',
    desc: 'Paso falso a la izquierda y contraataque por la derecha.',
    runPath: [[-5.6, -1.6], [-3.4, 1.5], [1, 3.5], [8, 5]], routes: RUN_BLOCK,
  },
  {
    id: 'toss', name: 'HB Toss', type: 'run', tag: 'CARRERA', drop: 0, formation: GUN, runner: 'H', handoff: 'pitch',
    desc: 'Pitch al exterior. Gana la esquina antes que la defensa.',
    runPath: [[-5.5, 6], [-2.5, 12], [4, 15]], routes: { X: blockAt(4, 4), Z: blockAt(6, -3), W: blockAt(3, 6), Y: blockAt(2, 3) },
  },
  {
    id: 'draw', name: 'HB Draw', type: 'run', tag: 'CARRERA', drop: 1, formation: GUN, runner: 'H', handoff: 'hand', runDelay: 0.55,
    desc: 'Parece pase: los receptores se van y el HB recibe tarde por el medio.',
    runPath: [[-5.4, -0.6], [-2, -0.2], [2, 0], [9, 0.5]],
    routes: { X: { pts: [[14, 0]], end: 'continue' }, Z: { pts: [[14, 0]], end: 'continue' }, W: { pts: [[12, 0]], end: 'continue' }, Y: blockAt(1, 0) },
  },
  {
    id: 'sneak', name: 'QB Sneak', type: 'run', tag: 'QB · CORTA', drop: 0, formation: SINGLEBACK, runner: 'QB',
    desc: 'El QB se lanza detrás del centro. Para 1 yarda o gol cercano.',
    runPath: [[0.3, 0.3], [3, 0.4]], routes: RUN_BLOCK,
  },
  {
    id: 'qbkeep', name: 'QB Bootleg', type: 'run', tag: 'QB CARRERA', drop: 0, formation: GUN, runner: 'QB',
    desc: 'Finta al HB y el QB se la queda corriendo por el lado contrario.',
    runPath: [[-4.5, -3], [-0.5, -7], [6, -9]],
    routes: { ...RUN_BLOCK, H: { pts: [[-4.5, 2], [0, 4]], end: 'settle', block: true } },
  },
  // ------------------------------------------------------------- passing
  {
    id: 'slants', name: 'Quick Slants', type: 'pass', tag: 'CORTO', drop: 0, formation: GUN,
    desc: 'Pase rápido: slants por fuera, out del slot, stick del TE.',
    routes: { X: { pts: [[4, 0], [10, 6]], end: 'continue' }, Z: { pts: [[4, 0], [10, -6]], end: 'continue' }, W: { pts: [[5, 0], [6, -5]], end: 'continue' }, Y: { pts: [[6, 0]], end: 'settle' }, H: { pts: [[3, 1]], end: 'settle' } },
  },
  {
    id: 'curlflat', name: 'Curl Flat', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'Curls a 10 yardas con el slot y el HB a los flats.',
    routes: { X: { pts: [[11, 0], [9, 1.5]], end: 'settle' }, Z: { pts: [[11, 0], [9, -1.5]], end: 'settle' }, W: { pts: [[3, -3], [4, -9]], end: 'continue' }, Y: { pts: [[2, 0], [5, -10]], end: 'continue' }, H: { pts: [[0.5, 4], [2, 14]], end: 'continue' } },
  },
  {
    id: 'teseam', name: 'TE Seam', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'El tight end ataca la costura entre safeties; dig del slot.',
    routes: { X: { pts: [[8, 0], [9, -5]], end: 'continue' }, Z: { pts: [[8, 0], [9, 5]], end: 'continue' }, W: { pts: [[10, 0], [12, 6]], end: 'continue' }, Y: { pts: [[4, 0.5], [32, -1]], end: 'continue' } },
  },
  {
    id: 'verts', name: 'Four Verticals', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: TRIPS,
    desc: 'Cuatro amenazas profundas; el HB protege y sale de check-down.',
    routes: { X: { pts: [[40, 1]], end: 'continue' }, Z: { pts: [[40, -1]], end: 'continue' }, W: { pts: [[3, 0], [40, -1.5]], end: 'continue' }, Y: { pts: [[3, 0], [38, -3]], end: 'continue' } },
  },
  {
    id: 'postcorner', name: 'Post Corner', type: 'pass', tag: 'PROFUNDO', drop: 2, formation: GUN,
    desc: 'Post por la izquierda, corner por la derecha, dig del slot.',
    routes: { X: { pts: [[12, 0], [30, 10]], end: 'continue' }, Z: { pts: [[12, 0], [24, 9]], end: 'continue' }, W: { pts: [[12, 0], [13, 9]], end: 'continue' }, Y: { pts: [[8, 0], [9, 7]], end: 'continue' } },
  },
  {
    id: 'mesh', name: 'Mesh Wheel', type: 'pass', tag: 'CORTO', drop: 1, formation: GUN,
    desc: 'Cruces cortos, corner del slot y wheel profundo del HB.',
    routes: { X: { pts: [[3, 0], [5, 26]], end: 'continue' }, Z: { pts: [[5, 0], [6, -26]], end: 'continue' }, W: { pts: [[10, 0], [20, -8]], end: 'continue' }, Y: { pts: [[7, 0]], end: 'settle' }, H: { pts: [[1, -4], [7, -5], [35, -5]], end: 'continue' } },
  },
  {
    id: 'pashot', name: 'PA Deep Shot', type: 'pass', tag: 'PLAY ACTION', drop: 2, formation: SINGLEBACK, playAction: true,
    desc: 'Finta de carrera: post profundo, cruce del slot y el TE escapando.',
    routes: { X: { pts: [[16, 0], [36, 9]], end: 'continue' }, Z: { pts: [[15, 0], [12, 2.5]], end: 'settle' }, W: { pts: [[12, 0], [16, 18]], end: 'continue' }, Y: { pts: [[1.5, 0], [4, -7], [6, -16]], end: 'continue' }, H: { pts: [[4.5, 0.6], [4.8, 3]], end: 'settle' } },
  },
  {
    id: 'smash', name: 'Smash', type: 'pass', tag: 'MEDIO', drop: 1, formation: GUN,
    desc: 'Hitch corto por fuera y corner del slot: castiga la Cover 2.',
    routes: { X: { pts: [[5, 0], [4, 0.5]], end: 'settle' }, Z: { pts: [[5, 0], [4, -0.5]], end: 'settle' }, W: { pts: [[10, 0], [20, -8]], end: 'continue' }, Y: { pts: [[10, 0], [20, 8]], end: 'continue' }, H: { pts: [[0.5, -4], [2, -10]], end: 'continue' } },
  },
];

const ALIGN = (cbDepth: number, fsDepth: number): Record<DefSlot, Pt> => ({
  DE1: [1, -3.9], DT1: [1, -0.7], DT2: [1, 1.3], DE2: [1, 4.6],
  LB1: [4.5, -4], LB2: [4.5, 0], LB3: [4.5, 4], CB1: [cbDepth, -17], CB2: [cbDepth, 16], FS: [fsDepth, 2], SS: [8, -6],
});
const RUSH: Assignment = { kind: 'rush' };
const DL4 = { DE1: RUSH, DT1: RUSH, DT2: RUSH, DE2: RUSH };

export const DEF_CALLS: DefCall[] = [
  {
    id: 'cover3', name: 'Cover 3 Zone', tag: 'ZONA', blitz: false, desc: 'Tercios profundos, tres hooks y el SS al flat. La más equilibrada.',
    align: ALIGN(8, 13),
    assign: { ...DL4, LB1: { kind: 'zone', anchor: [6, -8], radius: 9 }, LB2: { kind: 'zone', anchor: [7, 0], radius: 8 }, LB3: { kind: 'zone', anchor: [6, 8], radius: 9 }, CB1: { kind: 'zone', anchor: [15, -15], radius: 11 }, CB2: { kind: 'zone', anchor: [15, 15], radius: 11 }, FS: { kind: 'zone', anchor: [17, 0], radius: 12 }, SS: { kind: 'zone', anchor: [5, -14], radius: 8 } },
  },
  {
    id: 'cover1', name: 'Cover 1 Man', tag: 'MAN', blitz: false, desc: 'Marcaje individual con el FS de ayuda profunda.',
    align: ALIGN(5, 14),
    assign: { ...DL4, LB1: { kind: 'man', target: 'H' }, LB2: { kind: 'zone', anchor: [5, 0], radius: 8 }, LB3: { kind: 'man', target: 'Y' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, FS: { kind: 'zone', anchor: [16, 0], radius: 16 }, SS: { kind: 'man', target: 'W' } },
  },
  {
    id: 'cover2', name: 'Cover 2 Zone', tag: 'ZONA', blitz: false, desc: 'Dos safeties en mitades profundas, esquinas duras en los flats.',
    align: { ...ALIGN(5, 13), FS: [13, -9], SS: [13, 9] },
    assign: { ...DL4, LB1: { kind: 'zone', anchor: [6, -7], radius: 9 }, LB2: { kind: 'zone', anchor: [8, 0], radius: 9 }, LB3: { kind: 'zone', anchor: [6, 7], radius: 9 }, CB1: { kind: 'zone', anchor: [5, -15], radius: 8 }, CB2: { kind: 'zone', anchor: [5, 15], radius: 8 }, FS: { kind: 'zone', anchor: [16, -9], radius: 13 }, SS: { kind: 'zone', anchor: [16, 9], radius: 13 } },
  },
  {
    id: 'blitz', name: 'Cover 0 Blitz', tag: 'BLITZ', blitz: true, desc: 'Seis a por el QB. Todos en marcaje, sin ayuda profunda.',
    align: { ...ALIGN(3, 9), LB1: [3, -2], LB2: [3, 1], SS: [6, -8] },
    assign: { ...DL4, LB1: RUSH, LB2: RUSH, LB3: { kind: 'man', target: 'Y' }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, FS: { kind: 'man', target: 'H' }, SS: { kind: 'man', target: 'W' } },
  },
  {
    id: 'firezone', name: 'Fire Zone', tag: 'BLITZ', blitz: true, desc: 'Blitz de dos LBs mientras un DE cae en cobertura.',
    align: { ...ALIGN(8, 14), LB1: [3.5, -2.5], LB2: [3.5, 1] },
    assign: { DE1: RUSH, DT1: RUSH, DT2: RUSH, DE2: { kind: 'zone', anchor: [4, 8], radius: 7 }, LB1: RUSH, LB2: RUSH, LB3: { kind: 'zone', anchor: [6, 4], radius: 8 }, CB1: { kind: 'zone', anchor: [15, -15], radius: 11 }, CB2: { kind: 'zone', anchor: [15, 15], radius: 11 }, FS: { kind: 'zone', anchor: [17, 0], radius: 12 }, SS: { kind: 'zone', anchor: [6, -7], radius: 9 } },
  },
  {
    id: 'runstop', name: 'Run Stop', tag: 'CARRERA', blitz: false, desc: '8 en la caja: SS al box y Mike espía. Contra la carrera.',
    align: { ...ALIGN(6, 14), LB1: [4, -3], LB2: [4, 0], LB3: [4, 3], SS: [5, -1] },
    assign: { ...DL4, LB1: { kind: 'man', target: 'W' }, LB2: { kind: 'spy' }, LB3: { kind: 'zone', anchor: [4, 3], radius: 8 }, CB1: { kind: 'man', target: 'X' }, CB2: { kind: 'man', target: 'Z' }, FS: { kind: 'zone', anchor: [14, 0], radius: 14 }, SS: { kind: 'zone', anchor: [4, -2], radius: 8 } },
  },
  {
    id: 'prevent', name: 'Prevent', tag: 'ZONA', blitz: false, desc: 'Solo tres al pase. Todos profundos: no permitas el big play.',
    align: { ...ALIGN(10, 20), LB1: [8, -8], LB2: [9, 0], LB3: [8, 8], SS: [16, -6] },
    assign: { DE1: RUSH, DT1: RUSH, DE2: RUSH, DT2: { kind: 'zone', anchor: [6, 0], radius: 9 }, LB1: { kind: 'zone', anchor: [11, -9], radius: 11 }, LB2: { kind: 'zone', anchor: [12, 0], radius: 11 }, LB3: { kind: 'zone', anchor: [11, 9], radius: 11 }, CB1: { kind: 'zone', anchor: [22, -14], radius: 12 }, CB2: { kind: 'zone', anchor: [22, 14], radius: 12 }, FS: { kind: 'zone', anchor: [30, 0], radius: 14 }, SS: { kind: 'zone', anchor: [24, -5], radius: 12 } },
  },
];

export const playById = (id: string) => OFF_PLAYS.find((p) => p.id === id) ?? OFF_PLAYS[0];
export const defById = (id: string) => DEF_CALLS.find((p) => p.id === id) ?? DEF_CALLS[0];
