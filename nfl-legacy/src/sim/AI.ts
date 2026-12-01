// Gameplay AI: per-player decision making for offense, defense, ball carriers and the quarterback,
// plus CPU play-calling. Decisions are returned as Desires (target point + speed) for the physics layer.
import { FIELD, clamp, dist, norm, type V2 } from '../core/math';
import type { DefCall, OffPlay } from '../data/plays';
import { DEF_CALLS, LINE_SLOTS, OFF_PLAYS, type OffSlot } from '../data/plays';
import type { Desire, SimPlayer } from './types';
import type { PlayEngine } from './PlayEngine';
import type { Rng } from '../core/math';

const stop = (p: SimPlayer): Desire => ({ x: p.pos.x, z: p.pos.z, speed: 0 });
const toward = (p: SimPlayer, t: V2, speed = 1): Desire => ({ x: t.x, z: t.z, speed: dist(p.pos, t) < 0.05 ? 0 : speed });

/** Point to aim at to intercept a moving target (solves |t.pos + t.vel*T - p.pos| = speed*T). */
export function interceptPoint(p: SimPlayer, t: SimPlayer, maxLead = 2.5): V2 {
  const rx = t.pos.x - p.pos.x, rz = t.pos.z - p.pos.z;
  const vx = t.vel.x, vz = t.vel.z;
  const s = p.maxSpeed * 1.04;
  const a = vx * vx + vz * vz - s * s;
  const b = 2 * (rx * vx + rz * vz);
  const c = rx * rx + rz * rz;
  let T: number;
  if (Math.abs(a) < 1e-6) T = b < 0 ? -c / b : 0;
  else {
    const disc = b * b - 4 * a * c;
    if (disc < 0) T = maxLead;
    else {
      const sq = Math.sqrt(disc);
      const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
      T = Math.min(...[t1, t2].filter((x) => x > 0), maxLead);
    }
  }
  T = clamp(T, 0, maxLead) * 0.9;
  return { x: t.pos.x + vx * T, z: t.pos.z + vz * T };
}

// ---------------------------------------------------------------- offense

export function offenseThink(e: PlayEngine, p: SimPlayer): Desire | null {
  const c = e.carrier;
  if (e.ballPhase === 'loose') return toward(p, { x: e.ball.p.x, z: e.ball.p.z });
  if (c === p) return carrierThink(e, p);
  if (e.kickReturn && e.ballPhase === 'air') {
    if (e.ball.target === p && e.ball.catchPoint) return toward(p, e.ball.catchPoint, 1);
    // set up the return wall in front of the returner
    const r = e.returner;
    return blockFor(e, p, r);
  }
  if (c && c.team !== p.team) return toward(p, interceptPoint(p, c), 1.06);

  if (e.ballPhase === 'air') {
    if (e.ball.target === p && e.ball.catchPoint) return toward(p, e.ball.catchPoint, 1);
    if (isLine(p)) return passBlock(e, p);
    if (p.slot === 'QB') return stop(p);
    if (!p.route.length) return passBlock(e, p);
    return runRoute(e, p);
  }

  if (e.ballPhase === 'run' && c && c.team === p.team) {
    if (p.slot === 'QB' && e.play.type === 'run') return stop(p);
    if (p.routeBlock || isLine(p) || !p.route.length || e.time > (e.runPhaseT ?? 0) + 0.4) return blockFor(e, p, c);
    return runRoute(e, p);
  }

  // pocket / snap
  if (isLine(p)) return e.play.type === 'run' ? runBlock(e, p) : passBlock(e, p);
  if (p.slot === 'QB') return null; // handled by qbThink
  if (p === e.runner) {
    // draw: sell pass protection first
    if (e.time < (e.play.runDelay ?? 0)) return { x: p.pos.x - e.dir * 0.3, z: p.pos.z, speed: 0.3 };
    return runRoute(e, p);
  }
  if (p.slot === 'H' && e.play.playAction && e.time < 0.9) return runRoute(e, p);
  if (!p.route.length) return passBlock(e, p);
  if (p.routeBlock && e.play.type === 'run') return runBlock(e, p);
  return runRoute(e, p);
}

