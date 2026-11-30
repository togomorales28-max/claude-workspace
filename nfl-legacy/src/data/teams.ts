import { Rng, clamp, hashString } from '../core/math';

export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'OL' | 'DL' | 'LB' | 'CB' | 'FS' | 'SS' | 'K';

export interface Attributes {
  speed: number;
  acceleration: number;
  strength: number;
  stamina: number;
  accuracy: number;
  throwPower: number;
  catching: number;
  agility: number;
  tackling: number;
  coverage: number;
}

export const ATTR_LABELS: Record<keyof Attributes, string> = {
  speed: 'SPD', acceleration: 'ACC', strength: 'STR', stamina: 'STA', accuracy: 'THA',
  throwPower: 'THP', catching: 'CTH', agility: 'AGI', tackling: 'TAK', coverage: 'COV',
};

export interface Player {
  id: string;
  first: string;
  last: string;
  number: number;
  pos: Position;
  attrs: Attributes;
  ovr: number;
}

export interface Uniform { label: string; jersey: string; pants: string; helmet: string; numbers: string; trim: string }
export type UniformKey = 'home' | 'away' | 'alt';

export type Emblem = 'wave' | 'star' | 'claw' | 'anvil' | 'bolt' | 'peak' | 'crown' | 'fang';
export type LogoShape = 'shield' | 'circle' | 'hex' | 'diamond';

export interface Team {
  id: string;
  city: string;
  name: string;
  abbr: string;
  primary: string;
  secondary: string;
  dark: string;
  emblem: Emblem;
  shape: LogoShape;
  rating: number;
  style: { passBias: number; aggression: number };
  uniforms: Record<UniformKey, Uniform>;
  roster: Player[];
}

// Per-position attribute means: spd acc str sta tha thp cth agi tak cov
const TEMPLATE: Record<Position, number[]> = {
  QB: [68, 72, 60, 82, 84, 86, 45, 70, 30, 25],
  RB: [88, 89, 72, 84, 30, 35, 70, 88, 40, 30],
  WR: [91, 90, 55, 85, 30, 35, 87, 88, 35, 40],
  TE: [78, 78, 78, 84, 30, 35, 78, 72, 50, 40],
  OL: [55, 62, 88, 86, 20, 20, 30, 52, 55, 20],
  DL: [73, 79, 88, 82, 20, 20, 30, 68, 82, 35],
  LB: [81, 83, 78, 85, 20, 20, 52, 76, 85, 68],
  CB: [92, 92, 55, 86, 20, 25, 66, 90, 64, 88],
  FS: [88, 88, 62, 86, 20, 25, 68, 82, 74, 84],
  SS: [85, 86, 72, 86, 20, 25, 62, 78, 82, 78],
  K: [52, 52, 50, 70, 84, 90, 30, 50, 20, 20],
};
const KEYS: (keyof Attributes)[] = ['speed', 'acceleration', 'strength', 'stamina', 'accuracy', 'throwPower', 'catching', 'agility', 'tackling', 'coverage'];

// Which attributes matter for overall rating per position
const OVR_WEIGHTS: Record<Position, Partial<Record<keyof Attributes, number>>> = {
  QB: { accuracy: 4, throwPower: 3, agility: 1, speed: 1, stamina: 1 },
  RB: { speed: 3, acceleration: 2, agility: 3, strength: 1, catching: 1 },
  WR: { speed: 3, catching: 4, agility: 2, acceleration: 1 },
  TE: { catching: 3, strength: 3, speed: 2, agility: 1 },
  OL: { strength: 5, acceleration: 1, stamina: 1, agility: 1 },
  DL: { strength: 4, tackling: 3, acceleration: 2, speed: 1 },
  LB: { tackling: 4, coverage: 2, speed: 2, strength: 2 },
  CB: { coverage: 5, speed: 3, agility: 2, catching: 1 },
  FS: { coverage: 4, speed: 3, tackling: 2, catching: 1 },
  SS: { coverage: 3, tackling: 4, speed: 2, strength: 1 },
  K: { accuracy: 5, throwPower: 5 },
};

export function computeOvr(pos: Position, a: Attributes) {
  const w = OVR_WEIGHTS[pos];
  let s = 0, t = 0;
  for (const k in w) { const kk = k as keyof Attributes; s += a[kk] * (w[kk] ?? 0); t += w[kk] ?? 0; }
  return Math.round(s / t);
}

