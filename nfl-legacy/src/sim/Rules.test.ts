import { describe, expect, it } from 'vitest';
import { GameRules, type PlayOutcome } from './Rules';

const mk = () => new GameRules({ quarterSeconds: 180, overtime: true, openingReceiver: 0 });
const play = (r: GameRules, spot: number, extra: Partial<PlayOutcome> = {}): PlayOutcome =>
  ({ kind: 'down', possessor: r.possession, spot, ballZ: 0, clockStops: false, ...extra });

describe('GameRules', () => {
  it('advances downs and awards first downs', () => {
    const r = mk(); r.kickoff(25);
    expect(r.downText()).toBe('1st & 10');
    r.applyOutcome(play(r, 29));
    expect(r.down).toBe(2); expect(r.toGo).toBe(6);
    const u = r.applyOutcome(play(r, 36));
    expect(u.events).toContain('firstDown');
    expect(r.down).toBe(1); expect(r.ballOn).toBe(36);
  });

  it('incomplete pass keeps the spot and stops the clock', () => {
    const r = mk(); r.kickoff(25);
    r.applyOutcome({ kind: 'incomplete', possessor: 0, spot: 25, ballZ: 0, clockStops: true });
    expect(r.ballOn).toBe(25); expect(r.down).toBe(2); expect(r.clockRunning).toBe(false);
  });

  it('turnover on downs flips the field', () => {
    const r = mk(); r.kickoff(40);
    for (let i = 0; i < 3; i++) r.applyOutcome(play(r, 41));
    const u = r.applyOutcome(play(r, 42));
    expect(u.events).toContain('turnoverOnDowns');
    expect(r.possession).toBe(1); expect(r.ballOn).toBe(58);
  });

  it('touchdown scores 6 and goes to the conversion', () => {
    const r = mk(); r.kickoff(25);
    const u = r.applyOutcome({ kind: 'td', possessor: 0, spot: 100, ballZ: 0, clockStops: true });
    expect(r.score).toEqual([6, 0]); expect(u.next).toBe('pat');
    r.applyConversion(0, 1);
    expect(r.score).toEqual([7, 0]);
    r.applyConversion(0, 2);
    expect(r.score).toEqual([9, 0]);
    expect(r.kickReceiver).toBe(1);
  });

  it('safety gives 2 to the defense and they receive', () => {
    const r = mk(); r.kickoff(3);
    const u = r.applyOutcome({ kind: 'safety', possessor: 0, spot: 0, ballZ: 0, clockStops: true });
    expect(r.score).toEqual([0, 2]); expect(u.next).toBe('kickoff'); expect(r.kickReceiver).toBe(1);
  });

  it('interception sets the new offense at the return spot', () => {
    const r = mk(); r.kickoff(30);
    const u = r.applyOutcome({ kind: 'down', possessor: 1, spot: 55, ballZ: 0, clockStops: true });
    expect(u.events).toContain('turnover'); expect(r.possession).toBe(1); expect(r.ballOn).toBe(55); expect(r.down).toBe(1);
  });

  it('field goals: made = 3, miss = ball at spot of kick (min 20)', () => {
    const r = mk(); r.kickoff(70);
    expect(r.fieldGoalDistance).toBe(47);
    r.applyFieldGoal(true);
    expect(r.score).toEqual([3, 0]);
    const r2 = mk(); r2.kickoff(70); r2.applyFieldGoal(false);
    expect(r2.possession).toBe(1); expect(r2.ballOn).toBe(37);
    const r3 = mk(); r3.kickoff(90); r3.applyFieldGoal(false);
    expect(r3.ballOn).toBe(20);
  });

  it('punts and touchbacks', () => {
    const r = mk(); r.kickoff(30);
    r.applyPunt(45);
    expect(r.possession).toBe(1); expect(r.ballOn).toBe(25);
    const r2 = mk(); r2.kickoff(70); r2.applyPunt(45);
    expect(r2.ballOn).toBe(20);
  });

  it('penalties respect half the distance to the goal', () => {
    const r = mk(); r.kickoff(6);
    expect(r.applyPenalty(-10)).toBe(-3);
    const r2 = mk(); r2.kickoff(96);
    expect(r2.applyPenalty(15, true)).toBe(2);
    expect(r2.down).toBe(1);
  });

  it('teams switch ends each quarter; halftime gives the ball to the other team', () => {
    const r = mk();
    expect(r.dir(0)).toBe(1); expect(r.dir(1)).toBe(-1);
    r.clock = 0; expect(r.advanceQuarter()).toBe('quarter'); expect(r.dir(0)).toBe(-1);
    r.clock = 0; expect(r.advanceQuarter()).toBe('half'); expect(r.kickReceiver).toBe(1); expect(r.timeouts).toEqual([3, 3]);
  });

  it('overtime is sudden death', () => {
    const r = mk(); r.quarter = 4; r.clock = 0;
    expect(r.advanceQuarter()).toBe('overtime');
    r.kickoff(25);
    r.applyFieldGoal(true);
    expect(r.gameOver).toBe(true);
    const r2 = mk(); r2.quarter = 4; r2.score = [7, 3]; r2.clock = 0;
    expect(r2.advanceQuarter()).toBe('final'); expect(r2.winner()).toBe(0);
  });
});
