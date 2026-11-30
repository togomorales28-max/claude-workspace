// Individual and team statistics for a game.
import type { Player } from '../data/teams';
import type { PlayReport } from '../sim/PlayEngine';
import type { TeamIdx } from '../sim/Rules';

export interface PlayerLine {
  passAtt: number; passComp: number; passYds: number; passTD: number; passInt: number;
  rushAtt: number; rushYds: number; rushTD: number;
  rec: number; recYds: number; recTD: number;
  tackles: number; sacks: number; defInt: number; fumblesLost: number;
}

export interface TeamLine {
  totalYds: number; passYds: number; rushYds: number; firstDowns: number; turnovers: number; sacks: number;
  penalties: number; penaltyYds: number; plays: number; possession: number; thirdAtt: number; thirdConv: number;
}

const emptyPlayer = (): PlayerLine => ({ passAtt: 0, passComp: 0, passYds: 0, passTD: 0, passInt: 0, rushAtt: 0, rushYds: 0, rushTD: 0, rec: 0, recYds: 0, recTD: 0, tackles: 0, sacks: 0, defInt: 0, fumblesLost: 0 });
const emptyTeam = (): TeamLine => ({ totalYds: 0, passYds: 0, rushYds: 0, firstDowns: 0, turnovers: 0, sacks: 0, penalties: 0, penaltyYds: 0, plays: 0, possession: 0, thirdAtt: 0, thirdConv: 0 });

export class GameStats {
  players = new Map<string, PlayerLine>();
  teams: [TeamLine, TeamLine] = [emptyTeam(), emptyTeam()];
  private roster = new Map<string, { p: Player; team: TeamIdx }>();

  register(p: Player, team: TeamIdx) { this.roster.set(p.id, { p, team }); }
  line(id: string) { let l = this.players.get(id); if (!l) { l = emptyPlayer(); this.players.set(id, l); } return l; }

  record(r: PlayReport, offense: TeamIdx, td: boolean) {
    const t = this.teams[offense];
    const def = this.teams[offense === 0 ? 1 : 0];
    t.plays++;
    const g = Math.round(r.gain);
    if (r.sack) {
      t.passYds += g; t.totalYds += g; def.sacks++;
      if (r.passerId) this.line(r.passerId).rushYds += 0;
    } else if (r.attempted && r.passerId) {
      const qb = this.line(r.passerId);
      qb.passAtt++;
      if (r.completed && r.receiverId) {
        qb.passComp++; qb.passYds += g;
        const rc = this.line(r.receiverId); rc.rec++; rc.recYds += g;
        t.passYds += g; t.totalYds += g;
        if (td && !r.interception && !r.fumbleLost) { qb.passTD++; rc.recTD++; }
      }
      if (r.interception) { qb.passInt++; if (r.intercepterId) this.line(r.intercepterId).defInt++; t.turnovers++; }
    } else if (r.rusherId) {
      const rb = this.line(r.rusherId);
      rb.rushAtt++; rb.rushYds += g;
      t.rushYds += g; t.totalYds += g;
      if (td && !r.fumbleLost) rb.rushTD++;
    }
    if (r.fumbleLost) { t.turnovers++; }
    for (const id of r.tacklerIds) { const l = this.line(id); l.tackles++; if (r.sack) l.sacks++; }
  }

  /** Top performers for the summary screen. */
  leaders(team: TeamIdx) {
    const mine = [...this.players.entries()].filter(([id]) => this.roster.get(id)?.team === team).map(([id, l]) => ({ p: this.roster.get(id)!.p, l }));
    const pick = (f: (l: PlayerLine) => number) => mine.filter((m) => f(m.l) !== 0).sort((a, b) => f(b.l) - f(a.l))[0];
    return {
      passer: pick((l) => l.passAtt ? l.passYds + 1 : 0),
      rusher: pick((l) => l.rushAtt ? l.rushYds + 0.01 : 0),
      receiver: pick((l) => l.rec ? l.recYds + 0.01 : 0),
      defender: pick((l) => l.tackles + l.sacks * 2 + l.defInt * 3),
    };
  }
}