const FIRST = ['Marcus', 'Dante', 'Tyrell', 'Cole', 'Jalen', 'Brandt', 'Isaiah', 'Rowan', 'Darius', 'Keon', 'Malik', 'Trey', 'Wes', 'Andre',
  'Caleb', 'Devin', 'Elijah', 'Grant', 'Hayes', 'Jordan', 'Kai', 'Lamar', 'Nico', 'Omar', 'Quinn', 'Reid', 'Silas', 'Tobias', 'Vance', 'Xavier',
  'Zane', 'Bryce', 'Cyrus', 'Emmett', 'Felix', 'Gideon', 'Holt', 'Ira', 'Jace', 'Knox', 'Luca', 'Mateo', 'Rafael', 'Diego', 'Santi'];
const LAST = ['Ashford', 'Brennan', 'Calloway', 'Drayton', 'Ellison', 'Fairbanks', 'Garrity', 'Holloway', 'Iverson', 'Jessup', 'Kincaid',
  'Langford', 'Merriweather', 'Northcutt', 'Okafor', 'Prescott', 'Quintero', 'Radcliffe', 'Sterling', 'Thackeray', 'Underwood', 'Vandermeer',
  'Whitlock', 'Yarbrough', 'Zeller', 'Abernathy', 'Blackwell', 'Crowder', 'Delacroix', 'Easton', 'Fontaine', 'Galloway', 'Hargrove',
  'Ingram', 'Jolley', 'Kessler', 'Lockhart', 'Mendoza', 'Navarro', 'Osei', 'Pemberton', 'Rourke', 'Salazar', 'Toussaint', 'Valdez'];

const ROSTER_PLAN: [Position, number, [number, number]][] = [
  ['QB', 2, [1, 19]], ['RB', 2, [20, 39]], ['WR', 4, [10, 19]], ['TE', 2, [80, 89]], ['OL', 6, [60, 79]],
  ['DL', 5, [90, 99]], ['LB', 4, [40, 59]], ['CB', 4, [20, 39]], ['FS', 1, [20, 49]], ['SS', 2, [20, 49]], ['K', 1, [1, 9]],
];

export function generateRoster(teamId: string, rating: number): Player[] {
  const rng = new Rng(hashString(teamId) ^ 0x5eed);
  const used = new Set<number>();
  const roster: Player[] = [];
  for (const [pos, count, [lo, hi]] of ROSTER_PLAN) {
    for (let i = 0; i < count; i++) {
      const starter = i === 0 || (pos === 'WR' && i < 3) || (pos === 'CB' && i < 2) || (pos === 'OL' && i < 5);
      const boost = (rating - 80) * 0.85 + (starter ? 2 : -7);
      const attrs = {} as Attributes;
      TEMPLATE[pos].forEach((m, k) => { attrs[KEYS[k]] = Math.round(clamp(m + boost + rng.gauss() * 5, 30, 99)); });
      let num = rng.int(lo, hi);
      let guard = 0;
      while (used.has(num) && guard++ < 50) num = rng.int(lo, hi);
      if (used.has(num)) for (num = 1; used.has(num); num++);
      used.add(num);
      roster.push({ id: `${teamId}-${pos}${i + 1}`, first: rng.pick(FIRST), last: rng.pick(LAST), number: num, pos, attrs, ovr: computeOvr(pos, attrs) });
    }
  }
  return roster;
}

interface TeamSeed { id: string; city: string; name: string; abbr: string; primary: string; secondary: string; dark: string; emblem: Emblem; shape: LogoShape; rating: number; passBias: number; aggression: number }

