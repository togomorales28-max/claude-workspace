// Pure football rules: score, downs, field position, clock, quarters. No rendering, no DOM.

export type TeamIdx = 0 | 1;
export const other = (t: TeamIdx): TeamIdx => (t === 0 ? 1 : 0);

export interface PlayOutcome {
  kind: 'down' | 'oob' | 'incomplete' | 'td' | 'safety' | 'touchback';
  /** Team holding the ball when the play ended. */
  possessor: TeamIdx;
  /** Dead-ball spot, in yards from the possessor's own goal line (0..100). */
  spot: number;
  ballZ: number;
  clockStops: boolean;
}

export type RuleEvent =
  | 'firstDown' | 'touchdown' | 'safety' | 'turnover' | 'turnoverOnDowns' | 'touchback' | 'fieldGoal' | 'missedFieldGoal'
  | 'extraPoint' | 'missedExtraPoint' | 'twoPoint' | 'failedTwoPoint' | 'punt';

export type NextAction = 'play' | 'pat' | 'kickoff' | 'gameOver';

export interface RuleUpdate { events: RuleEvent[]; next: NextAction; scorer?: TeamIdx }

export interface RulesConfig { quarterSeconds: number; overtime: boolean; openingReceiver: TeamIdx; noTies?: boolean }

export const ordinal = (n: number) => ['1st', '2nd', '3rd', '4th'][n - 1] ?? `${n}th`;

export class GameRules {
  score: [number, number] = [0, 0];
  quarter = 1;
  clock: number;
  clockRunning = false;
  possession: TeamIdx;
  ballOn = 25;
  ballZ = 0;
  down = 1;
  toGo = 10;
  timeouts: [number, number] = [3, 3];
  gameOver = false;
  kickReceiver: TeamIdx;
  readonly cfg: RulesConfig;

  constructor(cfg: RulesConfig) {
    this.cfg = cfg;
    this.clock = cfg.quarterSeconds;
    this.possession = cfg.openingReceiver;
    this.kickReceiver = cfg.openingReceiver;
  }

  /** Attack direction (+1 = towards +x) for a team. Teams switch ends every quarter. */
  dir(team: TeamIdx): 1 | -1 {
    const homeDir = this.quarter % 2 === 1 ? 1 : -1;
    return (team === 0 ? homeDir : -homeDir) as 1 | -1;
  }

  /** World x of a yard line measured from `team`'s own goal. */
  worldX(team: TeamIdx, yardLine: number) { return (yardLine - 50) * this.dir(team); }
  get losX() { return this.worldX(this.possession, this.ballOn); }
  get lineToGain() { return Math.min(100, this.ballOn + this.toGo); }
  get goalToGo() { return this.ballOn + this.toGo >= 100; }

  downText() {
    return `${ordinal(this.down)} & ${this.goalToGo ? 'Goal' : Math.max(1, Math.round(this.toGo))}`;
  }

  /** "OWN 25", "OPP 30", "50" */
  spotText(team: TeamIdx = this.possession, yl = this.ballOn) {
    const y = Math.round(yl);
    if (y === 50) return '50';
    return y < 50 ? `${team === this.possession ? 'PROPIA' : 'RIVAL'} ${y}` : `${team === this.possession ? 'RIVAL' : 'PROPIA'} ${100 - y}`;
  }

  tick(dt: number) {
    if (!this.clockRunning || this.gameOver) return;
    this.clock = Math.max(0, this.clock - dt);
  }

  get quarterOver() { return this.clock <= 0; }

  private setFirstDown(team: TeamIdx, ballOn: number) {
    this.possession = team;
    this.ballOn = Math.max(1, Math.min(99, ballOn));
    this.down = 1;
    this.toGo = Math.min(10, 100 - this.ballOn);
  }

  private addScore(team: TeamIdx, pts: number) {
    this.score[team] += pts;
    if (this.quarter >= 5) this.gameOver = true; // sudden-death overtime
  }

