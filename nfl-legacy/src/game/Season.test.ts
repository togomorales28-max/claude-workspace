import { describe, expect, it } from 'vitest';
import { Rng } from '../core/math';
import { TEAMS } from '../data/teams';
import { advance, computeSeeds, createSeason, leaders, makeSchedule, simulateGame, simulateRest, standings, userGame } from './Season';

describe('Season', () => {
  it('schedule: every team plays once per week, never the same opponent twice', () => {
    const games = makeSchedule(17, new Rng(3));
    expect(games.length).toBe(17 * 16);
    for (let w = 0; w < 17; w++) {
      const ids = games.filter((g) => g.week === w).flatMap((g) => [g.home, g.away]);
      expect(new Set(ids).size).toBe(32);
    }
    for (const t of TEAMS) {
      const opp = games.filter((g) => g.home === t.id || g.away === t.id).map((g) => (g.home === t.id ? g.away : g.home));
      expect(new Set(opp).size).toBe(17);
    }
  });

  it('simulated games produce plausible football scores', () => {
    const rng = new Rng(9);
    let total = 0, ties = 0;
    for (let i = 0; i < 200; i++) {
      const o = simulateGame(TEAMS[i % 32].id, TEAMS[(i * 5 + 1) % 32].id, rng, false);
      total += o.homeScore + o.awayScore;
      if (o.homeScore === o.awayScore) ties++;
      expect(o.homeScore).toBeGreaterThanOrEqual(0);
    }
    const avg = total / 200;
    expect(avg).toBeGreaterThan(25);
    expect(avg).toBeLessThan(65);
    expect(ties).toBeLessThan(10);
    for (let i = 0; i < 50; i++) { const o = simulateGame('kc', 'sf', rng, true); expect(o.homeScore).not.toBe(o.awayScore); }
  });

  it('runs a full season through the LEGACY BOWL', () => {
    const s = createSeason('dal', 6, 1, 3, 42);
    expect(userGame(s)).not.toBeNull();
    let guard = 0;
    while (s.phase !== 'done' && guard++ < 50) { simulateRest(s, true); advance(s); }
    expect(s.phase).toBe('done');
    expect(s.champion).toBeTruthy();
    const po = s.games.filter((g) => g.round);
    expect(po.length).toBe(6 + 4 + 2 + 1);
    expect(po.filter((g) => g.round === 'FINAL').length).toBe(1);
    const seeds = computeSeeds(s);
    expect(seeds.AC.length).toBe(7); expect(seeds.NC.length).toBe(7);
    const st = standings(s);
    expect(st.reduce((n, x) => n + x.w + x.l + x.t, 0)).toBe(6 * 32);
    expect(leaders(s, 'passYds').length).toBeGreaterThan(0);
  });
});
