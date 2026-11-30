// Season mode: schedule, simulated games, standings, stat leaders and playoffs (7 seeds per conference).
// Pure logic (no DOM); persisted through the storage helpers at the bottom.
import { Rng, clamp } from '../core/math';
import { TEAMS, starters, teamById, teamRatings, type Conference, type Division, type Team } from '../data/teams';

export type Round = 'WC' | 'DIV' | 'CONF' | 'FINAL';
export const ROUND_NAMES: Record<Round, string> = { WC: 'Wild Card', DIV: 'Ronda divisional', CONF: 'Final de conferencia', FINAL: 'SUPER BOWL' };

export interface SeasonGame {
  id: string;
  week: number;          // regular season week (0-based) or 100+ for playoff rounds
  home: string;
  away: string;
  homeScore?: number;
  awayScore?: number;
  played: boolean;
  round?: Round;
  conf?: Conference;
  ot?: boolean;
}

export interface SeasonLine {
  team: string; gp: number;
  passComp: number; passAtt: number; passYds: number; passTD: number; passInt: number;
  rushAtt: number; rushYds: number; rushTD: number;
  rec: number; recYds: number; recTD: number;
  tackles: number; sacks: number; defInt: number;
}

export interface TeamSeasonStats { pf: number; pa: number; yds: number; ydsAllowed: number; turnovers: number; takeaways: number }

export interface SeasonState {
  version: 1;
  userTeam: string;
  difficulty: number;
  quarterMinutes: number;
  weeks: number;
  week: number;
  phase: 'regular' | 'playoffs' | 'done';
  games: SeasonGame[];
  stats: Record<string, SeasonLine>;
  teamStats: Record<string, TeamSeasonStats>;
  champion?: string;
  seeds?: Record<Conference, string[]>;
  seed: number;
  createdAt: string;
}

export interface Standing {
  team: Team; w: number; l: number; t: number; pf: number; pa: number; pct: number;
  divW: number; divL: number; streak: string; conf: Conference; div: Division;
}

const ROUND_WEEK: Record<Round, number> = { WC: 100, DIV: 101, CONF: 102, FINAL: 103 };

// ------------------------------------------------------------------ creation
/** Round-robin schedule (circle method). Each week all 32 teams play once; no repeats. */
export function makeSchedule(weeks: number, rng: Rng): SeasonGame[] {
  const ids = TEAMS.map((t) => t.id);
  // shuffle so opponents differ from one season to the next
  for (let i = ids.length - 1; i > 0; i--) { const j = rng.int(0, i); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const n = ids.length;
  const rounds: [string, string][][] = [];
  const arr = [...ids];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    arr.splice(1, 0, arr.pop()!); // rotate all but the first
  }
  // prefer rounds with more division games early on (rivalry flavour) but keep it simple: random order
  for (let i = rounds.length - 1; i > 0; i--) { const j = rng.int(0, i); [rounds[i], rounds[j]] = [rounds[j], rounds[i]]; }
  const games: SeasonGame[] = [];
  rounds.slice(0, weeks).forEach((pairs, w) => pairs.forEach(([home, away], k) => games.push({ id: `w${w}-${k}`, week: w, home, away, played: false })));
  return games;
}

const emptyLine = (team: string): SeasonLine => ({ team, gp: 0, passComp: 0, passAtt: 0, passYds: 0, passTD: 0, passInt: 0, rushAtt: 0, rushYds: 0, rushTD: 0, rec: 0, recYds: 0, recTD: 0, tackles: 0, sacks: 0, defInt: 0 });

export function createSeason(userTeam: string, weeks: number, difficulty: number, quarterMinutes: number, seed = Date.now() & 0xffffff): SeasonState {
  const rng = new Rng(seed);
  const teamStats: Record<string, TeamSeasonStats> = {};
  for (const t of TEAMS) teamStats[t.id] = { pf: 0, pa: 0, yds: 0, ydsAllowed: 0, turnovers: 0, takeaways: 0 };
  return {
    version: 1, userTeam, difficulty, quarterMinutes, weeks, week: 0, phase: 'regular',
    games: makeSchedule(weeks, rng), stats: {}, teamStats, seed, createdAt: new Date().toISOString(),
  };
}

