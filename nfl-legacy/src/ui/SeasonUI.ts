// Season mode screens: setup, hub (next game), week results, standings, leaders, team stats and playoff bracket.
import { audio } from '../core/Audio';
import { save, persist } from '../core/Storage';
import { CONFERENCE_NAMES, TEAMS, teamById, teamRatings, type Conference, type Division, type Player, type Team } from '../data/teams';
import { logoURL } from '../data/logo';
import type { MatchConfig, MatchResult } from '../game/Match';
import {
  ROUND_NAMES, advance, computeSeeds, createSeason, currentRound, currentWeekKey, gamesOfWeek, isUserGame, leaders, loadSeason,
  record, recordUserGame, saveSeason, simulateRest, standings, userAlive, userGame, type LeaderKey, type Round, type SeasonGame, type SeasonState,
} from '../game/Season';
import { clear, h, navList } from './dom';
import { openTeamPicker } from './teamPicker';

export interface SeasonHost {
  startMatch(cfg: MatchConfig): void;
  showMain(): void;
  preview(home: Team, away: Team): void;
}

type Tab = string;

/** Storage + extensions so the same hub drives both Season and Career modes. */
export interface SeasonStore { load(): SeasonState | null; save(s: SeasonState | null): void }
export interface SeasonExt {
  title: string;
  info(): string;
  tabs: [string, string, (rerender: () => void) => HTMLElement][];
  /** Called after every save (career: award training points). */
  afterSave?(s: SeasonState): void;
  /** Replaces "new season" when the season is over. */
  nextSeason?(): void | 'handled';
  quit(): void;
  setup(): void;
}
const DEFAULT_STORE: SeasonStore = { load: loadSeason, save: saveSeason };

const DIFFS = ['Rookie', 'Pro', 'All-Pro', 'Legend'];
const LENGTHS: [number, string, string][] = [[6, '6 SEMANAS', 'Temporada corta'], [10, '10 SEMANAS', 'Temporada media'], [17, '17 SEMANAS', 'Temporada completa']];
const ROUND_ORDER: Round[] = ['WC', 'DIV', 'CONF', 'FINAL'];
const ROUND_WEEKS: Record<number, Round> = { 100: 'WC', 101: 'DIV', 102: 'CONF', 103: 'FINAL' };

const playerIndex = new Map<string, { p: Player; team: Team }>();
for (const t of TEAMS) for (const p of t.roster) playerIndex.set(p.id, { p, team: t });

export class SeasonUI {
  private root: HTMLElement;
  private host: SeasonHost;
  private cleanup: (() => void) | null = null;
  private s: SeasonState | null;
  tab: Tab = 'week';
  private viewWeek = 0;
  private pendingGame: string | null = null;
  private lastResult: string | null = null;
  private setup = { team: save.lastSetup?.home ?? 'dal', weeks: 10, difficulty: save.settings.difficulty, quarterMinutes: save.settings.quarterMinutes };

  constructor(root: HTMLElement, host: SeasonHost, private store: SeasonStore = DEFAULT_STORE, private ext: SeasonExt | null = null) {
    this.root = root;
    this.host = host;
    this.s = store.load();
    if (!TEAMS.some((t) => t.id === this.setup.team)) this.setup.team = 'dal';
  }

  get active() { return this.s; }

  /** Summary for the main menu entry. */
  summary() {
    const s = this.s;
    if (!s) return null;
    const t = teamById(s.userTeam);
    const where = s.phase === 'regular' ? `Semana ${s.week + 1} de ${s.weeks}` : s.phase === 'playoffs' ? ROUND_NAMES[currentRound(s) ?? 'WC'] : 'Temporada terminada';
    return `${t.name} ${record(s, t.id)} · ${where}`;
  }

  open() {
    this.s = this.store.load();
    if (this.s) { this.viewWeek = Math.min(currentWeekKey(this.s), this.s.phase === 'regular' ? this.s.week : currentWeekKey(this.s)); this.hub(); }
    else if (this.ext) this.ext.setup();
    else this.showSetup();
  }

