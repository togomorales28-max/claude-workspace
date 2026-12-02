// Match orchestration: game flow state machine (kickoff → play call → snap → live play → result →
// conversions, punts, field goals, quarters, overtime), penalties, clock, stats, replays and practice drills.
import { Rng, clamp, dist, type V2 } from '../core/math';
import { audio } from '../core/Audio';
import { narrator, type NarrKey } from '../core/Narrator';
import type { Input } from '../core/Input';
import { save, persist } from '../core/Storage';
import type { Team, UniformKey } from '../data/teams';
import { fullName, playerName, starters } from '../data/teams';
import { DEF_CALLS, FORMATIONS, OFF_PLAYS, RECEIVER_LABELS, RECEIVER_SLOTS, formationOf, suggestPlays, type DefCall, type OffPlay } from '../data/plays';
import { logoURL } from '../data/logo';
import { cpuDefenseCall, cpuFourthDown, cpuOffensePlay, type Situation } from '../sim/AI';
import { EMPTY_INPUT, PlayEngine, type ControlInput, type PlayReport } from '../sim/PlayEngine';
import { GameRules, other, type NextAction, type RuleEvent, type TeamIdx } from '../sim/Rules';
import { KickFlight, idealPower } from '../sim/Kick';
import type { PlayerView, WorldView } from '../sim/types';
import type { GameRenderer } from '../render/GameRenderer';
import type { CamTarget } from '../render/CameraRig';
import { Hud, PAD_SHAPES, padGlyph, type ReceiverIcon, type TouchButton } from '../ui/Hud';
import { h, fmtClock, navList } from '../ui/dom';
import { defenseSVG, offenseSVG } from '../ui/playArt';
import { GameStats, type PlayerLine, type TeamLine } from './Stats';

export type Drill = 'offense' | 'defense' | 'receiving' | 'fieldgoal' | 'tutorial';

export interface MatchConfig {
  home: Team; away: Team; homeUni: UniformKey; awayUni: UniformKey;
  userTeam: TeamIdx;
  difficulty: number;
  quarterSeconds: number;
  drill?: Drill;
  /** Season game: results are recorded into the season; playoff games cannot end tied. */
  season?: { gameId: string; playoff: boolean; label: string; career?: boolean };
}

export interface MatchResult {
  home: Team; away: Team; homeScore: number; awayScore: number; userTeam: TeamIdx; difficulty: number; ot: boolean;
  players: [string, PlayerLine][];
  teams: [TeamLine, TeamLine];
}
export type ExitAction = 'menu' | 'rematch' | 'season';

export interface MatchContext {
  renderer: GameRenderer;
  input: Input;
  root: HTMLElement;
  onExit: (result: MatchResult | null, action: ExitAction) => void;
}

type State = 'intro' | 'kickoff' | 'playcall' | 'presnap' | 'live' | 'post' | 'replay' | 'choice' | 'kick' | 'break' | 'final';

interface KickState {
  kind: 'fg' | 'xp' | 'punt';
  team: TeamIdx;
  losYL: number;
  spotX: number;
  dir: 1 | -1;
  phase: 'power' | 'accuracy' | 'flight' | 'result';
  power: number;
  acc: number;
  t: number;
  ideal: number;
  flight: KickFlight | null;
  user: boolean;
  view: WorldView;
  resultT: number;
}

const DIFF_NAMES = ['Rookie', 'Pro', 'All-Pro', 'Legend'];
const PAD_ORDER = ['cross', 'circle', 'square', 'triangle', 'r1'] as const;
const THROW_ORDER = ['r1', 'r2', 'r3', 'r4', 'r5'] as const;

/** Guided tutorial: one step at a time, instructions per device. */
const TUTORIAL_STEPS: { id: string; title: string; touch: string; key: string; pad: string }[] = [
  { id: 'pick', title: 'Elige una jugada', touch: 'Toca cualquier tarjeta de jugada. Arriba puedes cambiar de formación; ★ SUGERIDAS te recomienda.', key: 'Pulsa un número (1-5) o haz clic en una tarjeta. Q / E cambian de formación.', pad: 'Elige una tarjeta con las flechas y pulsa ✕.' },
  { id: 'snap', title: 'Saca el balón (snap)', touch: 'Toca el botón azul SNAP.', key: 'Pulsa ESPACIO.', pad: 'Pulsa ✕.' },
  { id: 'throw', title: 'Lanza un pase', touch: 'Toca un botón del mando de la derecha (✕ ○ □ △ R1). El aro verde = receptor libre.', key: 'Pulsa 1, 2, 3, 4 o 5 según el símbolo sobre el receptor. Aro verde = libre.', pad: 'Pulsa ✕ ○ □ △ o R1 según el símbolo sobre el receptor.' },
  { id: 'catch', title: 'Completa un pase', touch: 'Lanza al receptor con aro verde. Él corre solo hacia el balón.', key: 'Lanza al receptor con aro verde. Él corre solo hacia el balón.', pad: 'Lanza al receptor con aro verde. Él corre solo hacia el balón.' },
  { id: 'runpick', title: 'Ahora una carrera', touch: 'Elige una jugada de CARRERA (por ejemplo Inside Zone en ★ SUGERIDAS o en Singleback).', key: 'Elige una jugada de CARRERA (Inside Zone, Power O…).', pad: 'Elige una jugada de CARRERA.' },
  { id: 'run', title: 'Corre con el corredor', touch: 'Controlas al corredor desde el snap. Mueve el joystick (izquierda); a fondo = sprint. Gana 3 yardas.', key: 'WASD para correr, SHIFT para sprint. Gana 3 yardas.', pad: 'Stick izquierdo para correr, R2 para sprint. Gana 3 yardas.' },
  { id: 'juke', title: 'Esquiva a un defensor', touch: 'Con el balón, toca ESQUIVAR cuando se acerque un rival.', key: 'Con el balón, pulsa Q (juke) o E (spin).', pad: 'Con el balón, pulsa L1 (juke) o R1 (spin).' },
  { id: 'switch', title: 'Defensa: cambia de jugador', touch: 'Ahora defiendes. Toca CAMBIAR para controlar a otro defensor.', key: 'Ahora defiendes. Pulsa TAB para cambiar de defensor.', pad: 'Ahora defiendes. Pulsa ○ para cambiar de defensor.' },
  { id: 'stop', title: 'Placa al rival', touch: 'Acércate al que lleva el balón y toca PLACAR. Si no tocas el joystick, tu jugador sigue su asignación.', key: 'Acércate al que lleva el balón y pulsa ESPACIO para placar.', pad: 'Acércate al que lleva el balón y pulsa ✕ para placar.' },
];

export class Match {
  readonly cfg: MatchConfig;
  private ctx: MatchContext;
  private hud: Hud;
  private rules: GameRules;
  private rng = new Rng();
  private teams: [Team, Team];
  private starters: [ReturnType<typeof starters>, ReturnType<typeof starters>];
  private stats = new GameStats();
  private engine: PlayEngine | null = null;
  private state: State = 'intro';
  private stateT = 0;
  private paused = false;
  private offPlay: OffPlay = OFF_PLAYS[0];
  private defCall: DefCall = DEF_CALLS[0];
  private playClock: number | null = null;
  private conversion: TeamIdx | null = null;
  private pendingNext: NextAction = 'play';
  private report: PlayReport | null = null;
  private postDur = 2.4;
  private kickSt: KickState | null = null;
  private replayFrames: WorldView[] = [];
  private replayT = 0;
  private cpuSnapAt = 0;
  private camMode: 'behind' | 'broadcast';
  private acc = 0;
  private qbBallAt = Infinity;
  private userPass = 0;
  private userCalls = 0;
  private fourthDecided = false;
  private viewDir: 1 | -1 = 1;
  private fatigue = new Map<string, number>();
  private flagShown = false;
  private scorerId: string | null = null;
  private drill: Drill | undefined;
  private tutorialDone = new Set<string>();
  private tutorialEl: HTMLElement | null = null;
  private fgDrillDist = 25;
  private drillStats = { att: 0, comp: 0, made: 0, kicks: 0, stops: 0, plays: 0 };
  private navCleanup: (() => void) | null = null;
  private time = 0;
  private lastCallLine = '';
  private destroyed = false;

  constructor(ctx: MatchContext, cfg: MatchConfig) {
    this.ctx = ctx;
    this.cfg = cfg;
    this.drill = cfg.drill;
    this.teams = [cfg.home, cfg.away];
    this.starters = [starters(cfg.home), starters(cfg.away)];
    this.teams.forEach((t, i) => t.roster.forEach((p) => this.stats.register(p, i as TeamIdx)));
    const opening = this.rng.chance(0.5) ? 0 : 1;
    this.rules = new GameRules({ quarterSeconds: cfg.quarterSeconds, overtime: true, openingReceiver: opening as TeamIdx, noTies: cfg.season?.playoff });
    this.camMode = save.settings.camera;
    this.hud = new Hud(ctx.root, ctx.input);
    narrator.setCaptionSink((t) => this.hud.caption(t));
    ctx.renderer.setTeams(cfg.home, cfg.homeUni, cfg.away, cfg.awayUni);
    ctx.renderer.rig.setMode('orbit');
    ctx.input.clear();
    audio.setHype(0.4);
    if (this.drill) this.startDrill();
    else this.enter('intro');
    this.updateScoreboard();
  }

  destroy() {
    this.destroyed = true;
    narrator.stop();
    narrator.setCaptionSink(null);
    this.navCleanup?.();
    this.hud.destroy();
    this.tutorialEl?.remove();
    this.ctx.renderer.stadium.setMarkers(null, null);
  }

  private get user(): TeamIdx { return this.cfg.userTeam; }
  /** Speed multiplier (debug / automated tests). */
  timeScale = 1;

  /** "HCK 34" style field position label. */
  private spotLabel() {
    const r = this.rules;
    const y = Math.round(r.ballOn);
    if (y === 50) return 'MEDIO CAMPO';
    const own = this.teams[r.possession].abbr, opp = this.teams[other(r.possession)].abbr;
    return y < 50 ? `${own} ${y}` : `${opp} ${100 - y}`;
  }
  private get cpu(): TeamIdx { return other(this.cfg.userTeam); }
  private get practice() { return !!this.drill; }

  // =========================================================== state machine
  private enter(s: State) {
    this.state = s;
    this.stateT = 0;
    const r = this.ctx.renderer;
    switch (s) {
      case 'intro': {
        r.rig.setMode('orbit');
        this.hud.banner(`${this.cfg.away.abbr}  @  ${this.cfg.home.abbr}`, `${this.cfg.season ? `${this.cfg.season.label} · ` : ''}${fullName(this.cfg.away)} visita a ${fullName(this.cfg.home)} · ${DIFF_NAMES[this.cfg.difficulty]}`, 'white', 3000);
        this.hud.hints([['ESPACIO', 'Continuar']]);
        this.commentate('gameStart', { away: `${this.cfg.away.city} ${this.cfg.away.name}`, home: `${this.cfg.home.city} ${this.cfg.home.name}` }, 2);
        this.hud.setTouchButtons([{ action: 'primary', label: 'CONTINUAR', tone: 'blue', size: 'lg' }]);
        break;
      }
      case 'kickoff': {
        if (!this.practice && this.rules.quarterOver) { this.endQuarter(); return; }
        this.engine = null;
        break;
      }
      default: break;
    }
  }