// ------------------------------------------------------------------ queries
export const gamesOfWeek = (s: SeasonState, week: number) => s.games.filter((g) => g.week === week);
export const isUserGame = (s: SeasonState, g: SeasonGame) => g.home === s.userTeam || g.away === s.userTeam;

/** The user's pending game for the current week / playoff round, if any. */
export function userGame(s: SeasonState): SeasonGame | null {
  if (s.phase === 'done') return null;
  const wk = currentWeekKey(s);
  return s.games.find((g) => g.week === wk && !g.played && isUserGame(s, g)) ?? null;
}

export function currentWeekKey(s: SeasonState) {
  if (s.phase === 'regular') return s.week;
  const pending = s.games.filter((g) => g.round && !g.played).map((g) => g.week);
  return pending.length ? Math.min(...pending) : Math.max(...s.games.map((g) => g.week));
}

export function currentRound(s: SeasonState): Round | null {
  if (s.phase !== 'playoffs') return null;
  const wk = currentWeekKey(s);
  return (Object.keys(ROUND_WEEK) as Round[]).find((r) => ROUND_WEEK[r] === wk) ?? null;
}

export function standings(s: SeasonState): Standing[] {
  const map = new Map<string, Standing>();
  for (const t of TEAMS) map.set(t.id, { team: t, w: 0, l: 0, t: 0, pf: 0, pa: 0, pct: 0, divW: 0, divL: 0, streak: '-', conf: t.conference, div: t.division });
  const results = new Map<string, string[]>();
  for (const g of s.games) {
    if (!g.played || g.round) continue;
    const h = map.get(g.home)!, a = map.get(g.away)!;
    h.pf += g.homeScore!; h.pa += g.awayScore!; a.pf += g.awayScore!; a.pa += g.homeScore!;
    const sameDiv = h.conf === a.conf && h.div === a.div;
    const push = (id: string, r: string) => { const l = results.get(id) ?? []; l.push(r); results.set(id, l); };
    if (g.homeScore! > g.awayScore!) { h.w++; a.l++; if (sameDiv) { h.divW++; a.divL++; } push(g.home, 'V'); push(g.away, 'D'); }
    else if (g.homeScore! < g.awayScore!) { a.w++; h.l++; if (sameDiv) { a.divW++; h.divL++; } push(g.away, 'V'); push(g.home, 'D'); }
    else { h.t++; a.t++; push(g.home, 'E'); push(g.away, 'E'); }
  }
  for (const st of map.values()) {
    const gp = st.w + st.l + st.t;
    st.pct = gp ? (st.w + st.t * 0.5) / gp : 0;
    const r = results.get(st.team.id) ?? [];
    if (r.length) { const last = r[r.length - 1]; let n = 0; for (let i = r.length - 1; i >= 0 && r[i] === last; i--) n++; st.streak = `${last}${n}`; }
  }
  return [...map.values()].sort(compareStanding);
}

export function compareStanding(a: Standing, b: Standing) {
  return b.pct - a.pct || (b.pf - b.pa) - (a.pf - a.pa) || b.pf - a.pf || a.team.id.localeCompare(b.team.id);
}

export function record(s: SeasonState, teamId: string) {
  const st = standings(s).find((x) => x.team.id === teamId)!;
  return `${st.w}-${st.l}${st.t ? `-${st.t}` : ''}`;
}

/** 7 seeds per conference: 4 division winners (1-4) then 3 wild cards (5-7). */
export function computeSeeds(s: SeasonState): Record<Conference, string[]> {
  const all = standings(s);
  const out = {} as Record<Conference, string[]>;
  for (const c of ['AC', 'NC'] as Conference[]) {
    const conf = all.filter((x) => x.conf === c);
    const winners = (['Este', 'Norte', 'Sur', 'Oeste'] as Division[]).map((d) => conf.filter((x) => x.div === d).sort(compareStanding)[0]).sort(compareStanding);
    const wild = conf.filter((x) => !winners.includes(x)).sort(compareStanding).slice(0, 3);
    out[c] = [...winners, ...wild].map((x) => x.team.id);
  }
  return out;
}