function runRoute(e: PlayEngine, p: SimPlayer): Desire {
  if (p.routeIdx < p.route.length) {
    const t = p.route[p.routeIdx];
    if (dist(p.pos, t) < 0.7) {
      const nxt = p.route[p.routeIdx + 1];
      if (nxt) {
        // hard cut: lose some speed depending on agility
        const keep = 0.45 + p.a.agility * 0.005;
        p.vel.x *= keep; p.vel.z *= keep;
        p.lastRouteDir = norm(nxt.x - t.x, nxt.z - t.z);
      }
      p.routeIdx++;
    } else {
      p.lastRouteDir = norm(t.x - p.pos.x, t.z - p.pos.z);
      return { x: t.x, z: t.z, speed: 0.96 };
    }
  }
  if (p.routeBlock) {
    const c = e.carrier;
    if (c && c.team === p.team) return blockFor(e, p, c);
    return stop(p);
  }
  if (p.routeEnd === 'settle') {
    // find soft spot: drift away from the closest defender
    const d = e.nearestOpponent(p);
    if (d && dist(d.pos, p.pos) < 2.2) {
      const away = norm(p.pos.x - d.pos.x, p.pos.z - d.pos.z);
      return { x: p.pos.x + away.x * 2, z: clamp(p.pos.z + away.z * 2, -FIELD.halfWidth + 1.5, FIELD.halfWidth - 1.5), speed: 0.5 };
    }
    return stop(p);
  }
  const ld = p.lastRouteDir;
  let z = p.pos.z + ld.z * 8;
  if (Math.abs(z) > FIELD.halfWidth - 1.5) z = Math.sign(z) * (FIELD.halfWidth - 1.5);
  return { x: p.pos.x + ld.x * 8, z, speed: 0.96 };
}

const isLine = (p: SimPlayer) => LINE_SLOTS.includes(p.slot as OffSlot);

/** True if another blocker is closer to rusher r than p is (so p should look elsewhere). */
function claimedBy(e: PlayEngine, r: SimPlayer, p: SimPlayer) {
  const mine = dist(p.pos, r.pos);
  return e.offense.some((o) => o !== p && o.active && !o.engaged && (isLine(o) || o.routeBlock || (!o.route.length && o.slot !== 'QB' && o !== e.runner)) && dist(o.pos, r.pos) < mine - 0.3);
}

function rushers(e: PlayEngine) {
  return e.defense.filter((d) => d.active && (d.assign?.kind === 'rush' || (d.pos.x - e.losX) * e.dir < 3));
}

function passBlock(e: PlayEngine, p: SimPlayer): Desire {
  if (p.engaged) return stop(p);
  const qb = e.qb;
  // 1) my assigned rusher (set at the snap by the protection call)
  let r: SimPlayer | null = p.blockTarget && p.blockTarget.active ? p.blockTarget : null;
  // 2) otherwise the most dangerous free rusher nobody is handling
  if (!r || (r.engaged && r.engaged !== p && dist(p.pos, r.pos) > 2.5)) {
    const threats = rushers(e).filter((x) => !x.engaged && x.shedCD <= 0);
    const score = (x: SimPlayer) => dist(p.pos, x.pos) + dist(x.pos, qb.pos) * 0.35 + (claimedBy(e, x, p) ? 6 : 0);
    threats.sort((a, b) => score(a) - score(b));
    if (threats[0] && dist(threats[0].pos, p.pos) < 7) r = threats[0];
  }
  // set point: kick-slide back to form the pocket
  const home = p.home;
  const setPoint = { x: home.x - e.dir * 1.6, z: home.z * 0.9 + qb.pos.z * 0.1 };
  if (!r) return toward(p, setPoint, 0.6);
  if (r.engaged && r.engaged !== p) {
    // double team: shoulder to shoulder with the teammate already on him
    const n = norm(qb.pos.x - r.pos.x, qb.pos.z - r.pos.z);
    const side = Math.sign((p.pos.z - r.pos.z) || 1);
    return toward(p, { x: r.pos.x + n.x * 0.8, z: r.pos.z + n.z * 0.8 + side * 0.7 }, 0.8);
  }
  const n = norm(qb.pos.x - r.pos.x, qb.pos.z - r.pos.z);
  // stay between the rusher and the QB, never deeper than the pocket floor
  let spot = { x: r.pos.x + n.x * 0.95 + r.vel.x * 0.15, z: r.pos.z + n.z * 0.95 + r.vel.z * 0.15 };
  if ((spot.x - qb.pos.x) * e.dir < 1.2) spot = { x: qb.pos.x + e.dir * 1.2, z: spot.z };
  if (dist(p.pos, r.pos) < 1.3) e.engage(p, r, false);
  return toward(p, spot, 1);
}