  update(dtRaw: number) {
    if (this.destroyed) return;
    const dt = Math.min(dtRaw, 0.05) * this.timeScale;
    const inp = this.ctx.input;
    this.time += dt;
    if (inp.pressed.has('pause') && this.state !== 'final') this.togglePause();
    if (this.paused) { this.render(0.0001); return; }
    if (inp.pressed.has('camera')) this.toggleCamera();
    this.stateT += dt;

    const liveClock = !this.practice && this.conversion === null && (this.state === 'playcall' || this.state === 'presnap' || this.state === 'live');
    if (liveClock) {
      this.rules.tick(dt);
      if (this.rules.clockRunning) this.stats.teams[this.rules.possession].possession += dt;
    }
    if (this.playClock !== null && (this.state === 'playcall' || this.state === 'presnap')) {
      this.playClock -= dt;
      if (this.playClock <= 0) { this.delayOfGame(); }
    }
    if ((this.state === 'playcall' || this.state === 'presnap') && inp.pressed.has('timeout')) this.userTimeout();

    switch (this.state) {
      case 'intro':
        if (this.stateT > 3.2 || (this.stateT > 0.4 && inp.pressed.has('primary'))) {
          const rec = this.teams[this.rules.kickReceiver];
          this.hud.banner('SORTEO', `${rec.city} ${rec.name} recibirá el kickoff`, 'blue', 1700);
          this.enter('kickoff');
        }
        break;
      case 'kickoff':
        if (this.stateT > 1.1) this.startReturn('kickoff');
        break;
      case 'playcall':
        if (!this.practice && this.rules.quarterOver) { this.hud.overlay(null); this.navCleanup?.(); this.endQuarter(); }
        break;
      case 'presnap': this.updatePresnap(); break;
      case 'live': this.updateLive(dt); break;
      case 'post': this.updatePost(); break;
      case 'replay': this.updateReplay(dt); break;
      case 'kick': this.updateKick(dt); break;
      default: break;
    }
    this.updateHud();
    this.render(dt);
  }

  // =========================================================== play calling
  private situation(team: TeamIdx): Situation {
    return {
      down: this.rules.down, toGo: this.rules.toGo, ballOn: this.rules.ballOn,
      scoreDiff: this.rules.score[team] - this.rules.score[other(team)], secondsLeft: this.rules.clock, quarter: this.rules.quarter,
    };
  }

  private toPlaycall() {
    if (this.destroyed) return;
    this.ctx.renderer.setPlayArt(null);
    this.presnapMenu = false;
    this.engine = null;
    this.kickSt = null;
    if (!this.practice) {
      if (this.rules.gameOver) { this.finish(); return; }
      if (this.rules.quarterOver && this.conversion === null) { this.endQuarter(); return; }
      if (this.rules.down === 4 && !this.fourthDecided && this.conversion === null) { this.fourthDown(); return; }
      this.cpuTimeoutCheck();
    }
    this.fourthDecided = false;
    if (!this.practice && this.rules.down === 3 && this.conversion === null) this.commentate('thirdDown', {}, 0);
    this.enter('playcall');
    const off = this.conversion ?? this.rules.possession;
    const userOff = off === this.user;
    this.playClock = userOff && !this.practice ? 30 : null;
    const cpuSit = this.situation(this.cpu);
    if (userOff) this.defCall = cpuDefenseCall(cpuSit, this.rng, this.cfg.difficulty, this.userCalls >= 4 ? this.userPass / this.userCalls : null);
    else this.offPlay = this.conversion !== null ? cpuOffensePlay({ ...cpuSit, toGo: 2, down: 3 }, this.teams[this.cpu].style.passBias, this.rng) : cpuOffensePlay(cpuSit, this.teams[this.cpu].style.passBias, this.rng);
    if (this.drill === 'receiving') { this.offPlay = this.rng.pick(OFF_PLAYS.filter((p) => p.type === 'pass')); this.beginPresnap(); return; }
    this.showPlaycall(userOff);
  }

  private pcTab = 'sug';
  private snapAt = Infinity;
  private queuedThrow: { idx: number; lob: boolean } | null = null;
  private edgeBuf: Partial<ControlInput> = {};

