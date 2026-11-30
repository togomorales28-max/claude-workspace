// Career (franchise) mode: multi-season with ages, contracts, a salary cap, free agency,
// training points, player progression, retirements and a rookie draft. Pure logic + storage.
import { Rng, clamp } from '../core/math';
import { OVR_WEIGHTS, TEAMS, computeOvr, createPlayer, teamById, type Attributes, type Player, type Position } from '../data/teams';
import { createSeason, isUserGame, type SeasonState } from './Season';

export interface CareerYear { year: number; record: string; result: string }

export interface CareerState {
  version: 1;
  teamId: string;
  year: number;
  difficulty: number;
  quarterMinutes: number;
  weeks: number;
  cap: number;              // salary cap, millions
  points: number;           // training points
  roster: Player[];
  freeAgents: Player[];
  ages: Record<string, number>;
  salaries: Record<string, number>;
  season: SeasonState;
  history: CareerYear[];
  rewarded: string[];       // season game ids already turned into points
  titles: number;
  counter: number;          // id generator
  log: string[];            // offseason news
}

/** Minimum players per position so a full 11-on-11 lineup (plus kicker) always exists. */
export const MIN_AT: Record<Position, number> = { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5, DL: 4, LB: 3, CB: 2, FS: 1, SS: 1, K: 1 };
export const MAX_ROSTER = 46;
export const TRAIN_COST = 2;

const POS_PAY: Record<Position, number> = { QB: 3, RB: 0.6, WR: 1.2, TE: 0.8, OL: 0.9, DL: 1.1, LB: 0.8, CB: 1, FS: 0.8, SS: 0.8, K: 0.35 };
export function salaryFor(ovr: number, age: number, pos: Position = 'WR') {
  let s = 0.8 + (Math.max(0, ovr - 60) ** 2 / 110) * POS_PAY[pos];
  if (age >= 31) s *= 0.8;
  if (age <= 23) s *= 0.7; // rookie-scale contracts
  return Math.round(s * 10) / 10;
}

const AGE_RANGE: Record<Position, [number, number]> = { QB: [23, 36], RB: [22, 29], WR: [22, 32], TE: [23, 33], OL: [23, 34], DL: [22, 32], LB: [22, 31], CB: [22, 31], FS: [22, 32], SS: [22, 32], K: [23, 38] };

export const payroll = (c: CareerState) => Math.round(c.roster.reduce((s, p) => s + (c.salaries[p.id] ?? 0), 0) * 10) / 10;
export const capSpace = (c: CareerState) => Math.round((c.cap - payroll(c)) * 10) / 10;

function freeAgentPool(c: CareerState, rng: Rng, n = 26) {
  const positions: Position[] = ['QB', 'RB', 'WR', 'WR', 'WR', 'TE', 'OL', 'OL', 'OL', 'DL', 'DL', 'DL', 'LB', 'LB', 'CB', 'CB', 'FS', 'SS', 'K'];
  const out: Player[] = [];
  for (let i = 0; i < n; i++) {
    const pos = positions[i % positions.length];
    const level = rng.range(64, 81);
    const p = createPlayer(`fa-${c.year}-${c.counter++}`, pos, level, rng, rng.int(1, 99));
    const [a0, a1] = AGE_RANGE[pos];
    c.ages[p.id] = rng.int(a0 + 1, a1);
    c.salaries[p.id] = salaryFor(p.ovr, c.ages[p.id], p.pos);
    out.push(p);
  }
  return out.sort((a, b) => b.ovr - a.ovr);
}

export function createCareer(teamId: string, weeks: number, difficulty: number, quarterMinutes: number, seed = Date.now() & 0xffffff): CareerState {
  const rng = new Rng(seed);
  const team = teamById(teamId);
  const roster = team.roster.map((p) => ({ ...p, attrs: { ...p.attrs } }));
  const ages: Record<string, number> = {}, salaries: Record<string, number> = {};
  for (const p of roster) {
    const [a0, a1] = AGE_RANGE[p.pos];
    ages[p.id] = rng.int(a0, a1);
    salaries[p.id] = salaryFor(p.ovr, ages[p.id], p.pos);
  }
  const c: CareerState = {
    version: 1, teamId, year: new Date().getFullYear(), difficulty, quarterMinutes, weeks, cap: 0, points: 6, roster, freeAgents: [], ages, salaries,
    season: createSeason(teamId, weeks, difficulty, quarterMinutes, seed), history: [], rewarded: [], titles: 0, counter: 1, log: [],
  };
  c.cap = Math.max(255, Math.round(payroll(c) * 1.05 + 10));
  c.freeAgents = freeAgentPool(c, rng);
  return c;
}

