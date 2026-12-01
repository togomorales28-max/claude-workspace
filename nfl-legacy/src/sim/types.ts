import type { V2 } from '../core/math';
import type { Player, Position } from '../data/teams';
import type { Assignment, Route } from '../data/plays';
import type { TeamIdx } from './Rules';

export type AnimState =
  | 'idle' | 'stance' | 'run' | 'block' | 'throw' | 'catch' | 'down' | 'dive' | 'celebrate' | 'juke' | 'spin' | 'kick' | 'slide' | 'stiff' | 'truck' | 'hurdle';
export type StanceKind = 'qb' | 'line' | 'skill' | 'def';

export interface PlayerView {
  id: string;
  team: TeamIdx;
  x: number;
  z: number;
  facing: number;
  speed: number;
  anim: AnimState;
  animT: number;
  hasBall: boolean;
  stance: StanceKind;
  human: boolean;
  number: number;
  pos: Position;
}

export interface BallView { x: number; y: number; z: number; visible: boolean; spin: number; yaw: number; pitch: number }

export interface WorldView { players: PlayerView[]; ball: BallView }

export interface Desire { x: number; z: number; speed: number }

export type Side = 'off' | 'def';

export class SimPlayer {
  readonly info: Player;
  readonly team: TeamIdx;
  readonly side: Side;
  readonly slot: string;
  pos: V2;
  /** Pre-snap spot. */
  home: V2;
  vel: V2 = { x: 0, z: 0 };
  facing: number;
  anim: AnimState = 'stance';
  animT = 0;
  stance: StanceKind;

  assign: Assignment | null = null;
  route: V2[] = [];
  routeIdx = 0;
  routeEnd: Route['end'] = 'continue';
  routeBlock = false;
  lastRouteDir: V2 = { x: 1, z: 0 };

  engaged: SimPlayer | null = null;
  /** Pass-protection assignment made at the snap. */
  blockTarget: SimPlayer | null = null;
  engageT = 0;
  shedCD = 0;
  downfieldBlock = false;

  stun = 0;
  down = false;
  downT = 0;
  tackleCD = 0;
  dive = 0;
  juke = 0;
  jukeCD = 0;
  spin = 0;
  spinCD = 0;
  stiff = 0;
  stiffCD = 0;
  truck = 0;
  hurdle = 0;
  moveCD = 0;
  protect = false;
  hitstick = false;
  stripCD = 0;
  highPointT = -9;
  throwT = -1;
  celebrate = false;
  celebrateTo: V2 | null = null;
  slide = false;
  human = false;

  react = 0.3;
  fatigue = 0;
  stamina = 1;
  /** Position history (one sample per step) for reaction-delayed coverage. */
  history: V2[] = [];

  constructor(info: Player, team: TeamIdx, side: Side, slot: string, pos: V2, facing: number, stance: StanceKind) {
    this.info = info;
    this.team = team;
    this.side = side;
    this.slot = slot;
    this.pos = pos;
    this.home = { x: pos.x, z: pos.z };
    this.facing = facing;
    this.stance = stance;
  }

  get a() { return this.info.attrs; }
  /** Top speed in yards per second. */
  /** Set by the engine: carrying the ball costs a little top speed. */
  carrying = false;
  get maxSpeed() { return (4.6 + this.a.speed * 0.052) * (1 - this.fatigue * 0.07) * (0.82 + 0.18 * this.stamina) * (this.carrying ? 0.95 : 1) * (this.protect ? 0.92 : 1); }
  get accel() { return 8 + this.a.acceleration * 0.075 + this.a.agility * 0.02; }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  get active() { return !this.down && this.stun <= 0; }

  delayedPos(seconds: number, dt: number): V2 {
    const n = Math.min(this.history.length - 1, Math.round(seconds / dt));
    return n < 0 ? this.pos : this.history[this.history.length - 1 - n];
  }
}

export type EngineEventType =
  | 'snap' | 'throw' | 'catch' | 'drop' | 'deflect' | 'int' | 'tackle' | 'broken' | 'sack' | 'fumble' | 'recover' | 'td'
  | 'oob' | 'handoff' | 'juke' | 'spin' | 'stiff' | 'dive' | 'kick' | 'faircatch' | 'truck' | 'hurdle' | 'hitstick' | 'strip' | 'incomplete' | 'slide' | 'safety' | 'touchback' | 'shed';

export interface EngineEvent { type: EngineEventType; id?: string; x?: number; z?: number }