function runBlock(e: PlayEngine, p: SimPlayer): Desire {
  if (p.engaged) return stop(p);
  // first job at the snap: fire out on the man across (drive block)
  const t = p.blockTarget;
  if (t && t.active && !t.engaged && t.shedCD <= 0 && e.time < 1.6 && dist(p.pos, t.pos) < 4) {
    if (dist(p.pos, t.pos) < 1.3) e.engage(p, t, false);
    return toward(p, { x: t.pos.x - e.dir * 0.6, z: t.pos.z }, 1);
  }
  const c = e.carrier ?? e.runner ?? e.qb;
  if (!c) return stop(p);
  return blockFor(e, p, c);
}

export function blockFor(e: PlayEngine, p: SimPlayer, c: SimPlayer): Desire {
  if (p.engaged) return stop(p);
  const opp = c.team === e.offTeam ? e.defense : e.offense;
  let best: SimPlayer | null = null, bs = 1e9;
  for (const d of opp) {
    if (!d.active || d.shedCD > 0 || (d.engaged && d.engaged !== p)) continue;
    const dc = dist(d.pos, c.pos);
    if (dc > 14) continue;
    const s = dc * 0.6 + dist(d.pos, p.pos) + (claimedBy(e, d, p) ? 5 : 0);
    if (s < bs) { bs = s; best = d; }
  }
  if (!best) {
    // lead the way
    const td = e.teamDir(c.team);
    return toward(p, { x: c.pos.x + td * 4, z: c.pos.z + (p.pos.z > c.pos.z ? 1.5 : -1.5) }, 0.9);
  }
  const n = norm(c.pos.x - best.pos.x, c.pos.z - best.pos.z);
  if (dist(p.pos, best.pos) < 1.15) e.engage(p, best, !isLine(p));
  return toward(p, { x: best.pos.x + n.x * 0.7, z: best.pos.z + n.z * 0.7 }, 1);
}

// ---------------------------------------------------------------- ball carrier

export function carrierThink(e: PlayEngine, p: SimPlayer): Desire {
  const td = e.teamDir(p.team);
  const opp = p.team === e.offTeam ? e.defense : e.offense;
  // Still following a designed run path?
  if (p === e.runner && p.routeIdx < p.route.length && !e.turnover) {
    const t = p.route[p.routeIdx];
    // read the blocking: if the designed hole is clogged (or he's been stood up), bounce and find daylight
    const sinceBall = e.runPhaseT === null ? 0 : e.time - e.runPhaseT;
    const n = norm(t.x - p.pos.x, t.z - p.pos.z);
    const ahead = { x: p.pos.x + n.x * 1.4, z: p.pos.z + n.z * 1.4 };
    const clogged = e.carrier === p && e.players.some((o) => o !== p && !o.down && dist(o.pos, ahead) < 1.0 && (o.team !== p.team || o.engaged));
    if ((clogged && sinceBall > 0.15) || (e.carrier === p && sinceBall > 0.5 && p.speed < 2.2)) p.routeIdx = p.route.length;
    else if (dist(p.pos, t) < 1) p.routeIdx++;
    else return { x: t.x, z: t.z, speed: 1 };
  }
  const sp = p.maxSpeed;
  let best = { x: p.pos.x + td * 5, z: p.pos.z }, bestS = -1e9;
  for (let k = -6; k <= 6; k++) {
    const ang = (k / 6) * 1.45;
    const dx = Math.cos(ang) * td, dz = Math.sin(ang);
    const look = Math.min(sp * 0.85, 6);
    const px = p.pos.x + dx * look, pz = p.pos.z + dz * look;
    const mx = p.pos.x + dx * 1.6, mz = p.pos.z + dz * 1.6; // the first step must be open too
    let s = dx * td * 1.2;
    for (const d of e.players) {
      if (d === p || d.down) continue;
      const foe = d.team !== p.team;
      if (!foe && !d.engaged) continue; // free teammates are not obstacles
      const w = foe && !d.engaged ? 0.09 : 0.05; // engaged pairs are a wall, free defenders are worse
      const dd = Math.hypot(d.pos.x - px, d.pos.z - pz);
      if (dd < 5) s -= (5 - dd) * (5 - dd) * w;
      const dn = Math.hypot(d.pos.x - mx, d.pos.z - mz);
      if (dn < 1.3) s -= (1.3 - dn) * 2.2;
    }
    void opp;
    if (Math.abs(pz) > FIELD.halfWidth - 1) s -= 3;
    if (s > bestS) { bestS = s; best = { x: p.pos.x + dx * 6, z: pz }; }
  }
  // CPU juke / spin when a defender closes in from the front
  if (!p.human && p.jukeCD <= 0 && p.spinCD <= 0) {
    const near = e.nearestOpponent(p);
    if (near && near.active && !near.engaged) {
      const dx = near.pos.x - p.pos.x, dz = near.pos.z - p.pos.z;
      const dd = Math.hypot(dx, dz);
      const front = (dx * Math.sin(p.facing) + dz * Math.cos(p.facing)) / Math.max(dd, 0.01);
      if (dd < 1.6 && front > 0.3) {
        const chance = clamp(0.25 + (p.a.agility - 70) * 0.012 + e.cpuEdge(p) * 3, 0.05, 0.7);
        // one decision per approach: either a move or nothing for a while
        if (e.rng.next() < chance) {
          if (p.a.strength > 72 && e.rng.chance(0.4)) e.doStiff(p);
          else if (e.rng.chance(0.75)) e.doJuke(p, dx * Math.cos(p.facing) - dz * Math.sin(p.facing) > 0 ? -1 : 1);
          else e.doSpin(p);
        } else { p.jukeCD = 0.8; p.spinCD = 0.8; }
      }
    }
  }
  return { x: best.x, z: best.z, speed: 1 };
}

