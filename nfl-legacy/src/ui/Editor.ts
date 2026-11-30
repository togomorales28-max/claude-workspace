// Team editor: upload a logo image and edit player names / numbers for any team.
import { audio } from '../core/Audio';
import { clearLogo, resetPlayers, setLogoFromFile, setPlayer } from '../data/custom';
import { logoURL } from '../data/logo';
import { depth, teamById, type Position, type Team } from '../data/teams';
import { clear, h, navList } from './dom';
import { openTeamPicker } from './teamPicker';

const GROUPS: [string, Position[]][] = [
  ['ATAQUE', ['QB', 'RB', 'WR', 'TE', 'OL']],
  ['DEFENSA', ['DL', 'LB', 'CB', 'FS', 'SS']],
  ['EQUIPOS ESPECIALES', ['K']],
];

export class Editor {
  private cleanup: (() => void) | null = null;
  constructor(private root: HTMLElement, private host: { back: () => void; refresh: (team: Team) => void }) {}

  dispose() { this.cleanup?.(); this.cleanup = null; }

  open(teamId: string) { this.render(teamById(teamId)); }

  private render(team: Team) {
    this.cleanup?.();
    clear(this.root);
    this.root.classList.remove('hidden');
    const sc = h('div', { class: 'screen editor' });
    this.root.append(sc);

    const back = h('button', { class: 'back-btn', 'data-nav': true }, h('span', { class: 'chev' }), 'VOLVER');
    back.addEventListener('click', () => { audio.ui('back'); this.host.back(); });

    // ---- logo card
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', class: 'hidden' }) as HTMLInputElement;
    const status = h('p', { class: 'ed-status' }, '');
    const logo = h('img', { class: 'ed-logo', src: logoURL(team, 256), alt: team.name });
    const upload = h('button', { class: 'cta', 'data-nav': true }, 'SUBIR LOGO');
    const remove = h('button', { class: 'ghost-btn', 'data-nav': true }, 'Quitar logo');
    const change = h('button', { class: 'ghost-btn', 'data-nav': true }, 'Cambiar de equipo');
    upload.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (!f) return;
      status.textContent = 'Guardando…';
      try {
        await setLogoFromFile(team.id, f);
        logo.src = logoURL(team, 256);
        status.textContent = 'Logo guardado. Aparecerá en menús, marcador y césped.';
        audio.ui('select');
        this.host.refresh(team);
      } catch (err) {
        status.textContent = (err as Error).message || 'No se pudo guardar la imagen.';
      }
      file.value = '';
    });
    remove.addEventListener('click', () => { clearLogo(team.id); logo.src = logoURL(team, 256); status.textContent = 'Se restauró el logo del juego.'; this.host.refresh(team); });
    change.addEventListener('click', () => {
      this.cleanup?.();
      openTeamPicker(sc, { title: 'EDITAR EQUIPO', current: team.id, onPick: (t) => { this.host.refresh(t); this.render(t); }, onClose: () => this.render(team) });
    });
    const logoCard = h('section', { class: 'ed-card', style: `--tc:${team.primary};--ts:${team.secondary}` },
      logo, h('b', {}, `${team.city} ${team.name}`),
      h('p', { class: 'ed-help' }, 'Sube una imagen (PNG, JPG o SVG) desde tu dispositivo. Se guarda solo en este navegador.'),
      h('div', { class: 'ed-actions' }, upload, remove, change), status, file);

    // ---- roster editor
    const reset = h('button', { class: 'ghost-btn danger', 'data-nav': true }, 'Restaurar nombres originales');
    reset.addEventListener('click', () => { if (!confirm(`¿Restaurar todos los nombres de ${team.name}?`)) return; resetPlayers(team.id); this.render(team); });
    const groups = GROUPS.map(([title, positions]) => h('div', { class: 'ed-group' }, h('h3', {}, title),
      ...positions.flatMap((pos) => depth(team, pos).map((p) => {
        const num = h('input', { type: 'number', min: 0, max: 99, value: p.number, 'aria-label': 'Número', class: 'ed-num' }) as HTMLInputElement;
        const first = h('input', { type: 'text', value: p.first, maxlength: 18, 'aria-label': 'Nombre', class: 'ed-first' }) as HTMLInputElement;
        const last = h('input', { type: 'text', value: p.last, maxlength: 22, 'aria-label': 'Apellido', class: 'ed-last' }) as HTMLInputElement;
        const save = () => {
          const n = Math.max(0, Math.min(99, Math.round(Number(num.value) || 0)));
          setPlayer(team.id, p.id, { first: first.value, last: last.value, number: n });
        };
        for (const i of [num, first, last]) i.addEventListener('change', save);
        return h('div', { class: 'ed-row' }, h('span', { class: 'ed-pos' }, p.pos), num, first, last, h('span', { class: 'ed-ovr' }, String(p.ovr)));
      }))));
    sc.append(
      h('header', { class: 'scr-head' }, back, h('h1', {}, 'EDITOR'), h('div', { class: 'scr-sub' }, 'Logos y jugadores personalizados · los cambios se guardan al salir de cada casilla')),
      h('div', { class: 'ed-grid' }, logoCard, h('div', { class: 'ed-roster' }, h('div', { class: 'ed-head' }, h('span', {}, 'POS'), h('span', {}, '#'), h('span', {}, 'NOMBRE'), h('span', {}, 'APELLIDO'), h('span', {}, 'MED')), ...groups, h('div', { class: 'ed-foot' }, reset))));
    this.cleanup = navList(sc, { onBack: () => this.host.back() });
    upload.focus({ preventScroll: true });
  }
}
