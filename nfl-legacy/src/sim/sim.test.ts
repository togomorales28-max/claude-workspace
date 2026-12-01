import { describe, expect, it } from 'vitest';
import { Rng } from '../core/math';
import { TEAMS, starters } from '../data/teams';
import { DEF_CALLS, OFF_PLAYS } from '../data/plays';
import { EMPTY_INPUT, PlayEngine, type PlayReport } from './PlayEngine';

function runPlay(seed: number, playIdx: number, callIdx: number, ballYL = 30): PlayReport {
  const rng = new Rng(seed);
  const a = starters(TEAMS[0]), b = starters(TEAMS[1]);
  const e = new PlayEngine({
    ballYL, ballZ: 0, dir: seed % 2 ? 1 : -1, offTeam: 0, defTeam: 1, off: a.off, def: b.def,
    play: OFF_PLAYS[playIdx], call: DEF_CALLS[callIdx], humanTeam: null, humanRole: 'auto', difficulty: 1, rng,
  });
  e.snap();
  let steps = 0;
  while (e.phase === 'live' && steps < 60 * 40) { e.step(EMPTY_INPUT); steps++; }
  expect(e.phase).toBe('dead');
  expect(e.report).not.toBeNull();
  return e.report!;
}

describe('PlayEngine (CPU vs CPU)', () => {
  it('every play/coverage combination resolves to a sane outcome', { timeout: 60000 }, () => {
    const tally = { att: 0, comp: 0, int: 0, sacks: 0, passYds: 0, runs: 0, runYds: 0, td: 0, fum: 0, plays: 0 };
    let seed = 1;
    for (let rep = 0; rep < 6; rep++) for (let i = 0; i < OFF_PLAYS.length; i++) for (let j = 0; j < DEF_CALLS.length; j++) {
      const r = runPlay(seed++, i, j);
      tally.plays++;
      expect(['down', 'oob', 'incomplete', 'td', 'safety', 'touchback']).toContain(r.outcome.kind);
      expect(r.outcome.spot).toBeGreaterThanOrEqual(0);
      expect(r.outcome.spot).toBeLessThanOrEqual(100);
      if (r.attempted) { tally.att++; if (r.completed) { tally.comp++; tally.passYds += r.gain; } }
      if (r.interception) tally.int++;
      if (r.sack) tally.sacks++;
      if (r.fumbleLost) tally.fum++;
      if (r.playType === 'run') { tally.runs++; tally.runYds += r.gain; }
      if (r.outcome.kind === 'td') tally.td++;
    }
    console.log(JSON.stringify({ ...tally, compPct: (tally.comp / tally.att).toFixed(2), ypc: (tally.passYds / Math.max(1, tally.comp)).toFixed(1), ypr: (tally.runYds / Math.max(1, tally.runs)).toFixed(1) }));
    expect(tally.att).toBeGreaterThan(0);
    expect(tally.comp).toBeGreaterThan(0);
    expect(tally.runs).toBeGreaterThan(0);
  });

  it('records replay frames', () => {
    const rng = new Rng(7);
    const a = starters(TEAMS[2]), b = starters(TEAMS[3]);
    const e = new PlayEngine({ ballYL: 25, ballZ: 2, dir: 1, offTeam: 1, defTeam: 0, off: a.off, def: b.def, play: OFF_PLAYS.find((p) => p.id === 'slants')!, call: DEF_CALLS[0], humanTeam: 1, humanRole: 'auto', difficulty: 2, rng });
    expect(e.user?.slot).toBe('QB');
    const run = new PlayEngine({ ballYL: 25, ballZ: 0, dir: 1, offTeam: 1, defTeam: 0, off: a.off, def: b.def, play: OFF_PLAYS.find((p) => p.id === 'zone')!, call: DEF_CALLS[0], humanTeam: 1, humanRole: 'auto', difficulty: 2, rng });
    expect(run.user?.slot).toBe('H'); // on designed runs you drive the running back
    expect(run.players.length).toBe(22);
    e.snap();
    for (let i = 0; i < 120 && e.phase === 'live'; i++) e.step({ ...EMPTY_INPUT, throwIdx: i === 70 ? 0 : -1 });
    expect(e.frames.length).toBeGreaterThan(10);
  });
});

describe('Kick returns', () => {
  it('kickoffs and punts resolve with realistic field position', () => {
    const spots: number[] = [], kinds: Record<string, number> = {};
    for (let i = 0; i < 80; i++) {
      const rng = new Rng(100 + i);
      const a = starters(TEAMS[i % 32]), b = starters(TEAMS[(i * 3 + 7) % 32]);
      const e = new PlayEngine({ ballYL: 30, ballZ: 0, dir: i % 2 ? 1 : -1, offTeam: 0, defTeam: 1, off: a.off, def: b.def, play: OFF_PLAYS.find((p) => p.id === 'slants')!, call: DEF_CALLS[0], humanTeam: null, humanRole: 'auto', difficulty: 1, rng });
      const punt = i % 4 === 0;
      e.setupReturn(punt ? 'punt' : 'kickoff', punt ? 75 : 65, punt ? 12 : rng.int(-4, 8), rng.range(-6, 6), punt ? 4.2 : 3.8);
      let steps = 0;
      while (e.phase === 'live' && steps < 60 * 30) { e.step(EMPTY_INPUT); steps++; }
      expect(e.phase).toBe('dead');
      const o = e.report!.outcome;
      kinds[o.kind] = (kinds[o.kind] ?? 0) + 1;
      if (o.kind === 'down' || o.kind === 'oob') spots.push(o.possessor === 0 ? o.spot : 100 - o.spot);
    }
    const avg = spots.reduce((s, x) => s + x, 0) / spots.length;
    console.log('returns', JSON.stringify(kinds), 'avg spot', avg.toFixed(1));
    expect(avg).toBeGreaterThan(12);
    expect(avg).toBeLessThan(50);
  });
});
