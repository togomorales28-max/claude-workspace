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

describe('Career — Madden-style franchise', () => {
  it('offseason: re-sign, draft on the clock, trade, XP and injuries', async () => {
    const { startOffseason, resignPlayer, simDraftToUser, userOnClock, draftPlayer, finishOffseason, proposeTrade, awardXP, weekTick, tradeValue } = await import('./Career');
    const { Rng } = await import('../core/math');
    const c = createCareer('car', 6, 1, 3, 21);
    // trade: offer my best for their worst -> accepted; offer my worst for their best -> refused
    const mine = [...c.roster].sort((a, b) => b.ovr - a.ovr);
    const theirs = [...TEAMS.find((t) => t.id === 'kc')!.roster].sort((a, b) => a.ovr - b.ovr);
    expect(proposeTrade(c, mine[mine.length - 1].id, 'kc', [...theirs].reverse()[0].id).ok).toBe(false);
    const ok = proposeTrade(c, mine[0].id, 'kc', theirs.find((p) => p.ovr < mine[0].ovr - 8)!.id);
    expect(ok.ok).toBe(true);
    expect(c.otherRosters.kc).toBeTruthy();
    expect(tradeValue(mine[0], 24)).toBeGreaterThan(tradeValue(mine[0], 33));
    // play the season
    let guard = 0;
    while (c.season.phase !== 'done' && guard++ < 60) { simulateRest(c.season, true); advance(c.season); awardXP(c); weekTick(c, new Rng(guard)); }
    expect(Object.values(c.xp).some((x) => x > 0)).toBe(true);
    startOffseason(c, record(c.season, c.teamId), 5);
    const o = c.offseason!;
    expect(o.prospects.length).toBeGreaterThan(90);
    for (const id of [...o.expiring]) resignPlayer(c, id, 2);
    o.stage = 'draft';
    simDraftToUser(c);
    expect(userOnClock(c)).toBe(true);
    const before = c.roster.length;
    expect(draftPlayer(c, o.prospects[0].id)).toBeNull();
    expect(c.roster.length).toBe(before + 1);
    finishOffseason(c, 6);
    expect(c.offseason).toBeNull();
    expect(c.season.phase).toBe('regular');
    expect(c.roster.every((p) => !p.injury)).toBe(true);
    for (const [pos, n] of Object.entries(MIN_AT)) expect(c.roster.filter((p) => p.pos === pos).length).toBeGreaterThanOrEqual(n);
    restoreRosters();
  });
});