// ------------------------------------------------------------------ simulation
export interface SimLine { id: string; team: string; line: Partial<SeasonLine> }
export interface GameOutcome { homeScore: number; awayScore: number; ot: boolean; lines: SimLine[]; homeYds: number; awayYds: number; homeTO: number; awayTO: number }

/** Fast statistical game simulation for CPU games (drive-based), with box-score style player lines. */
export function simulateGame(homeId: string, awayId: string, rng: Rng, playoff: boolean): GameOutcome {
  const home = teamById(homeId), away = teamById(awayId);
  const lines: SimLine[] = [];
  const side = (off: Team, def: Team, homeAdv: number) => {
    const ro = teamRatings(off), rd = teamRatings(def);
    const diff = (ro.off - rd.def) / 10 + homeAdv;
    const drives = rng.int(9, 12);
    let pts = 0, yds = 0, to = 0, passYds = 0, rushYds = 0, passTD = 0, rushTD = 0, ints = 0, comp = 0, att = 0, rushAtt = 0, sacks = 0;
    for (let i = 0; i < drives; i++) {
      const r = rng.next();
      const pTD = clamp(0.25 + diff * 0.07, 0.08, 0.5), pFG = 0.15, pTO = clamp(0.12 - diff * 0.02, 0.05, 0.2);
      let dy: number;
      if (r < pTD) { pts += rng.chance(0.95) ? 7 : 6; dy = rng.int(50, 80); if (rng.next() < off.style.passBias) passTD++; else rushTD++; }
      else if (r < pTD + pFG) { pts += 3; dy = rng.int(30, 55); }
      else if (r < pTD + pFG + pTO) { to++; dy = rng.int(0, 30); if (rng.chance(0.6)) ints++; }
      else dy = rng.int(0, 28);
      yds += dy;
      const p = Math.round(dy * clamp(off.style.passBias + rng.range(-0.15, 0.15), 0.2, 0.85));
      passYds += p; rushYds += dy - p;
      const a = Math.max(1, Math.round(p / 11 + rng.range(0.5, 2)));
      att += a; comp += Math.round(a * clamp(0.62 + diff * 0.03, 0.45, 0.78));
      rushAtt += Math.max(1, Math.round((dy - p) / 4.4));
      if (rng.chance(0.18)) sacks++;
    }
    const st = starters(off), ds = starters(def);
    const qb = st.off[0], wr1 = st.off[6], wr2 = st.off[7], wr3 = st.off[8], te = st.off[9], rb = st.off[10];
    const split = [0.3, 0.24, 0.16, 0.16, 0.14]; // X, Z, slot, TE, RB
    const recTDs = [0, 0, 0, 0, 0];
    for (let i = 0; i < passTD; i++) { let r = rng.next(), k = 0; while (k < 4 && r > split[k]) { r -= split[k]; k++; } recTDs[k]++; }
    const qbRush = Math.round(rushYds * 0.12);
    lines.push({ id: qb.id, team: off.id, line: { passComp: comp, passAtt: att, passYds, passTD, passInt: ints, rushAtt: rng.int(1, 4), rushYds: qbRush } });
    lines.push({ id: rb.id, team: off.id, line: { rushAtt: Math.round(rushAtt * 0.85), rushYds: rushYds - qbRush, rushTD, rec: Math.round(comp * split[4]), recYds: Math.round(passYds * split[4]), recTD: recTDs[4] } });
    [wr1, wr2, wr3, te].forEach((p, i) => lines.push({ id: p.id, team: off.id, line: { rec: Math.round(comp * split[i]), recYds: Math.round(passYds * split[i]), recTD: recTDs[i] } }));
    // the opposing defense
    const tackles = rushAtt + comp;
    const w = [0.06, 0.07, 0.07, 0.06, 0.13, 0.16, 0.12, 0.07, 0.07, 0.09, 0.1];
    ds.def.forEach((p, i) => lines.push({ id: p.id, team: def.id, line: { tackles: Math.round(tackles * w[i] * rng.range(0.7, 1.3)), sacks: i < 4 && rng.chance(0.3) ? Math.min(sacks, 1) : 0, defInt: 0 } }));
    for (let i = 0; i < ints; i++) {
      const p = ds.def[rng.pick([4, 5, 6, 7, 8, 9, 9, 10])];
      lines.push({ id: p.id, team: def.id, line: { defInt: 1 } });
    }
    return { pts, yds, to };
  };
  const h = side(home, away, 0.15);
  const a = side(away, home, 0);
  let hs = h.pts, as = a.pts, ot = false;
  if (hs === as) {
    ot = true;
    const r = rng.next();
    if (playoff || r < 0.85) { if (rng.chance(0.5 + (teamRatings(home).ovr - teamRatings(away).ovr) * 0.02)) hs += 3; else as += 3; }
  }
  return { homeScore: hs, awayScore: as, ot, lines, homeYds: h.yds, awayYds: a.yds, homeTO: h.to, awayTO: a.to };
}

