// Career mode screens: setup, plus roster / free agency / history tabs on top of the season hub.
import { audio } from '../core/Audio';
import { save } from '../core/Storage';
import { CONFERENCE_NAMES, TEAMS, teamById, teamRatings, type Player, type Position } from '../data/teams';
import { logoURL } from '../data/logo';
import {
  MAX_ROSTER, TRAIN_COST, applyRoster, capSpace, createCareer, loadCareer, nextSeason, payroll, release, restoreRosters, rewardGames,
  saveCareer, sign, train, type CareerState,
} from '../game/Career';
import { record } from '../game/Season';
import { clear, h, navList } from './dom';
import { SeasonUI, type SeasonHost } from './SeasonUI';
import { openTeamPicker } from './teamPicker';

const POS_ORDER: Position[] = ['QB', 'RB', 'WR', 'TE', 'OL', 'DL', 'LB', 'CB', 'FS', 'SS', 'K'];
const LENGTHS: [number, string, string][] = [[6, '6 SEMANAS', 'Rápida'], [10, '10 SEMANAS', 'Media'], [17, '17 SEMANAS', 'Completa']];

export class CareerUI {
  private c: CareerState | null = loadCareer();
  private season: SeasonUI;
  private msg = '';
  private cleanup: (() => void) | null = null;
  private setupSel = { team: 'dal', weeks: 10, difficulty: save.settings.difficulty, quarterMinutes: save.settings.quarterMinutes };

  constructor(private root: HTMLElement, private host: SeasonHost) {
    this.season = new SeasonUI(root, host,
      {
        load: () => this.c?.season ?? null,
        save: (s) => { if (!this.c) return; if (s) this.c.season = s; saveCareer(this.c); },
      },
      {
        title: 'MODO CARRERA',
        info: () => {
          const c = this.c!;
          return `Año ${c.year} · Tope salarial $${c.cap}M · Espacio $${capSpace(c)}M · ${c.points} pts de entrenamiento${c.titles ? ` · ${c.titles} título${c.titles > 1 ? 's' : ''}` : ''}`;
        },
        tabs: [
          ['roster', 'PLANTILLA', (re) => this.rosterView(re)],
          ['fa', 'AGENCIA LIBRE', (re) => this.faView(re)],
          ['history', 'HISTORIAL', () => this.historyView()],
        ],
        afterSave: () => { if (!this.c) return; const pts = rewardGames(this.c); if (pts) this.msg = `+${pts} puntos de entrenamiento por el partido`; saveCareer(this.c); },
        nextSeason: () => {
          const c = this.c!;
          nextSeason(c, record(c.season, c.teamId));
          saveCareer(c);
          this.season.tab = 'history';
        },
        quit: () => { saveCareer(null); restoreRosters(); this.c = null; this.setup(); },
        setup: () => this.setup(),
      });
  }

  summary() {
    const c = this.c;
    if (!c) return null;
    const t = teamById(c.teamId);
    return `${t.name} · Año ${c.year} · ${record(c.season, c.teamId)}`;
  }

  open() {
    this.c = loadCareer();
    if (this.c) { applyRoster(this.c); this.season.open(); }
    else this.setup();
  }

  /** Leaving career mode: the team gets its default roster back for other modes. */
  leave() { restoreRosters(); }

  onMatchReturn(result: Parameters<SeasonUI['onMatchReturn']>[0]) {
    this.c = loadCareer();
    if (this.c) applyRoster(this.c);
    this.season.onMatchReturn(result);
  }

  dispose() { this.cleanup?.(); this.cleanup = null; this.season.dispose(); }

