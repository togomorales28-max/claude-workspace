// Kinematics for players and the ball: acceleration-limited steering, body separation,
// projectile flight with gravity, and bounces for loose balls.
import { FIELD, angleOf, clamp, norm, turnToward } from '../core/math';
import type { Desire, SimPlayer } from './types';

export const GRAVITY = 10.7; // yd/s^2
export const BODY_RADIUS = 0.42;

export function steer(p: SimPlayer, d: Desire | null, dt: number, faceOverride?: number) {
  let tx = 0, tz = 0;
  if (d && d.speed > 0) {
    const dx = d.x - p.pos.x, dz = d.z - p.pos.z;
    const dd = Math.hypot(dx, dz);
    if (dd > 0.05) {
      const arrive = clamp(dd / 1.2, 0, 1);
      const sp = p.maxSpeed * clamp(d.speed, 0, 1.08) * arrive;
      tx = (dx / dd) * sp;
      tz = (dz / dd) * sp;
    }
  }
  applyVelocity(p, tx, tz, dt, faceOverride);
}

/** Accelerates p toward target velocity (tx, tz). */
export function applyVelocity(p: SimPlayer, tx: number, tz: number, dt: number, faceOverride?: number) {
  const dvx = tx - p.vel.x, dvz = tz - p.vel.z;
  const dv = Math.hypot(dvx, dvz);
  // braking/turning is a bit stronger than pure acceleration
  const decel = Math.hypot(tx, tz) < p.speed ? 1.5 : 1;
  const maxDv = p.accel * decel * dt;
  if (dv > maxDv) { p.vel.x += (dvx / dv) * maxDv; p.vel.z += (dvz / dv) * maxDv; }
  else { p.vel.x = tx; p.vel.z = tz; }
  p.pos.x += p.vel.x * dt;
  p.pos.z += p.vel.z * dt;
  p.pos.x = clamp(p.pos.x, -66, 66);
  p.pos.z = clamp(p.pos.z, -FIELD.halfWidth - 5, FIELD.halfWidth + 5);
  const turnRate = (7 + p.a.agility * 0.06) * dt;
  if (faceOverride !== undefined) p.facing = turnToward(p.facing, faceOverride, turnRate);
  else if (p.speed > 0.35) p.facing = turnToward(p.facing, angleOf(p.vel.x, p.vel.z), turnRate);
}

/** Pushes overlapping bodies apart. Engaged blockers are allowed to stay locked together. */
export function separate(players: SimPlayer[]) {
  const min = BODY_RADIUS * 2;
  for (let i = 0; i < players.length; i++) {
    const a = players[i];
    if (a.down) continue;
    for (let j = i + 1; j < players.length; j++) {
      const b = players[j];
      if (b.down || a.engaged === b) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 < 1e-8) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) * 0.5;
      const n = norm(dx, dz);
      // heavier (stronger) players move less
      const wa = b.a.strength / (a.a.strength + b.a.strength);
      a.pos.x -= n.x * push * wa * 2; a.pos.z -= n.z * push * wa * 2;
      b.pos.x += n.x * push * (1 - wa) * 2; b.pos.z += n.z * push * (1 - wa) * 2;
    }
  }
}

export interface BallBody {
  p: { x: number; y: number; z: number };
  v: { x: number; y: number; z: number };
}

export function integrateBall(b: BallBody, dt: number, bounce = false) {
  b.v.y -= GRAVITY * dt;
  b.p.x += b.v.x * dt;
  b.p.y += b.v.y * dt;
  b.p.z += b.v.z * dt;
  if (bounce && b.p.y < 0.12) {
    b.p.y = 0.12;
    if (Math.abs(b.v.y) > 1) {
      b.v.y = -b.v.y * 0.45;
      // erratic football bounce
      const k = (Math.random() - 0.5) * 2.5;
      b.v.x = b.v.x * 0.6 + k;
      b.v.z = b.v.z * 0.6 - k;
    } else {
      b.v.y = 0;
      b.v.x *= 0.9; b.v.z *= 0.9;
    }
  }
}

/** Initial velocity so a projectile from `from` lands at `to` after time t. */
export function launchVelocity(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, t: number) {
  return {
    x: (to.x - from.x) / t,
    y: (to.y - from.y + 0.5 * GRAVITY * t * t) / t,
    z: (to.z - from.z) / t,
  };
}