function addLines(s: SeasonState, lines: SimLine[], played: Set<string>) {
  for (const { id, team, line } of lines) {
    const cur = s.stats[id] ?? (s.stats[id] = emptyLine(team));
    for (const [k, v] of Object.entries(line)) (cur as unknown as Record<string, number>)[k] += v as number;
    if (!played.has(id)) { cur.gp++; played.add(id); }
  }
}

export function applyResult(s: SeasonState, g: SeasonGame, o: GameOutcome) {
  g.homeScore = o.homeScore; g.awayScore = o.awayScore; g.played = true; g.ot = o.ot;
  const th = s.teamStats[g.home], ta = s.teamStats[g.away];
  th.pf += o.homeScore; th.pa += o.awayScore; ta.pf += o.awayScore; ta.pa += o.homeScore;
  th.yds += o.homeYds; th.ydsAllowed += o.awayYds; ta.yds += o.awayYds; ta.ydsAllowed += o.homeYds;
  th.turnovers += o.homeTO; th.takeaways += o.awayTO; ta.turnovers += o.awayTO; ta.takeaways += o.homeTO;
  addLines(s, o.lines, new Set());
}

/** Simulates every unplayed CPU game of the current week (or playoff round). */
export function simulateRest(s: SeasonState, includeUser = false) {
  const rng = new Rng(s.seed + s.games.filter((g) => g.played).length * 7919);
  const wk = currentWeekKey(s);
  for (const g of s.games) {
    if (g.week !== wk || g.played) continue;
    if (!includeUser && isUserGame(s, g)) continue;
    applyResult(s, g, simulateGame(g.home, g.away, rng, !!g.round));
  }
}

/** Moves the season forward when every game of the current week/round is final. Returns true if it advanced. */
export function advance(s: SeasonState): boolean {
  const wk = currentWeekKey(s);
  if (s.games.some((g) => g.week === wk && !g.played)) return false;
  if (s.phase === 'regular') {
    s.week++;
    if (s.week >= s.weeks) startPlayoffs(s);
    return true;
  }
  if (s.phase === 'playoffs') {
    const round = (Object.keys(ROUND_WEEK) as Round[]).find((r) => ROUND_WEEK[r] === wk)!;
    nextRound(s, round);
    return true;
  }
  return false;
}

const winnerOf = (g: SeasonGame) => (g.homeScore! >= g.awayScore! ? g.home : g.away);

function startPlayoffs(s: SeasonState) {
  s.phase = 'playoffs';
  s.seeds = computeSeeds(s);
  for (const c of ['AC', 'NC'] as Conference[]) {
    const sd = s.seeds[c];
    [[1, 6], [2, 5], [3, 4]].forEach(([a, b], i) => s.games.push({ id: `wc-${c}-${i}`, week: ROUND_WEEK.WC, home: sd[a], away: sd[b], played: false, round: 'WC', conf: c }));
  }
}