// ---------------------------------------------------------------- quarterback

export interface QbDecision { desire: Desire | null; throwTo?: SimPlayer; lob?: boolean; throwAway?: boolean; scramble?: boolean }

export function qbThink(e: PlayEngine, qb: SimPlayer): QbDecision {
  const t = e.time;
  const drop = e.play.drop;
  const dropX = e.losX - e.dir * (5 + 1.5 + drop * 1.6);
  if (e.play.type === 'run') {
    if (e.runner === qb) return { desire: carrierThink(e, qb) };
    const underCenter = e.play.formation.QB[0] > -2;
    const back = -e.play.formation.QB[0] + (e.play.runDelay ? 0.8 : underCenter ? 1.8 : 0.6);
    const h = e.runner;
    const z = h && underCenter ? qb.home.z + Math.sign(h.route[0] ? h.route[0].z - qb.home.z : 0) * 0.6 : qb.pos.z;
    return { desire: { x: e.losX - e.dir * back, z, speed: underCenter ? 0.8 : 0.4 } };
  }

  const pressure = e.pressureOn(qb);
  const readStart = 0.75 + drop * 0.35 + (e.play.playAction ? 0.4 : 0);
  if (t < readStart) {
    // drop back (with a slight escape step away from pressure)
    let z = qb.pos.z;
    if (pressure.close && pressure.from) z += Math.sign(qb.pos.z - pressure.from.pos.z || 1) * 1.5;
    return { desire: { x: dropX, z, speed: 0.75 } };
  }

  const skill = [0.35, 0.6, 0.8, 0.95][e.difficulty] * (0.6 + qb.a.accuracy * 0.004);
  const elapsed = t - readStart;
  let need = clamp(3.2 - elapsed * 0.9, 1.1, 3.2) * (1.15 - skill * 0.3);
  if (pressure.close) need *= 0.55;

  const options = e.receivers.filter((r) => r.active && !r.routeBlock && r.route.length > 0 && !r.engaged);
  // practice: CPU QB looks for the human receiver first
  const human = options.find((r) => r.human);
  let best: SimPlayer | null = null, bestScore = -1e9, bestSep = 0;
  for (const r of options) {
    const est = e.estimateCatch(qb, r, false);
    const sep = e.openness(est.point, est.t);
    const depth = (est.point.x - e.losX) * e.dir;
    if (Math.abs(est.point.z) > FIELD.halfWidth - 0.8) continue;
    let s = sep + depth * 0.05 * skill;
    if (human === r) s += 1.5;
    if (s > bestScore) { bestScore = s; best = r; bestSep = sep; }
  }
  if (best && (bestSep > need || (human === best && elapsed > 0.8))) {
    const est = e.estimateCatch(qb, best, false);
    const depth = (est.point.x - e.losX) * e.dir;
    return { desire: null, throwTo: best, lob: depth > 17 && bestSep < 6 };
  }
  if (pressure.veryClose && elapsed > 0.6) {
    if (best && bestSep > 0.9) return { desire: null, throwTo: best, lob: false };
    if (e.rng.next() < skill * 0.5 * e.dt * 10) return { desire: null, throwAway: true };
  }
  if (elapsed > 3.2 + skill) return { desire: null, scramble: true };
  // climb the pocket / slide
  let z = qb.pos.z;
  if (pressure.from && pressure.close) z += Math.sign(qb.pos.z - pressure.from.pos.z || 1) * 2;
  return { desire: { x: dropX + e.dir * 1, z, speed: pressure.close ? 0.7 : 0.25 } };
}

