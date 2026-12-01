// Career (franchise) mode: multi-season with ages, contracts, a salary cap, free agency,
// training points, player progression, retirements and a rookie draft. Pure logic + storage.
import { Rng, clamp } from '../core/math';
import { OVR_WEIGHTS, TEAMS, computeOvr, createPlayer, teamById, type Attributes, type Player, type Position } from '../data/teams';
import { createSeason, isUserGame, standings as standingsOf, type SeasonState } from './Season';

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
  years: Record<string, number>;        // contract years left
  xp: Record<string, number>;
  potential: Record<string, number>;
  otherRosters: Record<string, Player[]>; // CPU teams changed by trades
  lastStats: Record<string, number>;     // per-player production snapshot for XP
  weekSeen: number;
  offseason: Offseason | null;
}

export interface Offseason {
  stage: 'resign' | 'draft';
  expiring: string[];
  prospects: Player[];
  order: string[];      // team id per pick (3 rounds)
  pick: number;         // index into order
  drafted: { pick: number; team: string; id: string }[];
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
    years: {}, xp: {}, potential: {}, otherRosters: {}, lastStats: {}, weekSeen: 0, offseason: null,
  };
  for (const p of roster) { c.years[p.id] = rng.int(1, 4); c.xp[p.id] = 0; c.potential[p.id] = Math.min(99, p.ovr + (c.ages[p.id] <= 25 ? rng.int(3, 12) : rng.int(0, 3))); }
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
  for (const [id, roster] of Object.entries(c.otherRosters ?? {})) {
    const t = TEAMS.find((x) => x.id === id);
    if (!t) continue;
    if (!originalRosters.has(id)) originalRosters.set(id, t.roster);
    t.roster = roster;
  }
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
  c.ages[p.id] = c.ages[fa.id]; c.salaries[p.id] = cost; c.years[p.id] = c.years[fa.id] ?? 2; c.xp[p.id] = 0; c.potential[p.id] = c.potential[fa.id] ?? p.ovr;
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

// ------------------------------------------------------------------ XP & injuries (during the season)
const XP_KEYS: [keyof import('./Season').SeasonLine, number][] = [['passYds', 1 / 12], ['passTD', 8], ['rushYds', 1 / 6], ['rushTD', 8], ['recYds', 1 / 6], ['recTD', 8], ['tackles', 2.5], ['sacks', 8], ['defInt', 12]];

/** Turns new production (since the last call) into XP; 100 XP = +1 to the key attributes. Returns level-ups. */
export function awardXP(c: CareerState): string[] {
  const ups: string[] = [];
  for (const p of c.roster) {
    const line = c.season.stats[p.id];
    if (!line) continue;
    const score = XP_KEYS.reduce((sum, [k, w]) => sum + (line[k] as number) * w, 0) + line.gp * 6;
    const before = c.lastStats[p.id] ?? 0;
    c.lastStats[p.id] = score;
    if (score <= before) continue;
    const young = (c.ages[p.id] ?? 26) <= 26 ? 1.3 : 1;
    c.xp[p.id] = (c.xp[p.id] ?? 0) + (score - before) * young;
    while (c.xp[p.id] >= 100 && p.ovr < 99) {
      c.xp[p.id] -= 100;
      const keys = Object.keys(OVR_WEIGHTS[p.pos]) as (keyof Attributes)[];
      for (const k of keys) p.attrs[k] = Math.min(99, p.attrs[k] + 1);
      p.ovr = computeOvr(p.pos, p.attrs);
      ups.push(`${p.first} ${p.last} sube de nivel: media ${p.ovr}`);
    }
  }
  return ups;
}

/** Weekly injury report for the user's team: heal, and maybe new knocks. */
export function weekTick(c: CareerState, rng = new Rng(c.counter * 7919 + c.season.games.filter((g) => g.played).length)): string[] {
  const news: string[] = [];
  for (const p of c.roster) if (p.injury) { p.injury--; if (!p.injury) { delete p.injury; news.push(`${p.first} ${p.last} vuelve de su lesión`); } }
  for (const p of c.roster) {
    if (p.injury || p.pos === 'K') continue;
    if (rng.next() < 0.012) {
      p.injury = rng.int(1, 4);
      news.push(`LESIÓN: ${p.first} ${p.last} (${p.pos}) fuera ${p.injury} semana${p.injury > 1 ? 's' : ''}`);
    }
  }
  c.counter++;
  return news;
}