  private showPlaycall(offense: boolean) {
    const sitText = this.conversion !== null ? 'CONVERSIÓN DE 2 PUNTOS' : `${this.rules.downText()} · ${this.spotLabel()}${this.practice ? '' : ` · Q${Math.min(this.rules.quarter, 5) === 5 ? 'OT' : this.rules.quarter} ${fmtClock(this.rules.clock)}`}`;
    // Madden-style: pick a formation (or the suggested plays), then the play
    const suggested = this.conversion !== null ? suggestPlays(3, 2, 98) : suggestPlays(this.rules.down, this.rules.toGo, this.rules.ballOn);
    const filters: { id: string; label: string }[] = [{ id: 'sug', label: '★ SUGERIDAS' }, ...FORMATIONS.map((f) => ({ id: f.id, label: f.name.toUpperCase() }))];
    if (!filters.some((f) => f.id === this.pcTab)) this.pcTab = 'sug';
    const entries: { p: OffPlay | DefCall; i: number }[] = offense
      ? OFF_PLAYS.map((p, i) => ({ p, i })).filter((x) => (this.pcTab === 'sug' ? suggested.includes(x.p.id) : formationOf(x.p as OffPlay) === this.pcTab))
      : DEF_CALLS.map((p, i) => ({ p, i }));
    if (offense && this.pcTab === 'sug') entries.sort((a, b) => suggested.indexOf(a.p.id) - suggested.indexOf(b.p.id));
    const grid = h('div', { class: 'pc-grid' });
    entries.forEach(({ p, i }, n) => {
      const card = h('button', { class: `pc-card ${offense && this.pcTab === 'sug' && n === 0 ? 'top-pick' : ''}`, 'data-nav': true, html: `
        <div class="pc-top"><span class="pc-tag">${offense && this.pcTab === 'sug' ? `${(p as OffPlay).type === 'run' ? 'CARRERA' : 'PASE'} · ${FORMATIONS.find((f) => f.id === formationOf(p as OffPlay))!.name}` : p.tag}</span><span class="pc-key">${n + 1}</span></div>
        ${offense ? offenseSVG(p as OffPlay) : defenseSVG(p as DefCall)}
        <div class="pc-name">${p.name}</div><div class="pc-desc">${p.desc}</div>` });
      card.addEventListener('click', () => this.pickPlay(offense, i));
      card.addEventListener('mouseenter', () => card.focus({ preventScroll: true }));
      grid.append(card);
    });
    const setTab = (t: string) => { if (t === this.pcTab) return; this.pcTab = t; audio.ui('move'); this.showPlaycall(offense); };
    const tabs = offense ? h('div', { class: 'pc-tabs' }, this.hud.touch ? '' : h('kbd', {}, 'Q'), ...filters.map((f) => {
      const b = h('button', { class: `pc-tab ${this.pcTab === f.id ? 'on' : ''}` }, f.label);
      b.addEventListener('click', () => setTab(f.id));
      return b;
    }), this.hud.touch ? '' : h('kbd', {}, 'E')) : '';
    const toBtn = h('button', { class: 'ghost-btn', 'data-nav': true }, `Tiempo muerto (${this.rules.timeouts[this.user]})`);
    toBtn.addEventListener('click', () => this.userTimeout());
    const panel = h('div', { class: 'playcall' },
      h('div', { class: 'pc-head' },
        h('div', {}, h('div', { class: 'pc-kicker' }, offense ? 'ATAQUE · FORMACIÓN Y JUGADA' : 'DEFENSA · ELIGE TU COBERTURA'), h('div', { class: 'pc-sit' }, sitText)),
        h('div', { class: 'pc-actions' }, !this.practice ? toBtn : '', this.lastCallLine ? h('span', { class: 'pc-last' }, this.lastCallLine) : '')),
      this.tutorialLine(), tabs, grid);
    this.hud.overlay(panel, 'bottom');
    this.navCleanup?.();
    this.navCleanup = navList(grid, { cols: window.innerWidth > 900 ? 4 : 2 });
    const keyPick = (e: KeyboardEvent) => {
      if (this.state !== 'playcall' || !panel.isConnected) { window.removeEventListener('keydown', keyPick); return; }
      if (offense && (e.code === 'KeyQ' || e.code === 'KeyE')) {
        window.removeEventListener('keydown', keyPick);
        const i = filters.findIndex((f) => f.id === this.pcTab);
        setTab(filters[(i + (e.code === 'KeyE' ? 1 : filters.length - 1)) % filters.length].id);
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= entries.length) { e.preventDefault(); window.removeEventListener('keydown', keyPick); this.pickPlay(offense, entries[n - 1].i); }
    };
    window.addEventListener('keydown', keyPick);
    (grid.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
    this.hud.setTouchButtons([]);
    this.hud.hints(offense
      ? [[`1-${entries.length}`, 'Elegir jugada'], ['Q / E', 'Cambiar formación'], ['↑↓←→', 'Navegar'], ['T', 'Tiempo muerto']]
      : [[`1-${entries.length}`, 'Elegir cobertura'], ['↑↓←→', 'Navegar'], ['T', 'Tiempo muerto'], ['ESC', 'Pausa']]);
  }

  private pickPlay(offense: boolean, idx: number) {
    if (this.state !== 'playcall') return;
    audio.ui('select');
    if (offense) { this.tutorialTick('pick'); if (OFF_PLAYS[idx].type === 'run') this.tutorialTick('runpick'); }
    if (offense) {
      this.offPlay = OFF_PLAYS[idx];
      this.userCalls++; if (this.offPlay.type === 'pass') this.userPass++;
    } else this.defCall = DEF_CALLS[idx];
    this.hud.overlay(null);
    this.navCleanup?.(); this.navCleanup = null;
    this.ctx.input.clear();
    // CPU offense huddle runs clock
    if (!offense && !this.practice && this.rules.clockRunning && this.conversion === null) {
      const s = this.situation(this.cpu);
      const hurry = (s.quarter === 2 || s.quarter >= 4) && s.secondsLeft < 120 && s.scoreDiff <= 0;
      const burn = (s.quarter >= 4 && s.scoreDiff > 0) ? this.rng.range(14, 24) : hurry ? this.rng.range(2, 5) : this.rng.range(7, 15);
      this.stats.teams[this.rules.possession].possession += Math.min(burn, this.rules.clock);
      this.rules.clock = Math.max(0, this.rules.clock - burn);
      if (this.rules.quarterOver) { this.endQuarter(); return; }
    }
    this.beginPresnap();
  }

  private beginPresnap() {
    const off = this.conversion ?? this.rules.possession;
    const def = other(off);
    const ballYL = this.conversion !== null ? 98 : this.rules.ballOn;
    const ballZ = this.conversion !== null ? 0 : this.rules.ballZ;
    const role = this.drill === 'receiving' ? 'wr' : 'auto';
    this.engine = new PlayEngine({
      ballYL, ballZ, dir: this.rules.dir(off), offTeam: off, defTeam: def,
      off: this.starters[off].off, def: this.starters[def].def, play: this.offPlay, call: this.defCall,
      humanTeam: this.user, humanRole: role, difficulty: this.cfg.difficulty, fatigue: this.fatigue, rng: this.rng, passAssist: save.settings.assist ?? 1,
    });
    this.lastCallLine = off === this.user ? `Defensa rival: ${this.defCall.name}` : `Ataque rival: ${this.offPlay.name}`;
    this.viewDir = off === this.user ? this.engine.dir : (-this.engine.dir as 1 | -1);
    this.enter('presnap');
    this.cpuSnapAt = off === this.user && role === 'auto' ? Infinity : 1.6;
    this.qbBallAt = Infinity;
    const r = this.ctx.renderer;
    r.rig.setMode(this.camMode, false);
    const fdX = this.conversion !== null ? null : this.rules.worldX(off, Math.min(100, this.rules.lineToGain));
    r.stadium.setMarkers(this.engine.losX, this.conversion !== null || this.rules.goalToGo ? null : fdX);
    audio.setHype(0.55);
    if (this.drill === 'tutorial') this.renderTutorial();
    this.updatePlayArt();
  }

  private updatePresnap() {
    const e = this.engine!;
    const inp = this.ctx.input;
    e.step(EMPTY_INPUT);
    if (this.presnapMenu) return; // audible / hot route / adjustment menu open
    if (inp.pressed.has('switch') && e.defUser) { e.switchDefender(); this.tutorialTick('switch'); }
    const userOff = e.offTeam === this.user && this.drill !== 'receiving';
    if (userOff) {
      if (inp.pressed.has('audible')) { this.audibleMenu(); return; }
      if (inp.pressed.has('hotroute') && e.play.type === 'pass') { this.hotRouteMenu(); return; }
      if (inp.pressed.has('primary') && this.stateT > 0.25) this.doSnap();
    } else {
      if (inp.pressed.has('audible') || inp.pressed.has('hotroute')) { this.defenseAdjustMenu(); return; }
      if (this.stateT >= this.cpuSnapAt || (inp.pressed.has('primary') && this.stateT > 0.5)) this.doSnap();
    }
  }

  // ---------------------------------------------------------------- pre-snap menus (audibles, hot routes, adjustments)
  private presnapMenu = false;

  private quickMenu(title: string, sub: string, options: { label: string; desc: string; icon?: string; fn: () => void }[], back?: () => void) {
    this.presnapMenu = true;
    const wrap = h('div', { class: 'choice quick' }, h('div', { class: 'ch-title' }, title), h('div', { class: 'ch-sub' }, sub));
    const row = h('div', { class: 'ch-row' });
    const close = () => { this.presnapMenu = false; this.hud.overlay(null); this.navCleanup?.(); this.navCleanup = null; this.ctx.input.clear(); this.cpuSnapAt = Math.max(this.cpuSnapAt, this.stateT + 1.2); };
    options.forEach((o, i) => {
      const b = h('button', { class: 'ch-btn', 'data-nav': true, html: `<span class="ch-k">${i + 1}</span>${o.icon ?? ''}<strong>${o.label}</strong><small>${o.desc}</small>` });
      b.addEventListener('click', () => { audio.ui('select'); close(); o.fn(); });
      row.append(b);
    });
    const cancel = h('button', { class: 'ghost-btn', 'data-nav': true }, back ? '‹ Volver' : 'Cancelar');
    cancel.addEventListener('click', () => { audio.ui('back'); close(); back?.(); });
    wrap.append(row, h('div', { class: 'sm-actions' }, cancel));
    this.hud.overlay(wrap, 'center');
    this.navCleanup?.();
    this.navCleanup = navList(wrap, { cols: Math.min(options.length, 4), onBack: () => { close(); back?.(); } });
    const keyPick = (ev: KeyboardEvent) => {
      if (!this.presnapMenu || !wrap.isConnected) { window.removeEventListener('keydown', keyPick); return; }
      const n = Number(ev.key);
      if (n >= 1 && n <= options.length) { ev.preventDefault(); window.removeEventListener('keydown', keyPick); (row.children[n - 1] as HTMLElement).click(); }
    };
    window.addEventListener('keydown', keyPick);
    (row.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
    this.hud.setTouchButtons([]);
  }

  private audibleMenu() {
    const e = this.engine!;
    const f = formationOf(e.play);
    const same = OFF_PLAYS.filter((p) => formationOf(p) === f && p.id !== e.play.id);
    this.quickMenu('AUDIBLE', `Cambia la jugada sin salir de ${FORMATIONS.find((x) => x.id === f)!.name}`, same.map((p) => ({
      label: p.name, desc: `${p.type === 'run' ? 'Carrera' : 'Pase'} · ${p.tag}`,
      fn: () => { this.offPlay = p; this.userCalls++; if (p.type === 'pass') this.userPass++; const t = this.stateT; this.beginPresnap(); this.stateT = t; this.hud.toast(`AUDIBLE: ${p.name}`); },
    })));
  }

  private hotRouteMenu() {
    const e = this.engine!;
    const targets = RECEIVER_SLOTS.map((slot, i) => ({ slot, i, p: e.receivers.find((r) => r.slot === slot) })).filter((x) => x.p);
    this.quickMenu('HOT ROUTE', 'Elige el receptor', targets.map(({ slot, i }) => ({
      label: slot === 'W' && formationOf(e.play) === 'iform' ? 'FB' : RECEIVER_LABELS[slot], desc: ['Abierto izq.', 'Abierto der.', 'Slot', 'Tight end', 'Corredor'][i], icon: `<span class="ch-pad" style="--ic:${PAD_SHAPES[PAD_ORDER[i]].color}">${PAD_ORDER[i] === 'r1' ? 'R1' : padGlyph(PAD_ORDER[i])}</span>`,
      fn: () => {
        const routes: [Parameters<PlayEngine['setHotRoute']>[1], string, string][] = [['go', 'GO', 'Vertical profundo'], ['slant', 'SLANT', 'Corte rápido hacia dentro'], ['out', 'OUT', 'Hacia la banda a 8 yd'], ['in', 'IN / DIG', 'Hacia el centro a 10 yd'], ['curl', 'CURL', 'Para y vuelve a 9 yd'], ['flat', 'FLAT', 'Salida rápida al lateral'], ['block', 'BLOQUEAR', 'Se queda a proteger']];
        this.quickMenu(`HOT ROUTE · ${RECEIVER_LABELS[slot]}`, 'Nueva ruta', routes.map(([k, label, desc]) => ({ label, desc, fn: () => { e.setHotRoute(slot, k); this.updatePlayArt(); this.hud.toast(`HOT ROUTE: ${label}`); } })), () => this.hotRouteMenu());
      },
    })));
  }

  private defenseAdjustMenu() {
    const e = this.engine!;
    this.quickMenu('AJUSTES DEFENSIVOS', 'Antes del snap', [
      { label: 'CAMBIAR COBERTURA', desc: 'Audible defensivo', fn: () => this.quickMenu('AUDIBLE DEFENSIVO', 'Nueva cobertura', DEF_CALLS.filter((c) => c.id !== e.call.id).map((c) => ({ label: c.name, desc: c.tag, fn: () => { this.defCall = c; const t = this.stateT; this.beginPresnap(); this.stateT = t; this.hud.toast(`AUDIBLE: ${c.name}`); } })), () => this.defenseAdjustMenu()) },
      { label: 'BLITZ DEL MIKE', desc: 'El LB central va a por el QB', fn: () => { e.adjustDefense('blitz'); this.hud.toast('BLITZ DEL MIKE'); } },
      { label: 'PRESS', desc: 'Cornerbacks pegados a los receptores', fn: () => { e.adjustDefense('press'); this.hud.toast('PRESS'); } },
    ]);
  }

  /** Draws the user's routes on the grass before the snap. */
  private updatePlayArt() {
    const e = this.engine;
    const r = this.ctx.renderer;
    if (!e || this.state !== 'presnap' || e.offTeam !== this.user) { r.setPlayArt(null); return; }
    const lines: { pts: { x: number; z: number }[]; color: string; block?: boolean }[] = [];
    RECEIVER_SLOTS.forEach((slot, i) => {
      const p = e.receivers.find((x) => x.slot === slot);
      if (!p || !p.route.length) return;
      lines.push({ pts: [p.home, ...p.route], color: p === e.runner ? '#ffd23f' : PAD_SHAPES[PAD_ORDER[i]].color, block: p.routeBlock });
    });
    if (e.runner === e.qb) lines.push({ pts: [e.qb.home, ...e.qb.route], color: '#ffd23f' });
    r.setPlayArt(lines);
  }

  private doSnap() {
    const e = this.engine!;
    if (!this.practice && this.conversion === null) {
      // pre-snap penalties
      if (this.rng.next() < 0.012) {
        const defense = e.offTeam === this.user ? 'defensa rival' : 'tu defensa';
        this.flag('OFFSIDE', `${defense} · +5 yardas, se repite el down`, 5);
        return;
      }
      if (e.offTeam === this.cpu && this.rng.next() < 0.01) { this.flag('FALSE START', 'Ataque rival · -5 yardas', -5); return; }
    }
    e.snap();
    this.edgeBuf = {};
    this.ctx.renderer.setPlayArt(null);
    this.snapAt = performance.now() / 1000;
    this.queuedThrow = null;
    this.tutorialTick('snap');
    if (!this.practice && this.conversion === null) this.rules.clockRunning = true;
    this.playClock = null;
    this.enter('live');
    this.acc = 0;
    audio.setHype(0.7);
  }

  private flag(title: string, sub: string, yards: number, autoFirst = false) {
    audio.whistle();
    const y = this.rules.applyPenalty(yards, autoFirst);
    const offended = yards > 0 ? this.rules.possession : other(this.rules.possession);
    this.stats.teams[other(offended)].penalties++;
    this.stats.teams[other(offended)].penaltyYds += Math.abs(y);
    this.flagShown = true;
    this.hud.banner(`🚩 ${title}`, sub, 'gold', 2200);
    this.engine = null;
    window.setTimeout(() => { if (!this.destroyed) { this.flagShown = false; } }, 2500);
    this.toPlaycall();
  }

  private delayOfGame() {
    this.playClock = null;
    this.hud.overlay(null);
    this.navCleanup?.();
    this.flag('DELAY OF GAME', 'Se agotó el reloj de jugada · -5 yardas', -5);
  }

  private userTimeout() {
    if (this.practice) return;
    if (this.rules.callTimeout(this.user)) {
      audio.whistle();
      this.hud.banner('TIEMPO MUERTO', `${this.teams[this.user].name} · quedan ${this.rules.timeouts[this.user]}`, 'white', 1600);
      if (this.playClock !== null) this.playClock = 30;
      this.updateScoreboard();
    } else this.hud.toast(this.rules.timeouts[this.user] <= 0 ? 'Sin tiempos muertos' : 'El reloj ya está detenido');
  }

  private cpuTimeoutCheck() {
    const r = this.rules;
    if (!r.clockRunning || r.timeouts[this.cpu] <= 0) return;
    const late = (r.quarter === 2 || r.quarter >= 4) && r.clock < 110 && r.clock > 3;
    const trailing = r.score[this.cpu] < r.score[this.user];
    const cpuHasBall = r.possession === this.cpu;
    if (late && (cpuHasBall ? trailing : (trailing || r.quarter === 2))) {
      if (r.callTimeout(this.cpu)) {
        audio.whistle();
        this.hud.banner('TIEMPO MUERTO', `${this.teams[this.cpu].name} detiene el reloj`, 'white', 1500);
      }
    }
  }

  // =========================================================== live play
  private buildControl(): ControlInput {
    const inp = this.ctx.input;
    const m = inp.move();
    const { fwd, right } = this.ctx.renderer.rig.basis();
    const move: V2 = { x: right.x * m.x + fwd.x * m.y, z: right.z * m.x + fwd.z * m.y };
    let throwIdx = -1, lob = false;
    // passes fire on PRESS (instant response); the engine picks bullet vs touch pass by depth
    THROW_ORDER.forEach((act, idx) => {
      if (!inp.pressed.has(act) || this.snapAt === Infinity) return;
      // pressed before the QB even had the ball: keep it and throw as soon as he does
      if (this.engine && this.engine.ballPhase === 'snap') this.queuedThrow = { idx, lob: false };
      else throwIdx = idx;
    });
    if (throwIdx < 0 && this.queuedThrow && this.engine?.ballPhase === 'pocket') { throwIdx = this.queuedThrow.idx; lob = this.queuedThrow.lob; this.queuedThrow = null; }
    if (this.engine && this.engine.ballPhase !== 'snap' && this.engine.ballPhase !== 'pocket') this.queuedThrow = null;
    return {
      // touch: pushing the stick all the way is a sprint (no extra button needed)
      move, sprint: inp.isDown('sprint') || (inp.lastDevice === 'touch' && Math.hypot(m.x, m.y) > 0.86),
      throwIdx, lob,
      juke: inp.pressed.has('juke'), spin: inp.pressed.has('spin'),
      slide: inp.pressed.has('slide'), stiff: inp.pressed.has('stiff'),
      truck: inp.pressed.has('truck'), hurdle: inp.pressed.has('hurdle'), protect: inp.isDown('protect'),
      hitstick: inp.pressed.has('hitstick'), strip: inp.pressed.has('strip'),
      dive: inp.pressed.has('primary'), swat: inp.pressed.has('swat'), switchP: inp.pressed.has('switch'),
    };
  }

  private updateLive(dt: number) {
    const e = this.engine!;
    if (e.ballPhase === 'pocket' && this.qbBallAt === Infinity) this.qbBallAt = performance.now() / 1000;
    let ctl = this.buildControl();
    // edge actions are buffered until a simulation step actually consumes them
    // (on 90-120 Hz screens some frames run zero steps; without this, taps were lost)
    const EDGES = ['juke', 'spin', 'slide', 'stiff', 'truck', 'hurdle', 'hitstick', 'strip', 'dive', 'swat', 'switchP'] as const;
    const buf = this.edgeBuf;
    for (const k of EDGES) if (ctl[k]) buf[k] = true;
    if (ctl.throwIdx >= 0) { buf.throwIdx = ctl.throwIdx; buf.lob = ctl.lob; }
    ctl = { ...ctl, ...buf };
    if (ctl.throwIdx >= 0) this.tutorialTick('throw');
    if (ctl.dive && e.user && e.user.side === 'def') this.tutorialTick('dive');
    if (ctl.switchP) this.tutorialTick('switch');
    if (ctl.sprint && e.user && e.carrier === e.user && e.user !== e.qb && Math.hypot(ctl.move.x, ctl.move.z) > 0.3) this.tutorialTick('sprint');
    this.acc += dt;
    let first = true;
    while (this.acc >= e.dt && e.phase === 'live') {
      e.step(ctl);
      this.acc -= e.dt;
      if (first) { ctl = { ...ctl, throwIdx: -1, juke: false, spin: false, slide: false, stiff: false, truck: false, hurdle: false, hitstick: false, strip: false, dive: false, swat: false, switchP: false }; this.edgeBuf = {}; first = false; }
    }
    this.handleEvents();
    if (e.phase === 'dead') this.onPlayDead();
  }

  private handleEvents() {
    const e = this.engine!;
    const r = this.ctx.renderer;
    for (const ev of e.events) {
      const p = ev.id ? e.players.find((q) => q.info.id === ev.id) : null;
      switch (ev.type) {
        case 'throw': audio.throwWhoosh(); break;
        case 'catch': audio.pop(); audio.roar(0.3); if (p && p.team === this.user) this.tutorialTick('catch'); break;
        case 'stiff': if (p?.human) this.hud.toast('STIFF ARM'); break;
        case 'truck': if (p?.human) this.hud.toast('TRUCK'); this.commentate('truck', {}, 0); break;
        case 'hurdle': if (p?.human) this.hud.toast('HURDLE'); break;
        case 'hitstick': this.commentate('hitstick', {}, 1); audio.hit(1.5); r.rig.bump(0.6); audio.roar(0.7); this.hud.toast('¡HIT STICK!'); break;
        case 'strip': this.hud.toast('¡BALÓN ARRANCADO!'); break;
        case 'dive': audio.hit(0.4); break;
        case 'drop': this.hud.toast('¡Se le cayó!'); break;
        case 'kick': break;
        case 'faircatch': this.hud.toast('FAIR CATCH'); break;
        case 'deflect': audio.pop(); this.hud.toast('¡PASE DESVIADO!'); audio.roar(0.4); break;
        case 'int': this.commentate('int', { player: p ? `${p.info.first} ${p.info.last}` : '' }, 2); audio.sting(false); audio.roar(1); r.rig.bump(0.3); this.hud.banner('¡INTERCEPCIÓN!', p ? `${playerName(p.info)} · ${this.teams[p.team].name}` : '', 'red', 1800); break;
        case 'tackle': audio.hit(1); r.rig.bump(0.25); break;
        case 'sack': this.commentate('sack', { player: p ? p.info.last : '' }, 1); audio.hit(1.3); r.rig.bump(0.45); audio.roar(0.8); this.hud.banner('¡SACK!', p ? playerName(p.info) : '', 'red', 1500); break;
        case 'broken': audio.hit(0.6); this.hud.toast('¡TACKLE ROTO!'); audio.roar(0.4); break;
        case 'fumble': this.commentate('fumble', {}, 2); audio.hit(1.1); audio.roar(0.9); this.hud.banner('¡FUMBLE!', 'Balón suelto', 'red', 1500); break;
        case 'recover': this.hud.toast(p && p.team !== e.offTeam ? '¡La defensa recupera!' : 'El ataque recupera'); break;
        case 'juke': case 'spin': if (p?.human) this.tutorialTick('juke'); break;
        case 'handoff': break;
        default: break;
      }
    }
    e.events.length = 0;
  }

  private onPlayDead() {
    const e = this.engine!;
    const rep = e.report!;
    this.report = rep;
    this.enter('post');
    audio.whistle();
    audio.setHype(0.45);
    const o = rep.outcome;
    if (e.kickReturn) { this.onReturnDead(e, rep); return; }
    const offTeam = e.offTeam;
    this.scorerId = o.kind === 'td' ? e.carrier?.info.id ?? null : null;
    // fatigue
    for (const p of e.players) {
      const f = this.fatigue.get(p.info.id) ?? 0;
      this.fatigue.set(p.info.id, clamp(f + Math.min(e.time, 10) * 0.012 * (1.3 - p.a.stamina / 100), 0, 0.6));
    }
    for (const [id, f] of this.fatigue) if (!e.players.some((p) => p.info.id === id)) this.fatigue.set(id, Math.max(0, f - 0.1));

    if (this.practice) { this.onDrillPlayDead(rep); return; }

    if (this.conversion !== null) {
      const team = this.conversion;
      const good = o.kind === 'td' && o.possessor === team;
      const upd = this.rules.applyConversion(team, good ? 2 : 0);
      this.conversion = null;
      this.pendingNext = upd.next;
      if (good) { audio.horn(); audio.roar(1); this.hud.banner('¡CONVERSIÓN BUENA!', `+2 · ${this.teams[team].name}`, 'gold', 2200); }
      else this.hud.banner('CONVERSIÓN FALLIDA', '', 'white', 1800);
      this.postDur = 2.4;
      this.updateScoreboard();
      return;
    }

    // post-play penalties
    const turnover = o.possessor !== offTeam;
    if (rep.holdCandidate && !turnover && o.kind !== 'incomplete' && rep.gain > 4 && this.rng.next() < 0.035) {
      this.stats.teams[offTeam].penalties++;
      const y = this.rules.applyPenalty(-10);
      this.stats.teams[offTeam].penaltyYds += Math.abs(y);
      this.hud.banner('🚩 HOLDING', `Ataque · ${y} yardas${o.kind === 'td' ? ' · ¡TOUCHDOWN ANULADO!' : ''}, se repite el down`, 'gold', 2600);
      this.flagShown = true;
      this.pendingNext = 'play';
      this.postDur = 2.6;
      this.rules.clockRunning = false;
      return;
    }
    if (rep.dpiCandidate && o.kind === 'incomplete') {
      this.stats.teams[other(offTeam)].penalties++;
      const y = this.rules.applyPenalty(15, true);
      this.stats.teams[other(offTeam)].penaltyYds += y;
      this.hud.banner('🚩 INTERFERENCIA DE PASE', `Defensa · +${y} yardas, primer down automático`, 'gold', 2600);
      this.flagShown = true;
      this.pendingNext = 'play';
      this.postDur = 2.6;
      return;
    }

    const wasThird = this.rules.down === 3;
    const prevBallOn = this.rules.ballOn;
    const upd = this.rules.applyOutcome(o);
    this.stats.record(rep, offTeam, upd.events.includes('touchdown'));
    if (wasThird) { this.stats.teams[offTeam].thirdAtt++; if (upd.events.includes('firstDown') || upd.events.includes('touchdown')) this.stats.teams[offTeam].thirdConv++; }
    if (upd.events.includes('firstDown')) this.stats.teams[offTeam].firstDowns++;
    this.pendingNext = upd.next;
    this.postDur = 2.3;
    this.announce(upd.events, rep, prevBallOn, offTeam);
    this.updateScoreboard();
  }

  private announce(events: RuleEvent[], rep: PlayReport, prevBallOn: number, offTeam: TeamIdx) {
    const o = rep.outcome;
    const r = this.ctx.renderer;
    if (events.includes('touchdown')) {
      const t = this.teams[o.possessor];
      const sc = this.engine?.carrier;
      this.commentate('td', { player: sc ? `${sc.info.first} ${sc.info.last}` : t.name, team: t.name }, 2);
      this.celebrateTeam();
      audio.horn(); audio.roar(1.4);
      r.stadium.celebrate(t.secondary);
      r.rig.setMode('celebrate', false);
      this.hud.banner('TOUCHDOWN', `${t.city} ${t.name}`, 'gold', 3200);
      this.postDur = 3.4;
      return;
    }
    if (events.includes('safety')) { this.commentate('safety', {}, 2); audio.roar(1); this.hud.banner('SAFETY', `+2 · ${this.teams[other(o.possessor)].name}`, 'red', 2600); return; }
    if (events.includes('turnoverOnDowns')) { this.commentate('downs', {}, 1); audio.sting(false); this.hud.banner('PÉRDIDA EN DOWNS', `Balón para ${this.teams[this.rules.possession].name}`, 'red', 2200); return; }
    if (events.includes('touchback')) { this.hud.banner('TOUCHBACK', `${this.teams[o.possessor].name} en su 20`, 'white', 1800); return; }
    if (rep.interception || rep.fumbleLost) { this.hud.toast(`Balón para ${this.teams[o.possessor].name} en ${this.spotLabel()}`, 2200); return; }
    if (o.kind === 'incomplete') { this.commentate('incomplete', {}, 0); if (!rep.deflected) this.hud.toast(rep.throwAway ? 'Balón tirado fuera' : 'INCOMPLETO'); return; }
    const gain = Math.round(o.spot - prevBallOn);
    if (gain >= 20) this.commentate('bigPlay', { yards: gain }, 1);
    else if (events.includes('firstDown')) this.commentate('firstDown', {}, 0);
    if (events.includes('firstDown')) { audio.sting(true); audio.roar(0.6); this.hud.banner('PRIMER DOWN', `${gain >= 0 ? '+' : ''}${gain} yardas`, 'blue', 1700); return; }
    this.hud.toast(`${gain >= 0 ? '+' : ''}${gain} YARDAS${rep.sack ? ' · SACK' : ''}`);
    void offTeam;
  }

  private updatePost() {
    const e = this.engine;
    if (e) { e.step(EMPTY_INPUT); this.handleEvents(); }
    const inp = this.ctx.input;
    const canReplay = !!e && e.frames.length > 20;
    if (canReplay && inp.pressed.has('replay')) { this.startReplay(); return; }
    const autoReplay = !this.practice && this.report?.outcome.kind === 'td' && !this.flagShown && canReplay;
    if (this.stateT > this.postDur || (this.stateT > 0.8 && inp.pressed.has('primary'))) {
      if (autoReplay && this.state === 'post' && this.replayFrames !== e!.frames) { this.startReplay(); return; }
      this.afterPost();
    }
  }

  private startReplay() {
    if (!this.engine) return;
    this.replayFrames = this.engine.frames;
    this.replayT = 0;
    this.enter('replay');
    this.ctx.renderer.rig.setMode('replay', true);
    this.hud.banner('REPETICIÓN', 'ESPACIO para saltar', 'white', 1400);
  }

  private updateReplay(dt: number) {
    this.replayT += dt * 0.85;
    const idx = Math.floor(this.replayT * 30);
    if (idx >= this.replayFrames.length - 1 || (this.stateT > 0.4 && this.ctx.input.pressed.has('primary'))) {
      this.ctx.renderer.rig.setMode(this.camMode, true);
      this.afterPost();
    }
  }

  private afterPost() {
    this.flagShown = false;
    this.ctx.renderer.rig.setMode(this.camMode, false);
    if (this.practice) { this.drillNext(); return; }
    switch (this.pendingNext) {
      case 'pat': this.patChoice(); break;
      case 'kickoff': this.enter('kickoff'); break;
      case 'gameOver': this.finish(); break;
      default: this.toPlaycall();
    }
  }

  // =========================================================== special teams
  /** Narrator hook (respects the settings toggle). */
  private commentate(key: NarrKey, vars: Record<string, string | number> = {}, priority = 1) {
    narrator.enabled = save.settings.narrator !== false;
    narrator.voice = save.settings.narratorVoice !== false;
    narrator.say(key, vars, priority);
  }
  private scoreLine() { const [h2, a2] = this.rules.score; return `${this.cfg.away.name} ${a2}, ${this.cfg.home.name} ${h2}`; }

  /** Teammates sprint to the scorer and jump with him. */
  private celebrateTeam() {
    const e = this.engine;
    const sc = e?.carrier;
    if (!e || !sc) return;
    const mates = e.players.filter((p) => p.team === sc.team && p !== sc).sort((a, b) => dist(a.pos, sc.pos) - dist(b.pos, sc.pos)).slice(0, 5);
    mates.forEach((m, i) => { m.celebrate = true; m.down = false; m.stun = 0; m.celebrateTo = { x: sc.pos.x + Math.cos(i * 1.26) * 1.6, z: sc.pos.z + Math.sin(i * 1.26) * 1.6 }; });
  }

  // =========================================================== kick returns
  private returnKind: 'kickoff' | 'punt' | null = null;

  /** Live kickoff / punt: you return it (or cover it). */
  private startReturn(kind: 'kickoff' | 'punt') {
    const receiving = kind === 'kickoff' ? this.rules.kickReceiver : other(this.rules.possession);
    const kicking = other(receiving);
    const k = this.starters[kicking].k;
    let kickFromYL: number, landYL: number, hang: number;
    if (kind === 'kickoff') {
      kickFromYL = 65;
      landYL = Math.round(this.rng.range(-5, 9) - (k.attrs.throwPower - 80) * 0.15);
      hang = this.rng.range(3.6, 4.1);
    } else {
      const L = this.rules.ballOn; // punting team's spot
      const gross = Math.round(38 + k.attrs.throwPower * 0.1 + this.rng.range(-6, 7));
      kickFromYL = 100 - L + 14;
      landYL = 100 - (L + gross);
      hang = this.rng.range(3.9, 4.6);
      if (landYL <= 0) { // into the end zone: touchback, no return
        const upd = this.rules.applyPunt(gross);
        this.pendingNext = upd.next;
        audio.kick();
        this.hud.banner('DESPEJE', `${gross} yardas · Touchback`, 'white', 2000);
        this.engine = null;
        this.enter('post');
        this.postDur = 1.8;
        return;
      }
    }
    this.returnKind = kind;
    this.engine = new PlayEngine({
      ballYL: 30, ballZ: 0, dir: this.rules.dir(receiving), offTeam: receiving, defTeam: kicking,
      off: this.starters[receiving].off, def: this.starters[kicking].def, play: OFF_PLAYS.find((p) => p.id === 'slants')!, call: DEF_CALLS[0],
      humanTeam: this.user, humanRole: 'auto', difficulty: this.cfg.difficulty, fatigue: this.fatigue, rng: this.rng,
    });
    this.engine.setupReturn(kind, kickFromYL, landYL, this.rng.range(-7, 7), hang);
    this.edgeBuf = {};
    this.snapAt = performance.now() / 1000;
    this.viewDir = receiving === this.user ? this.engine.dir : (-this.engine.dir as 1 | -1);
    this.ctx.renderer.stadium.setMarkers(null, null);
    this.ctx.renderer.rig.setMode(this.camMode, false);
    this.enter('live');
    this.acc = 0;
    audio.kick(); audio.roar(0.5);
    const rec = this.teams[receiving];
    this.hud.banner(kind === 'kickoff' ? 'KICKOFF' : 'DESPEJE', receiving === this.user ? `Devuelve con ${rec.name} · ✕ / ESPACIO: fair catch o rodilla` : `${rec.name} devuelve · ¡a cubrir!`, 'white', 2200);
    this.commentate(kind === 'kickoff' ? 'kickoff' : 'punt', { team: rec.name });
  }

  private onReturnDead(e: PlayEngine, rep: PlayReport) {
    const o = rep.outcome;
    const kind = this.returnKind ?? 'kickoff';
    this.returnKind = null;
    this.postDur = 2.2;
    const rec = this.teams[o.possessor];
    if (o.kind === 'td') {
      this.rules.possession = o.possessor;
      const upd = this.rules.applyOutcome({ ...o, possessor: o.possessor });
      this.pendingNext = upd.next;
      this.announce(upd.events, rep, 0, o.possessor);
      this.updateScoreboard();
      return;
    }
    if (o.kind === 'touchback' || o.kind === 'safety') {
      this.rules.giveBall(o.possessor, kind === 'kickoff' ? 25 : 20);
      this.hud.banner('TOUCHBACK', `${rec.name} en su ${kind === 'kickoff' ? 25 : 20}`, 'white', 1800);
    } else {
      this.rules.giveBall(o.possessor, o.spot);
      this.rules.ballZ = Math.max(-3.08, Math.min(3.08, o.ballZ));
      const yards = Math.max(0, Math.round(rep.carrierYards));
      const lost = o.possessor !== e.offTeam;
      if (lost) { audio.roar(1); this.hud.banner('¡FUMBLE EN EL RETORNO!', `Balón para ${rec.name}`, 'red', 2200); }
      else this.hud.toast(e.kickReturn?.fairCatch ? 'FAIR CATCH' : `RETORNO DE ${yards} YARDAS · ${this.spotLabel()}`, 2200);
      if (!lost && yards >= 30) { audio.roar(0.9); this.commentate('bigReturn', { yards }); }
    }
    this.pendingNext = 'play';
    this.updateScoreboard();
  }

  private choice(title: string, sub: string, options: { label: string; desc: string; fn: () => void }[]) {
    this.enter('choice');
    const wrap = h('div', { class: 'choice' }, h('div', { class: 'ch-title' }, title), h('div', { class: 'ch-sub' }, sub));
    const row = h('div', { class: 'ch-row' });
    options.forEach((o, i) => {
      const b = h('button', { class: 'ch-btn', 'data-nav': true }, h('span', { class: 'ch-k' }, String(i + 1)), h('strong', {}, o.label), h('small', {}, o.desc));
      b.addEventListener('click', () => { audio.ui('select'); this.hud.overlay(null); this.navCleanup?.(); this.navCleanup = null; this.ctx.input.clear(); o.fn(); });
      row.append(b);
    });
    wrap.append(row);
    this.hud.overlay(wrap, 'center');
    this.navCleanup?.();
    this.navCleanup = navList(row, { cols: options.length });
    const keyPick = (e: KeyboardEvent) => {
      if (this.state !== 'choice' || !wrap.isConnected) { window.removeEventListener('keydown', keyPick); return; }
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) { e.preventDefault(); window.removeEventListener('keydown', keyPick); (row.children[n - 1] as HTMLElement).click(); }
    };
    window.addEventListener('keydown', keyPick);
    (row.firstElementChild as HTMLElement).focus({ preventScroll: true });
    this.hud.setTouchButtons([]);
    this.hud.hints([['1-3', 'Elegir'], ['ENTER', 'Confirmar']]);
  }

  private fourthDown() {
    const team = this.rules.possession;
    const dist = this.rules.fieldGoalDistance;
    if (team === this.user) {
      const opts = [
        { label: 'IR POR ÉL', desc: `Jugar el 4º & ${this.rules.goalToGo ? 'Goal' : Math.round(this.rules.toGo)}`, fn: () => { this.fourthDecided = true; this.toPlaycall(); } },
        { label: 'DESPEJE', desc: 'Punt: cede el balón lejos', fn: () => this.startReturn('punt') },
      ];
      if (dist <= 63) opts.push({ label: 'FIELD GOAL', desc: `Intento de ${Math.round(dist)} yardas`, fn: () => this.startKick('fg') });
      this.choice('4º DOWN', `${this.rules.downText()} · ${this.spotLabel()} · FG de ${Math.round(dist)} yd`, opts);
      return;
    }
    const k = this.starters[team].k;
    const dec = cpuFourthDown(this.situation(team), k.attrs.accuracy);
    if (dec === 'go') { this.fourthDecided = true; this.hud.toast(`${this.teams[team].name} va por el 4º down`); this.toPlaycall(); }
    else if (dec === 'fg') this.startKick('fg'); else this.startReturn('punt');
  }

  private patChoice() {
    const team = this.rules.possession;
    if (team === this.user) {
      this.choice('TOUCHDOWN · CONVERSIÓN', 'Elige cómo sumar tras el touchdown', [
        { label: 'EXTRA POINT', desc: 'Patada de 33 yardas · +1', fn: () => this.startKick('xp') },
        { label: 'CONVERSIÓN DE 2', desc: 'Una jugada desde la yarda 2 · +2', fn: () => { this.conversion = team; this.toPlaycall(); } },
      ]);
      return;
    }
    const diff = this.rules.score[team] - this.rules.score[this.user];
    const goTwo = this.rules.quarter >= 4 && [-2, -5, -10, 1, 5, -9].includes(diff);
    if (goTwo) { this.hud.toast(`${this.teams[team].name} irá por 2`); this.conversion = team; this.toPlaycall(); }
    else this.startKick('xp');
  }

  private startKick(kind: KickState['kind']) {
    const team = this.rules.possession;
    const losYL = kind === 'xp' ? 85 : this.rules.ballOn;
    const dir = this.rules.dir(team);
    const spotX = this.rules.worldX(team, losYL - 7);
    const k = this.starters[team].k;
    const user = team === this.user && kind !== 'punt';
    const ideal = kind === 'punt' ? 0.75 : Math.min(1, idealPower(spotX, dir, k.attrs.throwPower));
    this.kickSt = { kind, team, losYL, spotX, dir, phase: user ? 'power' : 'flight', power: 0, acc: 0.5, t: 0, ideal, flight: null, user, view: this.kickView(team, losYL, spotX, dir), resultT: 0 };
    this.enter('kick');
    this.viewDir = dir;
    this.ctx.renderer.rig.setMode(kind === 'punt' ? 'broadcast' : 'kick', true);
    this.ctx.renderer.stadium.setMarkers(this.rules.worldX(team, losYL), null);
    if (!user) {
      // CPU kick parameters
      const skill = k.attrs.accuracy / 100;
      const dist = 100 - losYL + 17;
      const edge = [-0.04, 0, 0.03, 0.05][this.cfg.difficulty];
      const p = kind === 'punt' ? this.rng.range(0.55, 0.85) : clamp(ideal + this.rng.range(0.01, 0.16) - (dist > 50 ? this.rng.range(0, 0.08) : 0), 0, 1);
      const spread = (0.045 + (1 - skill) * 0.1 + dist * 0.0012) * (1 - edge * 3);
      this.kickSt.power = p;
      this.kickSt.acc = 0.5 + this.rng.gauss() * spread;
      this.kickSt.t = -1.2; // wind-up delay
      this.kickSt.phase = 'flight';
      if (kind === 'fg') this.hud.banner('FIELD GOAL', `Intento de ${Math.round(dist)} yardas · ${this.teams[team].name}`, 'white', 1600);
      if (kind === 'punt') this.hud.banner('DESPEJE', this.teams[team].name, 'white', 1400);
    } else {
      this.hud.banner(kind === 'xp' ? 'EXTRA POINT' : 'FIELD GOAL', kind === 'xp' ? 'Patada de 33 yardas' : `Intento de ${Math.round(100 - losYL + 17)} yardas`, 'white', 1500);
    }
    this.hud.setTouchButtons(user ? [{ action: 'primary', label: 'PATEAR', tone: 'blue', size: 'lg' }] : []);
    this.hud.hints(user ? [['ESPACIO', 'Fijar potencia / precisión']] : [['ESC', 'Pausa']]);
    this.ctx.input.clear();
  }

  private kickView(team: TeamIdx, losYL: number, spotX: number, dir: 1 | -1): WorldView {
    const los = this.rules.worldX(team, losYL);
    const off = this.starters[team].off, def = this.starters[other(team)].def;
    const k = this.starters[team].k;
    const mk = (p: typeof k, t: TeamIdx, x: number, z: number, facing: number, stance: PlayerView['stance'], anim: PlayerView['anim'] = 'stance'): PlayerView =>
      ({ id: p.id, team: t, x, z, facing, speed: 0, anim, animT: 0, hasBall: false, stance, human: false, number: p.number, pos: p.pos });
    const f = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const players: PlayerView[] = [
      ...off.slice(1, 10).map((p, i) => mk(p, team, los - dir * (i < 7 ? 0.7 : 1.4), [0, -1.3, 1.3, -2.6, 2.6, -3.9, 3.9, -5.2, 5.2][i], f, 'line')),
      mk(off[0], team, spotX, 0.6, f, 'line'),
      mk(k, team, spotX - dir * 2.4, -1.4, f, 'skill', 'idle'),
      ...def.map((p, i) => mk(p, other(team), los + dir * (i < 8 ? 1.1 : 6), i < 8 ? (i - 3.5) * 1.4 : (i - 9) * 8, -f, i < 8 ? 'line' : 'def')),
    ];
    return { players, ball: { x: spotX, y: 0.25, z: 0, visible: true, spin: 0, yaw: f, pitch: -0.9 } };
  }

  private updateKick(dt: number) {
    const k = this.kickSt!;
    const inp = this.ctx.input;
    k.t += dt;
    const kicker = k.view.players[10];
    if (k.phase === 'power') {
      k.power = 1 - Math.abs(((k.t * 0.75) % 2) - 1);
      this.hud.kickMeter('power', k.power, k.acc, k.ideal);
      if (inp.pressed.has('primary') && k.t > 0.3) { k.phase = 'accuracy'; k.t = 0; audio.ui('move'); }
    } else if (k.phase === 'accuracy') {
      const speed = 1.3 + this.cfg.difficulty * 0.25;
      k.acc = 1 - Math.abs(((k.t * speed + 0.5) % 2) - 1);
      this.hud.kickMeter('accuracy', k.power, k.acc, k.ideal);
      if (inp.pressed.has('primary')) { k.phase = 'flight'; k.t = -0.45; audio.ui('move'); }
    } else if (k.phase === 'flight') {
      if (k.user) this.hud.kickMeter('done', k.power, k.acc, k.ideal);
      if (k.t < 0) {
        // approach run
        const tgtX = k.spotX - k.dir * 0.9;
        kicker.x += (tgtX - kicker.x) * Math.min(1, dt * 4);
        kicker.z += (-0.4 - kicker.z) * Math.min(1, dt * 4);
        kicker.anim = 'run'; kicker.speed = 5; kicker.animT += dt;
      } else {
        if (!k.flight) {
          const kp = this.starters[k.team].k.attrs;
          k.flight = new KickFlight({ spotX: k.spotX, spotZ: 0, dir: k.dir, power: k.power, accuracy: k.acc, kickerPower: kp.throwPower, kickerAccuracy: kp.accuracy, punt: k.kind === 'punt' });
          kicker.anim = 'kick'; kicker.animT = 0; kicker.speed = 0;
          audio.kick();
        }
        kicker.animT += dt;
        const f = k.flight;
        for (let i = 0; i < 2; i++) f.step(dt / 2);
        k.view.ball = { x: f.p.x, y: f.p.y, z: f.p.z, visible: true, spin: f.spin, yaw: k.dir > 0 ? Math.PI / 2 : -Math.PI / 2, pitch: -f.spin };
        if (f.done) { k.phase = 'result'; k.resultT = 0; this.kickResult(); }
      }
    } else if (k.phase === 'result') {
      k.resultT += dt;
      this.hud.kickMeter('hidden', 0, 0, 0);
      if (k.resultT > 2.4 || (k.resultT > 0.8 && inp.pressed.has('primary'))) {
        this.kickSt = null;
        if (this.practice) { this.drillNext(); return; }
        this.afterPost();
      }
    }
  }

  private kickResult() {
    const k = this.kickSt!;
    const f = k.flight!;
    const team = this.teams[k.team];
    if (k.kind === 'punt') {
      const ret = Math.round(this.rng.range(0, 9));
      const net = Math.round(Math.max(20, f.carry - ret));
      const upd = this.rules.applyPunt(net);
      this.pendingNext = upd.next;
      this.hud.banner('DESPEJE', upd.events.includes('touchback') ? `${Math.round(f.carry)} yardas · Touchback` : `${Math.round(f.carry)} yardas · retorno de ${ret}`, 'white', 2000);
      this.updateScoreboard();
      return;
    }
    if (this.practice) {
      this.drillStats.kicks++;
      if (f.good) { this.drillStats.made++; save.practice.fgMade++; save.practice.fgLongest = Math.max(save.practice.fgLongest, this.fgDrillDist); }
      save.practice.fgAttempts++;
      persist();
      this.hud.banner(f.good ? '¡ES BUENA!' : 'FALLADA', f.good ? `${this.fgDrillDist} yardas · siguiente +5` : `${this.fgDrillDist} yardas · inténtalo otra vez`, f.good ? 'gold' : 'red', 2000);
      if (f.good) { audio.roar(0.8); this.fgDrillDist = Math.min(65, this.fgDrillDist + 5); }
      return;
    }
    if (k.kind === 'xp') {
      const upd = this.rules.applyConversion(k.team, f.good ? 1 : 0);
      this.pendingNext = upd.next;
      if (f.good) { audio.roar(0.6); this.hud.banner('EXTRA POINT BUENO', `+1 · ${team.name}`, 'gold', 1800); } else this.hud.banner('EXTRA POINT FALLADO', '', 'red', 1800);
    } else {
      const dist = Math.round(100 - k.losYL + 17);
      const upd = this.rules.applyFieldGoal(f.good);
      this.pendingNext = upd.next;
      this.commentate(f.good ? 'fgGood' : 'fgMiss', { team: team.name, yards: dist }, 1);
      if (f.good) { audio.horn(); audio.roar(1); this.ctx.renderer.stadium.celebrate(team.secondary); this.hud.banner('¡FIELD GOAL BUENO!', `${dist} yardas · +3 ${team.name}`, 'gold', 2200); }
      else { audio.sting(false); this.hud.banner('FIELD GOAL FALLADO', `${dist} yardas · balón para ${this.teams[this.rules.possession].name}`, 'red', 2200); }
    }
    this.updateScoreboard();
  }

  // =========================================================== quarters / end
  private endQuarter() {
    const res = this.rules.advanceQuarter();
    audio.whistle();
    this.engine = null;
    this.ctx.renderer.stadium.setMarkers(null, null);
    this.updateScoreboard();
    if (res === 'final') { this.finish(); return; }
    if (res === 'half') { this.showBreak('MEDIO TIEMPO'); return; }
    if (res === 'overtime') {
      this.rules.kickReceiver = this.rng.chance(0.5) ? 0 : 1;
      this.hud.banner('PRÓRROGA', `Muerte súbita · recibe ${this.teams[this.rules.kickReceiver].name}`, 'gold', 2600);
      this.enter('kickoff');
      return;
    }
    this.hud.banner(`FIN DEL ${this.rules.quarter - 1}º CUARTO`, 'Cambio de campo', 'white', 2000);
    if (this.pendingNext === 'kickoff') this.enter('kickoff');
    else this.toPlaycall();
  }

  private statsTable() {
    const [hs, as] = this.stats.teams;
    const row = (label: string, a: string | number, b: string | number) => h('tr', {}, h('td', {}, String(a)), h('th', {}, label), h('td', {}, String(b)));
    const top = (sec: number) => fmtClock(sec);
    return h('table', { class: 'stat-table' },
      h('thead', {}, h('tr', {}, h('td', {}, this.cfg.away.abbr), h('th', {}, ''), h('td', {}, this.cfg.home.abbr))),
      h('tbody', {},
        row('Yardas totales', as.totalYds, hs.totalYds),
        row('Yardas de pase', as.passYds, hs.passYds),
        row('Yardas de carrera', as.rushYds, hs.rushYds),
        row('Primeros downs', as.firstDowns, hs.firstDowns),
        row('3er down', `${as.thirdConv}/${as.thirdAtt}`, `${hs.thirdConv}/${hs.thirdAtt}`),
        row('Pérdidas de balón', as.turnovers, hs.turnovers),
        row('Sacks', as.sacks, hs.sacks),
        row('Penalizaciones', `${as.penalties}-${as.penaltyYds}`, `${hs.penalties}-${hs.penaltyYds}`),
        row('Posesión', top(as.possession), top(hs.possession)),
      ));
  }

  private leadersBlock() {
    const blk = (team: TeamIdx) => {
      const L = this.stats.leaders(team);
      const items: [string, string][] = [];
      if (L.passer) items.push(['PASE', `${playerName(L.passer.p)} · ${L.passer.l.passComp}/${L.passer.l.passAtt}, ${L.passer.l.passYds} yd, ${L.passer.l.passTD} TD, ${L.passer.l.passInt} INT`]);
      if (L.rusher) items.push(['CARRERA', `${playerName(L.rusher.p)} · ${L.rusher.l.rushAtt} car, ${L.rusher.l.rushYds} yd, ${L.rusher.l.rushTD} TD`]);
      if (L.receiver) items.push(['RECEPCIÓN', `${playerName(L.receiver.p)} · ${L.receiver.l.rec} rec, ${L.receiver.l.recYds} yd`]);
      if (L.defender) items.push(['DEFENSA', `${playerName(L.defender.p)} · ${L.defender.l.tackles} tkl, ${L.defender.l.sacks} sack, ${L.defender.l.defInt} INT`]);
      return h('div', { class: 'leaders' }, h('div', { class: 'ld-team' }, h('img', { src: logoURL(this.teams[team], 48), alt: '' }), this.teams[team].name),
        ...(items.length ? items.map(([k, v]) => h('div', { class: 'ld-row' }, h('span', {}, k), v)) : [h('div', { class: 'ld-row muted' }, 'Sin estadísticas todavía')]));
    };
    return h('div', { class: 'leaders-wrap' }, blk(1), blk(0));
  }

  private showBreak(title: string) {
    this.enter('break');
    this.commentate('halftime', { score: this.scoreLine() }, 2);
    const btn = h('button', { class: 'cta', 'data-nav': true }, 'SEGUNDA MITAD');
    btn.addEventListener('click', () => { audio.ui('select'); this.hud.overlay(null); this.navCleanup?.(); this.enter('kickoff'); });
    const panel = h('div', { class: 'summary' },
      h('div', { class: 'sm-kicker' }, title),
      this.scoreHeader(),
      this.statsTable(),
      this.leadersBlock(),
      h('div', { class: 'sm-actions' }, btn));
    this.hud.overlay(panel, 'center');
    this.navCleanup?.(); this.navCleanup = navList(panel);
    btn.focus({ preventScroll: true });
    this.hud.setTouchButtons([]);
  }

  private scoreHeader() {
    const [hs, as] = this.rules.score;
    return h('div', { class: 'sm-score' },
      h('div', { class: 'sm-team' }, h('img', { src: logoURL(this.cfg.away, 96), alt: '' }), h('span', {}, this.cfg.away.name)),
      h('div', { class: 'sm-num' }, `${as}`, h('i', {}, '–'), `${hs}`),
      h('div', { class: 'sm-team' }, h('img', { src: logoURL(this.cfg.home, 96), alt: '' }), h('span', {}, this.cfg.home.name)));
  }

  private finish() {
    if (this.state === 'final') return;
    this.enter('final');
    this.rules.gameOver = true;
    audio.whistle();
    audio.horn();
    audio.roar(1.2);
    this.commentate('final', { score: this.scoreLine() }, 2);
    const [hs, as] = this.rules.score;
    const userScore = this.rules.score[this.user], oppScore = this.rules.score[this.cpu];
    const outcome = userScore > oppScore ? 'VICTORIA' : userScore < oppScore ? 'DERROTA' : 'EMPATE';
    // persist record
    const rec = save.record;
    rec.played++;
    if (userScore > oppScore) rec.wins++; else if (userScore < oppScore) rec.losses++; else rec.ties++;
    rec.pointsFor += userScore; rec.pointsAgainst += oppScore;
    rec.history.unshift({ date: new Date().toISOString(), home: this.cfg.home.id, away: this.cfg.away.id, homeScore: hs, awayScore: as, userTeam: this.user === 0 ? 'home' : 'away', difficulty: this.cfg.difficulty });
    rec.history = rec.history.slice(0, 20);
    persist();
    if (userScore > oppScore) this.ctx.renderer.stadium.celebrate(this.teams[this.user].secondary);
    const result: MatchResult = {
      home: this.cfg.home, away: this.cfg.away, homeScore: hs, awayScore: as, userTeam: this.user, difficulty: this.cfg.difficulty, ot: this.rules.quarter >= 5,
      players: [...this.stats.players.entries()], teams: this.stats.teams,
    };
    const season = !!this.cfg.season;
    const again = h('button', { class: 'cta', 'data-nav': true }, season ? 'CONTINUAR TEMPORADA' : 'REVANCHA');
    const menu = h('button', { class: 'ghost-btn', 'data-nav': true }, 'MENÚ PRINCIPAL');
    again.addEventListener('click', () => { audio.ui('select'); this.ctx.onExit(result, season ? 'season' : 'rematch'); });
    menu.addEventListener('click', () => { audio.ui('back'); this.ctx.onExit(result, 'menu'); });
    const panel = h('div', { class: 'summary final' },
      h('div', { class: `sm-kicker ${outcome === 'VICTORIA' ? 'win' : outcome === 'DERROTA' ? 'loss' : ''}` }, `FINAL${this.rules.quarter >= 5 ? ' · PRÓRROGA' : ''} · ${outcome}`),
      this.scoreHeader(), this.statsTable(), this.leadersBlock(),
      h('div', { class: 'sm-actions' }, again, season ? '' : menu));
    this.hud.overlay(panel, 'center');
    this.navCleanup?.(); this.navCleanup = navList(panel);
    again.focus({ preventScroll: true });
    this.hud.setTouchButtons([]);
    this.ctx.renderer.rig.setMode('orbit');
  }

  // =========================================================== pause
  private togglePause() {
    if (this.paused) { this.resume(); return; }
    this.paused = true;
    this.ctx.input.enabled = true;
    audio.ui('back');
    const resume = h('button', { class: 'cta', 'data-nav': true }, 'CONTINUAR');
    const cam = h('button', { class: 'ghost-btn', 'data-nav': true }, `Cámara: ${this.camMode === 'behind' ? 'Detrás del QB' : 'Retransmisión'}`);
    const quit = h('button', { class: 'ghost-btn danger', 'data-nav': true }, this.practice ? 'Salir de la práctica' : this.cfg.season ? 'Volver a la temporada (sin jugar)' : 'Abandonar partido');
    resume.addEventListener('click', () => this.resume());
    cam.addEventListener('click', () => { this.toggleCamera(); cam.textContent = `Cámara: ${this.camMode === 'behind' ? 'Detrás del QB' : 'Retransmisión'}`; });
    quit.addEventListener('click', () => { audio.ui('back'); this.ctx.onExit(null, this.cfg.season ? 'season' : 'menu'); });
    const panel = h('div', { class: 'pause' },
      h('div', { class: 'sm-kicker' }, 'PAUSA'),
      this.practice ? h('div', { class: 'pause-sub' }, this.drillSummary()) : this.scoreHeader(),
      h('div', { class: 'pause-btns' }, resume, cam, quit),
      controlsCard());
    this.prevOverlay = this.hud.overlayOpen;
    this.hud.overlay(panel, 'center');
    this.navCleanup?.(); this.navCleanup = navList(panel, { onBack: () => this.resume() });
    resume.focus({ preventScroll: true });
  }
  private prevOverlay = false;

  private resume() {
    this.paused = false;
    this.hud.overlay(null);
    this.navCleanup?.(); this.navCleanup = null;
    this.ctx.input.clear();
    // restore an interrupted decision screen
    if (this.state === 'playcall') this.showPlaycall((this.conversion ?? this.rules.possession) === this.user);
    else if (this.state === 'choice') { if (this.rules.down === 4 && this.pendingNext !== 'pat') this.fourthDown(); else this.patChoice(); }
    else if (this.state === 'break') this.showBreak('MEDIO TIEMPO');
    void this.prevOverlay;
  }

  private toggleCamera() {
    this.camMode = this.camMode === 'behind' ? 'broadcast' : 'behind';
    save.settings.camera = this.camMode; persist();
    if (['presnap', 'live', 'post'].includes(this.state)) this.ctx.renderer.rig.setMode(this.camMode);
    this.hud.toast(this.camMode === 'behind' ? 'Cámara: detrás del QB' : 'Cámara: retransmisión');
  }

  // =========================================================== practice drills
  private startDrill() {
    const d = this.drill!;
    this.rules.quarter = 1;
    this.rules.possession = d === 'defense' ? this.cpu : this.user;
    this.rules.ballOn = 35; this.rules.down = 1; this.rules.toGo = 10;
    const titles: Record<Drill, [string, string]> = {
      offense: ['PRÁCTICA DE ATAQUE', 'Ensaya jugadas y pases sin reloj'],
      defense: ['PRÁCTICA DE DEFENSA', 'Lee la jugada, cambia de jugador y placa'],
      receiving: ['PRÁCTICA DE RECEPCIÓN', 'Controlas al receptor rojo-azul: corre la ruta y atrapa'],
      fieldgoal: ['PRÁCTICA DE FIELD GOALS', 'Desde 25 yardas; cada acierto suma 5'],
      tutorial: ['TUTORIAL DE CONTROLES', 'Completa cada tarea de la lista'],
    };
    this.hud.banner(titles[d][0], titles[d][1], 'blue', 2600);
    if (d === 'tutorial') this.renderTutorial();
    if (d === 'fieldgoal') { this.setFgSpot(); this.startKick('fg'); return; }
    this.toPlaycall();
  }

  private setFgSpot() {
    this.rules.possession = this.user;
    this.rules.ballOn = clamp(100 - (this.fgDrillDist - 17), 1, 99);
    this.rules.ballZ = 0;
  }

  private onDrillPlayDead(rep: PlayReport) {
    const o = rep.outcome;
    const e = this.engine!;
    this.drillStats.plays++;
    const userOff = e.offTeam === this.user;
    if (rep.attempted && userOff) { this.drillStats.att++; save.practice.passAttempts++; if (rep.completed) { this.drillStats.comp++; save.practice.passCompletions++; } persist(); }
    if (!userOff && o.kind !== 'td' && o.possessor === e.offTeam) { this.drillStats.stops++; this.tutorialTick('stop'); }
    if (userOff && e.play.type === 'run' && o.possessor === e.offTeam && rep.gain >= 3) this.tutorialTick('run');
    if (o.kind === 'td') { audio.horn(); audio.roar(1); this.ctx.renderer.stadium.celebrate(this.teams[o.possessor].secondary); this.hud.banner('TOUCHDOWN', 'Práctica', 'gold', 2200); this.postDur = 2.6; }
    else if (o.kind === 'incomplete') { this.hud.toast(rep.deflected ? 'PASE DESVIADO' : 'INCOMPLETO'); this.postDur = 1.6; }
    else if (o.possessor !== e.offTeam) { this.hud.toast('¡Pérdida de balón!'); this.postDur = 2; }
    else { const g = Math.round(rep.gain); this.hud.toast(`${g >= 0 ? '+' : ''}${g} YARDAS`); this.postDur = 1.8; }
  }

  private drillNext() {
    const d = this.drill!;
    if (d === 'fieldgoal') { this.setFgSpot(); this.startKick('fg'); return; }
    if (d === 'tutorial') {
      // offense until the defensive steps
      const defIdx = TUTORIAL_STEPS.findIndex((t) => t.id === 'switch');
      this.rules.possession = this.tutorialStep >= defIdx && this.tutorialStep < TUTORIAL_STEPS.length ? this.cpu : this.user;
    } else this.rules.possession = d === 'defense' ? this.cpu : this.user;
    this.rules.ballOn = 35; this.rules.down = 1; this.rules.toGo = 10; this.rules.ballZ = 0;
    this.toPlaycall();
  }

  private drillSummary() {
    const s = this.drillStats;
    switch (this.drill) {
      case 'fieldgoal': return `Patadas: ${s.made}/${s.kicks} · Récord: ${save.practice.fgLongest} yd`;
      case 'defense': return `Jugadas detenidas: ${s.stops}/${s.plays}`;
      default: return `Pases completos: ${s.comp}/${s.att} · Jugadas: ${s.plays}`;
    }
  }

  private tutorialStep = 0;

  private tutorialTick(id: string) {
    if (this.drill !== 'tutorial' || this.tutorialStep >= TUTORIAL_STEPS.length) return;
    if (TUTORIAL_STEPS[this.tutorialStep].id !== id) return;
    this.tutorialDone.add(id);
    this.tutorialStep++;
    audio.ui('select');
    this.hud.toast('¡BIEN HECHO!', 1100);
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      save.practice.tutorialDone = true; persist();
      this.hud.banner('¡TUTORIAL COMPLETADO!', 'Ya sabes jugar: atacar, correr, esquivar y placar', 'gold', 3500);
      audio.horn();
    }
    this.renderTutorial();
  }