// ---------------------------------------------------------------- defense

export function defenseThink(e: PlayEngine, d: SimPlayer): Desire | null {
  const c = e.carrier;
  if (e.ballPhase === 'loose') return toward(d, { x: e.ball.p.x, z: e.ball.p.z });
  if (e.kickReturn && e.ballPhase === 'air' && e.ball.catchPoint) {
    // kick coverage: sprint down in lanes, converge on the catch point
    const cp = e.ball.catchPoint;
    const k = clamp(1 - (e.ball.flightT - e.ball.t) / 2.5, 0.2, 1);
    return toward(d, { x: cp.x + e.dir * (e.kickReturn.kind === "kickoff" ? 11 : 7), z: d.home.z * (1 - k) + cp.z * k }, 1);
  }
  if (c && c.team === d.team) {
    if (c === d) return carrierThink(e, d);
    return blockFor(e, d, c);
  }
  if (d.engaged) {
    const target = c ?? e.qb;
    return toward(d, target.pos, 1);
  }

  const reacted = e.runPhaseT !== null && e.time >= e.runPhaseT + d.react * (e.throwT < e.runPhaseT ? 0.4 : 1);
  if (e.ballPhase === 'run' && c && (reacted || d.assign?.kind === 'rush' || dist(d.pos, c.pos) < 4)) {
    return toward(d, interceptPoint(d, c), 1.06);
  }

  if (e.ballPhase === 'air' && e.ball.catchPoint) {
    const cp = e.ball.catchPoint;
    if (e.time >= e.throwT + d.react + 0.12 && dist(d.pos, cp) < 16) return toward(d, cp, 1);
  }

  // Play-action: second-level defenders bite on the fake
  if (e.play.playAction && e.time < 0.85 && (d.slot.startsWith('LB') || d.slot === 'SS')) {
    return toward(d, { x: e.losX + e.dir * 2, z: e.ballZ }, 0.7);
  }

  const a = d.assign;
  if (!a) return stop(d);
  switch (a.kind) {
    case 'rush': {
      const target = c ?? e.qb;
      const ip = interceptPoint(d, target, 0.4);
      return toward(d, ip, 1);
    }
    case 'spy': {
      const qb = e.qb;
      if ((qb.pos.x - e.losX) * e.dir > 0.5) return toward(d, interceptPoint(d, qb), 1);
      return toward(d, { x: e.losX + e.dir * 4.5, z: qb.pos.z }, 0.8);
    }
    case 'man': {
      const r = e.slot(a.target);
      if (!r) return stop(d);
      if (r.routeBlock || !r.route.length || (e.play.type === 'run' && r === e.runner && e.ballPhase !== 'run')) {
        if (r === e.runner) return toward(d, { x: e.losX + e.dir * 3.5, z: r.pos.z }, 0.8);
        // man is blocking: help in the short middle / spy the QB
        return toward(d, { x: e.losX + e.dir * 5, z: e.qb.pos.z * 0.5 }, 0.7);
      }
      const rp = r.delayedPos(d.react, e.dt);
      // keep (and slowly give up) the cushion: backpedal as the receiver closes
      const recvDepth = (rp.x - e.losX) * e.dir;
      const gap = (d.pos.x - e.losX) * e.dir - recvDepth;
      const cushion = Math.max(clamp(1.4 - e.time * 0.2, 0.5, 1.4), gap * 0.8);
      const inside = -Math.sign(rp.z || 1) * 0.5;
      return toward(d, { x: e.losX + e.dir * (recvDepth + cushion) + r.vel.x * 0.2, z: rp.z + inside + r.vel.z * 0.25 }, 1);
    }
    case 'zone': {
      const anchor = { x: e.losX + e.dir * a.anchor[0], z: clamp(e.ballZ * 0.5 + a.anchor[1], -FIELD.halfWidth + 2, FIELD.halfWidth - 2) };
      let threat: SimPlayer | null = null, td = 1e9;
      const deep = a.anchor[0] >= 12;
      for (const r of e.receivers) {
        if (!r.active || r.routeBlock) continue;
        const dd = dist(r.pos, anchor);
        // deep zones care about anything running past them in their lane
        const inLane = deep && Math.abs(r.pos.z - anchor.z) < a.radius * 0.8 && (r.pos.x - e.losX) * e.dir > a.anchor[0] - 7;
        if ((dd < a.radius || inLane) && dd < td) { td = dd; threat = r; }
      }
      if (!threat) return toward(d, anchor, 0.85);
      const rp = threat.delayedPos(d.react + 0.1, e.dt);
      let tx = rp.x + e.dir * 1.6, tz = rp.z;
      // Deep zones: never let a receiver get behind you
      if (a.anchor[0] >= 12) {
        const depth = Math.max((rp.x - e.losX) * e.dir + 3 + threat.speed * 0.25, a.anchor[0] * 0.85);
        tx = e.losX + e.dir * depth;
        tz = rp.z * 0.7 + anchor.z * 0.3;
        return toward(d, { x: tx, z: tz }, 1);
      }
      // stay inside the zone envelope
      const off = { x: tx - anchor.x, z: tz - anchor.z };
      const ol = Math.hypot(off.x, off.z), lim = a.radius * 1.2;
      if (ol > lim) { tx = anchor.x + (off.x / ol) * lim; tz = anchor.z + (off.z / ol) * lim; }
      return toward(d, { x: tx, z: tz }, 0.95);
    }
  }
}