// ------------------------------------------------------------------ trades
const POS_VALUE: Record<Position, number> = { QB: 2.2, RB: 0.8, WR: 1.1, TE: 0.9, OL: 1, DL: 1.1, LB: 0.9, CB: 1, FS: 0.9, SS: 0.9, K: 0.4 };
export function tradeValue(p: Player, age: number) {
  const ageF = age <= 24 ? 1.15 : age <= 28 ? 1 : age <= 31 ? 0.8 : 0.55;
  return Math.round(Math.max(1, p.ovr - 55) ** 2 * POS_VALUE[p.pos] * ageF);
}

export function rosterOf(c: CareerState, teamId: string) { return teamId === c.teamId ? c.roster : (c.otherRosters[teamId] ?? teamById(teamId).roster); }

/** CPU agrees when what it receives is worth at least what it gives (plus a small premium). */
export function proposeTrade(c: CareerState, mineId: string, teamId: string, theirId: string): { ok: boolean; msg: string } {
  const mine = c.roster.find((p) => p.id === mineId);
  const theirRoster = rosterOf(c, teamId).map((p) => ({ ...p, attrs: { ...p.attrs } }));
  const theirs = theirRoster.find((p) => p.id === theirId);
  if (!mine || !theirs) return { ok: false, msg: 'Jugador no disponible' };
  const why = canRelease(c, mineId);
  if (why && mine.pos !== theirs.pos) return { ok: false, msg: why };
  const theirAge = c.ages[theirs.id] ?? 27;
  const theirSalary = c.salaries[theirs.id] ?? salaryFor(theirs.ovr, theirAge, theirs.pos);
  if (theirSalary - (c.salaries[mine.id] ?? 0) > capSpace(c)) return { ok: false, msg: `No cabe en tu tope salarial ($${theirSalary}M)` };
  const give = tradeValue(theirs, theirAge), get = tradeValue(mine, c.ages[mine.id] ?? 27);
  if (get < give * 1.05) return { ok: false, msg: `${teamById(teamId).name} rechaza: quieren más valor (ofreces ${get}, piden ${Math.round(give * 1.05)})` };
  // swap: ids follow the new team
  const inId = `${c.teamId}-T${c.counter++}`, outId = `${teamId}-T${c.counter++}`;
  const incoming: Player = { ...theirs, id: inId }, outgoing: Player = { ...mine, id: outId };
  c.ages[inId] = theirAge; c.salaries[inId] = theirSalary; c.years[inId] = c.years[theirs.id] ?? 2; c.xp[inId] = 0; c.potential[inId] = c.potential[theirs.id] ?? theirs.ovr;
  c.ages[outId] = c.ages[mine.id]; c.salaries[outId] = c.salaries[mine.id];
  for (const m of [c.ages, c.salaries, c.years, c.xp, c.potential, c.lastStats]) delete m[mine.id];
  c.roster.splice(c.roster.indexOf(mine), 1, incoming);
  const idx = theirRoster.findIndex((p) => p.id === theirId);
  theirRoster.splice(idx, 1, outgoing);
  c.otherRosters[teamId] = theirRoster;
  applyRoster(c);
  return { ok: true, msg: `¡Cambio aceptado! Llega ${incoming.first} ${incoming.last} (${incoming.pos}, ${incoming.ovr})` };
}

// ------------------------------------------------------------------ offseason
function seasonOrder(c: CareerState) {
  // worst record picks first
  const st = [...standingsFor(c)].reverse();
  return st.map((x) => x.team.id);
}
function standingsFor(c: CareerState) { return standingsOf(c.season); }

