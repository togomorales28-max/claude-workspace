// Runs a single live play: snap, routes, blocking, passing, catches, tackles, fumbles, scoring.
// Pure simulation: consumes world-space control input, produces events, a view snapshot and a PlayReport.
import { FIELD, Rng, angleOf, clamp, dist, norm, type V2 } from '../core/math';
import type { Player } from '../data/teams';
import { DEF_SLOTS, LINE_SLOTS, OFF_SLOTS, RECEIVER_SLOTS, type DefCall, type OffPlay, type Pt } from '../data/plays';
import type { PlayOutcome, TeamIdx } from './Rules';
import { SimPlayer, type BallView, type Desire, type EngineEvent, type EngineEventType, type PlayerView, type WorldView } from './types';
import { applyVelocity, integrateBall, launchVelocity, separate, steer, GRAVITY } from './Physics';
import { carrierThink, defenseThink, offenseThink, qbThink } from './AI';

export interface EngineSetup {
  ballYL: number;
  ballZ: number;
  dir: 1 | -1;
  offTeam: TeamIdx;
  defTeam: TeamIdx;
  off: Player[]; // QB, C, X, Z, H
  def: Player[]; // DL, LB, CB1, CB2, S (may be empty for drills)
  play: OffPlay;
  call: DefCall;
  humanTeam: TeamIdx | null;
  humanRole: 'auto' | 'wr';
  difficulty: number; // 0 rookie .. 3 legend
  fatigue?: Map<string, number>;
  rng?: Rng;
  /** 0 = no help, 1 = maximum help for the human quarterback's ball placement. */
  passAssist?: number;
}

export interface ControlInput {
  move: V2; // world space, magnitude 0..1
  sprint: boolean;
  throwIdx: number; // -1 none
  lob: boolean;
  juke: boolean;
  spin: boolean;
  slide: boolean;
  stiff: boolean;
  dive: boolean;
  truck?: boolean;
  hurdle?: boolean;
  protect?: boolean;
  hitstick?: boolean;
  strip?: boolean;
  swat: boolean;
  switchP: boolean;
}

export const EMPTY_INPUT: ControlInput = { move: { x: 0, z: 0 }, sprint: false, throwIdx: -1, lob: false, juke: false, spin: false, slide: false, stiff: false, dive: false, swat: false, switchP: false };

export interface PlayReport {
  outcome: PlayOutcome;
  playType: 'pass' | 'run' | 'sack' | 'scramble';
  passerId?: string;
  targetId?: string;
  receiverId?: string;
  rusherId?: string;
  intercepterId?: string;
  attempted: boolean;
  completed: boolean;
  interception: boolean;
  fumbleLost: boolean;
  sack: boolean;
  tacklerIds: string[];
  /** Net yards for the original offense (0 on turnover). */
  gain: number;
  /** Yards gained by whoever ended up carrying (returns included). */
  carrierYards: number;
  big: boolean;
  dpiCandidate: boolean;
  holdCandidate: boolean;
  deflected: boolean;
  throwAway: boolean;
}

type BallMode = 'spot' | 'snap' | 'pitch' | 'held' | 'air' | 'loose' | 'dead';
export type BallPhase = 'presnap' | 'snap' | 'pocket' | 'air' | 'run' | 'loose' | 'dead';

interface Ball {
  mode: BallMode;
  p: { x: number; y: number; z: number };
  v: { x: number; y: number; z: number };
  from: { x: number; y: number; z: number };
  carrier: SimPlayer | null;
  target: SimPlayer | null;
  catchPoint: V2 | null;
  flightT: number;
  t: number;
  lob: boolean;
  spin: number;
  throwAway: boolean;
  resolved: boolean;
}

const CPU_EDGE = [-0.12, 0, 0.07, 0.14];

export class PlayEngine {
  readonly setup: EngineSetup;
  readonly dt = 1 / 60;
  readonly rng: Rng;
  readonly dir: 1 | -1;
  readonly losX: number;
  readonly ballZ: number;
  readonly startYL: number;
  readonly offTeam: TeamIdx;
  readonly defTeam: TeamIdx;
  readonly play: OffPlay;
  readonly call: DefCall;
  readonly difficulty: number;
  readonly players: SimPlayer[] = [];
  readonly offense: SimPlayer[] = [];
  readonly defense: SimPlayer[] = [];
  readonly receivers: SimPlayer[] = [];
  readonly qb: SimPlayer;
  /** Designed ball carrier on run plays (RB or QB). */
  readonly runner: SimPlayer | null;

  phase: 'presnap' | 'live' | 'dead' = 'presnap';
  ballPhase: BallPhase = 'presnap';
  time = 0;
  deadT = 0;
  runPhaseT: number | null = null;
  throwT = 1e9;
  turnover = false;
  events: EngineEvent[] = [];
  report: PlayReport | null = null;
  frames: WorldView[] = [];
  ball: Ball;
  user: SimPlayer | null = null;
  defUser: SimPlayer | null = null;
  swatT = -9;
  private frameTick = 0;
  private tacklers = new Set<string>();
  private sacked = false;
  private passer: SimPlayer | null = null;
  private passTarget: SimPlayer | null = null;
  private passCatcher: SimPlayer | null = null;
  private intercepter: SimPlayer | null = null;
  private fumbleBy: SimPlayer | null = null;
  private fumbleT = 0;
  private everEngaged = false;
  private dpi = false;
  private deflected = false;
  private scrambled = false;
  private handedOff = false;
  private catchSpots = new Map<SimPlayer, number>();

  constructor(setup: EngineSetup) {
    this.setup = setup;
    this.rng = setup.rng ?? new Rng();
    this.dir = setup.dir;
    this.startYL = setup.ballYL;
    this.losX = (setup.ballYL - 50) * setup.dir;
    this.ballZ = setup.ballZ;
    this.offTeam = setup.offTeam;
    this.defTeam = setup.defTeam;
    this.play = setup.play;
    this.call = setup.call;
    this.difficulty = setup.difficulty;
    const W = FIELD.halfWidth - 1.2;
    const place = (dx: number, dl: number): V2 => ({ x: this.losX + dx * this.dir, z: clamp(this.ballZ + dl * this.dir, -W, W) });

    // Offense
    OFF_SLOTS.forEach((slot, i) => {
      const info = setup.off[i];
      const f = setup.play.formation[slot];
      const start = place(f[0], f[1]);
      const stance = slot === 'QB' ? 'qb' : LINE_SLOTS.includes(slot) || slot === 'Y' ? 'line' : 'skill';
      const p = new SimPlayer(info, setup.offTeam, 'off', slot, start, angleOf(this.dir, 0), stance);
      const r = slot === (setup.play.runner ?? 'H') && setup.play.type === 'run' && setup.play.runPath
        ? { pts: setup.play.runPath, end: 'continue' as const, rel: 'ball' as const }
        : setup.play.routes[slot] ? { ...setup.play.routes[slot]!, rel: 'self' as const } : null;
      if (r) {
        p.route = r.pts.map(([dx, dl]) => (r.rel === 'ball'
          ? place(dx, dl)
          : { x: start.x + dx * this.dir, z: clamp(start.z + dl * this.dir, -W, W) }));
        p.routeEnd = r.end;
        p.routeBlock = 'block' in r && !!r.block;
      }
      p.fatigue = setup.fatigue?.get(info.id) ?? 0;
      p.react = this.reactFor(p);
      this.players.push(p); this.offense.push(p);
    });
    for (const rs of RECEIVER_SLOTS) { const r = this.offense.find((o) => o.slot === rs); if (r) this.receivers.push(r); }
    this.qb = this.offense[0];
    this.runner = setup.play.type === 'run' ? this.offense.find((o) => o.slot === (setup.play.runner ?? 'H')) ?? null : null;

    // Defense
    setup.def.forEach((info, i) => {
      const slot = DEF_SLOTS[i];
      const a = setup.call.assign[slot];
      const al = setup.call.align[slot];
      let spot = place(al[0], al[1]);
      if (a.kind === 'man') {
        const r = this.slot(a.target);
        const inside = r && (r.slot === 'H' || r.slot === 'Y');
        if (r) spot = { x: this.losX + this.dir * Math.max(al[0], inside ? 4 : al[0]), z: r.pos.z + (inside ? 0 : -Math.sign(r.pos.z) * 0.6) };
      }
      const stance = slot.startsWith('D') ? 'line' : 'def';
      const d = new SimPlayer(info, setup.defTeam, 'def', slot, spot, angleOf(-this.dir, 0), stance);
      d.assign = a;
      d.fatigue = setup.fatigue?.get(info.id) ?? 0;
      d.react = this.reactFor(d);
      this.players.push(d); this.defense.push(d);
    });

    const c = this.slot('C')!;
    this.ball = {
      mode: 'spot', p: { x: c.pos.x + this.dir * 0.55, y: 0.15, z: c.pos.z }, v: { x: 0, y: 0, z: 0 }, from: { x: 0, y: 0, z: 0 },
      carrier: null, target: null, catchPoint: null, flightT: 0, t: 0, lob: false, spin: 0, throwAway: false, resolved: false,
    };

    if (setup.humanTeam === setup.defTeam && this.defense.length) {
      this.defUser = this.defense.find((d) => d.slot === 'LB2') ?? this.defense[0];
    }
    this.refreshUser();
  }