  // ------------------------------------------------------------------ setup
  private setup() {
    this.cleanup?.();
    clear(this.root);
    this.root.classList.remove('hidden');
    const sc = h('div', { class: 'screen season setup' });
    this.root.append(sc);
    const render = () => {
      clear(sc);
      const team = teamById(this.setupSel.team);
      const r = teamRatings(team);
      const pick = h('button', { class: 'ss-team', 'data-nav': true, style: `--tc:${team.primary};--ts:${team.secondary}` },
        h('img', { src: logoURL(team, 200), alt: team.name }),
        h('span', {}, h('small', {}, `${CONFERENCE_NAMES[team.conference]} · ${team.division}`), h('b', {}, `${team.city} ${team.name}`), h('em', {}, `OVR ${r.ovr} · ATQ ${r.off} · DEF ${r.def}`)),
        h('span', { class: 'ss-change' }, 'CAMBIAR EQUIPO'));
      pick.addEventListener('click', () => {
        this.cleanup?.();
        openTeamPicker(sc, { title: 'TU FRANQUICIA', current: this.setupSel.team, onPick: (t) => { this.setupSel.team = t.id; this.host.preview(t, teamById(t.id === 'phi' ? 'dal' : 'phi')); render(); }, onClose: () => render() });
      });
      const seg = (opts: [number, string, string][], cur: number, set: (v: number) => void) => h('div', { class: 'seg' }, ...opts.map(([v, label, sub]) => {
        const b = h('button', { class: `seg-btn ${cur === v ? 'on' : ''}`, 'data-nav': true }, h('b', {}, label), h('small', {}, sub));
        b.addEventListener('click', () => { set(v); audio.ui('move'); render(); });
        return b;
      }));
      const start = h('button', { class: 'cta big', 'data-nav': true }, 'EMPEZAR CARRERA');
      start.addEventListener('click', () => {
        audio.unlock(); audio.ui('select');
        restoreRosters();
        this.c = createCareer(this.setupSel.team, this.setupSel.weeks, this.setupSel.difficulty, this.setupSel.quarterMinutes);
        applyRoster(this.c);
        saveCareer(this.c);
        this.season.tab = 'roster';
        this.season.open();
      });
      const back = h('button', { class: 'back-btn', 'data-nav': true }, h('span', { class: 'chev' }), 'VOLVER');
      back.addEventListener('click', () => { audio.ui('back'); this.host.showMain(); });
      sc.append(
        h('header', { class: 'scr-head' }, back, h('h1', {}, 'MODO CARRERA'),
          h('div', { class: 'scr-sub' }, 'Dirige una franquicia durante varias temporadas: tope salarial, fichajes, entrenamiento, draft y Super Bowl')),
        h('div', { class: 'ss-grid' }, pick,
          h('div', { class: 'ss-opts' },
            h('ul', { class: 'career-rules' },
              h('li', {}, 'Cada jugador tiene edad y salario; la plantilla no puede superar el tope salarial.'),
              h('li', {}, 'Ganas puntos de entrenamiento por jugar (+1), ganar (+3), ganar en playoffs (+5) y el título (+10).'),
              h('li', {}, 'En pretemporada los jóvenes mejoran, los veteranos declinan o se retiran y llegan 3 novatos del draft.')),
            h('div', { class: 'opt' }, h('label', {}, 'DURACIÓN DE CADA TEMPORADA'), seg(LENGTHS, this.setupSel.weeks, (v) => { this.setupSel.weeks = v; })),
            h('div', { class: 'opt' }, h('label', {}, 'DIFICULTAD'), seg(['Rookie', 'Pro', 'All-Pro', 'Legend'].map((d, i) => [i, d.toUpperCase(), ''] as [number, string, string]), this.setupSel.difficulty, (v) => { this.setupSel.difficulty = v; })),
            h('div', { class: 'opt' }, h('label', {}, 'MINUTOS POR CUARTO'), seg([2, 3, 5, 8].map((m) => [m, `${m} MIN`, ''] as [number, string, string]), this.setupSel.quarterMinutes, (v) => { this.setupSel.quarterMinutes = v; })),
            start)));
      this.cleanup = navList(sc, { onBack: () => this.host.showMain() });
    };
    if (!TEAMS.some((t) => t.id === this.setupSel.team)) this.setupSel.team = 'dal';
    render();
    (sc.querySelector('.cta') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ tabs
  private money(v: number) { return `$${v.toFixed(1)}M`; }

  private capBar() {
    const c = this.c!;
    const pct = Math.min(100, (payroll(c) / c.cap) * 100);
    return h('div', { class: 'cap-bar' },
      h('div', { class: 'cap-info' }, h('span', {}, `Nómina ${this.money(payroll(c))} de ${this.money(c.cap)}`), h('b', { class: capSpace(c) < 0 ? 'neg' : '' }, `Espacio ${this.money(capSpace(c))}`), h('span', {}, `${c.roster.length}/${MAX_ROSTER} jugadores`), h('b', { class: 'pts' }, `${c.points} pts`)),
      h('i', { style: `--p:${pct}%` }),
      this.msg ? h('div', { class: 'cap-msg' }, this.msg) : '');
  }

  private rosterView(rerender: () => void) {
    const c = this.c!;
    const groups = POS_ORDER.map((pos) => {
      const players = c.roster.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr);
      return h('div', { class: 'cr-group' }, h('h4', {}, `${pos} · ${players.length}`),
        ...players.map((p, i) => this.playerRow(p, i === 0, [
          ['ENTRENAR', `+ media (${TRAIN_COST} pts)`, c.points < TRAIN_COST || p.ovr >= 99, () => { const err = train(c, p.id); this.msg = err ?? `${p.first} ${p.last} sube a ${p.ovr}`; saveCareer(c); rerender(); }],
          ['BAJA', 'Liberar', false, () => {
            if (!confirm(`¿Dar de baja a ${p.first} ${p.last}? Libera ${this.money(c.salaries[p.id] ?? 0)}.`)) return;
            const err = release(c, p.id); this.msg = err ?? `${p.first} ${p.last} pasa a la agencia libre`; saveCareer(c); rerender();
          }],
        ])));
    });
    const bar = this.capBar();
    this.msg = '';
    return h('div', { class: 'career' }, bar, h('p', { class: 'st-note' }, 'Los titulares son los mejores de cada posición (marcados con ★). Entrenar mejora los atributos clave de la posición.'), h('div', { class: 'cr-groups' }, ...groups));
  }

  private faView(rerender: () => void) {
    const c = this.c!;
    const list = c.freeAgents.map((p) => this.playerRow(p, false, [
      ['FICHAR', this.money(c.salaries[p.id] ?? 0), (c.salaries[p.id] ?? 0) > capSpace(c) || c.roster.length >= MAX_ROSTER, () => {
        const err = sign(c, p.id); this.msg = err ?? `¡Fichado! ${p.first} ${p.last} (${p.pos}, ${p.ovr})`; saveCareer(c); rerender();
      }],
    ], true));
    const bar = this.capBar();
    this.msg = '';
    return h('div', { class: 'career' }, bar,
      h('p', { class: 'st-note' }, 'Jugadores sin equipo. Ficharlos ocupa espacio salarial; si no te cabe, da de baja a alguien en PLANTILLA. Nueva agencia libre cada pretemporada.'),
      list.length ? h('div', { class: 'cr-list' }, ...list) : h('div', { class: 'empty' }, 'No quedan agentes libres esta temporada.'));
  }

  private playerRow(p: Player, starter: boolean, actions: [string, string, boolean, () => void][], fa = false) {
    const c = this.c!;
    const btns = actions.map(([label, sub, disabled, fn]) => {
      const b = h('button', { class: `cr-btn ${label === 'BAJA' ? 'danger' : ''}`, 'data-nav': true, disabled }, h('b', {}, label), h('small', {}, sub));
      b.addEventListener('click', () => { audio.ui('select'); fn(); });
      return b;
    });
    return h('div', { class: `cr-row ${starter ? 'starter' : ''}` },
      fa ? h('span', { class: 'cr-pos' }, p.pos) : h('span', { class: 'cr-num' }, `#${p.number}`),
      h('span', { class: 'cr-name' }, starter ? h('em', {}, '★ ') : '', `${p.first} ${p.last}`, h('small', {}, `${c.ages[p.id] ?? '—'} años · ${this.money(c.salaries[p.id] ?? 0)}`)),
      h('span', { class: 'cr-ovr' }, String(p.ovr)),
      h('span', { class: 'cr-actions' }, ...btns));
  }

  private historyView() {
    const c = this.c!;
    const team = teamById(c.teamId);
    return h('div', { class: 'career' },
      c.log.length ? h('div', { class: 'cr-news' }, h('h4', {}, `PRETEMPORADA ${c.year}`), ...c.log.map((n) => h('div', {}, n))) : '',
      h('div', { class: 'cr-trophies' }, h('img', { src: logoURL(team, 72), alt: '' }), h('div', {}, h('b', {}, `${c.titles} ${c.titles === 1 ? 'título' : 'títulos'} del Super Bowl`), h('small', {}, `Temporada ${c.year} en curso · ${record(c.season, c.teamId)}`))),
      c.history.length
        ? h('table', { class: 'st-table' }, h('thead', {}, h('tr', {}, h('th', { class: 'l' }, 'AÑO'), h('th', {}, 'RÉCORD'), h('th', { class: 'l' }, 'RESULTADO'))),
          h('tbody', {}, ...[...c.history].reverse().map((y) => h('tr', { class: y.result.startsWith('Campeón') ? 'mine' : '' }, h('td', { class: 'l' }, String(y.year)), h('td', {}, y.record), h('td', { class: 'l' }, y.result)))))
        : h('div', { class: 'empty' }, 'Tu historial aparecerá al terminar la primera temporada.'));
  }
}