// ---------------------------------------------------------------- play calling

export interface Situation { down: number; toGo: number; ballOn: number; scoreDiff: number; secondsLeft: number; quarter: number }

export function cpuOffensePlay(s: Situation, passBias: number, rng: Rng): OffPlay {
  let passP = passBias;
  if (s.toGo >= 8) passP += 0.2;
  if (s.toGo <= 2) passP -= 0.3;
  if (s.down === 3 && s.toGo > 4) passP += 0.25;
  if (s.quarter >= 4 && s.scoreDiff < 0 && s.secondsLeft < 120) passP += 0.35;
  if (s.quarter >= 4 && s.scoreDiff > 0) passP -= 0.25;
  const pass = rng.next() < clamp(passP, 0.1, 0.92);
  const pool = OFF_PLAYS.filter((p) => (pass ? p.type === 'pass' : p.type === 'run'));
  const deepOk = s.toGo > 8 || rng.chance(0.3);
  const filtered = pool.filter((p) => deepOk || p.tag !== 'PROFUNDO');
  return rng.pick(filtered.length ? filtered : pool);
}

/** Defensive play-calling. `userPassRate` lets harder CPUs adapt to the human's tendencies. */
export function cpuDefenseCall(s: Situation, rng: Rng, difficulty: number, userPassRate: number | null): DefCall {
  const w: Record<string, number> = { cover1: 2, cover3: 2, cover2: 2, blitz: 1, firezone: 1.2, runstop: 1, prevent: 0.2 };
  if (s.toGo <= 3) { w.runstop += 2; w.blitz += 1; }
  if (s.toGo >= 9) { w.cover3 += 1.5; w.cover2 += 1; }
  if (s.down === 3 && s.toGo > 5) { w.blitz += 1.2; w.firezone += 1; }
  if (s.quarter >= 4 && s.scoreDiff > 0 && s.secondsLeft < 90) w.prevent += 4;
  if (difficulty >= 2 && userPassRate !== null) {
    const k = difficulty === 3 ? 4 : 2.5;
    w.runstop += (0.5 - userPassRate) * k;
    w.cover3 += (userPassRate - 0.5) * k;
    w.cover1 += (userPassRate - 0.5) * k * 0.6;
  }
  const entries = DEF_CALLS.map((c) => [c, Math.max(0.05, w[c.id] ?? 1)] as const);
  let r = rng.next() * entries.reduce((s2, [, v]) => s2 + v, 0);
  for (const [c, v] of entries) { r -= v; if (r <= 0) return c; }
  return DEF_CALLS[0];
}

export function cpuFourthDown(s: Situation, kickerAccuracy: number): 'go' | 'punt' | 'fg' {
  const fgDist = 100 - s.ballOn + 17;
  const late = s.quarter >= 4 && s.secondsLeft < 150;
  if (late && s.scoreDiff < 0 && (s.scoreDiff < -3 || fgDist > 50)) return 'go';
  if (fgDist <= 36 + kickerAccuracy * 0.18) return late && s.scoreDiff < -3 ? 'go' : 'fg';
  if (s.toGo <= 1 && s.ballOn > 45) return 'go';
  if (s.ballOn > 62 && s.toGo <= 3) return 'go';
  return 'punt';
}
