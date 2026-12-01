// NFL LEGACY bootstrap: renderer, input, menus, main loop.
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import './styles.css';
import { audio } from './core/Audio';
import { Input, isTouchDevice } from './core/Input';
import { save, resolveQuality } from './core/Storage';
import type { Team, UniformKey } from './data/teams';
import { Match, type ExitAction, type MatchConfig, type MatchResult } from './game/Match';
import { GameRenderer } from './render/GameRenderer';
import type { PlayerView, WorldView } from './sim/types';
import { starters } from './data/teams';
import { Menus } from './ui/Menus';
import { applyCustom } from './data/custom';
import logoEmblem from './assets/logo-emblem.svg';

class App {
  readonly renderer: GameRenderer;
  readonly input = new Input();
  readonly ui = document.getElementById('ui')!;
  private menus: Menus;
  match: Match | null = null;
  private last = performance.now();
  private preview: WorldView | null = null;
  private lastCfg: MatchConfig | null = null;
  private quality: string;
  private t = 0;

  constructor() {
    const canvas = document.getElementById('gl') as HTMLCanvasElement;
    this.quality = resolveQuality(save.settings.quality);
    this.renderer = new GameRenderer(canvas, this.quality as 'low' | 'medium' | 'high');
    this.applySettings();
    this.menus = new Menus(this.ui, {
      startMatch: (cfg) => this.startMatch(cfg),
      setPreviewTeams: (h, a, hu, au) => this.setPreview(h, a, hu, au),
      applySettings: () => this.applySettings(),
    });
    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.renderer.resize(), 200));
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => { audio.setMuted(document.hidden); this.last = performance.now(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    this.menus.showMain();
    requestAnimationFrame(this.loop);
  }

  applySettings() {
    const st = save.settings;
    audio.setVolumes({ master: st.master, sfx: st.sfx, crowd: st.crowd });
    const q = resolveQuality(st.quality);
    if (q !== this.quality) { this.quality = q; this.renderer.setQuality(q); }
    document.body.classList.toggle('no-hints', !st.hints);
  }

  private setPreview(home: Team, away: Team, hu: UniformKey, au: UniformKey) {
    this.renderer.setTeams(home, hu, away, au);
    const players: PlayerView[] = [];
    const lineup = (team: Team, idx: 0 | 1) => {
      const s = starters(team);
      [...s.off].forEach((p, i) => {
        const side = idx === 0 ? -1 : 1;
        players.push({ id: p.id, team: idx, x: side * (3 + (i % 2) * 1.6), z: (i - 5) * 1.4, facing: side < 0 ? Math.PI / 2 : -Math.PI / 2, speed: 0, anim: i === 0 ? 'idle' : 'stance', animT: 0, hasBall: false, stance: i === 1 ? 'line' : 'def', human: false, number: p.number, pos: p.pos });
      });
    };
    lineup(home, 0); lineup(away, 1);
    this.preview = { players, ball: { x: 0, y: 0.15, z: 0, visible: true, spin: 0, yaw: Math.PI / 2, pitch: 0 } };
    this.renderer.stadium.updateScoreboard({ home, away, homeScore: 0, awayScore: 0, quarter: 'PRÓXIMAMENTE', clock: '0:00', down: `${away.abbr} @ ${home.abbr}` });
  }

  startMatch(cfg: MatchConfig) {
    this.lastCfg = cfg;
    document.body.classList.add('in-match');
    if (isTouchDevice()) void enterAppMode();
    this.match?.destroy();
    this.menus.hide();
    this.match = new Match({ renderer: this.renderer, input: this.input, root: this.ui, onExit: (r, action) => this.exitMatch(action, r) }, cfg);
  }

  private exitMatch(action: ExitAction, result: MatchResult | null) {
    document.body.classList.remove('in-match');
    this.match?.destroy();
    this.match = null;
    this.input.clear();
    if (action === 'rematch' && this.lastCfg) { this.startMatch(this.lastCfg); return; }
    this.renderer.rig.setMode('orbit');
    const sc = this.lastCfg?.season;
    if (sc && action !== 'menu') { if (sc.career) this.menus.careerReturn(result); else this.menus.seasonReturn(result); return; }
    if (sc && result) { if (sc.career) this.menus.career.onMatchReturn(result); else this.menus.season.onMatchReturn(result); }
    const cfg = this.lastCfg;
    if (cfg) this.setPreview(cfg.home, cfg.away, cfg.homeUni, cfg.awayUni);
    this.menus.showMain();
  }

  private loop = (now: number) => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.input.poll();
    try {
      if (this.match) this.match.update(dt);
      else {
        if (this.preview) for (const p of this.preview.players) p.animT += dt;
        this.renderer.sync(this.preview, dt);
        this.renderer.render(dt, { x: 0, z: 0, dir: 1 });
      }
    } catch (err) {
      console.error(err);
    }
    requestAnimationFrame(this.loop);
  };
}

/** Fullscreen + landscape lock: makes the browser behave like an installed game. */
async function enterAppMode() {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await o.lock?.('landscape');
  } catch { /* not supported (iOS Safari) — the rotate hint covers it */ }
}

function appChrome() {
  const fs = document.createElement('button');
  fs.className = 'fs-btn';
  fs.setAttribute('aria-label', 'Pantalla completa');
  fs.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  fs.addEventListener('click', () => { if (document.fullscreenElement) void document.exitFullscreen(); else void enterAppMode(); });
  const rotate = document.createElement('div');
  rotate.className = 'rotate-hint';
  rotate.innerHTML = '<div class="rh-phone"></div><b>Gira el teléfono</b><span>NFL LEGACY se juega en horizontal</span>';
  document.body.append(fs, rotate);
}

async function boot() {
  appChrome();
  // brand: favicon + splash use the emblem
  const fav = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (fav) { fav.href = logoEmblem; fav.type = 'image/svg+xml'; }
  const bootWord = document.querySelector('.boot-word');
  if (bootWord) bootWord.innerHTML = `<img src="${logoEmblem}" alt="NFL LEGACY" class="boot-logo">`;
  try {
    await Promise.race([
      Promise.all([document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('italic 800 40px "Barlow Condensed"')]),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch { /* fonts are optional */ }
  await applyCustom();
  const app = new App();
  (window as unknown as { __nfl: unknown }).__nfl = {
    app,
    state: () => app.match?.debugState() ?? null,
  };
  const boot = document.getElementById('boot');
  if (boot) { boot.classList.add('done'); setTimeout(() => boot.remove(), 700); }
}

void boot();
