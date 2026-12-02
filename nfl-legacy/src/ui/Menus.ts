// Front-end screens: cinematic main menu, Quick Match setup, Practice, Records, Settings, Controls.
import { audio } from '../core/Audio';
import { save, persist, resolveQuality, type Settings } from '../core/Storage';
import { CONFERENCE_NAMES, DEFAULT_AWAY, DEFAULT_HOME, TEAMS, teamById, teamRatings, type Team, type UniformKey } from '../data/teams';
import { logoURL } from '../data/logo';
import type { Drill, MatchConfig } from '../game/Match';
import type { TeamIdx } from '../sim/Rules';
import { clear, h, navList } from './dom';
import { openTeamPicker } from './teamPicker';
import logoEmblem from '../assets/logo-emblem.svg';
import { SeasonUI } from './SeasonUI';
import { Editor } from './Editor';
import { CareerUI } from './CareerUI';
import type { MatchResult } from '../game/Match';

export interface MenuHost {
  startMatch(cfg: MatchConfig): void;
  setPreviewTeams(home: Team, away: Team, homeUni: UniformKey, awayUni: UniformKey): void;
  applySettings(): void;
}

const DIFFS = [
  { name: 'Rookie', desc: 'Para aprender' },
  { name: 'Pro', desc: 'Equilibrado' },
  { name: 'All-Pro', desc: 'La CPU se adapta' },
  { name: 'Legend', desc: 'Sin piedad' },
];
const QUARTERS = [2, 3, 5, 8];
const validTeam = (id: string | undefined, fallback: string) => (id && TEAMS.some((t) => t.id === id) ? id : fallback);

export class Menus {
  private el: HTMLElement;
  private cleanup: (() => void) | null = null;
  private host: MenuHost;
  private sel = {
    home: validTeam(save.lastSetup?.home, DEFAULT_HOME),
    away: validTeam(save.lastSetup?.away, DEFAULT_AWAY),
    homeUni: (save.lastSetup?.homeUni ?? 'home') as UniformKey,
    awayUni: (save.lastSetup?.awayUni ?? 'away') as UniformKey,
    userSide: (save.lastSetup?.userSide ?? 'home') as 'home' | 'away',
  };

  constructor(root: HTMLElement, host: MenuHost) {
    this.host = host;
    this.el = h('div', { class: 'menus' });
    root.append(this.el);
    this.season = new SeasonUI(this.el, {
      startMatch: (cfg) => { this.hide(); host.startMatch(cfg); },
      showMain: () => this.showMain(),
      preview: (home, away) => host.setPreviewTeams(home, away, 'home', 'away'),
    });
    this.career = new CareerUI(this.el, {
      startMatch: (cfg) => { this.hide(); host.startMatch(cfg); },
      showMain: () => this.showMain(),
      preview: (home, away) => host.setPreviewTeams(home, away, 'home', 'away'),
    });
    this.editor = new Editor(this.el, {
      back: () => this.showMain(),
      refresh: (t) => host.setPreviewTeams(t, teamById(t.id === this.sel.away ? this.sel.home : this.sel.away), 'home', 'away'),
    });
    this.preview();
  }

  readonly editor: Editor;
  readonly career: CareerUI;
  careerReturn(result: MatchResult | null) { this.el.classList.remove('hidden'); this.career.onMatchReturn(result); }

  private showEditor() {
    this.screen('editor-pick');
    const host = this.el.querySelector('.screen') as HTMLElement;
    this.cleanup?.();
    openTeamPicker(host, { title: 'EDITAR EQUIPO', current: this.sel.home, onPick: (t) => this.editor.open(t.id), onClose: () => this.showMain() });
  }

  readonly season: SeasonUI;

  showSeason() { this.season.open(); }
  seasonReturn(result: MatchResult | null) { this.el.classList.remove('hidden'); this.season.onMatchReturn(result); }