  dispose() { this.cleanup?.(); this.cleanup = null; }

  private screen(cls: string, ...children: (Node | string)[]) {
    this.cleanup?.();
    clear(this.root);
    this.root.classList.remove('hidden');
    const sc = h('div', { class: `screen season ${cls}` }, ...children);
    this.root.append(sc);
    return sc;
  }

  private backBtn(fn: () => void) {
    const b = h('button', { class: 'back-btn', 'data-nav': true }, h('span', { class: 'chev' }), 'VOLVER');
    b.addEventListener('click', () => { audio.ui('back'); fn(); });
    return b;
  }

  // ------------------------------------------------------------------ setup
  private showSetup() {
    const sc = this.screen('setup');
    const render = () => {
      clear(sc);
      const team = teamById(this.setup.team);
      const r = teamRatings(team);
      const pick = h('button', { class: 'ss-team', 'data-nav': true, style: `--tc:${team.primary};--ts:${team.secondary}` },
        h('img', { src: logoURL(team, 200), alt: team.name }),
        h('span', {}, h('small', {}, `${CONFERENCE_NAMES[team.conference]} · ${team.division}`), h('b', {}, `${team.city} ${team.name}`), h('em', {}, `OVR ${r.ovr} · ATQ ${r.off} · DEF ${r.def}`)),
        h('span', { class: 'ss-change' }, 'CAMBIAR EQUIPO'));
      pick.addEventListener('click', () => {
        this.cleanup?.();
        openTeamPicker(sc, {
          title: 'TU FRANQUICIA', current: this.setup.team,
          onPick: (t) => { this.setup.team = t.id; this.host.preview(t, teamById(t.id === 'phi' ? 'dal' : 'phi')); render(); },
          onClose: () => render(),
        });
      });
      const seg = <T extends number>(opts: [T, string, string][], cur: T, set: (v: T) => void) => h('div', { class: 'seg' }, ...opts.map(([v, label, sub]) => {
        const b = h('button', { class: `seg-btn ${cur === v ? 'on' : ''}`, 'data-nav': true }, h('b', {}, label), h('small', {}, sub));
        b.addEventListener('click', () => { set(v); audio.ui('move'); render(); });
        return b;
      }));
      const start = h('button', { class: 'cta big', 'data-nav': true }, 'COMENZAR TEMPORADA');
      start.addEventListener('click', () => {
        audio.unlock(); audio.ui('select');
        this.s = createSeason(this.setup.team, this.setup.weeks, this.setup.difficulty, this.setup.quarterMinutes);
        this.store.save(this.s);
        this.tab = 'week'; this.viewWeek = 0; this.lastResult = null;
        this.hub();
      });
      sc.append(
        h('header', { class: 'scr-head' }, this.backBtn(() => this.host.showMain()), h('h1', {}, 'NUEVA TEMPORADA'),
          h('div', { class: 'scr-sub' }, '32 equipos · calendario completo · playoffs con 7 equipos por conferencia · SUPER BOWL')),
        h('div', { class: 'ss-grid' },
          pick,
          h('div', { class: 'ss-opts' },
            h('div', { class: 'opt' }, h('label', {}, 'DURACIÓN DE LA TEMPORADA'), seg(LENGTHS, this.setup.weeks, (v) => { this.setup.weeks = v; })),
            h('div', { class: 'opt' }, h('label', {}, 'DIFICULTAD'), seg(DIFFS.map((d, i) => [i, d.toUpperCase(), ['Para aprender', 'Equilibrado', 'La CPU se adapta', 'Sin piedad'][i]] as [number, string, string]), this.setup.difficulty, (v) => { this.setup.difficulty = v; })),
            h('div', { class: 'opt' }, h('label', {}, 'MINUTOS POR CUARTO EN TUS PARTIDOS'), seg([2, 3, 5, 8].map((m) => [m, `${m} MIN`, 'por cuarto'] as [number, string, string]), this.setup.quarterMinutes, (v) => { this.setup.quarterMinutes = v; })),
            start)));
      this.cleanup?.();
      this.cleanup = navList(sc, { onBack: () => this.host.showMain() });
    };
    render();
    (sc.querySelector('.cta') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ hub
  /** Renders the hub (public so Career mode can open it). */
  hub() {
    const s = this.s!;
    const me = teamById(s.userTeam);
    const g = userGame(s);
    const opp = g ? teamById(g.home === s.userTeam ? g.away : g.home) : null;
    this.host.preview(g ? teamById(g.home) : me, g ? teamById(g.away) : teamById(me.id === 'phi' ? 'dal' : 'phi'));
    const where = s.phase === 'regular' ? `Semana ${s.week + 1} de ${s.weeks}` : s.phase === 'playoffs' ? `Playoffs · ${ROUND_NAMES[currentRound(s) ?? 'WC']}` : 'Temporada terminada';
    const st = standings(s);
    const mine = st.find((x) => x.team.id === me.id)!;
    const divPos = st.filter((x) => x.conf === mine.conf && x.div === mine.div).indexOf(mine) + 1;

    const sc = this.screen('hub');
    const quit = h('button', { class: 'ghost-btn danger small', 'data-nav': true }, this.ext ? 'Abandonar carrera' : 'Abandonar temporada');
    quit.addEventListener('click', () => {
      if (!confirm(this.ext ? '¿Abandonar esta carrera? Se perderá todo el progreso.' : '¿Abandonar esta temporada? Se perderá el progreso.')) return;
      if (this.ext) { this.ext.quit(); return; }
      this.store.save(null); this.s = null; this.showSetup();
    });
    sc.append(h('header', { class: 'scr-head' }, this.backBtn(() => this.host.showMain()),
      h('h1', {}, this.ext?.title ?? 'TEMPORADA'),
      h('div', { class: 'hub-team', style: `--tc:${me.primary}` }, h('img', { src: logoURL(me, 64), alt: '' }), h('span', {}, h('b', {}, `${me.city} ${me.name}`), h('small', {}, `${record(s, me.id)} · ${divPos}º ${CONFERENCE_NAMES[me.conference]} ${me.division} · ${where}`), this.ext ? h('small', { class: 'hub-info' }, this.ext.info()) : '')),
      quit));

    // ---- next game / status card
    const card = h('section', { class: 'next-card' });
    if (this.lastResult) {
      const lg = s.games.find((x) => x.id === this.lastResult);
      if (lg) card.append(this.resultStrip(lg, true));
    }
    if (s.phase === 'done') {
      const champ = teamById(s.champion!);
      const mineWon = s.champion === s.userTeam;
      const again = h('button', { class: 'cta', 'data-nav': true }, this.ext?.nextSeason ? 'IR A LA PRETEMPORADA' : 'NUEVA TEMPORADA');
      again.addEventListener('click', () => {
        if (this.ext?.nextSeason) { if (this.ext.nextSeason() === 'handled') return; this.s = this.store.load(); this.tab = this.ext.tabs[0]?.[0] ?? 'week'; this.viewWeek = 0; this.lastResult = null; this.hub(); return; }
        this.store.save(null); this.s = null; this.showSetup();
      });
      card.append(h('div', { class: `champ ${mineWon ? 'mine' : ''}`, style: `--tc:${champ.primary};--ts:${champ.secondary}` },
        h('div', { class: 'nc-kicker' }, mineWon ? '¡ERES CAMPEÓN!' : 'CAMPEÓN DEL SUPER BOWL'),
        h('img', { src: logoURL(champ, 180), alt: champ.name }),
        h('div', { class: 'champ-name' }, `${champ.city} ${champ.name}`),
        h('div', { class: 'nc-actions' }, again)));
    } else if (g && opp) {
      const label = g.round ? ROUND_NAMES[g.round] : `SEMANA ${g.week + 1}`;
      const play = h('button', { class: 'cta', 'data-nav': true }, 'JUGAR PARTIDO');
      const sim = h('button', { class: 'ghost-btn', 'data-nav': true }, 'SIMULAR');
      play.addEventListener('click', () => this.play(g, label));
      sim.addEventListener('click', () => { audio.ui('select'); this.finishWeek(true); });
      const away = teamById(g.away), home = teamById(g.home);
      card.append(
        h('div', { class: 'nc-kicker' }, `PRÓXIMO PARTIDO · ${label}`),
        h('div', { class: 'nc-match' },
          this.teamBlock(away, g.away === s.userTeam),
          h('div', { class: 'nc-at' }, '@'),
          this.teamBlock(home, g.home === s.userTeam)),
        h('div', { class: 'nc-actions' }, play, sim));
    } else {
      const alive = userAlive(s);
      const bye = s.phase === 'playoffs' && alive;
      const msg = bye ? 'Tu equipo descansa esta ronda (1er cabeza de serie).' : s.phase === 'playoffs' ? 'Tu equipo quedó fuera. Sigue los playoffs hasta el SUPER BOWL.' : 'Sin partido esta semana.';
      const sim = h('button', { class: 'cta', 'data-nav': true }, s.phase === 'playoffs' ? 'SIMULAR RONDA' : 'SIMULAR SEMANA');
      sim.addEventListener('click', () => { audio.ui('select'); this.finishWeek(false); });
      const simAll = h('button', { class: 'ghost-btn', 'data-nav': true }, 'SIMULAR HASTA EL FINAL');
      simAll.addEventListener('click', () => {
        audio.ui('select');
        let guard = 0;
        while (this.s && this.s.phase !== 'done' && !userGame(this.s) && guard++ < 40) this.finishWeek(false, true);
        this.hub();
      });
      card.append(h('div', { class: 'nc-kicker' }, s.phase === 'playoffs' ? ROUND_NAMES[currentRound(s) ?? 'WC'] : `SEMANA ${s.week + 1}`), h('p', { class: 'nc-msg' }, msg), h('div', { class: 'nc-actions' }, sim, s.phase === 'playoffs' && !alive ? simAll : ''));
    }

    // ---- tabs
    const tabs: [Tab, string][] = [['week', 'RESULTADOS'], ['standings', 'CLASIFICACIÓN'], ['leaders', 'LÍDERES'], ['teams', 'EQUIPOS'], ['playoffs', 'PLAYOFFS'], ...(this.ext?.tabs.map(([id, label]) => [id, label] as [Tab, string]) ?? [])];
    const tabBar = h('nav', { class: 'season-tabs' }, ...tabs.map(([id, label]) => {
      const b = h('button', { class: `st-tab ${this.tab === id ? 'on' : ''}`, 'data-nav': true }, label);
      b.addEventListener('click', () => { this.tab = id; audio.ui('move'); this.hub(); (this.root.querySelector('.st-tab.on') as HTMLElement | null)?.focus({ preventScroll: true }); });
      return b;
    }));
    const body = h('div', { class: 'season-body' });
    switch (this.tab) {
      case 'week': body.append(this.weekView()); break;
      case 'standings': body.append(this.standingsView()); break;
      case 'leaders': body.append(this.leadersView()); break;
      case 'teams': body.append(this.teamsView()); break;
      case 'playoffs': body.append(this.playoffView()); break;
      default: {
        const ext = this.ext?.tabs.find(([id]) => id === this.tab);
        if (ext) body.append(ext[2](() => this.hub()));
      }
    }
    sc.append(h('div', { class: 'hub-grid' }, card, h('div', { class: 'hub-main' }, tabBar, body)));
    this.cleanup = navList(sc, { onBack: () => this.host.showMain() });
    const focus = sc.querySelector('.next-card .cta') ?? sc.querySelector('.st-tab.on');
    (focus as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private teamBlock(t: Team, mine: boolean) {
    return h('div', { class: `nc-team ${mine ? 'mine' : ''}` }, h('img', { src: logoURL(t, 110), alt: t.name }), h('b', {}, t.name), h('small', {}, `${t.city} · ${record(this.s!, t.id)}`));
  }

  private resultStrip(g: SeasonGame, big = false) {
    const s = this.s!;
    const away = teamById(g.away), home = teamById(g.home);
    const mine = isUserGame(s, g);
    const won = g.played && ((g.home === s.userTeam && g.homeScore! > g.awayScore!) || (g.away === s.userTeam && g.awayScore! > g.homeScore!));
    const lost = g.played && mine && !won && g.homeScore !== g.awayScore;
    const side = (t: Team, score: number | undefined, win: boolean) => h('span', { class: `rs-side ${win ? 'w' : ''}` }, h('img', { src: logoURL(t, 40), alt: '' }), h('b', {}, t.abbr), h('i', {}, g.played ? String(score) : ''));
    return h('div', { class: `result-strip ${mine ? 'mine' : ''} ${big ? 'big' : ''} ${won ? 'won' : lost ? 'lost' : ''}` },
      big ? h('span', { class: 'rs-tag' }, mine ? (won ? 'VICTORIA' : lost ? 'DERROTA' : 'EMPATE') : 'FINAL') : '',
      side(away, g.awayScore, g.played && g.awayScore! > g.homeScore!),
      h('span', { class: 'rs-at' }, g.played ? (g.ot ? 'FINAL/OT' : 'FINAL') : '@'),
      side(home, g.homeScore, g.played && g.homeScore! > g.awayScore!));
  }

  // ------------------------------------------------------------------ actions
  private play(g: SeasonGame, label: string) {
    const s = this.s!;
    audio.unlock(); audio.ui('select');
    this.pendingGame = g.id;
    this.dispose();
    clear(this.root);
    this.host.startMatch({
      home: teamById(g.home), away: teamById(g.away), homeUni: 'home', awayUni: 'away',
      userTeam: g.home === s.userTeam ? 0 : 1, difficulty: s.difficulty, quarterSeconds: s.quarterMinutes * 60,
      season: { gameId: g.id, playoff: !!g.round, label: label.charAt(0) + label.slice(1).toLowerCase(), career: !!this.ext },
    });
  }

  /** Called by the app when a season match ends (result null = abandoned without playing). */
  onMatchReturn(result: MatchResult | null) {
    this.s = this.store.load();
    if (!this.s) { if (this.ext) this.ext.setup(); else this.showSetup(); return; }
    if (result && this.pendingGame) {
      const players = result.players.map(([id, l]) => [id, l as unknown as Record<string, number>] as [string, Record<string, number>]);
      recordUserGame(this.s, this.pendingGame, {
        homeScore: result.homeScore, awayScore: result.awayScore, ot: result.ot, players,
        homeYds: result.teams[0].totalYds, awayYds: result.teams[1].totalYds, homeTO: result.teams[0].turnovers, awayTO: result.teams[1].turnovers,
      });
      this.lastResult = this.pendingGame;
      this.finishWeek(false, true);
    }
    this.pendingGame = null;
    this.hub();
  }

  /** Simulates the rest of the current week/round (optionally the user's game too) and advances. */
  private finishWeek(includeUser: boolean, silent = false) {
    const s = this.s!;
    const wk = currentWeekKey(s);
    const ug = s.games.find((g) => g.week === wk && isUserGame(s, g));
    simulateRest(s, includeUser);
    if (includeUser && ug) this.lastResult = ug.id;
    else if (!includeUser && !silent) this.lastResult = null;
    this.viewWeek = wk;
    advance(s);
    this.store.save(s);
    this.ext?.afterSave?.(s);
    save.settings.difficulty = s.difficulty; persist();
    if (!silent) this.hub();
  }

  // ------------------------------------------------------------------ views
  private allWeeks() {
    const s = this.s!;
    return [...new Set(s.games.map((g) => g.week))].sort((a, b) => a - b);
  }

  private weekView() {
    const s = this.s!;
    const weeks = this.allWeeks();
    if (!weeks.includes(this.viewWeek)) this.viewWeek = weeks[0];
    const idx = weeks.indexOf(this.viewWeek);
    const name = (w: number) => (w >= 100 ? ROUND_NAMES[ROUND_WEEKS[w]] : `SEMANA ${w + 1}`);
    const prev = h('button', { class: 'arrow', 'data-nav': true, disabled: idx <= 0, 'aria-label': 'Semana anterior' }, '‹');
    const next = h('button', { class: 'arrow', 'data-nav': true, disabled: idx >= weeks.length - 1, 'aria-label': 'Semana siguiente' }, '›');
    prev.addEventListener('click', () => { this.viewWeek = weeks[Math.max(0, idx - 1)]; this.hub(); });
    next.addEventListener('click', () => { this.viewWeek = weeks[Math.min(weeks.length - 1, idx + 1)]; this.hub(); });
    const games = gamesOfWeek(s, this.viewWeek).sort((a, b) => Number(isUserGame(s, b)) - Number(isUserGame(s, a)));
    return h('div', { class: 'week-view' },
      h('div', { class: 'wk-nav' }, prev, h('b', {}, name(this.viewWeek)), next),
      h('div', { class: 'wk-list' }, ...games.map((g) => this.resultStrip(g))));
  }

  private standingsView() {
    const s = this.s!;
    const st = standings(s);
    const seeds = s.seeds ?? (s.phase === 'regular' ? computeSeeds(s) : null);
    const seedOf = (id: string) => { for (const c of ['AC', 'NC'] as Conference[]) { const i = seeds?.[c].indexOf(id) ?? -1; if (i >= 0) return i + 1; } return 0; };
    const confs = (['AC', 'NC'] as Conference[]).map((c) => h('div', { class: 'st-conf' }, h('h3', {}, CONFERENCE_NAMES[c]),
      ...(['Este', 'Norte', 'Sur', 'Oeste'] as Division[]).map((d) => {
        const rows = st.filter((x) => x.conf === c && x.div === d);
        return h('table', { class: 'st-table' },
          h('thead', {}, h('tr', {}, h('th', { class: 'l' }, d.toUpperCase()), h('th', {}, 'V'), h('th', {}, 'D'), h('th', {}, 'E'), h('th', {}, 'PCT'), h('th', {}, 'PF'), h('th', {}, 'PC'), h('th', {}, 'DIF'), h('th', {}, 'RACHA'))),
          h('tbody', {}, ...rows.map((r) => {
            const sd = seedOf(r.team.id);
            return h('tr', { class: r.team.id === s.userTeam ? 'mine' : '' },
              h('td', { class: 'l' }, h('img', { src: logoURL(r.team, 32), alt: '' }), r.team.name, sd ? h('sup', {}, String(sd)) : ''),
              h('td', {}, String(r.w)), h('td', {}, String(r.l)), h('td', {}, String(r.t)), h('td', {}, r.pct.toFixed(3).replace(/^0/, '')),
              h('td', {}, String(r.pf)), h('td', {}, String(r.pa)), h('td', { class: r.pf - r.pa >= 0 ? 'pos' : 'neg' }, `${r.pf - r.pa > 0 ? '+' : ''}${r.pf - r.pa}`), h('td', {}, r.streak));
          })));
      })));
    return h('div', {}, h('p', { class: 'st-note' }, seeds ? `Superíndice = puesto de playoffs${s.phase === 'regular' ? ' si la temporada acabara hoy' : ''} (1-4 campeones de división, 5-7 comodines).` : ''), h('div', { class: 'st-confs' }, ...confs));
  }

  private leadersView() {
    const s = this.s!;
    const cats: [LeaderKey, string][] = [['passYds', 'YARDAS DE PASE'], ['passTD', 'TD DE PASE'], ['rushYds', 'YARDAS DE CARRERA'], ['rushTD', 'TD DE CARRERA'], ['recYds', 'YARDAS DE RECEPCIÓN'], ['rec', 'RECEPCIONES'], ['tackles', 'TACKLES'], ['sacks', 'SACKS'], ['defInt', 'INTERCEPCIONES']];
    const any = Object.keys(s.stats).length > 0;
    if (!any) return h('div', { class: 'empty' }, 'Las estadísticas aparecerán cuando se juegue la primera semana.');
    return h('div', { class: 'lead-grid' }, ...cats.map(([k, label]) => h('div', { class: 'lead-card' }, h('h4', {}, label),
      ...leaders(s, k, 5).map((x, i) => {
        const info = playerIndex.get(x.id);
        if (!info) return '';
        return h('div', { class: `lead-row ${info.team.id === s.userTeam ? 'mine' : ''}` }, h('span', { class: 'lr-n' }, String(i + 1)), h('img', { src: logoURL(info.team, 28), alt: '' }),
          h('span', { class: 'lr-name' }, `${info.p.first[0]}. ${info.p.last}`, h('small', {}, `${info.p.pos} · ${info.team.abbr}`)), h('b', {}, String(x.value)));
      }))));
  }

  private teamsView() {
    const s = this.s!;
    const rows = TEAMS.map((t) => ({ t, ...s.teamStats[t.id] })).sort((a, b) => (b.pf - b.pa) - (a.pf - a.pa));
    const gp = (id: string) => Math.max(1, s.games.filter((g) => g.played && (g.home === id || g.away === id)).length);
    return h('table', { class: 'st-table teams' },
      h('thead', {}, h('tr', {}, h('th', { class: 'l' }, 'EQUIPO'), h('th', {}, 'PF'), h('th', {}, 'PC'), h('th', {}, 'YDS/P'), h('th', {}, 'YDS PERM./P'), h('th', {}, 'PÉRDIDAS'), h('th', {}, 'RECUP.'))),
      h('tbody', {}, ...rows.map((r) => h('tr', { class: r.t.id === s.userTeam ? 'mine' : '' },
        h('td', { class: 'l' }, h('img', { src: logoURL(r.t, 32), alt: '' }), `${r.t.city} ${r.t.name}`),
        h('td', {}, String(r.pf)), h('td', {}, String(r.pa)), h('td', {}, (r.yds / gp(r.t.id)).toFixed(0)), h('td', {}, (r.ydsAllowed / gp(r.t.id)).toFixed(0)),
        h('td', {}, String(r.turnovers)), h('td', {}, String(r.takeaways))))));
  }

  private playoffView() {
    const s = this.s!;
    if (s.phase === 'regular') {
      const seeds = computeSeeds(s);
      return h('div', {}, h('p', { class: 'st-note' }, `Los playoffs empiezan tras la semana ${s.weeks}. Si la temporada acabara hoy:`),
        h('div', { class: 'bracket-proj' }, ...(['AC', 'NC'] as Conference[]).map((c) => h('div', { class: 'bp-conf' }, h('h3', {}, CONFERENCE_NAMES[c]),
          ...seeds[c].map((id, i) => { const t = teamById(id); return h('div', { class: `bp-row ${id === s.userTeam ? 'mine' : ''}` }, h('span', {}, String(i + 1)), h('img', { src: logoURL(t, 28), alt: '' }), t.name, h('small', {}, record(s, id)), i === 0 ? h('em', {}, 'descansa en Wild Card') : ''); })))));
    }
    const col = (round: Round, c?: Conference) => {
      const gs = s.games.filter((g) => g.round === round && (!c || g.conf === c));
      return h('div', { class: 'br-col' }, h('h4', {}, ROUND_NAMES[round]), ...(gs.length ? gs.map((g) => this.resultStrip(g)) : [h('div', { class: 'br-tbd' }, 'Por decidir')]));
    };
    return h('div', { class: 'bracket' },
      ...(['AC', 'NC'] as Conference[]).map((c) => h('div', { class: 'br-conf' }, h('h3', {}, CONFERENCE_NAMES[c]), h('div', { class: 'br-cols' }, ...ROUND_ORDER.slice(0, 3).map((r) => col(r, c))))),
      h('div', { class: 'br-final' }, col('FINAL')));
  }
}