function nextRound(s: SeasonState, done: Round) {
  const seeds = s.seeds!;
  const seedOf = (c: Conference, id: string) => seeds[c].indexOf(id);
  const pair = (c: Conference, ids: string[], round: Round) => {
    const sorted = [...ids].sort((a, b) => seedOf(c, a) - seedOf(c, b));
    const games: [string, string][] = [];
    while (sorted.length) games.push([sorted.shift()!, sorted.pop()!]); // best seed hosts the worst
    games.forEach(([h, a], i) => s.games.push({ id: `${round.toLowerCase()}-${c}-${i}`, week: ROUND_WEEK[round], home: h, away: a, played: false, round, conf: c }));
  };
  const won = (r: Round, c?: Conference) => s.games.filter((g) => g.round === r && (!c || g.conf === c)).map(winnerOf);
  if (done === 'WC') for (const c of ['AC', 'NC'] as Conference[]) pair(c, [seeds[c][0], ...won('WC', c)], 'DIV');
  else if (done === 'DIV') for (const c of ['AC', 'NC'] as Conference[]) pair(c, won('DIV', c), 'CONF');
  else if (done === 'CONF') {
    const [ac, nc] = [won('CONF', 'AC')[0], won('CONF', 'NC')[0]];
    // neutral site: the better regular-season record is listed as "home"
    const st = standings(s);
    const better = compareStanding(st.find((x) => x.team.id === ac)!, st.find((x) => x.team.id === nc)!) <= 0;
    s.games.push({ id: 'final', week: ROUND_WEEK.FINAL, home: better ? ac : nc, away: better ? nc : ac, played: false, round: 'FINAL' });
  } else {
    s.champion = winnerOf(s.games.find((g) => g.round === 'FINAL')!);
    s.phase = 'done';
  }
}

/** Is the user's team still alive (regular season, or still in the bracket)? */
export function userAlive(s: SeasonState) {
  if (s.phase === 'regular') return true;
  if (s.phase === 'done') return s.champion === s.userTeam;
  const inBracket = Object.values(s.seeds ?? {}).some((l) => l.includes(s.userTeam));
  if (!inBracket) return false;
  return !s.games.some((g) => g.round && g.played && isUserGame(s, g) && winnerOf(g) !== s.userTeam);
}

export type LeaderKey = 'passYds' | 'passTD' | 'rushYds' | 'rushTD' | 'recYds' | 'rec' | 'tackles' | 'sacks' | 'defInt';
export function leaders(s: SeasonState, key: LeaderKey, n = 8) {
  return Object.entries(s.stats).filter(([, l]) => l[key] > 0).sort((a, b) => b[1][key] - a[1][key]).slice(0, n).map(([id, l]) => ({ id, line: l, value: l[key] }));
}

// ------------------------------------------------------------------ persistence
const KEY = 'nfl-legacy:season:v1';
export function loadSeason(): SeasonState | null {
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; const s = JSON.parse(raw) as SeasonState; return s.version === 1 && TEAMS.some((t) => t.id === s.userTeam) ? s : null; } catch { return null; }
}
export function saveSeason(s: SeasonState | null) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}

// ------------------------------------------------------------------ user games
export interface PlayedGame {
  homeScore: number; awayScore: number; ot: boolean;
  players: [string, Partial<Record<keyof SeasonLine, number>>][];
  homeYds: number; awayYds: number; homeTO: number; awayTO: number;
}

const LINE_KEYS: (keyof SeasonLine)[] = ['passComp', 'passAtt', 'passYds', 'passTD', 'passInt', 'rushAtt', 'rushYds', 'rushTD', 'rec', 'recYds', 'recTD', 'tackles', 'sacks', 'defInt'];

/** Records a game the user actually played (box score from the match engine). */
export function recordUserGame(s: SeasonState, gameId: string, r: PlayedGame) {
  const g = s.games.find((x) => x.id === gameId);
  if (!g || g.played) return;
  let hs = r.homeScore, as = r.awayScore;
  if (g.round && hs === as) hs += 1; // safety net: playoff games must have a winner
  const lines: SimLine[] = r.players.map(([id, l]) => {
    const line: Partial<SeasonLine> = {};
    for (const k of LINE_KEYS) { const v = l[k]; if (typeof v === 'number' && v !== 0) (line as Record<string, number>)[k] = v; }
    return { id, team: id.split('-')[0], line };
  }).filter((x) => Object.keys(x.line).length);
  applyResult(s, g, { homeScore: hs, awayScore: as, ot: r.ot, lines, homeYds: r.homeYds, awayYds: r.awayYds, homeTO: r.homeTO, awayTO: r.awayTO });
}