  private preview() {
    this.host.setPreviewTeams(teamById(this.sel.home), teamById(this.sel.away), this.sel.homeUni, this.sel.awayUni);
  }

  hide() { this.cleanup?.(); this.cleanup = null; this.season.dispose(); this.editor.dispose(); this.career.dispose(); clear(this.el); this.el.classList.add('hidden'); }

  private screen(cls: string, ...children: (Node | string)[]) {
    this.cleanup?.();
    this.season.dispose();
    this.editor?.dispose();
    this.career?.dispose();
    clear(this.el);
    this.el.classList.remove('hidden');
    const s = h('div', { class: `screen ${cls}` }, ...children);
    this.el.append(s);
    return s;
  }

  private backBtn(fn: () => void) {
    const b = h('button', { class: 'back-btn', 'data-nav': true, 'aria-label': 'Volver' }, h('span', { class: 'chev' }), 'VOLVER');
    b.addEventListener('click', () => { audio.ui('back'); fn(); });
    return b;
  }

  // ------------------------------------------------------------------ main
  private startTutorial() {
    audio.unlock(); audio.ui('select');
    save.tutorialOffered = true; persist();
    const home = teamById(this.sel.home), away = teamById(this.sel.away);
    this.hide();
    this.host.startMatch({ home, away, homeUni: this.sel.homeUni, awayUni: this.sel.awayUni, userTeam: 0, difficulty: 0, quarterSeconds: 900, drill: 'tutorial' });
  }

  /** First launch: offer the tutorial once. */
  private offerTutorial(container: HTMLElement) {
    if (save.practice.tutorialDone || save.tutorialOffered) return;
    const yes = h('button', { class: 'cta', 'data-nav': true }, 'EMPEZAR TUTORIAL');
    const no = h('button', { class: 'ghost-btn', 'data-nav': true }, 'Ahora no');
    const box = h('div', { class: 'first-run' }, h('div', { class: 'fr-card' },
      h('div', { class: 'fc-kicker' }, '¿PRIMERA VEZ?'),
      h('b', {}, 'Aprende a jugar en 3 minutos'),
      h('p', {}, 'Un tutorial guiado paso a paso: elegir jugada, snap, pasar, correr, esquivar y placar. Con instrucciones para pantalla táctil, teclado y mando.'),
      h('div', { class: 'nc-actions' }, yes, no)));
    yes.addEventListener('click', () => { box.remove(); this.startTutorial(); });
    no.addEventListener('click', () => { save.tutorialOffered = true; persist(); box.remove(); audio.ui('back'); });
    container.append(box);
    yes.focus({ preventScroll: true });
  }