/** Puts the career roster into the live league data (so matches, sims and starters use it). */
const originalRosters = new Map<string, Player[]>();
export function applyRoster(c: CareerState) {
  const team = TEAMS.find((t) => t.id === c.teamId);
  if (!team) return;
  if (!originalRosters.has(team.id)) originalRosters.set(team.id, team.roster);
  team.roster = c.roster;
}
/** Gives the team back its default roster (when leaving career mode). */
export function restoreRosters() {
  for (const [id, roster] of originalRosters) { const t = TEAMS.find((x) => x.id === id); if (t) t.roster = roster; }
  originalRosters.clear();
}

export function canRelease(c: CareerState, id: string) {
  const p = c.roster.find((x) => x.id === id);
  if (!p) return 'Jugador no encontrado';
  const left = c.roster.filter((x) => x.pos === p.pos).length - 1;
  if (left < MIN_AT[p.pos]) return `Necesitas al menos ${MIN_AT[p.pos]} ${p.pos} en la plantilla`;
  return null;
}

export function release(c: CareerState, id: string): string | null {
  const why = canRelease(c, id);
  if (why) return why;
  const i = c.roster.findIndex((x) => x.id === id);
  const [p] = c.roster.splice(i, 1);
  const fa = { ...p, id: `fa-${c.year}-${c.counter++}` };
  c.ages[fa.id] = c.ages[p.id]; c.salaries[fa.id] = c.salaries[p.id];
  delete c.ages[p.id]; delete c.salaries[p.id];
  c.freeAgents.unshift(fa);
  applyRoster(c);
  return null;
}

export function sign(c: CareerState, faId: string): string | null {
  const i = c.freeAgents.findIndex((x) => x.id === faId);
  if (i < 0) return 'Ya no está disponible';
  const fa = c.freeAgents[i];
  const cost = c.salaries[fa.id] ?? 1;
  if (cost > capSpace(c)) return `No hay espacio salarial (necesitas $${cost}M, tienes $${capSpace(c)}M)`;
  if (c.roster.length >= MAX_ROSTER) return `La plantilla está llena (${MAX_ROSTER})`;
  c.freeAgents.splice(i, 1);
  const used = new Set(c.roster.map((p) => p.number));
  let num = fa.number;
  for (let k = 1; used.has(num) && k < 99; k++) num = ((fa.number + k) % 99) + 1;
  const p = { ...fa, id: `${c.teamId}-S${c.counter++}`, number: num };
  c.ages[p.id] = c.ages[fa.id]; c.salaries[p.id] = cost;
  delete c.ages[fa.id]; delete c.salaries[fa.id];
  c.roster.push(p);
  applyRoster(c);
  return null;
}

/** Spends training points: +1/+2 on the attributes that matter for the player's position. */
export function train(c: CareerState, id: string): string | null {
  if (c.points < TRAIN_COST) return `Necesitas ${TRAIN_COST} puntos de entrenamiento`;
  const p = c.roster.find((x) => x.id === id);
  if (!p) return 'Jugador no encontrado';
  if (p.ovr >= 99) return 'Ya está al máximo';
  const keys = Object.keys(OVR_WEIGHTS[p.pos]) as (keyof Attributes)[];
  for (const k of keys) p.attrs[k] = Math.min(99, p.attrs[k] + (OVR_WEIGHTS[p.pos][k]! >= 3 ? 2 : 1));
  p.ovr = computeOvr(p.pos, p.attrs);
  c.points -= TRAIN_COST;
  return null;
}

/** Converts finished user games into training points. Returns points earned now. */
export function rewardGames(c: CareerState) {
  let earned = 0;
  for (const g of c.season.games) {
    if (!g.played || !isUserGame(c.season, g) || c.rewarded.includes(g.id)) continue;
    c.rewarded.push(g.id);
    const mine = g.home === c.teamId ? g.homeScore! : g.awayScore!;
    const theirs = g.home === c.teamId ? g.awayScore! : g.homeScore!;
    earned += 1;
    if (mine > theirs) earned += g.round ? 5 : 3;
  }
  if (c.season.phase === 'done' && c.season.champion === c.teamId && !c.rewarded.includes('title')) { c.rewarded.push('title'); earned += 10; }
  c.points += earned;
  return earned;
}