  /** Current tutorial instruction shown inside the play-call panel. */
  private tutorialLine() {
    if (this.drill !== 'tutorial' || this.tutorialStep >= TUTORIAL_STEPS.length) return '';
    const st = TUTORIAL_STEPS[this.tutorialStep];
    const dev = this.ctx.input.lastDevice === 'gamepad' ? 'pad' : this.hud.touch ? 'touch' : 'key';
    return h('div', { class: 'pc-coach' }, h('b', {}, `PASO ${this.tutorialStep + 1}/${TUTORIAL_STEPS.length} · ${st.title}`), ' ', st[dev]);
  }

  private renderTutorial() {
    if (this.drill !== 'tutorial') return;
    if (!this.tutorialEl) { this.tutorialEl = h('div', { class: 'coach' }); this.ctx.root.append(this.tutorialEl); }
    const el = this.tutorialEl;
    el.innerHTML = '';
    const i = this.tutorialStep;
    if (i >= TUTORIAL_STEPS.length) {
      const play = h('button', { class: 'cta' }, 'JUGAR UN PARTIDO');
      const menu = h('button', { class: 'ghost-btn' }, 'Menú');
      play.addEventListener('click', () => this.ctx.onExit(null, 'menu'));
      menu.addEventListener('click', () => this.ctx.onExit(null, 'menu'));
      el.append(h('div', { class: 'co-step' }, 'COMPLETADO'), h('div', { class: 'co-title' }, '¡Listo para jugar!'), h('div', { class: 'co-text' }, 'Ve a QUICK MATCH, TEMPORADA o MODO CARRERA. En Ajustes puedes cambiar la ayuda de pase.'), h('div', { class: 'co-actions' }, play, menu));
      return;
    }
    const st = TUTORIAL_STEPS[i];
    const dev = this.ctx.input.lastDevice === 'gamepad' ? 'pad' : this.hud.touch ? 'touch' : 'key';
    el.append(
      h('div', { class: 'co-step' }, `PASO ${i + 1} DE ${TUTORIAL_STEPS.length}`),
      h('div', { class: 'co-title' }, st.title),
      h('div', { class: 'co-text' }, st[dev]),
      h('div', { class: 'co-dots' }, ...TUTORIAL_STEPS.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'now' : '' }))));
  }

  // =========================================================== HUD & render
  private updateScoreboard() {
    const r = this.rules;
    const q = r.quarter >= 5 ? 'PRÓRROGA' : `CUARTO ${r.quarter}`;
    this.ctx.renderer.stadium.updateScoreboard({
      home: this.cfg.home, away: this.cfg.away, homeScore: r.score[0], awayScore: r.score[1], quarter: this.practice ? 'PRÁCTICA' : q,
      clock: this.practice ? '--:--' : fmtClock(r.clock), down: this.practice ? '' : r.downText(),
    });
  }

  private lastBoardSec = -1;

  private updateHud() {
    const r = this.rules;
    const e = this.engine;
    const hudVisible = this.state !== 'final' && this.state !== 'intro';
    this.hud.root.classList.toggle('hide-bug', !hudVisible);
    this.hud.scorebug({
      home: this.cfg.home, away: this.cfg.away, homeScore: r.score[0], awayScore: r.score[1], quarter: this.practice ? 1 : r.quarter,
      clock: this.practice ? 0 : r.clock, down: this.conversion !== null ? 'CONV. 2 PTS' : this.practice ? 'PRÁCTICA' : r.downText(), spot: this.spotLabel(),
      possession: this.conversion ?? r.possession, timeouts: r.timeouts, playClock: this.playClock, flag: this.flagShown,
    });
    const sec = Math.ceil(r.clock);
    if (sec !== this.lastBoardSec) { this.lastBoardSec = sec; this.updateScoreboard(); }

    // receiver icons
    const icons: ReceiverIcon[] = [];
    const showIcons = e && e.offTeam === this.user && e.play.type === 'pass' && this.drill !== 'receiving' &&
      ((this.state === 'presnap') || (this.state === 'live' && e.ballPhase === 'pocket' && e.carrier === e.qb));
    if (e && showIcons) {
      const pad = this.ctx.input.lastDevice === 'gamepad';
      const padItems: Parameters<Hud['passPad']>[0] = [];
      RECEIVER_SLOTS.forEach((slot, i) => {
        const p = e.receivers.find((r) => r.slot === slot);
        if (!p) return;
        const s = this.ctx.renderer.project(p.pos.x, 2.75, p.pos.z);
        const est = e.estimateCatch(e.qb, p, false);
        const open = this.state === 'live' ? e.openness(est.point, est.t) : 3;
        const target = p.active && !p.routeBlock && p.route.length > 0;
        icons.push({ shape: PAD_ORDER[i], key: pad || this.hud.touch ? '' : String(i + 1), x: s.x, y: s.y, visible: s.visible && target, action: THROW_ORDER[i], open });
        padItems!.push({ action: THROW_ORDER[i], shape: PAD_ORDER[i], label: slot === 'W' && formationOf(e.play) === 'iform' ? 'FB' : RECEIVER_LABELS[slot], open, enabled: target && this.state === 'live' });
      });
      this.hud.passPad(padItems);
    } else this.hud.passPad(null);
    this.hud.icons(icons);

    // context controls
    const live = this.state === 'live' && e;
    let buttons: TouchButton[] = [];
    let hints: [string, string][] = [];
    if (this.state === 'presnap' && e) {
      const userOff = e.offTeam === this.user && this.drill !== 'receiving';
      if (userOff) { buttons = [{ action: 'primary', label: 'SNAP', tone: 'blue', size: 'lg' }, { action: 'audible', label: 'AUDIBLE', tone: 'white', size: 'md' }, ...(e.play.type === 'pass' ? [{ action: 'hotroute' as const, label: 'HOT ROUTE', tone: 'yellow' as const, size: 'md' as const }] : []), { action: 'timeout', label: 'T.M.', tone: 'dark', size: 'sm' }]; hints = [['ESPACIO', 'Snap'], ['Z', 'Audible'], ...(e.play.type === 'pass' ? [['X', 'Hot route'] as [string, string]] : []), ['V', 'Cámara'], ['T', 'Tiempo muerto']]; }
      else { buttons = [{ action: 'primary', label: 'LISTO', tone: 'blue', size: 'lg' }, { action: 'audible', label: 'AJUSTES', tone: 'yellow', size: 'md' }, { action: 'switch', label: 'CAMBIAR', tone: 'white', size: 'md' }]; hints = [['TAB', 'Cambiar jugador'], ['Z', 'Ajustes / audible'], ['ESPACIO', 'Listo'], ['V', 'Cámara']]; }
    } else if (live) {
      const u = e.user;
      if (u && e.carrier === u) {
        buttons = [{ action: 'juke', label: 'ESQUIVAR', tone: 'white', size: 'lg' }, { action: 'truck', label: 'TRUCK', tone: 'red', size: 'md' }, { action: 'hurdle', label: 'SALTAR', tone: 'blue', size: 'md' }, { action: 'stiff', label: 'STIFF ARM', tone: 'yellow', size: 'md' }];
        if (e.kickReturn && u.pos.x * e.dir + 50 <= 0) { buttons.unshift({ action: 'primary', label: 'RODILLA', tone: 'dark', size: 'md' }); }
        hints = [['WASD', 'Correr'], ['SHIFT', 'Sprint'], ['Q / E', 'Juke / Spin'], ['G', 'Truck'], ['Z', 'Hurdle'], ['F', 'Stiff arm'], ['C (mantener)', 'Proteger balón'], ['ESPACIO', 'Lanzarse']];
        if (u === e.qb && e.ballPhase === 'pocket' && e.play.type === 'pass') { buttons = []; hints = [['✕ ○ □ △ R1 / 1-5', 'Lanzar al receptor'], ['WASD', 'Mover QB'], ['SHIFT', 'Sprint']]; }
        else if (u === e.qb && e.ballPhase === 'pocket') { buttons = []; hints = [['', e.runner === e.qb ? 'Bootleg: corre con el QB' : 'Entregando al corredor…'], ['WASD', 'Mover'], ['SHIFT', 'Sprint']]; }
        else if (u === e.qb) { buttons.push({ action: 'slide', label: 'SLIDE', tone: 'yellow', size: 'sm' }); hints.push(['X', 'Slide']); }
      } else if (u && u.side === 'def' || (u && e.carrier && e.carrier.team !== u.team)) {
        buttons = e.ball.mode === 'air' ? [{ action: 'swat', label: 'SALTAR', tone: 'blue', size: 'lg' }, { action: 'primary', label: 'PLACAR', tone: 'red', size: 'md' }, { action: 'switch', label: 'CAMBIAR', tone: 'dark', size: 'md' }] : [{ action: 'primary', label: 'PLACAR', tone: 'red', size: 'lg' }, { action: 'hitstick', label: 'GOLPE', tone: 'yellow', size: 'md' }, { action: 'strip', label: 'ARRANCAR', tone: 'white', size: 'md' }, { action: 'switch', label: 'CAMBIAR', tone: 'dark', size: 'md' }];
        hints = [['WASD', 'Mover'], ['SHIFT', 'Sprint'], ['ESPACIO', 'Placaje'], ['R', 'Hit stick'], ['X', 'Arrancar balón'], ['F', 'Saltar / interceptar'], ['TAB', 'Cambiar']];
      } else if (u) {
        buttons = e.ball.mode === 'air' && e.ball.target === u ? [{ action: 'primary', label: e.kickReturn ? 'FAIR CATCH' : 'ATRAPAR', tone: 'blue', size: 'lg' }] : [];
        hints = u === e.runner && e.ballPhase === 'pocket' ? [['', 'Recibe el balón y busca el hueco'], ['WASD', 'Dirigir al corredor'], ['SHIFT', 'Sprint']] : [['WASD', 'Ajustar ruta'], ['SHIFT', 'Sprint'], ['ESPACIO', e.kickReturn ? 'Fair catch' : 'Saltar a atrapar']];
      }
    } else if (this.state === 'post' || this.state === 'replay') {
      buttons = [{ action: 'primary', label: 'SEGUIR', tone: 'blue', size: 'md' }];
      if (this.state === 'post' && e && e.frames.length > 20) buttons.push({ action: 'replay', label: 'REPETIR', tone: 'dark', size: 'sm' });
      hints = this.state === 'post' ? [['ESPACIO', 'Continuar'], ['R', 'Repetición']] : [['ESPACIO', 'Saltar']];
    } else if (this.state === 'kick' && this.kickSt) {
      buttons = this.kickSt.user && this.kickSt.phase !== 'result' && this.kickSt.phase !== 'flight' ? [{ action: 'primary', label: 'PATEAR', tone: 'blue', size: 'lg' }] : this.kickSt.phase === 'result' ? [{ action: 'primary', label: 'SEGUIR', tone: 'blue', size: 'md' }] : [];
      if (this.kickSt.phase === 'flight' || this.kickSt.phase === 'result') this.hud.kickMeter(this.kickSt.phase === 'flight' && this.kickSt.user ? 'done' : 'hidden', this.kickSt.power, this.kickSt.acc, this.kickSt.ideal);
    } else if (this.state === 'intro' || this.state === 'kickoff') {
      buttons = this.state === 'intro' ? [{ action: 'primary', label: 'CONTINUAR', tone: 'blue', size: 'lg' }] : [];
    }
    if (this.state !== 'playcall' && this.state !== 'choice' && this.state !== 'break' && this.state !== 'final') {
      this.hud.setTouchButtons(buttons);
      if (hints.length) this.hud.hints(hints);
    }
    this.hud.setControlsVisible(!this.paused && this.state !== 'playcall' && this.state !== 'choice' && this.state !== 'break' && this.state !== 'final');
    this.hud.stamina(live && e.user ? e.user.stamina : null);
  }

  private render(dt: number) {
    const r = this.ctx.renderer;
    const e = this.engine;
    let view: WorldView | null = null;
    let target: CamTarget = { x: 0, z: 0, dir: this.viewDir };
    let userId: string | null = null;
    let landing: { x: number; z: number } | null = null;
    if (this.state === 'replay' && this.replayFrames.length) {
      const idx = Math.min(this.replayFrames.length - 1, Math.floor(this.replayT * 30));
      view = this.replayFrames[idx];
      const carrier = view.players.find((p) => p.hasBall);
      target = { x: carrier?.x ?? view.ball.x, z: carrier?.z ?? view.ball.z, dir: this.viewDir };
    } else if (this.state === 'kick' && this.kickSt) {
      view = this.kickSt.view;
      const k = this.kickSt;
      if (k.kind === 'punt') target = { x: view.ball.x, z: 0, dir: k.dir };
      else target = { x: k.flight && k.flight.t > 0.6 ? Math.max(k.spotX * k.dir, view.ball.x * k.dir) * k.dir : k.spotX, z: 0, dir: k.dir };
    } else if (e) {
      view = e.view();
      userId = e.user?.info.id ?? null;
      const b = e.ball;
      if (this.state === 'presnap') {
        const offView = this.viewDir === e.dir;
        target = { x: offView ? e.losX - e.dir * 2 : e.losX + e.dir * 5, z: e.ballZ, dir: this.viewDir };
      } else {
        const c = e.carrier;
        const fx = c ? c.pos.x : b.p.x, fz = c ? c.pos.z : b.p.z;
        target = { x: fx, z: fz, dir: this.viewDir, ballY: b.p.y, airborne: b.mode === 'air' };
        const pl = e.passLanding;
        if (pl) { target.ahead = pl.point; if (e.ball.lob || pl.remaining > 0.7) landing = pl.point; }
        if (this.state === 'post' && this.scorerId) {
          const s = e.players.find((p) => p.info.id === this.scorerId);
          if (s) target = { x: s.pos.x, z: s.pos.z, dir: this.viewDir };
        }
      }
    } else {
      // between plays without an engine (kickoff banner, quarter breaks)
      const x = this.rules.losX;
      target = { x, z: 0, dir: this.rules.dir(this.rules.possession) };
      if (this.state === 'kickoff' || this.state === 'choice' || this.state === 'playcall' || this.state === 'break') {
        if (r.rig.mode === 'orbit' && this.state !== 'break') r.rig.setMode('broadcast');
      }
      view = this.idleView();
    }
    r.sync(view, dt, { userId: this.state === 'live' || this.state === 'presnap' ? userId : null, landing });
    r.render(dt, target);
  }

  /** Teams standing at the line between plays when no engine is active. */
  private idleView(): WorldView | null {
    if (this.state === 'final' || this.state === 'intro') return null;
    const team = this.rules.possession;
    const dir = this.rules.dir(team);
    const los = this.rules.losX;
    const players: PlayerView[] = [];
    const add = (t: TeamIdx, list: typeof this.starters[0]['off'], x: number, f: number) => list.forEach((p, i) => players.push({ id: p.id, team: t, x: x + (i % 2) * 1.2 * Math.sign(x - los || 1), z: (i - 5) * 1.3 + this.rules.ballZ, facing: f, speed: 0, anim: 'idle', animT: this.time, hasBall: false, stance: 'skill', human: false, number: p.number, pos: p.pos }));
    add(team, this.starters[team].off, los - dir * 6, dir > 0 ? -Math.PI / 2 : Math.PI / 2);
    add(other(team), this.starters[other(team)].def, los + dir * 7, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    return { players, ball: { x: los, y: 0.15, z: this.rules.ballZ, visible: true, spin: 0, yaw: 0, pitch: 0 } };
  }

  /** Debug/test hook */
  debugState() {
    return { state: this.state, score: [...this.rules.score], quarter: this.rules.quarter, clock: this.rules.clock, down: this.rules.down, toGo: this.rules.toGo, ballOn: this.rules.ballOn, possession: this.rules.possession, ballPhase: this.engine?.ballPhase ?? null };
  }
}