/** Season over: history, aging/progression, retirements, expiring contracts, draft board. */
export function startOffseason(c: CareerState, record: string, seed = Date.now() & 0xffffff): string[] {
  const rng = new Rng(seed);
  const news: string[] = [];
  c.history.push({ year: c.year, record, result: seasonResult(c) });
  if (c.season.champion === c.teamId) c.titles++;
  const retired: Player[] = [];
  for (const p of c.roster) {
    delete p.injury;
    const age = (c.ages[p.id] = (c.ages[p.id] ?? 26) + 1);
    const pot = c.potential[p.id] ?? p.ovr;
    const growth = age <= 25 ? (pot > p.ovr ? rng.int(1, 4) : rng.int(0, 1)) : age <= 28 ? rng.int(-1, 2) : age <= 31 ? rng.int(-3, 0) : rng.int(-5, -1);
    for (const k of Object.keys(p.attrs) as (keyof Attributes)[]) {
      const physical = k === 'speed' || k === 'acceleration' || k === 'agility';
      p.attrs[k] = clamp(p.attrs[k] + growth + (physical && age >= 30 ? -1 : 0) + (rng.chance(0.3) ? rng.int(-1, 1) : 0), 30, 99);
    }
    const before = p.ovr;
    p.ovr = computeOvr(p.pos, p.attrs);
    if (p.ovr - before >= 3) news.push(`${p.first} ${p.last} (${p.pos}) mejoró a ${p.ovr}`);
    if (age >= 34 && rng.chance(0.55)) retired.push(p);
  }
  for (const p of retired) { c.roster.splice(c.roster.indexOf(p), 1); news.push(`${p.first} ${p.last} (${p.pos}, ${c.ages[p.id]} años) se retira`); }
  for (const p of c.roster) c.years[p.id] = (c.years[p.id] ?? 1) - 1;
  const expiring = c.roster.filter((p) => (c.years[p.id] ?? 0) <= 0).map((p) => p.id);
  if (expiring.length) news.push(`${expiring.length} contratos terminan: decide a quién renovar`);
  // draft board: 3 rounds, 96 prospects
  const prospects: Player[] = [];
  const pos: Position[] = ['QB', 'RB', 'WR', 'WR', 'TE', 'OL', 'OL', 'DL', 'DL', 'LB', 'LB', 'CB', 'CB', 'FS', 'SS', 'K'];
  for (let i = 0; i < 110; i++) {
    const position = pos[rng.int(0, pos.length - 1)];
    const p = createPlayer(`pr-${c.year}-${c.counter++}`, position, rng.range(62, 80), rng, rng.int(1, 99));
    c.ages[p.id] = rng.int(21, 23);
    c.potential[p.id] = Math.min(99, p.ovr + rng.int(2, 18));
    prospects.push(p);
  }
  prospects.sort((a, b) => (b.ovr + (c.potential[b.id] ?? 0)) - (a.ovr + (c.potential[a.id] ?? 0)));
  const order = seasonOrder(c);
  c.offseason = { stage: expiring.length ? 'resign' : 'draft', expiring, prospects, order: [...order, ...order, ...order], pick: 0, drafted: [] };
  c.log = news;
  applyRoster(c);
  return news;
}

export function resignCost(c: CareerState, id: string) {
  const p = c.roster.find((x) => x.id === id);
  return p ? Math.round(salaryFor(p.ovr, c.ages[p.id] ?? 27, p.pos) * 1.1 * 10) / 10 : 0;
}

export function resignPlayer(c: CareerState, id: string, years: number): string | null {
  const o = c.offseason; const p = c.roster.find((x) => x.id === id);
  if (!o || !p) return 'No disponible';
  const cost = resignCost(c, id);
  if (cost - (c.salaries[id] ?? 0) > capSpace(c)) return `No hay espacio salarial para renovar ($${cost}M)`;
  c.salaries[id] = cost; c.years[id] = years;
  o.expiring = o.expiring.filter((x) => x !== id);
  return null;
}

export function letGo(c: CareerState, id: string): string | null {
  const o = c.offseason;
  if (!o) return 'No disponible';
  const err = release(c, id);
  if (err) return err;
  o.expiring = o.expiring.filter((x) => x !== id);
  return null;
}

export const userOnClock = (c: CareerState) => !!c.offseason && c.offseason.stage === 'draft' && c.offseason.order[c.offseason.pick] === c.teamId;

/** CPU teams pick (best available) until it is the user's turn or the draft ends. */
export function simDraftToUser(c: CareerState) {
  const o = c.offseason!;
  while (o.pick < o.order.length && o.order[o.pick] !== c.teamId) {
    const p = o.prospects.shift();
    if (p) o.drafted.push({ pick: o.pick + 1, team: o.order[o.pick], id: `${p.first} ${p.last} (${p.pos}, ${p.ovr})` });
    o.pick++;
  }
}

