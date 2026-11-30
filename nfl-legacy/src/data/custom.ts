// User customisations: uploaded team logos and edited player names/numbers (stored on the device).
import { TEAMS } from './teams';

export interface CustomPlayer { first?: string; last?: string; number?: number }
export interface CustomTeam { logo?: string; players?: Record<string, CustomPlayer> }
export interface CustomData { version: 1; teams: Record<string, CustomTeam> }

const KEY = 'nfl-legacy:custom:v1';
/** Decoded custom logos, ready for canvas drawing. */
export const customLogos = new Map<string, HTMLImageElement>();
const listeners = new Set<(teamId: string) => void>();
export const onCustomChange = (fn: (teamId: string) => void) => listeners.add(fn);

let data: CustomData = { version: 1, teams: {} };
// Original generated names, so edits can be reverted
const originals = new Map<string, { first: string; last: string; number: number }>();

export function loadCustom(): CustomData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw) as CustomData; if (d.version === 1 && d.teams) data = d; }
  } catch { /* ignore */ }
  return data;
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}

function decode(url: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = url;
  });
}

function patchRoster(teamId: string) {
  const team = TEAMS.find((t) => t.id === teamId);
  if (!team) return;
  const edits = data.teams[teamId]?.players ?? {};
  for (const p of team.roster) {
    if (!originals.has(p.id)) originals.set(p.id, { first: p.first, last: p.last, number: p.number });
    const o = originals.get(p.id)!;
    const e = edits[p.id];
    p.first = e?.first?.trim() || o.first;
    p.last = e?.last?.trim() || o.last;
    p.number = e?.number ?? o.number;
  }
}

/** Applies all stored customisations (call once at boot, before building textures). */
export async function applyCustom() {
  loadCustom();
  for (const t of TEAMS) patchRoster(t.id);
  await Promise.all(Object.entries(data.teams).map(async ([id, t]) => {
    if (!t.logo) return;
    const img = await decode(t.logo);
    if (img) customLogos.set(id, img);
  }));
}

export const customLogoURL = (teamId: string) => data.teams[teamId]?.logo ?? null;

/** Resizes an uploaded image to a square PNG (keeps aspect ratio, transparent padding). */
export async function setLogoFromFile(teamId: string, file: File) {
  const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
  const img = await decode(url);
  if (!img) throw new Error('No se pudo leer la imagen');
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const k = Math.min(size / img.width, size / img.height);
  const w = img.width * k, h = img.height * k;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  const out = c.toDataURL('image/png');
  (data.teams[teamId] ??= {}).logo = out;
  if (!persist()) { delete data.teams[teamId].logo; throw new Error('Sin espacio para guardar el logo'); }
  const dec = await decode(out);
  if (dec) customLogos.set(teamId, dec);
  listeners.forEach((fn) => fn(teamId));
}

export function clearLogo(teamId: string) {
  if (data.teams[teamId]) delete data.teams[teamId].logo;
  customLogos.delete(teamId);
  persist();
  listeners.forEach((fn) => fn(teamId));
}

export function setPlayer(teamId: string, playerId: string, edit: CustomPlayer) {
  const t = (data.teams[teamId] ??= {});
  const players = (t.players ??= {});
  players[playerId] = { ...players[playerId], ...edit };
  patchRoster(teamId);
  persist();
}

export function resetPlayers(teamId: string) {
  if (data.teams[teamId]) delete data.teams[teamId].players;
  patchRoster(teamId);
  persist();
}

export const originalName = (playerId: string) => originals.get(playerId);