function controlsCard() {
  const rows: [string, string][] = [
    ['WASD / Flechas', 'Mover jugador'], ['SHIFT', 'Sprint'], ['ESPACIO', 'Snap · placaje en plancha · patear'],
    ['✕ ○ □ △ / 1-4', 'Pase rápido (WR, WR, TE, RB)'], ['Pases largos', 'Salen bombeados solos'], ['F (con el balón)', 'Stiff arm'], ['ESPACIO', 'Lanzarse hacia delante (con el balón)'], ['Q / E', 'Juke / Spin'], ['X', 'Slide del QB'],
    ['TAB / C', 'Cambiar defensor'], ['F', 'Bloquear / interceptar pase'], ['V', 'Cambiar cámara'], ['T', 'Tiempo muerto'], ['R', 'Repetición'],
  ];
  return h('div', { class: 'controls-card' }, h('div', { class: 'cc-title' }, 'CONTROLES · TECLADO'),
    ...rows.map(([k, v]) => h('div', { class: 'cc-row' }, h('kbd', {}, k), h('span', {}, v))),
    h('div', { class: 'cc-pad' }, 'Mando PlayStation: stick = mover · ✕ ○ □ △ = receptores · ✕ = snap/placaje · ○ = cambiar · △ = bloqueo/stiff arm · L1/R1 = juke/spin · R2 = sprint'));
}