  applyOutcome(o: PlayOutcome): RuleUpdate {
    const events: RuleEvent[] = [];
    const offense = this.possession;
    const turnover = o.possessor !== offense;
    this.ballZ = Math.max(-3.08, Math.min(3.08, o.ballZ));
    this.clockRunning = !o.clockStops;

    if (o.kind === 'td') {
      if (turnover) events.push('turnover');
      events.push('touchdown');
      this.possession = o.possessor;
      this.addScore(o.possessor, 6);
      this.clockRunning = false;
      return { events, next: this.gameOver ? 'gameOver' : 'pat', scorer: o.possessor };
    }
    if (o.kind === 'safety') {
      events.push('safety');
      const scorer = other(o.possessor);
      this.addScore(scorer, 2);
      this.clockRunning = false;
      this.kickReceiver = scorer;
      return { events, next: this.gameOver ? 'gameOver' : 'kickoff', scorer };
    }
    if (o.kind === 'touchback') {
      if (turnover) events.push('turnover');
      events.push('touchback');
      this.setFirstDown(o.possessor, 20);
      this.ballZ = 0;
      this.clockRunning = false;
      return { events, next: 'play' };
    }
    if (turnover) {
      events.push('turnover');
      this.setFirstDown(o.possessor, o.spot);
      this.clockRunning = false;
      return { events, next: 'play' };
    }

    const spot = o.kind === 'incomplete' ? this.ballOn : o.spot;
    if (spot >= this.lineToGain - 1e-6) {
      events.push('firstDown');
      this.setFirstDown(offense, spot);
      return { events, next: 'play' };
    }
    const gained = spot - this.ballOn;
    this.ballOn = Math.max(1, Math.min(99, spot));
    this.toGo = this.toGo - gained;
    this.down++;
    if (this.down > 4) {
      events.push('turnoverOnDowns');
      this.setFirstDown(other(offense), 100 - this.ballOn);
      this.clockRunning = false;
    }
    return { events, next: 'play' };
  }

  /** Penalty yardage against the offense (negative) or defense (positive). Replays the down unless auto first down. */
  applyPenalty(yards: number, autoFirst = false) {
    let y = yards;
    // Half-the-distance-to-the-goal rule
    if (y < 0 && -y > this.ballOn / 2) y = -Math.floor(this.ballOn / 2);
    if (y > 0 && y > (100 - this.ballOn) / 2) y = Math.floor((100 - this.ballOn) / 2);
    this.ballOn += y;
    this.toGo -= y;
    if (autoFirst || this.toGo <= 0) { this.down = 1; this.toGo = Math.min(10, 100 - this.ballOn); }
    this.clockRunning = false;
    return y;
  }

  applyConversion(team: TeamIdx, points: number): RuleUpdate {
    if (points > 0) this.addScore(team, points);
    this.kickReceiver = other(team);
    const events: RuleEvent[] = points === 1 ? ['extraPoint'] : points === 2 ? ['twoPoint'] : [];
    return { events, next: this.gameOver ? 'gameOver' : 'kickoff' };
  }

  applyFieldGoal(made: boolean): RuleUpdate {
    const team = this.possession;
    if (made) {
      this.addScore(team, 3);
      this.kickReceiver = other(team);
      this.clockRunning = false;
      return { events: ['fieldGoal'], next: this.gameOver ? 'gameOver' : 'kickoff', scorer: team };
    }
    const spotOfKick = this.ballOn - 7;
    this.setFirstDown(other(team), Math.max(20, 100 - spotOfKick));
    this.clockRunning = false;
    return { events: ['missedFieldGoal', 'turnover'], next: 'play' };
  }

  applyPunt(net: number): RuleUpdate {
    const landing = this.ballOn + net;
    const events: RuleEvent[] = ['punt'];
    if (landing >= 100) { events.push('touchback'); this.setFirstDown(other(this.possession), 20); }
    else this.setFirstDown(other(this.possession), 100 - landing);
    this.ballZ = 0;
    this.clockRunning = false;
    return { events, next: 'play' };
  }

  /** Gives the ball to a team: 1st & 10 at a yard line from its own goal (returns, punts). */
  giveBall(team: TeamIdx, yl: number) { this.setFirstDown(team, yl); this.ballZ = 0; this.clockRunning = false; }

  kickoff(returnTo = 25) {
    this.setFirstDown(this.kickReceiver, returnTo);
    this.ballZ = 0;
    this.clockRunning = false;
  }

  /** Field goal distance from the current line of scrimmage. */
  get fieldGoalDistance() { return 100 - this.ballOn + 17; }

  callTimeout(team: TeamIdx) {
    if (this.timeouts[team] <= 0 || !this.clockRunning) return false;
    this.timeouts[team]--;
    this.clockRunning = false;
    return true;
  }

  /** Called when the clock has run out (after any pending play/PAT is resolved). */
  advanceQuarter(): 'quarter' | 'half' | 'overtime' | 'final' {
    this.clockRunning = false;
    if (this.quarter === 2) {
      this.quarter = 3;
      this.clock = this.cfg.quarterSeconds;
      this.timeouts = [3, 3];
      this.kickReceiver = other(this.cfg.openingReceiver);
      return 'half';
    }
    if (this.quarter === 4 || this.quarter >= 5) {
      if ((this.quarter === 4 && this.cfg.overtime || this.quarter >= 5 && this.cfg.noTies) && this.score[0] === this.score[1]) {
        this.quarter++;
        this.clock = this.cfg.quarterSeconds;
        this.timeouts = [2, 2];
        return 'overtime';
      }
      this.gameOver = true;
      return 'final';
    }
    this.quarter++;
    this.clock = this.cfg.quarterSeconds;
    return 'quarter';
  }

  winner(): TeamIdx | null {
    if (this.score[0] === this.score[1]) return null;
    return this.score[0] > this.score[1] ? 0 : 1;
  }
}