  // ------------------------------------------------------------ helpers used by AI
  slot(name: string) { return this.players.find((p) => p.slot === name && p.side === (OFF_SLOTS.includes(name as never) ? 'off' : 'def')); }
  get carrier() { return this.ball.carrier; }
  teamDir(team: TeamIdx): 1 | -1 { return (team === this.offTeam ? this.dir : -this.dir) as 1 | -1; }
  isHumanTeam(p: SimPlayer) { return this.setup.humanTeam !== null && p.team === this.setup.humanTeam; }
  /** Positive values make CPU players better, negative make them worse (relative to human team). */
  cpuEdge(p: SimPlayer) {
    if (this.setup.humanTeam === null) return 0;
    const e = CPU_EDGE[this.difficulty] ?? 0;
    return this.isHumanTeam(p) ? -e * 0.5 : e;
  }
  private reactFor(p: SimPlayer) {
    const awareness = p.side === 'def' ? p.a.coverage * 0.7 + p.a.tackling * 0.3 : p.a.agility;
    return clamp(0.44 - awareness * 0.0028 - this.cpuEdge(p) * 0.6, 0.07, 0.5);
  }
  nearestOpponent(p: SimPlayer) {
    let best: SimPlayer | null = null, bd = 1e9;
    for (const o of this.players) {
      if (o.team === p.team || o.down) continue;
      const d = dist(o.pos, p.pos);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  pressureOn(qb: SimPlayer) {
    let from: SimPlayer | null = null, bd = 1e9;
    for (const d of this.defense) {
      if (!d.active || d.engaged) continue;
      const dd = dist(d.pos, qb.pos);
      if (dd < bd) { bd = dd; from = d; }
    }
    return { from, close: bd < 3.2, veryClose: bd < 1.8, distance: bd };
  }
  engage(blocker: SimPlayer, d: SimPlayer, downfield: boolean) {
    if (blocker.engaged || d.engaged || d.shedCD > 0 || !d.active || !blocker.active) return;
    if (this.carrier === d || this.carrier === blocker) return;
    blocker.engaged = d; d.engaged = blocker;
    blocker.engageT = d.engageT = 0;
    blocker.downfieldBlock = d.downfieldBlock = downfield;
    this.everEngaged = true;
  }
  private release(a: SimPlayer) {
    const b = a.engaged;
    a.engaged = null;
    if (b) b.engaged = null;
  }
  doJuke(p: SimPlayer, side: number) {
    if (p.jukeCD > 0 || p.spinCD > 0 || !p.active) return;
    const n = p.speed > 0.5 ? norm(p.vel.x, p.vel.z) : { x: Math.sin(p.facing), z: Math.cos(p.facing) };
    const perp = { x: -n.z * side, z: n.x * side };
    const k = 2.2 + p.a.agility * 0.018;
    p.vel.x = p.vel.x * 0.7 + perp.x * k;
    p.vel.z = p.vel.z * 0.7 + perp.z * k;
    p.juke = 0.3; p.jukeCD = 0.7; p.spinCD = Math.max(p.spinCD, 0.6);
    this.emit('juke', p);
  }
  // ------------------------------------------------------------ kickoff / punt returns
  /** Set when this engine runs a kick return: the "offense" is the receiving team. */
  kickReturn: { kind: 'kickoff' | 'punt'; fairCatch: boolean; catchT: number } | null = null;
  get returner() { return this.offense.find((o) => o.slot === 'H')!; }

  /**
   * Turns this engine into a live kick: kicking team (defense) covers, receiving team (offense) blocks,
   * the ball is in the air toward the returner. Yard lines are from the receiving team's goal.
   */
  setupReturn(kind: 'kickoff' | 'punt', kickFromYL: number, landYL: number, landZ: number, hang: number) {
    const X = (yl: number) => (yl - 50) * this.dir;
    const W = FIELD.halfWidth - 1.5;
    this.kickReturn = { kind, fairCatch: false, catchT: -1 };
    const ret = this.returner;
    const others = this.offense.filter((o) => o !== ret);
    const frontYL = kind === 'kickoff' ? 45 : 100 - (kickFromYL - 14) - 1; // kickoff: up front; punt: at the line
    others.forEach((o, i) => {
      const front = i < (kind === 'kickoff' ? 6 : 7);
      const k = front ? i : i - (kind === 'kickoff' ? 6 : 7);
      const n = front ? (kind === 'kickoff' ? 6 : 7) : others.length - (kind === 'kickoff' ? 6 : 7);
      const z = clamp(((k + 0.5) / n - 0.5) * (front ? 34 : 22), -W, W);
      const yl = front ? frontYL : Math.max(landYL + 10, kind === 'kickoff' ? 25 : frontYL - 12);
      o.pos = { x: X(yl), z }; o.home = { ...o.pos };
    });
    ret.pos = { x: X(landYL - 2), z: clamp(landZ, -W, W) }; ret.home = { ...ret.pos };
    this.defense.forEach((d, i) => {
      const z = clamp(((i + 0.5) / this.defense.length - 0.5) * 46, -W, W);
      const yl = kind === 'kickoff' ? kickFromYL + 1 : frontYL + 1.2;
      d.pos = { x: X(yl), z }; d.home = { ...d.pos };
      d.assign = null; d.facing = angleOf(-this.dir, 0);
    });
    for (const o of this.offense) { o.route = []; o.routeBlock = true; o.facing = angleOf(-this.dir, 0); }
    for (const p of this.players) { p.vel = { x: 0, z: 0 }; p.history = []; p.anim = 'run'; }
    // launch the kick
    const kicker = kind === 'kickoff' ? this.defense[5] : this.defense[0];
    kicker.pos = { x: X(kickFromYL + 1.5), z: 0 }; kicker.home = { ...kicker.pos };
    const from = { x: X(kickFromYL), y: 0.5, z: 0 };
    const to = { x: X(landYL), y: 1.5, z: clamp(landZ, -W, W) };
    const b = this.ball;
    b.mode = 'air'; b.carrier = null; b.target = ret; b.catchPoint = { x: to.x, z: to.z };
    b.from = from; b.p = { ...from }; b.v = launchVelocity(from, to, hang); b.flightT = hang; b.t = 0; b.lob = true; b.resolved = false; b.throwAway = false;
    this.phase = 'live'; this.ballPhase = 'air'; this.time = 0; this.throwT = 0;
    this.emit('kick', kicker);
    this.refreshUser();
  }

  private returnCatch(r: SimPlayer) {
    const b = this.ball, kr = this.kickReturn!;
    b.resolved = true;
    b.mode = 'held'; b.carrier = r; b.target = null;
    this.ballPhase = 'run'; this.runPhaseT = this.time;
    kr.catchT = this.time;
    this.catchSpots.set(r, r.pos.x);
    this.emit('catch', r);
    const yl = r.pos.x * this.dir + 50;
    const nearest = Math.min(...this.defense.map((d) => dist(d.pos, r.pos)));
    if (!r.human && yl <= -2) { this.finish(r.team, r.pos.x, r.pos.z, 'kneel', r); return; } // deep in the end zone: take a knee
    if (kr.fairCatch || (!r.human && kr.kind === 'punt' && nearest < 4.5)) { this.emit('faircatch', r); this.finish(r.team, r.pos.x, r.pos.z, 'down', r); return; }
    this.refreshUser();
  }

  /** Ball comes loose from a carrier (strip). */
  private forceFumble(c: SimPlayer) {
    this.fumbleBy = c;
    this.fumbleT = this.time;
    const b = this.ball;
    b.mode = 'loose'; b.carrier = null;
    b.p = { x: c.pos.x, y: 1.0, z: c.pos.z };
    b.v = { x: c.vel.x * 0.5 + this.rng.gauss() * 3, y: 3, z: c.vel.z * 0.5 + this.rng.gauss() * 3 };
    this.ballPhase = 'loose';
    this.emit('fumble', c);
  }

  /** Pre-snap hot route: replaces one receiver's route. */
  setHotRoute(slot: string, kind: 'go' | 'slant' | 'out' | 'in' | 'curl' | 'flat' | 'block') {
    if (this.phase !== 'presnap') return;
    const p = this.offense.find((o) => o.slot === slot);
    if (!p) return;
    const lat = (p.home.z - this.ballZ) * this.dir;
    const inS = lat > 0.5 ? -1 : lat < -0.5 ? 1 : (p.slot === 'H' ? 1 : -1);
    const R: Record<string, [Pt[], 'continue' | 'settle']> = {
      go: [[[40, 0]], 'continue'], slant: [[[3, 0], [9, 6 * inS]], 'continue'], out: [[[8, 0], [8.6, -7 * inS]], 'continue'],
      in: [[[10, 0], [11, 9 * inS]], 'continue'], curl: [[[11, 0], [9, 1.5 * inS]], 'settle'], flat: [[[1, -3 * inS], [2, -10 * inS]], 'continue'],
    };
    const W = FIELD.halfWidth - 1.2;
    if (kind === 'block') { p.route = []; p.routeBlock = false; }
    else {
      const [pts, end] = R[kind];
      p.route = pts.map(([dx, dl]) => ({ x: p.home.x + dx * this.dir, z: clamp(p.home.z + dl * this.dir, -W, W) }));
      p.routeEnd = end; p.routeBlock = false; p.routeIdx = 0;
    }
  }

  /** Pre-snap defensive adjustments. */
  adjustDefense(kind: 'blitz' | 'press') {
    if (this.phase !== 'presnap') return;
    if (kind === 'blitz') {
      const mike = this.defense.find((d) => d.slot === 'LB2');
      if (mike) { mike.assign = { kind: 'rush' }; mike.pos = { x: this.losX + this.dir * 2.5, z: mike.pos.z }; mike.home = { ...mike.pos }; }
    } else {
      for (const d of this.defense) if (d.slot === 'CB1' || d.slot === 'CB2') { d.pos = { x: this.losX + this.dir * 1.6, z: d.pos.z }; d.home = { ...d.pos }; }
    }
  }

  doStiff(p: SimPlayer) {
    if (p.stiffCD > 0 || !p.active) return;
    p.stiff = 0.55; p.stiffCD = 0.8;
    this.emit('stiff', p);
  }
  doSpin(p: SimPlayer) {
    if (p.spinCD > 0 || p.jukeCD > 0 || !p.active) return;
    p.spin = 0.45; p.spinCD = 0.9; p.jukeCD = Math.max(p.jukeCD, 0.6);
    p.vel.x *= 0.85; p.vel.z *= 0.85;
    this.emit('spin', p);
  }
  private emit(type: EngineEventType, p?: SimPlayer, x?: number, z?: number) {
    this.events.push({ type, id: p?.info.id, x: x ?? p?.pos.x, z: z ?? p?.pos.z });
  }

  /** Predicts where a receiver will be in t seconds (route-aware for AI receivers). */
  predict(r: SimPlayer, t: number): V2 {
    if (r.human || this.ball.carrier === r || r.routeBlock) return { x: r.pos.x + r.vel.x * t, z: r.pos.z + r.vel.z * t };
    let pos = { x: r.pos.x, z: r.pos.z };
    // average speed over the flight (accelerating from the current speed), minus time lost at each cut
    const vmax = r.maxSpeed * 0.95;
    const tAcc = Math.max(0, (vmax - r.speed) / r.accel);
    const travel = t <= tAcc ? r.speed * t + 0.5 * r.accel * t * t : r.speed * tAcc + 0.5 * r.accel * tAcc * tAcc + vmax * (t - tAcc);
    let rem = travel;
    let idx = r.routeIdx;
    let lastDir = r.lastRouteDir;
    while (rem > 0 && idx < r.route.length) {
      const tgt = r.route[idx];
      const d = dist(pos, tgt);
      if (d >= rem) { const n = norm(tgt.x - pos.x, tgt.z - pos.z); pos = { x: pos.x + n.x * rem, z: pos.z + n.z * rem }; rem = 0; lastDir = n; }
      else {
        if (d > 0.01) lastDir = norm(tgt.x - pos.x, tgt.z - pos.z);
        pos = { ...tgt }; rem -= d; idx++;
        if (idx < r.route.length) rem -= vmax * 0.12; // speed lost in the cut
      }
    }
    rem = Math.max(0, rem);
    if (rem > 0 && r.routeEnd === 'continue') pos = { x: pos.x + lastDir.x * rem, z: pos.z + lastDir.z * rem };
    return pos;
  }

  private throwSpeeds(qb: SimPlayer) {
    const bullet = 17 + qb.a.throwPower * 0.09;
    return { bullet, lob: bullet * 0.6, maxDist: 38 + qb.a.throwPower * 0.27 };
  }

  estimateCatch(qb: SimPlayer, r: SimPlayer, lob: boolean) {
    const s = this.throwSpeeds(qb);
    let t = 0.8, point = this.predict(r, t);
    for (let i = 0; i < 4; i++) {
      const d = dist(qb.pos, point);
      t = lob ? d / s.lob + 0.4 : d / s.bullet + 0.1;
      point = this.predict(r, t + 0.12);
    }
    return { point, t };
  }

  openness(point: V2, t: number) {
    let best = 1e9;
    for (const d of this.defense) {
      if (!d.active) continue;
      const k = Math.min(t, 1.2) * 0.65;
      const pd = { x: d.pos.x + d.vel.x * k, z: d.pos.z + d.vel.z * k };
      best = Math.min(best, dist(pd, point));
    }
    return best;
  }

  // ------------------------------------------------------------ control
  snap() {
    if (this.phase !== 'presnap') return;
    this.phase = 'live';
    this.ballPhase = 'snap';
    const qb = this.qb;
    this.ball.mode = 'snap';
    this.ball.from = { ...this.ball.p };
    this.ball.t = 0;
    this.ball.flightT = clamp(dist(qb.pos, this.ball.p) / 16, 0.18, 0.45);
    for (const p of this.players) p.anim = 'run';
    this.assignProtection();
    this.emit('snap', this.slot('C'));
  }

  /** Slide protection: each lineman takes the rusher across from him; spare linemen double, the back picks up blitzers. */
  private assignProtection() {
    const lat = (p: SimPlayer) => p.pos.z * this.dir;
    const rushers = this.defense.filter((d) => d.assign?.kind === 'rush').sort((a, b) => Math.abs(lat(a) - lat(this.qb)) - Math.abs(lat(b) - lat(this.qb)));
    const line = this.offense.filter((o) => LINE_SLOTS.includes(o.slot as never));
    const extra = this.play.type === 'pass' ? this.offense.filter((o) => (o.slot === 'H' || o.slot === 'Y') && !o.route.length) : [];
    if (this.play.type === 'run') rushers.push(...this.defense.filter((d) => d.slot.startsWith('LB') && !rushers.includes(d)));
    const free = [...line];
    for (const r of rushers) {
      const pool = free.length ? free : extra.filter((x) => !x.blockTarget);
      if (!pool.length) break;
      pool.sort((a, b) => Math.abs(lat(a) - lat(r)) - Math.abs(lat(b) - lat(r)));
      const b = pool[0];
      if (Math.abs(lat(b) - lat(r)) > 7 && free.length) continue;
      b.blockTarget = r;
      free.splice(free.indexOf(b), 1);
    }
    // spare linemen help on the nearest rusher (double team)
    for (const b of free) {
      const r = [...rushers].sort((a, c) => Math.abs(lat(a) - lat(b)) - Math.abs(lat(c) - lat(b)))[0];
      if (r) b.blockTarget = r;
    }
    for (const x of extra) if (!x.blockTarget) {
      const unblocked = rushers.find((r) => !this.offense.some((o) => o.blockTarget === r));
      x.blockTarget = unblocked ?? null;
    }
  }

  switchDefender() {
    if (this.setup.humanTeam === null) return;
    const team = this.setup.humanTeam;
    const pool = this.players.filter((p) => p.team === team && !p.down && p !== this.ball.carrier);
    if (!pool.length) return;
    if (this.phase === 'presnap') {
      const i = pool.indexOf(this.defUser ?? pool[0]);
      this.defUser = pool[(i + 1) % pool.length];
    } else {
      const bp = this.ball.mode === 'air' && this.ball.catchPoint ? this.ball.catchPoint : { x: this.ball.p.x, z: this.ball.p.z };
      pool.sort((a, b) => dist(a.pos, bp) - dist(b.pos, bp));
      this.defUser = pool[0] === this.defUser && pool[1] ? pool[1] : pool[0];
    }
    this.refreshUser();
  }

  private refreshUser() {
    const ht = this.setup.humanTeam;
    for (const p of this.players) p.human = false;
    this.user = null;
    if (ht === null) return;
    const c = this.ball.carrier;
    if (c && c.team === ht && !(this.setup.humanRole === 'wr' && c === this.qb && this.ballPhase === 'pocket')) {
      this.user = c;
    } else if (ht === this.offTeam && !this.turnover) {
      if (this.setup.humanRole === 'wr') this.user = this.ball.mode === 'air' && this.ball.target?.team === ht ? this.ball.target : this.slot('X') ?? null;
      else if (this.ball.mode === 'air' && this.ball.target && this.ball.target.team === ht) this.user = this.ball.target;
      else if (this.ball.mode === 'pitch') this.user = this.ball.target;
      // designed run: you drive the ball carrier from the snap, the QB hands off automatically
      else if (this.runner && this.runner !== this.qb && !this.handedOff) this.user = this.runner;
      else this.user = this.qb;
    } else {
      const team = this.players.filter((p) => p.team === ht);
      if (!this.defUser || this.defUser.team !== ht) {
        const bp = { x: this.ball.p.x, z: this.ball.p.z };
        this.defUser = team.sort((a, b) => dist(a.pos, bp) - dist(b.pos, bp))[0] ?? null;
      }
      this.user = this.defUser;
    }
    if (this.user) this.user.human = true;
  }

  // ------------------------------------------------------------ main step
  step(inp: ControlInput) {
    const dt = this.dt;
    if (this.phase === 'presnap') { this.recordFrame(); return; }
    if (this.phase === 'dead') { this.stepDead(dt); return; }
    this.time += dt;

    for (const p of this.players) {
      p.carrying = this.ball.carrier === p && this.ball.mode === 'held' && !(p === this.qb && this.ballPhase === 'pocket');
      if (this.ball.carrier !== p) p.protect = false;
      p.truck = Math.max(0, p.truck - dt); p.hurdle = Math.max(0, p.hurdle - dt); p.moveCD = Math.max(0, p.moveCD - dt); p.stripCD = Math.max(0, p.stripCD - dt);
      if (p.dive <= 0) p.hitstick = false;
      p.history.push({ x: p.pos.x, z: p.pos.z });
      if (p.history.length > 45) p.history.shift();
      p.tackleCD = Math.max(0, p.tackleCD - dt);
      p.shedCD = Math.max(0, p.shedCD - dt);
      p.jukeCD = Math.max(0, p.jukeCD - dt);
      p.spinCD = Math.max(0, p.spinCD - dt);
      p.juke = Math.max(0, p.juke - dt);
      p.spin = Math.max(0, p.spin - dt);
      p.stiff = Math.max(0, p.stiff - dt);
      p.stiffCD = Math.max(0, p.stiffCD - dt);
      if (p.stun > 0) { p.stun -= dt; if (p.stun <= 0 && p.down) { p.down = false; p.downT = 0; } }
      if (p.down) p.downT += dt;
    }

    if (inp.switchP) this.switchDefender();
    this.refreshUser();
    const u = this.user;

    // --- human abilities
    if (u && u.active) {
      if (inp.juke && this.ball.carrier === u && !inp.protect) this.doJuke(u, this.lateralSide(u, inp.move));
      if (inp.spin && this.ball.carrier === u) this.doSpin(u);
      if (inp.stiff && this.ball.carrier === u) this.doStiff(u);
      if (this.ball.carrier === u) {
        u.protect = !!inp.protect;
        if (inp.truck && u.moveCD <= 0) { u.truck = 0.45; u.moveCD = 0.75; this.emit('truck', u); }
        if (inp.hurdle && u.moveCD <= 0) { u.hurdle = 0.55; u.moveCD = 0.9; this.emit('hurdle', u); }
      }
      // receiver going up for the ball
      if (this.kickReturn && inp.dive) {
        if (this.ball.mode === 'air' && this.ball.target === u && !this.kickReturn.fairCatch) { this.kickReturn.fairCatch = true; this.emit('faircatch', u); }
        else if (this.ball.carrier === u && u.pos.x * this.dir + 50 <= 0) { this.finish(u.team, u.pos.x, u.pos.z, 'kneel', u); return; }
      }
      if (inp.dive && this.ball.mode === 'air' && this.ball.target === u) u.highPointT = this.time;
      // strip attempt
      if (inp.strip && this.ball.carrier && this.ball.carrier.team !== u.team && u.stripCD <= 0 && u.active) {
        u.stripCD = 1.4;
        const c = this.ball.carrier;
        if (dist(u.pos, c.pos) < 1.5 && this.ball.mode === 'held' && c !== this.qb) {
          const pr = clamp(0.14 + (u.a.strength - c.a.strength) * 0.004 + (c.protect ? -0.12 : 0), 0.03, 0.3);
          if (this.rng.next() < pr) { this.emit('strip', u); this.forceFumble(c); }
        }
      }
      // hit stick: a big-hit dive
      if (inp.hitstick && this.ball.carrier && this.ball.carrier.team !== u.team && u.dive <= 0 && u.active) {
        u.dive = 0.42; u.hitstick = true;
        const c = this.ball.carrier;
        u.facing = angleOf(c.pos.x - u.pos.x, c.pos.z - u.pos.z);
      }
      // dive forward for the extra yard (not from the pocket)
      if (inp.dive && this.ball.carrier === u && !(u === this.qb && this.ballPhase === 'pocket') && u.dive <= 0 && this.ball.mode === 'held') {
        u.dive = 0.36;
        this.emit('dive', u);
      }
      if (inp.slide && this.ball.carrier === u && u === this.qb) { u.slide = true; this.emit('slide', u); this.endWithCarrier('down'); return; }
      if (inp.dive && this.ball.carrier !== u && this.ball.carrier && this.ball.carrier.team !== u.team && u.dive <= 0) {
        u.dive = 0.42;
        const c = this.ball.carrier;
        u.facing = angleOf(c.pos.x - u.pos.x, c.pos.z - u.pos.z);
      }
      if (inp.swat) this.swatT = this.time;
      if (inp.throwIdx >= 0 && u === this.qb && this.ball.carrier === u) {
        const r = this.receivers[inp.throwIdx];
        if (r) this.startThrow(u, r, inp.lob);
      }
    }

    // --- QB AI (CPU QB, or human playing receiver)
    const qb = this.qb;
    let qbDesire: Desire | null = null;
    if (this.ball.carrier === qb && this.ballPhase === 'pocket' && (!qb.human)) {
      const dec = qbThink(this, qb);
      qbDesire = dec.desire;
      if (qb.throwT < 0) {
        if (dec.throwTo) this.startThrow(qb, dec.throwTo, !!dec.lob);
        else if (dec.throwAway) this.startThrow(qb, null, false);
        else if (dec.scramble) { this.scrambled = true; }
      }
      if (this.scrambled) qbDesire = carrierThink(this, qb);
    }

    // --- run play: handoff / pitch
    const h = this.runner;
    if (h && h !== qb && !this.handedOff && this.ball.carrier === qb && this.ballPhase === 'pocket') {
      const toss = this.play.handoff === 'pitch';
      const delay = this.play.runDelay ?? 0;
      if ((toss && this.time > 0.6) || (!toss && this.time > delay + 0.3 && (dist(h.pos, qb.pos) < 1.5 || this.time > delay + 1.3))) this.pitchTo(h, toss);
    }

    // --- throw animation release
    if (qb.throwT >= 0) {
      qb.throwT += dt;
      if (qb.throwT >= 0.08 && this.ball.carrier === qb && this.pendingThrow) {
        const { target, lob } = this.pendingThrow;
        this.pendingThrow = null;
        this.launchPass(qb, target, lob);
      }
      if (qb.throwT > 0.45) qb.throwT = -1;
    }

    // --- movement
    for (const p of this.players) {
      if (p.down) { applyVelocity(p, 0, 0, dt); continue; }
      if (p.stun > 0) { applyVelocity(p, p.vel.x * 0.3, p.vel.z * 0.3, dt); continue; }
      if (p.dive > 0) {
        p.dive -= dt;
        const sp = p.maxSpeed * 1.25;
        applyVelocity(p, Math.sin(p.facing) * sp, Math.cos(p.facing) * sp, dt, p.facing);
        if (p.dive <= 0 && this.phase === 'live') {
          p.down = true; p.stun = 0.8;
          if (this.ball.carrier === p) { p.stun = 99; this.finish(p.team, p.pos.x, p.pos.z, Math.abs(p.pos.z) > FIELD.halfWidth ? 'oob' : 'down', p); return; }
        }
        continue;
      }
      if (p.engaged) { this.stepEngagement(p, dt); continue; }
      let d: Desire | null;
      if (p.human && p === u) d = this.humanDesire(p, inp);
      else if (p === qb && this.ball.carrier === qb && this.ballPhase === 'pocket' && !qb.human) d = qbDesire;
      else d = p.side === 'off' ? offenseThink(this, p) : defenseThink(this, p);
      const face = p.side === 'def' && this.ballPhase === 'pocket' && p.speed < 2 ? angleOf(this.qb.pos.x - p.pos.x, this.qb.pos.z - p.pos.z) : undefined;
      steer(p, d, dt, p === qb && this.ballPhase === 'pocket' && p.speed < 3 ? angleOf(this.dir, 0) : face);
      if (p.human && p === u) this.updateStamina(p, inp, dt);
    }
    separate(this.players);

    this.stepBall(dt);
    if (this.phase === 'live') this.checkPlay();
    if (this.phase === 'live' && this.time > 30) this.endWithCarrier('down');
    this.updateAnims(dt);
    this.recordFrame();
  }

  private pendingThrow: { target: SimPlayer | null; lob: boolean } | null = null;

  private startThrow(qb: SimPlayer, target: SimPlayer | null, lob: boolean) {
    if (qb.throwT >= 0 || this.ballPhase !== 'pocket' || qb.down || qb.engaged) return;
    if ((qb.pos.x - this.losX) * this.dir > 0.3) return; // no forward passes past the line
    qb.throwT = 0;
    // the human QB gets the right ball automatically: bullet on short/intermediate routes, touch pass deep
    if (qb.human && target) {
      const est = this.estimateCatch(qb, target, false);
      lob = (est.point.x - this.losX) * this.dir > 26;
    }
    this.pendingThrow = { target, lob };
  }

  private lateralSide(p: SimPlayer, move: V2) {
    const f = { x: Math.sin(p.facing), z: Math.cos(p.facing) };
    const cross = f.x * move.z - f.z * move.x;
    if (Math.abs(cross) < 0.15) return this.rng.chance(0.5) ? 1 : -1;
    return cross > 0 ? 1 : -1;
  }

  private humanDesire(p: SimPlayer, inp: ControlInput): Desire | null {
    // a pass is in the air to this receiver: he always works back to the ball (the stick can't drag him off it)
    if (this.ball.mode === 'air' && this.ball.target === p && !this.kickReturn) return offenseThink(this, p);
    const m = Math.hypot(inp.move.x, inp.move.z);
    if (m < 0.12) {
      if (this.ball.carrier === p && this.kickReturn) return carrierThink(this, p); // returns: auto-run until you take over
      if (this.ball.carrier === p || p === this.qb) return { x: p.pos.x, z: p.pos.z, speed: 0 };
      return p.side === 'off' ? offenseThink(this, p) : defenseThink(this, p);
    }
    const sprint = inp.sprint && p.stamina > 0.12;
    const speed = Math.min(1, m) * (sprint ? 1.05 : 0.86);
    return { x: p.pos.x + (inp.move.x / m) * 4, z: p.pos.z + (inp.move.z / m) * 4, speed };
  }

  private updateStamina(p: SimPlayer, inp: ControlInput, dt: number) {
    if (inp.sprint && Math.hypot(inp.move.x, inp.move.z) > 0.2) p.stamina = Math.max(0, p.stamina - dt * (0.16 - p.a.stamina * 0.0009));
    else p.stamina = Math.min(1, p.stamina + dt * 0.12);
  }

  private stepEngagement(p: SimPlayer, dt: number) {
    const o = p.engaged!;
    if (o.down || p.down || dist(o.pos, p.pos) > 1.7 || this.ball.carrier === p || this.ball.carrier === o) { this.release(p); return; }
    p.engageT += dt;
    // The pair is resolved once per step, from the defender's (non-blocking team) side.
    if (p.team === this.blockingTeam()) return;
    const d = p, b = o;
    const target = this.ball.carrier ?? this.qb;
    const n = norm(target.pos.x - d.pos.x, target.pos.z - d.pos.z);
    const strDiff = (d.a.strength * 0.5 + d.a.agility * 0.3 + d.a.acceleration * 0.2) - b.a.strength;
    const passPro = !b.downfieldBlock && (this.ballPhase === 'pocket' || this.ballPhase === 'snap') && this.play.type === 'pass';
    let shed = (passPro ? 0.2 : 0.3) + strDiff * 0.01 + (b.downfieldBlock ? 0.9 : 0) + this.cpuEdge(d) * 1.5 - this.cpuEdge(b);
    // a second blocker on the same man (double team)
    const help = this.offense.some((o) => o !== b && o.active && !o.engaged && o.blockTarget === d && dist(o.pos, d.pos) < 1.5);
    if (help) shed *= 0.3;
    if (d.human) shed += 0.35;
    if (this.ball.carrier && dist(this.ball.carrier.pos, d.pos) < 2.5) shed += 0.6;
    if (this.rng.next() < clamp(shed, 0.08, 2.5) * dt) {
      this.release(d);
      d.shedCD = 0.9;
      b.stun = 0.25;
      this.emit('shed', d);
      return;
    }
    const drive = passPro ? clamp(0.3 + strDiff * 0.02, -0.4, 1.0) * (help ? 0.3 : 1) : clamp(0.55 + strDiff * 0.035, -0.6, 2.2);
    applyVelocity(d, n.x * drive, n.z * drive, dt, angleOf(n.x, n.z));
    b.pos.x = d.pos.x + n.x * 0.78;
    b.pos.z = d.pos.z + n.z * 0.78;
    b.vel.x = d.vel.x; b.vel.z = d.vel.z;
    b.facing = angleOf(-n.x, -n.z);
  }

  private blockingTeam(): TeamIdx { return this.ball.carrier ? this.ball.carrier.team : this.offTeam; }

  private pitchTo(h: SimPlayer, toss: boolean) {
    this.handedOff = true;
    const b = this.ball;
    b.mode = 'pitch';
    b.carrier = null;
    b.target = h;
    b.from = { ...b.p };
    b.t = 0;
    b.flightT = toss ? 0.42 : 0.12;
    const lead = this.predict(h, b.flightT);
    b.catchPoint = lead;
    this.emit('handoff', h);
  }

  private launchPass(qb: SimPlayer, target: SimPlayer | null, lob: boolean) {
    const b = this.ball;
    const s = this.throwSpeeds(qb);
    const from = { x: qb.pos.x + Math.sin(qb.facing) * 0.3, y: 2.05, z: qb.pos.z + Math.cos(qb.facing) * 0.3 };
    let point: V2, t: number;
    if (target) {
      const est = this.estimateCatch(qb, target, lob);
      point = est.point; t = est.t;
      const d = dist(qb.pos, point);
      const pressure = this.pressureOn(qb);
      let err = ((110 - qb.a.accuracy) / 100) * (0.8 + d * 0.11);
      if (pressure.veryClose) err *= 1.9; else if (pressure.close) err *= 1.35;
      if (qb.speed > 2.5) err *= 1.35;
      err *= 1 - this.cpuEdge(qb) * 2.2;
      // pass assist for the human QB: tighter ball placement
      if (qb.human) { err *= 1 - 0.8 * (this.setup.passAssist ?? 0.8); if (this.setup.passAssist) err *= qb.speed > 2.5 ? 1 / 1.35 : 1; this.humanPass = true; }
      point = { x: point.x + this.rng.gauss() * err, z: point.z + this.rng.gauss() * err };
      if (d > s.maxDist) {
        const n = norm(point.x - qb.pos.x, point.z - qb.pos.z);
        point = { x: qb.pos.x + n.x * s.maxDist, z: qb.pos.z + n.z * s.maxDist };
        t = lob ? s.maxDist / s.lob + 0.4 : s.maxDist / s.bullet + 0.1;
      }
    } else {
      const side = Math.sign(qb.pos.z || 1);
      point = { x: qb.pos.x + this.dir * 10, z: side * (FIELD.halfWidth + 5) };
      t = 1.1;
      b.throwAway = true;
    }
    const to = { x: point.x, y: 1.35, z: point.z };
    b.mode = 'air';
    b.carrier = null;
    b.target = target;
    b.catchPoint = point;
    b.from = from;
    b.p = { ...from };
    b.v = launchVelocity(from, to, t);
    b.flightT = t;
    b.t = 0;
    b.lob = lob;
    b.resolved = false;
    this.ballPhase = 'air';
    this.throwT = this.time;
    this.passer = qb;
    this.passTarget = target;
    this.emit('throw', qb);
  }

  private stepBall(dt: number) {
    const b = this.ball;
    b.spin += dt * (b.mode === 'air' ? 28 : 0);
    switch (b.mode) {
      case 'snap':
      case 'pitch': {
        b.t += dt;
        const tgt = b.mode === 'snap' ? this.qb : b.target!;
        const k = clamp(b.t / b.flightT, 0, 1);
        const end = { x: tgt.pos.x, y: 1.35, z: tgt.pos.z };
        b.p.x = b.from.x + (end.x - b.from.x) * k;
        b.p.z = b.from.z + (end.z - b.from.z) * k;
        b.p.y = b.from.y + (end.y - b.from.y) * k + Math.sin(k * Math.PI) * 0.5;
        if (k >= 1) {
          b.mode = 'held';
          b.carrier = tgt;
          b.target = null;
          if (this.ballPhase === 'snap') {
            this.ballPhase = this.runner === this.qb ? 'run' : 'pocket';
            if (this.runner === this.qb) this.runPhaseT = this.time + (this.play.id === 'qbkeep' ? 0.7 : 0);
          }
          else { this.ballPhase = 'run'; this.runPhaseT = this.time; }
          this.refreshUser();
        }
        break;
      }
      case 'held': {
        const c = b.carrier!;
        const f = c.facing;
        const preThrow = c === this.qb && this.ballPhase === 'pocket';
        if (preThrow) {
          b.p.x = c.pos.x + Math.sin(f) * 0.32; b.p.z = c.pos.z + Math.cos(f) * 0.32; b.p.y = c.throwT >= 0 ? 2.0 : 1.45;
        } else {
          b.p.x = c.pos.x - Math.cos(f) * 0.26 + Math.sin(f) * 0.12; b.p.z = c.pos.z + Math.sin(f) * 0.26 + Math.cos(f) * 0.12; b.p.y = c.down ? 0.35 : 1.2;
        }
        // QB crossing the line becomes a runner
        if (c === this.qb && this.ballPhase === 'pocket' && (c.pos.x - this.losX) * this.dir > 0.4) {
          this.ballPhase = 'run'; this.runPhaseT = this.time; this.scrambled = true;
        }
        break;
      }
      case 'air': {
        b.t += dt;
        integrateBall(b, dt);
        if (!b.resolved && b.v.y < 0 && b.p.y < 2.7 && b.t > b.flightT * 0.6) this.tryCatch();
        if (this.ball.mode === 'air' && b.p.y <= 0.15) {
          if (this.kickReturn) {
            // nobody caught it: the returner scoops it, or the kicking team downs it where it lands
            const r = this.returner;
            if (Math.hypot(r.pos.x - b.p.x, r.pos.z - b.p.z) < 3.5) this.returnCatch(r);
            else { b.resolved = true; this.finish(this.offTeam, b.p.x, clamp(b.p.z, -FIELD.halfWidth, FIELD.halfWidth), 'down'); }
            break;
          }
          b.resolved = true;
          this.incomplete(false);
        }
        break;
      }
      case 'loose': {
        integrateBall(b, dt, true);
        if (Math.abs(b.p.z) > FIELD.halfWidth) {
          const owner = this.fumbleBy!;
          this.finish(owner.team, b.p.x, clamp(b.p.z, -FIELD.halfWidth, FIELD.halfWidth), 'oob');
          return;
        }
        if (this.time - this.fumbleT > 0.35 && b.p.y < 1.2) {
          let best: SimPlayer | null = null, bd = 1.05;
          for (const p of this.players) {
            if (!p.active) continue;
            const d = Math.hypot(p.pos.x - b.p.x, p.pos.z - b.p.z);
            if (d < bd) { bd = d; best = p; }
          }
          if (best && this.rng.next() < 0.3 + best.a.agility * 0.004) {
            b.mode = 'held'; b.carrier = best;
            if (best.team !== this.offTeam) this.turnover = true;
            this.emit('recover', best);
            this.finish(best.team, best.pos.x, best.pos.z, 'down', best);
          }
        }
        break;
      }
      case 'dead':
        integrateBall(b, dt, true);
        break;
      default:
        break;
    }
  }

  private catchRadius(p: SimPlayer) {
    const base = 0.9 + (Math.max(p.a.catching, p.side === 'def' ? p.a.coverage * 0.7 : 0) / 99) * 0.55;
    return base + (this.humanPass && p === this.ball.target ? 0.5 * (this.setup.passAssist ?? 0.8) : 0);
  }
  private humanPass = false;

  private tryCatch() {
    const b = this.ball;
    if (this.kickReturn) {
      const r = this.returner;
      if (Math.hypot(r.pos.x - b.p.x, r.pos.z - b.p.z) < 2.0 && b.p.y < 2.6) this.returnCatch(r);
      return;
    }
    const off: { p: SimPlayer; d: number }[] = [], def: { p: SimPlayer; d: number }[] = [];
    for (const p of this.players) {
      if (!p.active || p === this.passer) continue;
      const d = Math.hypot(p.pos.x - b.p.x, p.pos.z - b.p.z);
      if (d > this.catchRadius(p)) continue;
      (p.team === this.offTeam ? off : def).push({ p, d });
    }
    if (!off.length && !def.length) return;
    const closeEnough = [...off, ...def].some((c) => c.d < this.catchRadius(c.p) * 0.8) || b.p.y < 1.15;
    if (!closeEnough) return;
    b.resolved = true;
    off.sort((a, c) => a.d - c.d); def.sort((a, c) => a.d - c.d);
    const r = off[0]?.p ?? null;
    const d = def[0]?.p ?? null;
    const outOfBounds = Math.abs(b.p.z) > FIELD.halfWidth || Math.abs(b.p.x) > FIELD.endLine;

    if (d) {
      let pInt = 0.04 + ((d.a.catching * 0.4 + d.a.coverage * 0.6) / 99) * 0.17 + this.cpuEdge(d) * 0.9;
      let pDef = (0.12 + d.a.coverage * 0.0028) * clamp(1.4 - def[0].d / this.catchRadius(d), 0.3, 1);
      if (d.human && this.time - this.swatT < 0.55) { pInt *= 1.8; pDef += 0.25; }
      if (r && off[0].d + 0.45 < def[0].d) { pInt *= 0.3; pDef *= 0.4; }
      if (b.lob) pInt *= 1.25;
      const roll = this.rng.next();
      if (roll < pInt && !outOfBounds) {
        this.intercepter = d;
        this.turnover = true;
        b.mode = 'held'; b.carrier = d; b.target = null;
        this.ballPhase = 'run'; this.runPhaseT = this.time;
        d.vel.x *= 0.6; d.vel.z *= 0.6;
        this.catchSpots.set(d, d.pos.x);
        this.emit('int', d);
        this.refreshUser();
        return;
      }
      if (roll < pInt + pDef) {
        this.deflected = true;
        b.v = { x: b.v.x * 0.3 + this.rng.gauss() * 3, y: 3 + this.rng.next() * 2, z: b.v.z * 0.3 + this.rng.gauss() * 3 };
        this.emit('deflect', d);
        this.incomplete(true);
        return;
      }
    }
    if (!r) { this.incomplete(false); return; }
    let pc = 0.62 + (r.a.catching / 99) * 0.36 - off[0].d / this.catchRadius(r) * 0.12 + this.cpuEdge(r) * 0.8;
    if (this.time - r.highPointT < 0.6) pc += 0.08; // went up and high-pointed it
    if (d && def[0].d < 1.3) pc -= this.time - r.highPointT < 0.6 ? 0.12 : 0.26;
    // long balls are harder to finish
    const throwDist = this.passer ? dist(this.passer.pos, r.pos) : 0;
    if (throwDist > 22) pc -= Math.min(0.2, (throwDist - 22) * 0.008);
    if (!b.lob && b.flightT < 0.5 && dist(this.passer?.pos ?? r.pos, r.pos) > 12) pc -= 0.05;
    if (this.rng.next() < clamp(pc, 0.25, 0.985)) {
      if (outOfBounds) { this.incomplete(false); return; }
      b.mode = 'held'; b.carrier = r; b.target = null;
      this.passCatcher = r;
      this.ballPhase = 'run'; this.runPhaseT = this.time;
      r.vel.x *= 0.85; r.vel.z *= 0.85;
      this.catchSpots.set(r, r.pos.x);
      this.emit('catch', r);
      this.refreshUser();
      return;
    }
    this.emit('drop', r);
    if (d && def[0].d < 0.8 && this.rng.chance(0.18)) this.dpi = true;
    this.incomplete(true);
  }

  private incomplete(keepFlying: boolean) {
    const b = this.ball;
    b.mode = 'dead';
    if (!keepFlying) b.v = { x: b.v.x * 0.3, y: 2, z: b.v.z * 0.3 };
    this.emit('incomplete');
    this.report = this.buildReport({ kind: 'incomplete', possessor: this.offTeam, spot: this.startYL, ballZ: this.ballZ, clockStops: true });
    this.phase = 'dead';
    this.ballPhase = 'dead';
    this.deadT = 0;
  }

  private checkPlay() {
    const c = this.ball.carrier;
    if (!c || this.ball.mode !== 'held') return;
    const tdir = this.teamDir(c.team);
    const yl = c.pos.x * tdir + 50;
    if (yl >= 100 && Math.abs(c.pos.z) <= FIELD.halfWidth) { this.finish(c.team, c.pos.x, c.pos.z, 'td', c); return; }
    if (Math.abs(c.pos.z) > FIELD.halfWidth || Math.abs(c.pos.x) > FIELD.endLine) {
      this.emit('oob', c);
      this.finish(c.team, c.pos.x, clamp(c.pos.z, -FIELD.halfWidth, FIELD.halfWidth), 'oob', c);
      return;
    }
    // Tackles
    for (const d of this.players) {
      if (d.team === c.team || !d.active || d.tackleCD > 0) continue;
      const dd = dist(d.pos, c.pos);
      const reach = d.hitstick ? 2.1 : d.dive > 0 ? 1.9 : 1.25;
      if (dd > reach) continue;
      if (d.engaged) { if (dd < 0.85) { this.release(d); this.attemptTackle(d, c, 0.45); } continue; }
      this.attemptTackle(d, c, d.hitstick ? 1.0 : d.dive > 0 ? 1.2 : d.human ? 0.9 : 1);
      if (this.phase !== 'live' || this.ball.carrier !== c) return;
    }
  }

  private attemptTackle(d: SimPlayer, c: SimPlayer, factor: number) {
    const elusive = c.a.strength * 0.45 + c.a.agility * 0.55;
    // a receiver who just caught it is easier to bring down than a back running downhill
    const base = this.passCatcher === c ? 0.82 : c.slot === 'H' || c === this.qb ? 0.68 : 0.76;
    let p = base + (d.a.tackling - elusive) * 0.01;
    if (c.juke > 0) p *= clamp(0.55 + (d.a.agility - c.a.agility) * 0.01, 0.3, 0.8);
    if (c.spin > 0) p *= 0.65;
    const inFront = ((d.pos.x - c.pos.x) * Math.sin(c.facing) + (d.pos.z - c.pos.z) * Math.cos(c.facing)) > 0;
    if (c.stiff > 0 && inFront) p *= clamp(0.5 + (d.a.strength - c.a.strength) * 0.012, 0.25, 0.85);
    // truck: lowered shoulder through a weaker tackler
    if (c.truck > 0 && inFront) p *= clamp(0.55 + (d.a.strength - c.a.strength) * 0.015, 0.2, 0.9);
    // hurdle: diving / low tacklers whiff
    if (c.hurdle > 0) p *= d.dive > 0 ? 0.25 : 0.6;
    // hit from behind: the carrier can't see it coming
    const fromBehind = ((d.pos.x - c.pos.x) * Math.sin(c.facing) + (d.pos.z - c.pos.z) * Math.cos(c.facing)) < 0;
    if (fromBehind) p += 0.1;
    for (const o of this.players) if (o !== d && o.team === d.team && o.active && dist(o.pos, c.pos) < 2.2) p += 0.15;
    const sack = c === this.qb && this.ballPhase === 'pocket' && this.play.type === 'pass';
    if (sack) p += 0.25;
    p += this.cpuEdge(d) * 1.5;
    if (d.human) p += 0.05;
    p = clamp(p * factor, 0.08, 0.97);
    d.tackleCD = 1.0;
    if (this.rng.next() < p) {
      this.tacklers.add(d.info.id);
      c.down = true; c.downT = 0; c.stun = 99;
      d.down = true; d.downT = 0; d.stun = 99; d.dive = 0;
      let pf = 0.012 + Math.max(0, d.a.strength - c.a.strength) * 0.0005 + (sack ? 0.03 : 0) + this.cpuEdge(d) * 0.05;
      if (d.hitstick) { pf = pf * 4 + 0.05; this.emit('hitstick', d); }
      if (c.hurdle > 0) pf *= 3;
      if (c.protect) pf *= 0.25;
      if (c.slot === 'QB' && !sack) pf *= 0.6;
      if (this.rng.next() < pf) {
        this.fumbleBy = c;
        this.fumbleT = this.time;
        const b = this.ball;
        b.mode = 'loose'; b.carrier = null;
        b.p = { x: c.pos.x, y: 1.0, z: c.pos.z };
        b.v = { x: c.vel.x * 0.5 + this.rng.gauss() * 3, y: 3, z: c.vel.z * 0.5 + this.rng.gauss() * 3 };
        this.ballPhase = 'loose';
        this.emit('fumble', c);
        if (sack) this.sacked = true;
        return;
      }
      if (sack) { this.sacked = true; this.emit('sack', d); }
      else this.emit('tackle', d);
      // forward progress: a carrier moving downfield falls forward (more with strength, less when hit head-on)
      const td = this.teamDir(c.team);
      const fwdSpeed = c.vel.x * td;
      const headOn = ((d.pos.x - c.pos.x) * td) > 0;
      const fall = sack ? 0 : clamp(fwdSpeed * 0.12 + (c.a.strength - d.a.strength) * 0.01 + (headOn ? -0.2 : 0.4), 0, 1.4);
      this.finish(c.team, c.pos.x + td * fall, c.pos.z, 'down', c);
    } else {
      d.down = true; d.downT = 0; d.stun = c.truck > 0 ? 1.6 : c.stiff > 0 ? 1.3 : d.hitstick ? 1.2 : 0.9; d.dive = 0;
      c.vel.x *= c.stiff > 0 ? 0.8 : 0.6; c.vel.z *= c.stiff > 0 ? 0.8 : 0.6;
      this.emit('broken', c);
    }
  }

  private endWithCarrier(kind: 'down' | 'oob') {
    const c = this.ball.carrier;
    if (c) this.finish(c.team, c.pos.x, c.pos.z, kind, c);
    else this.incomplete(false);
  }

  private finish(team: TeamIdx, x: number, z: number, kind: 'down' | 'oob' | 'td' | 'kneel', carrier?: SimPlayer) {
    if (this.phase !== 'live') return;
    const tdir = this.teamDir(team);
    const yl = x * tdir + 50;
    if (team !== this.offTeam) this.turnover = true;
    let outcome: PlayOutcome;
    if (kind === 'td') {
      outcome = { kind: 'td', possessor: team, spot: 100, ballZ: 0, clockStops: true };
      this.emit('td', carrier);
      if (carrier) carrier.celebrate = true;
    } else if (yl <= 0 || kind === 'kneel') {
      const safety = team === this.offTeam && !this.turnover && !this.kickReturn;
      outcome = { kind: safety ? 'safety' : 'touchback', possessor: team, spot: 0, ballZ: 0, clockStops: true };
      this.emit(safety ? 'safety' : 'touchback', carrier);
    } else {
      outcome = { kind: kind === 'oob' ? 'oob' : 'down', possessor: team, spot: clamp(yl, 0.5, 99.5), ballZ: z, clockStops: kind === 'oob' || this.turnover };
    }
    if (carrier && this.ball.carrier !== carrier) this.ball.carrier = carrier;
    this.report = this.buildReport(outcome);
    this.phase = 'dead';
    this.ballPhase = 'dead';
    this.deadT = 0;
  }

  private buildReport(outcome: PlayOutcome): PlayReport {
    const c = this.ball.carrier;
    const turnover = outcome.possessor !== this.offTeam;
    const gain = turnover ? 0 : outcome.kind === 'incomplete' ? 0 : outcome.kind === 'td' ? 100 - this.startYL : outcome.kind === 'safety' ? -this.startYL : outcome.spot - this.startYL;
    const attempted = !!this.passer;
    const completed = !!this.passCatcher;
    const playType: PlayReport['playType'] = this.sacked ? 'sack' : attempted ? 'pass' : this.scrambled ? 'scramble' : 'run';
    const rusher = !attempted && !this.sacked ? (c && c.team === this.offTeam ? c : this.fumbleBy) : null;
    let carrierYards = 0;
    if (c) {
      const startX = this.catchSpots.get(c) ?? this.losX;
      carrierYards = (c.pos.x - startX) * this.teamDir(c.team);
    }
    return {
      outcome, playType, attempted, completed, gain, carrierYards,
      passerId: this.passer?.info.id,
      targetId: this.passTarget?.info.id,
      receiverId: this.passCatcher?.info.id,
      rusherId: rusher?.info.id,
      intercepterId: this.intercepter?.info.id,
      interception: !!this.intercepter,
      fumbleLost: !!this.fumbleBy && turnover && !this.intercepter,
      sack: this.sacked,
      tacklerIds: [...this.tacklers],
      big: outcome.kind === 'td' || turnover || Math.abs(gain) >= 20 || this.sacked,
      dpiCandidate: this.dpi,
      holdCandidate: this.everEngaged && gain > 3,
      deflected: this.deflected,
      throwAway: this.ball.throwAway,
    };
  }


  private stepDead(dt: number) {
    this.deadT += dt;
    const b = this.ball;
    if (b.mode === 'dead' || b.mode === 'loose') integrateBall(b, dt, true);
    else if (b.carrier) { b.p.x = b.carrier.pos.x; b.p.z = b.carrier.pos.z; b.p.y = b.carrier.down ? 0.35 : 1.2; }
    for (const p of this.players) {
      if (p.down) { p.downT += dt; applyVelocity(p, 0, 0, dt); continue; }
      if (p.celebrate) {
        if (p.celebrateTo && dist(p.pos, p.celebrateTo) > 0.5) steer(p, { x: p.celebrateTo.x, z: p.celebrateTo.z, speed: 0.9 }, dt);
        else applyVelocity(p, p.vel.x * 0.6, p.vel.z * 0.6, dt);
        continue;
      }
      applyVelocity(p, p.vel.x * 0.85, p.vel.z * 0.85, dt);
    }
    this.updateAnims(dt);
    if (this.deadT < 1.2) this.recordFrame();
  }

  private updateAnims(dt: number) {
    for (const p of this.players) {
      const prev = p.anim;
      let a: typeof p.anim;
      if (this.phase === 'presnap') a = 'stance';
      else if (p.slide) a = 'slide';
      else if (p.down) a = 'down';
      else if (p.celebrate) a = 'celebrate';
      else if (p.dive > 0) a = 'dive';
      else if (p.engaged) a = 'block';
      else if (p.throwT >= 0) a = 'throw';
      else if (p.spin > 0) a = 'spin';
      else if (p.stiff > 0) a = 'stiff';
      else if (p.truck > 0) a = 'truck';
      else if (p.hurdle > 0) a = 'hurdle';
      else if (p.juke > 0) a = 'juke';
      else if (this.ball.mode === 'air' && this.ball.target === p && Math.hypot(this.ball.p.x - p.pos.x, this.ball.p.z - p.pos.z) < 4) a = 'catch';
      else a = p.speed > 0.4 ? 'run' : 'idle';
      if (a !== prev) { p.anim = a; p.animT = 0; } else p.animT += dt;
    }
  }

  // ------------------------------------------------------------ views
  view(): WorldView {
    const players: PlayerView[] = this.players.map((p) => ({
      id: p.info.id, team: p.team, x: p.pos.x, z: p.pos.z, facing: p.facing, speed: p.speed, anim: p.anim, animT: p.animT,
      hasBall: this.ball.carrier === p && this.ball.mode === 'held', stance: p.stance, human: p.human && this.phase !== 'dead',
      number: p.info.number, pos: p.info.pos,
    }));
    const b = this.ball;
    const vx = b.mode === 'air' || b.mode === 'dead' || b.mode === 'loose' ? b.v.x : Math.sin(b.carrier?.facing ?? 0);
    const vz = b.mode === 'air' || b.mode === 'dead' || b.mode === 'loose' ? b.v.z : Math.cos(b.carrier?.facing ?? 0);
    const ball: BallView = {
      x: b.p.x, y: b.p.y, z: b.p.z, visible: true, spin: b.spin,
      yaw: angleOf(vx, vz),
      pitch: b.mode === 'air' ? -Math.atan2(b.v.y, Math.hypot(b.v.x, b.v.z)) : b.mode === 'spot' ? 0 : 0.2,
    };
    return { players, ball };
  }

  private recordFrame() {
    if (this.phase === 'presnap') return;
    if (this.frameTick++ % 2 === 0 && this.frames.length < 1500) this.frames.push(this.view());
  }

  /** Remaining time of flight for the current pass (for UI landing marker). */
  get passLanding() {
    const b = this.ball;
    if (b.mode !== 'air' || !b.catchPoint || b.throwAway) return null;
    return { point: b.catchPoint, remaining: Math.max(0, b.flightT - b.t) };
  }

  get gravity() { return GRAVITY; }
}
