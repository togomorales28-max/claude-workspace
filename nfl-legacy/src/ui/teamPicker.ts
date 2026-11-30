// Full-screen picker with the 32 teams grouped by conference and division.
import { audio } from '../core/Audio';
import { CONFERENCE_NAMES, TEAMS, teamRatings, type Conference, type Division, type Team } from '../data/teams';
import { logoURL } from '../data/logo';
import { h, navList } from './dom';

export interface PickerOptions {
  title: string;
  current?: string;
  disabled?: string | null;
  onPick: (team: Team) => void;
  onClose: () => void;
}

/** Opens the picker inside `host`. Returns a function that closes it. */
export function openTeamPicker(host: HTMLElement, o: PickerOptions) {
  let cleanup: (() => void) | null = null;
  const close = () => { cleanup?.(); layer.remove(); };
  const confs = (['AC', 'NC'] as Conference[]).map((c) => h('div', { class: 'tg-conf' },
    h('h2', {}, CONFERENCE_NAMES[c]),
    h('div', { class: 'tg-divs' }, ...(['Este', 'Norte', 'Sur', 'Oeste'] as Division[]).map((d) => h('div', { class: 'tg-div' },
      h('h3', {}, d.toUpperCase()),
      ...TEAMS.filter((t) => t.conference === c && t.division === d).map((t) => {
        const b = h('button', { class: `tg-team ${o.current === t.id ? 'on' : ''}`, 'data-nav': true, disabled: t.id === o.disabled, style: `--tc:${t.primary};--ts:${t.secondary}` },
          h('img', { src: logoURL(t, 72), alt: '' }),
          h('span', {}, h('small', {}, t.city), h('b', {}, t.name)),
          h('i', {}, String(teamRatings(t).ovr)));
        b.addEventListener('click', () => { audio.ui('select'); close(); o.onPick(t); });
        return b;
      }))))));
  const back = h('button', { class: 'back-btn', 'data-nav': true }, h('span', { class: 'chev' }), 'VOLVER');
  back.addEventListener('click', () => { audio.ui('back'); close(); o.onClose(); });
  const layer = h('div', { class: 'team-grid' },
    h('header', { class: 'scr-head' }, back, h('h1', {}, o.title), h('div', { class: 'scr-sub' }, 'Las 32 ciudades de la liga · nombres y logotipos originales')),
    ...confs);
  host.append(layer);
  cleanup = navList(layer, { cols: 1, onBack: () => { close(); o.onClose(); } });
  ((layer.querySelector('.tg-team.on') ?? layer.querySelector('.tg-team:not([disabled])')) as HTMLElement | null)?.focus({ preventScroll: true });
  return close;
}
