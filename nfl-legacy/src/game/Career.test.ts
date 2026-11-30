import { describe, expect, it } from 'vitest';
import { TEAMS, starters } from '../data/teams';
import { MIN_AT, capSpace, createCareer, nextSeason, payroll, release, restoreRosters, rewardGames, sign, train } from './Career';
import { advance, record, simulateRest } from './Season';

describe('Career', () => {
  it('starts under the cap with a full 11-on-11 lineup', () => {
    const c = createCareer('dal', 6, 1, 3, 11);
    expect(payroll(c)).toBeLessThan(c.cap);
    expect(c.freeAgents.length).toBeGreaterThan(10);
    const st = starters(TEAMS.find((t) => t.id === 'dal')!);
    expect(st.off.every(Boolean)).toBe(true);
    expect(st.def.every(Boolean)).toBe(true);
  });

  it('signs within the cap, refuses to drop below position minimums, trains with points', () => {
    const c = createCareer('kc', 6, 1, 3, 12);
    const cheap = [...c.freeAgents].sort((a, b) => c.salaries[a.id] - c.salaries[b.id])[0];
    const before = c.roster.length;
    expect(sign(c, cheap.id)).toBeNull();
    expect(c.roster.length).toBe(before + 1);
    expect(c.roster.some((p) => p.id.startsWith('kc-S'))).toBe(true);
    const qbs = c.roster.filter((p) => p.pos === 'QB');
    expect(release(c, qbs[0].id)).toBeNull(); // 2 QBs -> 1
    expect(release(c, c.roster.find((p) => p.pos === 'QB')!.id)).toMatch(/al menos/);
    expect(c.roster.filter((p) => p.pos === 'QB').length).toBe(MIN_AT.QB);
    const p = c.roster[0]; const o = p.ovr; const pts = c.points;
    expect(train(c, p.id)).toBeNull();
    expect(p.ovr).toBeGreaterThanOrEqual(o);
    expect(c.points).toBe(pts - 2);
    expect(capSpace(c)).toBeLessThan(c.cap);
  });

  it('plays a season, earns points and rolls into the next year', () => {
    const c = createCareer('sf', 6, 1, 3, 13);
    let guard = 0;
    while (c.season.phase !== 'done' && guard++ < 60) { simulateRest(c.season, true); advance(c.season); }
    expect(rewardGames(c)).toBeGreaterThan(0);
    const year = c.year, ids = c.roster.length;
    const news = nextSeason(c, record(c.season, c.teamId), 99);
    expect(c.year).toBe(year + 1);
    expect(c.history.length).toBe(1);
    expect(c.season.phase).toBe('regular');
    expect(news.some((n) => n.startsWith('Draft'))).toBe(true);
    expect(c.roster.length).toBeGreaterThanOrEqual(ids - 6);
    for (const [pos, n] of Object.entries(MIN_AT)) expect(c.roster.filter((p) => p.pos === pos).length).toBeGreaterThanOrEqual(n);
    restoreRosters();
  });
});