const SEEDS: TeamSeed[] = [
  { id: 'krakens', city: 'Harbor City', name: 'Krakens', abbr: 'HCK', primary: '#0e2a52', secondary: '#16c6a8', dark: '#071629', emblem: 'wave', shape: 'shield', rating: 86, passBias: 0.62, aggression: 0.5 },
  { id: 'outlaws', city: 'Red Mesa', name: 'Outlaws', abbr: 'RMO', primary: '#a8142c', secondary: '#e9c27d', dark: '#4a0812', emblem: 'star', shape: 'circle', rating: 83, passBias: 0.5, aggression: 0.7 },
  { id: 'wolves', city: 'Northgate', name: 'Wolves', abbr: 'NGW', primary: '#30394a', secondary: '#8fd3ff', dark: '#151a24', emblem: 'claw', shape: 'hex', rating: 81, passBias: 0.45, aggression: 0.6 },
  { id: 'forge', city: 'Steel Valley', name: 'Forge', abbr: 'SVF', primary: '#17181b', secondary: '#ff6a13', dark: '#050506', emblem: 'anvil', shape: 'shield', rating: 84, passBias: 0.4, aggression: 0.8 },
  { id: 'storm', city: 'Bayou', name: 'Storm', abbr: 'BYS', primary: '#41207a', secondary: '#f2c14e', dark: '#1d0c3a', emblem: 'bolt', shape: 'diamond', rating: 80, passBias: 0.66, aggression: 0.55 },
  { id: 'peaks', city: 'Summit Ridge', name: 'Peaks', abbr: 'SRP', primary: '#0f4d2e', secondary: '#f4f6f5', dark: '#06291a', emblem: 'peak', shape: 'hex', rating: 78, passBias: 0.48, aggression: 0.45 },
  { id: 'sentinels', city: 'Capital', name: 'Sentinels', abbr: 'CAP', primary: '#1d4ed8', secondary: '#c3cad6', dark: '#0b2161', emblem: 'crown', shape: 'circle', rating: 88, passBias: 0.58, aggression: 0.5 },
  { id: 'vipers', city: 'Desert', name: 'Vipers', abbr: 'DSV', primary: '#b5562b', secondary: '#141414', dark: '#5a2510', emblem: 'fang', shape: 'diamond', rating: 76, passBias: 0.55, aggression: 0.75 },
];

function buildTeam(s: TeamSeed): Team {
  return {
    id: s.id, city: s.city, name: s.name, abbr: s.abbr, primary: s.primary, secondary: s.secondary, dark: s.dark,
    emblem: s.emblem, shape: s.shape, rating: s.rating, style: { passBias: s.passBias, aggression: s.aggression },
    uniforms: {
      home: { label: 'Local', jersey: s.primary, pants: s.secondary === '#141414' ? '#e9e4dc' : s.secondary, helmet: s.primary, numbers: '#ffffff', trim: s.secondary },
      away: { label: 'Visitante', jersey: '#f3f4f6', pants: s.primary, helmet: s.primary, numbers: s.primary, trim: s.secondary },
      alt: { label: 'Alterno', jersey: s.dark, pants: s.dark, helmet: s.dark, numbers: s.secondary, trim: s.secondary },
    },
    roster: generateRoster(s.id, s.rating),
  };
}

export const TEAMS: Team[] = SEEDS.map(buildTeam);
export const teamById = (id: string) => TEAMS.find((t) => t.id === id) ?? TEAMS[0];
export const fullName = (t: Team) => `${t.city} ${t.name}`;

export function depth(team: Team, pos: Position): Player[] {
  return team.roster.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
}

export function teamRatings(team: Team) {
  const avg = (ps: Player[]) => Math.round(ps.reduce((s, p) => s + p.ovr, 0) / Math.max(1, ps.length));
  const off = avg([...depth(team, 'QB').slice(0, 1), ...depth(team, 'QB').slice(0, 1), ...depth(team, 'RB').slice(0, 1), ...depth(team, 'WR').slice(0, 3), ...depth(team, 'TE').slice(0, 1), ...depth(team, 'OL').slice(0, 5)]);
  const def = avg([...depth(team, 'DL').slice(0, 4), ...depth(team, 'LB').slice(0, 3), ...depth(team, 'CB').slice(0, 2), ...depth(team, 'FS').slice(0, 1), ...depth(team, 'SS').slice(0, 1)]);
  return { off, def, ovr: Math.round((off + def) / 2) };
}

/** Starters for the 5-on-5 format. Offense: QB, C, X, Z, H. Defense: DL, LB, CB1, CB2, S. */
export function starters5(team: Team) {
  const wr = depth(team, 'WR');
  const cb = depth(team, 'CB');
  return {
    off: [depth(team, 'QB')[0], depth(team, 'OL')[0], wr[0], wr[1], depth(team, 'RB')[0]],
    def: [depth(team, 'DL')[0], depth(team, 'LB')[0], cb[0], cb[1], depth(team, 'FS')[0]],
    k: depth(team, 'K')[0],
  };
}

export const playerName = (p: Player) => `${p.first[0]}. ${p.last}`;
