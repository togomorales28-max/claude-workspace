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
  /** Weeks out injured (career mode). */
  injury?: number;
}

export interface Uniform { label: string; jersey: string; pants: string; helmet: string; numbers: string; trim: string }
export type UniformKey = 'home' | 'away' | 'alt';

export type Emblem = 'wave' | 'star' | 'claw' | 'anvil' | 'bolt' | 'peak' | 'crown' | 'fang' | 'flame' | 'anchor' | 'gear' | 'letter';
export type LogoShape = 'shield' | 'circle' | 'hex' | 'diamond';
export type Conference = 'AC' | 'NC';
export type Division = 'Este' | 'Norte' | 'Sur' | 'Oeste';
export const CONFERENCE_NAMES: Record<Conference, string> = { AC: 'AFC', NC: 'NFC' };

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
  conference: Conference;
  division: Division;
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
export const OVR_WEIGHTS: Record<Position, Partial<Record<keyof Attributes, number>>> = {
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

/** Creates one player of a position around a quality level (used by free agency and the draft). */
export function createPlayer(id: string, pos: Position, level: number, rng: Rng, number: number): Player {
  const attrs = {} as Attributes;
  TEMPLATE[pos].forEach((m, k) => { attrs[KEYS[k]] = Math.round(clamp(m + (level - 80) * 0.85 + rng.gauss() * 5, 30, 99)); });
  return { id, first: rng.pick(FIRST), last: rng.pick(LAST), number, pos, attrs, ovr: computeOvr(pos, attrs) };
}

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

interface TeamSeed { id: string; city: string; name: string; abbr: string; primary: string; secondary: string; dark: string; emblem: Emblem; shape: LogoShape; rating: number; passBias: number; aggression: number; conference: Conference; division: Division }

// The 32 markets of the professional league, with ORIGINAL nicknames and logos (not the trademarked ones).
type Row = [string, string, string, string, string, string, string, Emblem, LogoShape, number, number, number];
const LEAGUE: Record<Conference, Record<Division, Row[]>> = {
  AC: {
    Este: [
      ['buf', 'Buffalo', 'Bills', 'BUF', '#00338d', '#c8102e', '#001a45', 'bolt', 'shield', 85, 0.62, 0.6],
      ['mia', 'Miami', 'Dolphins', 'MIA', '#008e97', '#fc4c02', '#004c52', 'fang', 'circle', 83, 0.62, 0.55],
      ['ne', 'New England', 'Patriots', 'NE', '#002244', '#b0b7bc', '#000f22', 'anchor', 'shield', 80, 0.52, 0.5],
      ['nyk', 'New York', 'Jets', 'NYJ', '#125740', '#e9edf0', '#0a2e22', 'crown', 'shield', 79, 0.5, 0.55],
    ],
    Norte: [
      ['bal', 'Baltimore', 'Ravens', 'BAL', '#241773', '#9e7c0c', '#120b3a', 'claw', 'hex', 87, 0.48, 0.75],
      ['cin', 'Cincinnati', 'Bengals', 'CIN', '#fb4f14', '#101820', '#7a2408', 'crown', 'diamond', 84, 0.66, 0.55],
      ['cle', 'Cleveland', 'Browns', 'CLE', '#311d00', '#ff3c00', '#1a1000', 'claw', 'hex', 80, 0.45, 0.7],
      ['pit', 'Pittsburgh', 'Steelers', 'PIT', '#17181b', '#ffb612', '#050506', 'anvil', 'shield', 85, 0.45, 0.8],
    ],
    Sur: [
      ['hou', 'Houston', 'Texans', 'HOU', '#03202f', '#a71930', '#011018', 'flame', 'circle', 82, 0.56, 0.6],
      ['ind', 'Indianapolis', 'Colts', 'IND', '#002c5f', '#a2aaad', '#00162f', 'bolt', 'circle', 80, 0.5, 0.5],
      ['jax', 'Jacksonville', 'Jaguars', 'JAX', '#006778', '#d7a22a', '#00333c', 'wave', 'diamond', 77, 0.58, 0.55],
      ['ten', 'Tennessee', 'Titans', 'TEN', '#0c2340', '#4b92db', '#06122a', 'star', 'shield', 78, 0.42, 0.6],
    ],
    Oeste: [
      ['den', 'Denver', 'Broncos', 'DEN', '#fb4f14', '#002244', '#7a2408', 'peak', 'hex', 82, 0.5, 0.6],
      ['kc', 'Kansas City', 'Chiefs', 'KC', '#e31837', '#ffb81c', '#6d0b1a', 'star', 'circle', 90, 0.62, 0.6],
      ['lv', 'Las Vegas', 'Raiders', 'LV', '#1b1c1e', '#a5acaf', '#050505', 'fang', 'shield', 78, 0.55, 0.75],
      ['las', 'Los Angeles', 'Chargers', 'LAC', '#0080c6', '#ffc20e', '#00406a', 'bolt', 'diamond', 83, 0.66, 0.5],
    ],
  },
  NC: {
    Este: [
      ['dal', 'Dallas', 'Cowboys', 'DAL', '#041e42', '#869397', '#020f21', 'star', 'circle', 85, 0.55, 0.6],
      ['nye', 'New York', 'Giants', 'NYG', '#0b2265', '#a71930', '#061132', 'letter', 'shield', 79, 0.5, 0.55],
      ['phi', 'Philadelphia', 'Eagles', 'PHI', '#004c54', '#a5acaf', '#00262a', 'letter', 'hex', 88, 0.52, 0.7],
      ['was', 'Washington', 'Commanders', 'WAS', '#5a1414', '#ffb612', '#2d0a0a', 'crown', 'circle', 81, 0.55, 0.55],
    ],
    Norte: [
      ['chi', 'Chicago', 'Bears', 'CHI', '#0b162a', '#c83803', '#050b15', 'letter', 'circle', 79, 0.45, 0.7],
      ['det', 'Detroit', 'Lions', 'DET', '#0076b6', '#b0b7bc', '#003b5b', 'gear', 'circle', 87, 0.6, 0.75],
      ['gb', 'Green Bay', 'Packers', 'GB', '#203731', '#ffb612', '#101b18', 'letter', 'diamond', 86, 0.6, 0.55],
      ['min', 'Minnesota', 'Vikings', 'MIN', '#4f2683', '#ffc62f', '#271341', 'peak', 'shield', 84, 0.62, 0.6],
    ],
    Sur: [
      ['atl', 'Atlanta', 'Falcons', 'ATL', '#a71930', '#101010', '#530c18', 'flame', 'shield', 79, 0.58, 0.55],
      ['car', 'Carolina', 'Panthers', 'CAR', '#0085ca', '#101820', '#004265', 'fang', 'hex', 76, 0.5, 0.6],
      ['no', 'New Orleans', 'Saints', 'NO', '#d3bc8d', '#101820', '#6a5e46', 'crown', 'diamond', 81, 0.6, 0.55],
      ['tb', 'Tampa Bay', 'Buccaneers', 'TB', '#d50a0a', '#34302b', '#6a0505', 'anchor', 'shield', 82, 0.62, 0.6],
    ],
    Oeste: [
      ['ari', 'Arizona', 'Cardinals', 'ARI', '#97233f', '#ffb612', '#4b111f', 'fang', 'diamond', 77, 0.55, 0.75],
      ['lak', 'Los Angeles', 'Rams', 'LAR', '#003594', '#ffd100', '#001a4a', 'star', 'circle', 84, 0.6, 0.55],
      ['sf', 'San Francisco', '49ers', 'SF', '#aa0000', '#b3995d', '#550000', 'wave', 'circle', 89, 0.55, 0.6],
      ['sea', 'Seattle', 'Seahawks', 'SEA', '#002244', '#69be28', '#00112a', 'wave', 'hex', 83, 0.55, 0.6],
    ],
  },
};

const SEEDS: TeamSeed[] = (Object.keys(LEAGUE) as Conference[]).flatMap((conference) =>
  (Object.keys(LEAGUE[conference]) as Division[]).flatMap((division) =>
    LEAGUE[conference][division].map(([id, city, name, abbr, primary, secondary, dark, emblem, shape, rating, passBias, aggression]) =>
      ({ id, city, name, abbr, primary, secondary, dark, emblem, shape, rating, passBias, aggression, conference, division }))));

/** Relative luminance 0..1 of a #rrggbb color. */
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const onColor = (bg: string, a: string, b = '#ffffff') => (Math.abs(luminance(bg) - luminance(a)) > 0.25 ? a : luminance(bg) > 0.45 ? '#101317' : b);

function buildTeam(s: TeamSeed): Team {
  const lightSecondary = luminance(s.secondary) < 0.06 ? '#e9e4dc' : s.secondary;
  return {
    id: s.id, city: s.city, name: s.name, abbr: s.abbr, primary: s.primary, secondary: s.secondary, dark: s.dark,
    emblem: s.emblem, shape: s.shape, rating: s.rating, conference: s.conference, division: s.division,
    style: { passBias: s.passBias, aggression: s.aggression },
    uniforms: {
      home: { label: 'Local', jersey: s.primary, pants: lightSecondary, helmet: s.primary, numbers: onColor(s.primary, '#ffffff'), trim: s.secondary },
      away: { label: 'Visitante', jersey: '#f3f4f6', pants: s.primary, helmet: s.primary, numbers: onColor('#f3f4f6', s.primary, s.dark), trim: s.secondary },
      alt: { label: 'Alterno', jersey: s.dark, pants: s.dark, helmet: s.dark, numbers: onColor(s.dark, lightSecondary), trim: lightSecondary },
    },
    roster: generateRoster(s.id, s.rating),
  };
}

export const TEAMS: Team[] = SEEDS.map(buildTeam);
export const teamById = (id: string) => TEAMS.find((t) => t.id === id) ?? TEAMS[0];
export const DEFAULT_HOME = 'dal';
export const DEFAULT_AWAY = 'phi';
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

/** Starters for 11-on-11. Offense: QB, LT, LG, C, RG, RT, X, Z, W(slot), Y(TE), H(RB). Defense: DE, DT, DT, DE, LB×3, CB×2, FS, SS. */
/** Depth chart for game day: healthy players first (injured only if nobody else is left). */
function avail(team: Team, pos: Position) {
  const all = depth(team, pos);
  return [...all.filter((p) => !p.injury), ...all.filter((p) => p.injury)];
}

export function starters(team: Team) {
  const depth = avail;
  const wr = depth(team, 'WR'), cb = depth(team, 'CB'), ol = depth(team, 'OL'), dl = depth(team, 'DL'), lb = depth(team, 'LB');
  return {
    off: [depth(team, 'QB')[0], ol[1], ol[3], ol[0], ol[4], ol[2], wr[0], wr[1], wr[2], depth(team, 'TE')[0], depth(team, 'RB')[0]],
    def: [dl[0], dl[2], dl[3], dl[1], lb[1], lb[0], lb[2], cb[0], cb[1], depth(team, 'FS')[0], depth(team, 'SS')[0]],
    k: depth(team, 'K')[0],
  };
}

export const playerName = (p: Player) => `${p.first[0]}. ${p.last}`;