function seasonResult(c: CareerState) {
  const s = c.season;
  if (s.champion === c.teamId) return 'Campeón del Super Bowl';
  const games = s.games.filter((g) => g.round && isUserGame(s, g));
  if (!games.length) return 'Sin playoffs';
  const last = games[games.length - 1];
  const names = { WC: 'Eliminado en Wild Card', DIV: 'Eliminado en ronda divisional', CONF: 'Eliminado en final de conferencia', FINAL: 'Subcampeón del Super Bowl' } as const;
  return names[last.round!];
}

/** Offseason: aging, progression, retirements, contracts, draft, free agency and a fresh schedule. */
export function nextSeason(c: CareerState, record: string, seed = Date.now() & 0xffffff): string[] {
  const rng = new Rng(seed);
  const news: string[] = [];
  c.history.push({ year: c.year, record, result: seasonResult(c) });
  if (c.season.champion === c.teamId) c.titles++;
  // aging + progression
  const retired: Player[] = [];
  for (const p of c.roster) {
    const age = (c.ages[p.id] = (c.ages[p.id] ?? 26) + 1);
    const delta = age <= 24 ? rng.int(1, 4) : age <= 28 ? rng.int(-1, 2) : age <= 31 ? rng.int(-3, 0) : rng.int(-5, -1);
    for (const k of Object.keys(p.attrs) as (keyof Attributes)[]) {
      const physical = k === 'speed' || k === 'acceleration' || k === 'agility';
      const d = delta + (physical && age >= 30 ? -1 : 0) + (rng.chance(0.3) ? rng.int(-1, 1) : 0);
      p.attrs[k] = clamp(p.attrs[k] + d, 30, 99);
    }
    const before = p.ovr;
    p.ovr = computeOvr(p.pos, p.attrs);
    if (p.ovr - before >= 3) news.push(`${p.first} ${p.last} (${p.pos}) mejoró a ${p.ovr}`);
    if (age >= 34 && rng.chance(0.55)) retired.push(p);
  }
  for (const p of retired) {
    c.roster.splice(c.roster.indexOf(p), 1);
    news.push(`${p.first} ${p.last} (${p.pos}, ${c.ages[p.id]} años) se retira`);
  }
  // draft: 3 rookies, positions of need first
  const need = (Object.keys(MIN_AT) as Position[]).sort((a, b) => (c.roster.filter((p) => p.pos === a).length - MIN_AT[a]) - (c.roster.filter((p) => p.pos === b).length - MIN_AT[b]));
  for (let i = 0; i < 3 + Math.max(0, 33 - c.roster.length); i++) {
    const pos = need[i % need.length];
    const used = new Set(c.roster.map((p) => p.number));
    let num = rng.int(1, 99); while (used.has(num)) num = (num % 99) + 1;
    const p = createPlayer(`${c.teamId}-D${c.counter++}`, pos, rng.range(68, 80), rng, num);
    c.ages[p.id] = rng.int(21, 22);
    c.roster.push(p);
    news.push(`Draft: ${p.first} ${p.last} (${p.pos}, media ${p.ovr})`);
  }
  // contracts follow the new ratings; the cap grows
  for (const p of c.roster) c.salaries[p.id] = salaryFor(p.ovr, c.ages[p.id], p.pos);
  c.cap = Math.round(c.cap * 1.04 * 10) / 10;
  if (capSpace(c) < 0) news.push(`¡Atención! Estás $${-capSpace(c)}M por encima del tope salarial: da de baja a alguien para fichar.`);
  c.points += 4;
  c.year++;
  c.freeAgents = freeAgentPool(c, rng);
  c.season = createSeason(c.teamId, c.weeks, c.difficulty, c.quarterMinutes, seed + 17);
  c.rewarded = [];
  c.log = news;
  applyRoster(c);
  return news;
}

// ------------------------------------------------------------------ persistence
const KEY = 'nfl-legacy:career:v1';
export function loadCareer(): CareerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CareerState;
    if (c.version !== 1 || !TEAMS.some((t) => t.id === c.teamId)) return null;
    applyRoster(c);
    return c;
  } catch { return null; }
}
export function saveCareer(c: CareerState | null) {
  try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}
