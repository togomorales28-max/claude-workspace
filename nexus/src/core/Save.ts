export type Quality = 'bajo' | 'medio' | 'alto';
export interface Settings {
  quality: Quality; shake: number; master: number; music: number; sfx: number; sens: number; invertY: boolean;
  autoLock: boolean; dynRes: boolean; showFps: boolean; damageNumbers: boolean; touchScale: number; touchOpacity: number; touchLayout: Record<string, [number, number]>;
}
export interface Progress { missions: Record<string, { rank: string; time: number; best: number }>; decisions: Record<string, string>; lastHero: string; kills: number; checkpoint: number }
const KEY = 'nexus.ultimo-universo.v1';
const mobile = matchMedia('(pointer: coarse)').matches;
const weak = (navigator.hardwareConcurrency ?? 4) <= 4 || ((navigator as any).deviceMemory ?? 8) <= 4;
export const defaults = (): { settings: Settings; progress: Progress } => ({
  settings: { quality: mobile || weak ? 'bajo' : 'medio', shake: 0.8, master: 0.8, music: 0.6, sfx: 0.8, sens: 1, invertY: false, autoLock: true, dynRes: true, showFps: false, damageNumbers: true, touchScale: 1, touchOpacity: 0.75, touchLayout: {} },
  progress: { missions: {}, decisions: {}, lastHero: 'helion', kills: 0, checkpoint: 0 },
});
class SaveStore {
  settings: Settings; progress: Progress; private subs: (() => void)[] = [];
  constructor() {
    const d = defaults(); let raw: any = {};
    try { raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* datos corruptos o almacenamiento bloqueado: se usan los valores por defecto */ }
    this.settings = { ...d.settings, ...raw.settings }; this.progress = { ...d.progress, ...raw.progress };
  }
  write() { try { localStorage.setItem(KEY, JSON.stringify({ settings: this.settings, progress: this.progress })); } catch { /* modo privado */ } }
  set<K extends keyof Settings>(k: K, v: Settings[K]) { this.settings[k] = v; this.write(); this.subs.forEach(f => f()); }
  onChange(f: () => void) { this.subs.push(f); }
  resetProgress() { this.progress = defaults().progress; this.write(); }
}
export const save = new SaveStore();
export const isTouch = mobile || new URLSearchParams(location.search).has('touch');