export function draftPlayer(c: CareerState, prospectId: string): string | null {
  const o = c.offseason;
  if (!o || !userOnClock(c)) return 'No es tu turno';
  const i = o.prospects.findIndex((p) => p.id === prospectId);
  if (i < 0) return 'Ya elegido';
  const [pr] = o.prospects.splice(i, 1);
  const used = new Set(c.roster.map((p) => p.number));
  let num = pr.number; while (used.has(num)) num = (num % 99) + 1;
  const p: Player = { ...pr, id: `${c.teamId}-D${c.counter++}`, number: num };
  c.ages[p.id] = c.ages[pr.id]; c.potential[p.id] = c.potential[pr.id];
  c.salaries[p.id] = salaryFor(p.ovr, c.ages[p.id], p.pos); c.years[p.id] = 4; c.xp[p.id] = 0;
  c.roster.push(p);
  o.drafted.push({ pick: o.pick + 1, team: c.teamId, id: `${p.first} ${p.last} (${p.pos}, ${p.ovr})` });
  o.pick++;
  c.log.push(`Draft (ronda ${Math.ceil(o.pick / 32)}): ${p.first} ${p.last}, ${p.pos}, media ${p.ovr}, potencial ${c.potential[p.id]}`);
  simDraftToUser(c);
  applyRoster(c);
  return null;
}

/** Wraps up the offseason: unsigned players leave, positions are filled, new free agents and a new schedule. */
export function finishOffseason(c: CareerState, seed = Date.now() & 0xffffff) {
  const rng = new Rng(seed);
  const o = c.offseason;
  if (o) {
    for (const id of [...o.expiring]) {
      const p = c.roster.find((x) => x.id === id);
      if (!p) continue;
      if (!release(c, id)) c.log.push(`Se marcha ${p.first} ${p.last} (${p.pos}) al no renovar`);
      else c.years[id] = 1; // can't leave (position minimum): one more year
    }
    o.stage = 'draft';
    // auto-pick for any remaining user picks
    let guard = 0;
    while (o.pick < o.order.length && guard++ < 300) {
      if (o.order[o.pick] === c.teamId) { if (!o.prospects.length) break; draftPlayer(c, o.prospects[0].id); }
      else simDraftToUser(c);
    }
  }
  // never leave a position short
  for (const pos of Object.keys(MIN_AT) as Position[]) {
    while (c.roster.filter((p) => p.pos === pos).length < MIN_AT[pos]) {
      const p = createPlayer(`${c.teamId}-R${c.counter++}`, pos, rng.range(62, 70), rng, rng.int(1, 99));
      c.ages[p.id] = rng.int(22, 30); c.salaries[p.id] = salaryFor(p.ovr, c.ages[p.id], pos); c.years[p.id] = 1; c.xp[p.id] = 0; c.potential[p.id] = p.ovr;
      c.roster.push(p);
      c.log.push(`Fichaje de emergencia: ${p.first} ${p.last} (${pos})`);
    }
  }
  for (const p of c.roster) if (!(c.years[p.id] > 0)) c.years[p.id] = 1;
  c.cap = Math.round(c.cap * 1.04 * 10) / 10;
  if (capSpace(c) < 0) c.log.push(`¡Atención! Estás $${-capSpace(c)}M por encima del tope salarial.`);
  c.points += 4;
  c.year++;
  c.freeAgents = freeAgentPool(c, rng);
  for (const fa of c.freeAgents) { c.years[fa.id] = rng.int(1, 3); c.potential[fa.id] = fa.ovr; }
  c.season = createSeason(c.teamId, c.weeks, c.difficulty, c.quarterMinutes, seed + 17);
  c.rewarded = []; c.lastStats = {}; c.weekSeen = 0;
  c.offseason = null;
  applyRoster(c);
}

/** Whole offseason in one go (auto re-sign everyone you can afford, auto draft). */
export function nextSeason(c: CareerState, record: string, seed = Date.now() & 0xffffff): string[] {
  startOffseason(c, record, seed);
  for (const id of [...(c.offseason?.expiring ?? [])]) resignPlayer(c, id, 2);
  if (c.offseason) { c.offseason.stage = 'draft'; simDraftToUser(c); }
  finishOffseason(c, seed + 3);
  return c.log;
}

// ------------------------------------------------------------------ persistence
const KEY = 'nfl-legacy:career:v1';
export function loadCareer(): CareerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CareerState;
    if (c.version !== 1 || !TEAMS.some((t) => t.id === c.teamId)) return null;
    c.years ??= {}; c.xp ??= {}; c.potential ??= {}; c.otherRosters ??= {}; c.lastStats ??= {}; c.weekSeen ??= 0; c.offseason ??= null;
    for (const p of c.roster) { c.years[p.id] ??= 2; c.xp[p.id] ??= 0; c.potential[p.id] ??= p.ovr; }
    applyRoster(c);
    return c;
  } catch { return null; }
}
export function saveCareer(c: CareerState | null) {
  try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}
