// Persistent progress and settings (localStorage, defensive against private mode / quota errors).

export type QualityName = 'low' | 'medium' | 'high';

export interface Settings {
  quality: QualityName | 'auto';
  master: number;
  sfx: number;
  crowd: number;
  camera: 'behind' | 'broadcast';
  difficulty: number;
  quarterMinutes: number;
  hints: boolean;
  /** Pass assist for the human QB (0..1). */
  assist: number;
  /** Play-by-play narrator (captions) and its voice. */
  narrator?: boolean;
  narratorVoice?: boolean;
}

export interface GameRecord {
  date: string;
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  userTeam: 'home' | 'away';
  difficulty: number;
}

export interface SaveData {
  version: 1;
  settings: Settings;
  record: { played: number; wins: number; losses: number; ties: number; pointsFor: number; pointsAgainst: number; history: GameRecord[] };
  practice: { fgLongest: number; fgMade: number; fgAttempts: number; passCompletions: number; passAttempts: number; tutorialDone: boolean };
  tutorialOffered?: boolean;
  lastSetup?: { home: string; away: string; homeUni: string; awayUni: string; userSide: 'home' | 'away' };
}

const KEY = 'nfl-legacy:save:v1';

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  settings: { quality: 'auto', master: 0.8, sfx: 0.9, crowd: 0.7, camera: 'behind', difficulty: 1, quarterMinutes: 3, hints: true, assist: 1, narrator: true, narratorVoice: true },
  record: { played: 0, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, history: [] },
  practice: { fgLongest: 0, fgMade: 0, fgAttempts: 0, passCompletions: 0, passAttempts: 0, tutorialDone: false },
};

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T; }

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT_SAVE);
    const data = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...clone(DEFAULT_SAVE),
      ...data,
      settings: { ...DEFAULT_SAVE.settings, ...(data.settings ?? {}) },
      record: { ...DEFAULT_SAVE.record, ...(data.record ?? {}) },
      practice: { ...DEFAULT_SAVE.practice, ...(data.practice ?? {}) },
      version: 1,
    };
  } catch {
    return clone(DEFAULT_SAVE);
  }
}

export function writeSave(s: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

export function resolveQuality(q: Settings['quality']): QualityName {
  if (q !== 'auto') return q;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1100);
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return cores >= 8 ? 'medium' : 'low';
  return cores >= 8 ? 'high' : 'medium';
}

export const save = loadSave();
export const persist = () => writeSave(save);