  showMain() {
    this.career.leave();
    const items: [string, string, () => void][] = [
      ...(save.practice.tutorialDone ? [] : [['TUTORIAL', 'Aprende a jugar paso a paso (3 minutos)', () => this.startTutorial()] as [string, string, () => void]]),
      ['QUICK MATCH', '32 equipos · partido completo 11 contra 11', () => this.showQuick()],
      ['TEMPORADA', this.season.summary() ? `Continuar: ${this.season.summary()}` : 'Calendario, clasificación, playoffs y SUPER BOWL', () => this.showSeason()],
      ['PRÁCTICA', 'Pases, recepciones, defensa, field goals y tutorial', () => this.showPractice()],
      ['MODO CARRERA', this.career.summary() ? `Continuar: ${this.career.summary()}` : 'Tu franquicia: fichajes, tope salarial, draft y varias temporadas', () => this.career.open()],
      ['EDITOR', 'Sube logos y edita los nombres de los jugadores', () => this.showEditor()],
      ['RÉCORD', 'Tu historial y estadísticas', () => this.showRecord()],
      ['AJUSTES', 'Gráficos, sonido y cámara', () => this.showSettings()],
      ['CONTROLES', 'Teclado, mando y táctil', () => this.showControls()],
    ];
    const list = h('nav', { class: 'main-list' });
    items.forEach(([label, sub, fn], i) => {
      const b = h('button', { class: 'main-item', 'data-nav': true, style: `--i:${i}` },
        h('span', { class: 'mi-num' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'mi-text' }, h('span', { class: 'mi-label' }, label), h('span', { class: 'mi-sub' }, sub)));
      b.addEventListener('click', () => { audio.unlock(); audio.ui('select'); fn(); });
      b.addEventListener('focus', () => audio.ui('move'));
      b.addEventListener('mouseenter', () => b.focus({ preventScroll: true }));
      list.append(b);
    });
    const rec = save.record;
    const home = teamById(this.sel.home), away = teamById(this.sel.away);
    const card = h('div', { class: 'feature-card' },
      h('div', { class: 'fc-kicker' }, 'PRÓXIMO PARTIDO'),
      h('div', { class: 'fc-match' },
        h('img', { src: logoURL(away, 120), alt: away.name }),
        h('span', { class: 'fc-vs' }, '@'),
        h('img', { src: logoURL(home, 120), alt: home.name })),
      h('div', { class: 'fc-names' }, `${away.city} ${away.name}`, h('br'), `en ${home.city} ${home.name}`),
      h('div', { class: 'fc-rec' },
        h('div', {}, h('b', {}, String(rec.wins)), h('small', {}, 'V')),
        h('div', {}, h('b', {}, String(rec.losses)), h('small', {}, 'D')),
        h('div', {}, h('b', {}, String(rec.ties)), h('small', {}, 'E')),
        h('div', {}, h('b', {}, String(rec.played)), h('small', {}, 'JUGADOS'))));
    const s = this.screen('main',
      h('div', { class: 'brand' }, h('img', { class: 'brand-logo', src: logoEmblem, alt: 'NFL LEGACY · American Football Experience' })),
      list, card,
      h('footer', { class: 'legal' }, 'Juego no oficial creado por fans, solo para uso personal. No afiliado, patrocinado ni respaldado por la NFL. Los nombres de equipos son marcas de sus propietarios; los logotipos del juego son dibujos originales.'));
    this.cleanup = navList(s.querySelector('.main-list') as HTMLElement);
    this.offerTutorial(s);
    (list.firstElementChild as HTMLElement).focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ quick match
  showQuick() {
    const s = this.screen('quick');
    const render = () => {
      clear(s);
      const panel = (side: 'away' | 'home') => {
        const team = teamById(this.sel[side]);
        const uniKey = side === 'home' ? 'homeUni' : 'awayUni';
        const r = teamRatings(team);
        const idx = TEAMS.findIndex((t) => t.id === team.id);
        const step = (d: number) => {
          let n = (idx + d + TEAMS.length) % TEAMS.length;
          const otherId = this.sel[side === 'home' ? 'away' : 'home'];
          if (TEAMS[n].id === otherId) n = (n + d + TEAMS.length) % TEAMS.length;
          this.sel[side] = TEAMS[n].id;
          audio.ui('move');
          this.preview(); render();
          (s.querySelector(`[data-focus="${side}-${d > 0 ? 'next' : 'prev'}"]`) as HTMLElement | null)?.focus();
        };
        const prev = h('button', { class: 'arrow', 'data-nav': true, 'data-focus': `${side}-prev`, 'aria-label': 'Equipo anterior' }, '‹');
        const next = h('button', { class: 'arrow', 'data-nav': true, 'data-focus': `${side}-next`, 'aria-label': 'Equipo siguiente' }, '›');
        prev.addEventListener('click', () => step(-1));
        next.addEventListener('click', () => step(1));
        const logoBtn = h('button', { class: 'tp-logo-btn', 'data-nav': true, title: 'Ver los 32 equipos' }, h('img', { class: 'tp-logo', src: logoURL(team, 220), alt: team.name }), h('span', {}, 'ELEGIR EQUIPO'));
        logoBtn.addEventListener('click', () => { audio.ui('select'); this.teamGrid(s, side, render); });
        const you = this.sel.userSide === side;
        const youBtn = h('button', { class: `you-toggle ${you ? 'on' : ''}`, 'data-nav': true }, you ? 'TÚ CONTROLAS' : 'CONTROLAR ESTE EQUIPO');
        youBtn.addEventListener('click', () => { this.sel.userSide = side; audio.ui('select'); render(); });
        const unis = h('div', { class: 'unis' }, ...(['home', 'away', 'alt'] as UniformKey[]).map((k) => {
          const u = team.uniforms[k];
          const b = h('button', { class: `uni ${this.sel[uniKey] === k ? 'on' : ''}`, 'data-nav': true, title: u.label },
            h('span', { class: 'sw', style: `--j:${u.jersey};--p:${u.pants};--hm:${u.helmet}` }), u.label);
          b.addEventListener('click', () => { this.sel[uniKey] = k; audio.ui('move'); this.preview(); render(); });
          return b;
        }));
        const bar = (label: string, v: number) => h('div', { class: 'rbar' }, h('span', {}, label), h('i', { style: `--v:${(v - 50) * 2}%` }), h('b', {}, String(v)));
        return h('section', { class: `team-panel ${side} ${you ? 'is-you' : ''}`, style: `--tc:${team.primary};--ts:${team.secondary};--td:${team.dark}` },
          h('div', { class: 'tp-side' }, side === 'home' ? 'LOCAL' : 'VISITANTE'),
          h('div', { class: 'tp-pick' }, prev, logoBtn, next),
          h('div', { class: 'tp-div' }, `${CONFERENCE_NAMES[team.conference]} · ${team.division}`),
          h('div', { class: 'tp-city' }, team.city),
          h('div', { class: 'tp-name' }, team.name),
          h('div', { class: 'tp-bars' }, bar('OVR', r.ovr), bar('ATQ', r.off), bar('DEF', r.def)),
          unis, youBtn);
      };
      const diff = h('div', { class: 'seg' }, ...DIFFS.map((d, i) => {
        const b = h('button', { class: `seg-btn ${save.settings.difficulty === i ? 'on' : ''}`, 'data-nav': true }, h('b', {}, d.name), h('small', {}, d.desc));
        b.addEventListener('click', () => { save.settings.difficulty = i; persist(); audio.ui('move'); render(); });
        return b;
      }));
      const qlen = h('div', { class: 'seg' }, ...QUARTERS.map((m) => {
        const b = h('button', { class: `seg-btn ${save.settings.quarterMinutes === m ? 'on' : ''}`, 'data-nav': true }, h('b', {}, `${m} MIN`), h('small', {}, 'por cuarto'));
        b.addEventListener('click', () => { save.settings.quarterMinutes = m; persist(); audio.ui('move'); render(); });
        return b;
      }));
      const start = h('button', { class: 'cta big', 'data-nav': true }, 'JUGAR PARTIDO');
      start.addEventListener('click', () => this.launchQuick());
      s.append(
        h('header', { class: 'scr-head' }, this.backBtn(() => this.showMain()), h('h1', {}, 'QUICK MATCH'), h('div', { class: 'scr-sub' }, '11 contra 11 · 32 equipos · cuatro cuartos · reglas completas')),
        h('div', { class: 'matchup' }, panel('away'), h('div', { class: 'vs' }, 'VS'), panel('home')),
        h('div', { class: 'options' },
          h('div', { class: 'opt' }, h('label', {}, 'DIFICULTAD'), diff),
          h('div', { class: 'opt' }, h('label', {}, 'DURACIÓN'), qlen),
          start));
      this.cleanup?.();
      this.cleanup = navList(s, { cols: 1, onBack: () => this.showMain() });
    };
    render();
    (s.querySelector('.cta') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private teamGrid(host: HTMLElement, side: 'home' | 'away', done: () => void) {
    this.cleanup?.();
    const restore = () => { this.cleanup = navList(host, { onBack: () => this.showMain() }); done(); };
    openTeamPicker(host, {
      title: side === 'home' ? 'EQUIPO LOCAL' : 'EQUIPO VISITANTE',
      current: this.sel[side], disabled: this.sel[side === 'home' ? 'away' : 'home'],
      onPick: (t) => { this.sel[side] = t.id; this.preview(); restore(); },
      onClose: restore,
    });
  }

  private launchQuick() {
    audio.unlock();
    audio.ui('select');
    save.lastSetup = { ...this.sel };
    persist();
    const userTeam: TeamIdx = this.sel.userSide === 'home' ? 0 : 1;
    this.hide();
    this.host.startMatch({
      home: teamById(this.sel.home), away: teamById(this.sel.away), homeUni: this.sel.homeUni, awayUni: this.sel.awayUni,
      userTeam, difficulty: save.settings.difficulty, quarterSeconds: save.settings.quarterMinutes * 60,
    });
  }

  // ------------------------------------------------------------------ practice
  showPractice() {
    const drills: [Drill, string, string, string][] = [
      ['tutorial', 'TUTORIAL', 'Aprende los controles paso a paso', save.practice.tutorialDone ? 'Completado' : 'Recomendado'],
      ['offense', 'ATAQUE Y PASES', 'Elige jugadas y lanza contra la defensa, sin reloj', `${save.practice.passCompletions}/${save.practice.passAttempts} pases`],
      ['receiving', 'RECEPCIONES', 'Controla al receptor X: corre la ruta y atrapa el pase del QB', 'WR'],
      ['defense', 'DEFENSA', 'Cambia de jugador, cubre, presiona y placa', 'Tackles'],
      ['fieldgoal', 'FIELD GOALS', 'Patadas desde 25 yardas, cada acierto aleja 5', `Récord ${save.practice.fgLongest} yd`],
    ];
    const team = teamById(this.sel.home);
    const opp = teamById(this.sel.away);
    const grid = h('div', { class: 'drill-grid' }, ...drills.map(([id, title, desc, meta], i) => {
      const b = h('button', { class: 'drill', 'data-nav': true, style: `--i:${i}` }, h('span', { class: 'dr-meta' }, meta), h('strong', {}, title), h('span', {}, desc));
      b.addEventListener('click', () => {
        audio.unlock(); audio.ui('select');
        this.hide();
        this.host.startMatch({ home: team, away: opp, homeUni: this.sel.homeUni, awayUni: this.sel.awayUni, userTeam: 0, difficulty: id === 'tutorial' ? 0 : save.settings.difficulty, quarterSeconds: 900, drill: id });
      });
      return b;
    }));
    const s = this.screen('practice',
      h('header', { class: 'scr-head' }, this.backBtn(() => this.showMain()), h('h1', {}, 'PRÁCTICA'), h('div', { class: 'scr-sub' }, `Entrenas con ${team.city} ${team.name} contra ${opp.name}`)),
      grid);
    this.cleanup = navList(s, { cols: 1, onBack: () => this.showMain() });
    (grid.firstElementChild as HTMLElement).focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ record
  showRecord() {
    const r = save.record;
    const pct = r.played ? Math.round(((r.wins + r.ties * 0.5) / r.played) * 1000) / 1000 : 0;
    const list = r.history.length
      ? h('div', { class: 'history' }, ...r.history.map((g) => {
        const home = teamById(g.home), away = teamById(g.away);
        const userScore = g.userTeam === 'home' ? g.homeScore : g.awayScore, oppScore = g.userTeam === 'home' ? g.awayScore : g.homeScore;
        const res = userScore > oppScore ? 'V' : userScore < oppScore ? 'D' : 'E';
        return h('div', { class: `hist-row r-${res}` },
          h('span', { class: 'hr-res' }, res),
          h('img', { src: logoURL(away, 48), alt: '' }), h('span', { class: 'hr-t' }, away.abbr), h('b', {}, `${g.awayScore} - ${g.homeScore}`), h('span', { class: 'hr-t' }, home.abbr), h('img', { src: logoURL(home, 48), alt: '' }),
          h('span', { class: 'hr-d' }, `${DIFFS[g.difficulty]?.name ?? ''} · ${new Date(g.date).toLocaleDateString()}`));
      }))
      : h('div', { class: 'empty' }, 'Todavía no has jugado partidos. Tu historial aparecerá aquí.');
    const reset = h('button', { class: 'ghost-btn danger', 'data-nav': true }, 'Borrar historial');
    reset.addEventListener('click', () => {
      if (!confirm('¿Borrar todo el historial de partidos?')) return;
      save.record = { played: 0, wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0, history: [] };
      persist(); this.showRecord();
    });
    const s = this.screen('record',
      h('header', { class: 'scr-head' }, this.backBtn(() => this.showMain()), h('h1', {}, 'RÉCORD')),
      h('div', { class: 'rec-grid' },
        ...([['PJ', r.played], ['V', r.wins], ['D', r.losses], ['E', r.ties], ['PCT', pct.toFixed(3)], ['PF', r.pointsFor], ['PC', r.pointsAgainst],
          ['FG MÁS LARGO', `${save.practice.fgLongest} yd`]] as [string, string | number][]).map(([k, v]) => h('div', { class: 'rec-cell' }, h('b', {}, String(v)), h('small', {}, k)))),
      list, h('div', { class: 'rec-actions' }, reset));
    this.cleanup = navList(s, { onBack: () => this.showMain() });
    (s.querySelector('.back-btn') as HTMLElement).focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ settings
  showSettings() {
    const st = save.settings;
    const s = this.screen('settings');
    const render = () => {
      clear(s);
      const seg = <K extends keyof Settings>(key: K, opts: [Settings[K], string][]) => h('div', { class: 'seg' }, ...opts.map(([v, label]) => {
        const b = h('button', { class: `seg-btn ${st[key] === v ? 'on' : ''}`, 'data-nav': true }, h('b', {}, label));
        b.addEventListener('click', () => { st[key] = v; persist(); this.host.applySettings(); audio.ui('move'); render(); });
        return b;
      }));
      const slider = (key: 'master' | 'sfx' | 'crowd', label: string) => {
        const inp = h('input', { type: 'range', min: 0, max: 100, value: Math.round(st[key] * 100), 'aria-label': label }) as HTMLInputElement;
        const out = h('output', {}, `${Math.round(st[key] * 100)}`);
        inp.addEventListener('input', () => { st[key] = Number(inp.value) / 100; out.textContent = inp.value; this.host.applySettings(); });
        inp.addEventListener('change', () => { persist(); audio.ui('move'); });
        return h('div', { class: 'slider' }, h('label', {}, label), inp, out);
      };
      s.append(
        h('header', { class: 'scr-head' }, this.backBtn(() => this.showMain()), h('h1', {}, 'AJUSTES')),
        h('div', { class: 'set-grid' },
          h('div', { class: 'opt' }, h('label', {}, `CALIDAD GRÁFICA${st.quality === 'auto' ? ` · detectada: ${resolveQuality('auto').toUpperCase()}` : ''}`),
            seg('quality', [['auto', 'AUTO'], ['low', 'BAJA'], ['medium', 'MEDIA'], ['high', 'ALTA']])),
          h('div', { class: 'opt' }, h('label', {}, 'CÁMARA POR DEFECTO'), seg('camera', [['behind', 'DETRÁS DEL QB'], ['broadcast', 'RETRANSMISIÓN']])),
          h('div', { class: 'opt' }, h('label', {}, 'SONIDO'), slider('master', 'General'), slider('sfx', 'Efectos'), slider('crowd', 'Público')),
          h('div', { class: 'opt' }, h('label', {}, 'AYUDAS EN PANTALLA'), seg('hints', [[true, 'SÍ'], [false, 'NO']])),
          h('div', { class: 'opt' }, h('label', {}, 'NARRADOR'), seg('narrator', [[true, 'ACTIVADO'], [false, 'NO']]), seg('narratorVoice', [[true, 'CON VOZ'], [false, 'SOLO SUBTÍTULOS']])),
          h('div', { class: 'opt' }, h('label', {}, 'ASISTENCIA DE PASE (precisión de tu QB)'), seg('assist', [[1, 'ALTA'], [0.6, 'MEDIA'], [0, 'SIN AYUDA']]))),
        h('p', { class: 'note' }, 'La calidad BAJA desactiva sombras y reduce el público y la resolución: recomendada para móviles y equipos modestos. El juego también reduce la resolución automáticamente si los FPS bajan.'));
      this.cleanup?.();
      this.cleanup = navList(s, { onBack: () => this.showMain() });
    };
    render();
    (s.querySelector('.back-btn') as HTMLElement).focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ controls
  showControls() {
    const col = (title: string, rows: [string, string][]) => h('div', { class: 'ctrl-col' }, h('h3', {}, title), ...rows.map(([k, v]) => h('div', { class: 'cc-row' }, h('kbd', {}, k), h('span', {}, v))));
    const s = this.screen('controls',
      h('header', { class: 'scr-head' }, this.backBtn(() => this.showMain()), h('h1', {}, 'CONTROLES')),
      h('div', { class: 'ctrl-grid' },
        col('ATAQUE', [['ESPACIO', 'Snap'], ['✕ ○ □ △  ó  1 2 3 4', 'Pase rápido a WR izq., WR der., TE, RB'], ['Pases largos', 'Salen bombeados solos'], ['Q / E (menú)', 'Pestaña Pase / Carrera'], ['WASD', 'Mover QB / corredor'], ['SHIFT', 'Sprint (gasta resistencia)'], ['Q', 'Juke (esquiva lateral)'], ['E', 'Spin'], ['F', 'Stiff arm'], ['ESPACIO (con balón)', 'Lanzarse por la yarda extra'], ['X', 'Slide del QB']]),
        col('DEFENSA', [['TAB / C', 'Cambiar al defensor más cercano'], ['WASD', 'Mover'], ['SHIFT', 'Sprint'], ['ESPACIO', 'Placaje en plancha'], ['F', 'Saltar / bloquear / interceptar (con balón: stiff arm)'], ['Sin input', 'Tu jugador sigue su asignación']]),
        col('GENERAL', [['V', 'Cambiar cámara'], ['T', 'Tiempo muerto'], ['R', 'Repetición tras la jugada'], ['ESC / P', 'Pausa'], ['1-8', 'Elegir jugada rápida']]),
        col('MANDO (PLAYSTATION) / TÁCTIL', [['Stick izq.', 'Mover'], ['✕ ○ □ △', 'Pase a WR izq. · WR der. · TE · RB'], ['Aro verde', 'Receptor libre'], ['✕', 'Snap / placaje / lanzarse'], ['○', 'Cambiar defensor'], ['△', 'Bloquear pase · stiff arm'], ['□', 'Slide del QB'], ['L1 / R1', 'Juke / Spin'], ['R2', 'Sprint'], ['OPTIONS', 'Pausa'], ['Táctil', 'Joystick a la izquierda; toca ✕ ○ □ △ sobre el receptor para lanzar']])));
    this.cleanup = navList(s, { onBack: () => this.showMain() });
    (s.querySelector('.back-btn') as HTMLElement).focus({ preventScroll: true });
  }
}
