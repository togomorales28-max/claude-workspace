// In-match heads-up display: broadcast scorebug, banners, toasts, receiver icons, control hints,
// touch joystick + context buttons, kick meter and modal overlays.
import type { Action, Input } from '../core/Input';
import { isTouchDevice } from '../core/Input';
import type { Team } from '../data/teams';
import { logoURL } from '../data/logo';
import { clear, h, fmtClock } from './dom';

export interface TouchButton { action: Action; label: string; tone?: 'blue' | 'yellow' | 'red' | 'white' | 'dark'; size?: 'lg' | 'md' | 'sm' }
export type PadShape = 'cross' | 'circle' | 'square' | 'triangle' | 'r1';
export interface ReceiverIcon { shape: PadShape; key: string; x: number; y: number; visible: boolean; action: Action; open: number }

/** PlayStation-style face-button glyphs (drawn as SVG, original artwork). */
export const PAD_SHAPES: Record<PadShape, { color: string; svg: string; name: string }> = {
  cross: { color: '#7fb3ff', name: 'Equis', svg: '<path d="M7 7 L17 17 M17 7 L7 17" />' },
  circle: { color: '#ff6b6b', name: 'Círculo', svg: '<circle cx="12" cy="12" r="5.6" />' },
  square: { color: '#f29ad2', name: 'Cuadrado', svg: '<rect x="6.6" y="6.6" width="10.8" height="10.8" />' },
  triangle: { color: '#3fe0b0', name: 'Triángulo', svg: '<path d="M12 5.8 L18.4 17 L5.6 17 Z" />' },
  r1: { color: '#e7ecf3', name: 'R1', svg: '' },
};
export const padGlyph = (shape: Exclude<PadShape, 'r1'> | PadShape) => `<svg viewBox="0 0 24 24" class="pad-glyph" aria-label="${PAD_SHAPES[shape].name}" style="--pc:${PAD_SHAPES[shape].color}"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${PAD_SHAPES[shape].svg}</g></svg>`;

export interface ScorebugData {
  home: Team; away: Team; homeScore: number; awayScore: number; quarter: number; clock: number; down: string; spot: string;
  possession: 0 | 1; timeouts: [number, number]; playClock: number | null; flag?: boolean;
}

export class Hud {
  readonly root: HTMLElement;
  private bug: HTMLElement;
  private bannerEl: HTMLElement;
  private toastEl: HTMLElement;
  private hintEl: HTMLElement;
  private iconLayer: HTMLElement;
  private iconEls: HTMLElement[] = [];
  private touchEl: HTMLElement;
  private stickBase: HTMLElement;
  private stickKnob: HTMLElement;
  private btnWrap: HTMLElement;
  private overlayEl: HTMLElement;
  private meterEl: HTMLElement;
  private staminaEl: HTMLElement;
  private bannerTimer = 0;
  private toastTimer = 0;
  private touchKey = '';
  private lastBug = '';
  readonly touch: boolean;

  constructor(parent: HTMLElement, private input: Input) {
    this.touch = isTouchDevice();
    this.root = h('div', { class: 'hud' });
    this.bug = h('div', { class: 'scorebug' });
    this.bannerEl = h('div', { class: 'banner' });
    this.toastEl = h('div', { class: 'toast' });
    this.hintEl = h('div', { class: 'hints' });
    this.iconLayer = h('div', { class: 'icons' });
    this.staminaEl = h('div', { class: 'stamina' }, h('i'));
    this.meterEl = h('div', { class: 'kick-meter hidden' });
    this.overlayEl = h('div', { class: 'overlay hidden' });
    this.stickBase = h('div', { class: 'stick-base' });
    this.stickKnob = h('div', { class: 'stick-knob' });
    this.btnWrap = h('div', { class: 'touch-buttons' });
    this.touchEl = h('div', { class: `touch ${this.touch ? '' : 'hidden'}` }, h('div', { class: 'stick-zone' }, this.stickBase, this.stickKnob), this.btnWrap);
    const pauseBtn = h('button', { class: 'pause-btn', 'aria-label': 'Pausa' }, h('span'), h('span'));
    pauseBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); this.input.virtualDown('pause'); setTimeout(() => this.input.virtualUp('pause'), 30); });
    this.root.append(this.iconLayer, this.bug, this.bannerEl, this.toastEl, this.hintEl, this.staminaEl, this.meterEl, this.touchEl, pauseBtn, this.overlayEl);
    parent.append(this.root);
    this.bindStick();
  }

  destroy() { this.root.remove(); this.input.setTouchStick(0, 0); }

  private bindStick() {
    const zone = this.touchEl.querySelector('.stick-zone') as HTMLElement;
    let id = -1, ox = 0, oy = 0;
    const R = 56;
    const set = (x: number, y: number) => {
      let dx = x - ox, dy = y - oy;
      const m = Math.hypot(dx, dy);
      if (m > R) { dx = (dx / m) * R; dy = (dy / m) * R; }
      this.stickKnob.style.transform = `translate(${ox + dx}px, ${oy + dy}px)`;
      const mag = Math.min(1, m / R);
      const n = m > 1 ? { x: dx / Math.max(m, 1e-3), y: dy / Math.max(m, 1e-3) } : { x: 0, y: 0 };
      this.input.setTouchStick(n.x * (mag < 0.15 ? 0 : mag), -n.y * (mag < 0.15 ? 0 : mag));
    };
    zone.addEventListener('pointerdown', (e) => {
      if (id !== -1) return;
      id = e.pointerId; zone.setPointerCapture(id);
      const r = zone.getBoundingClientRect();
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      this.stickBase.style.transform = `translate(${ox}px, ${oy}px)`;
      this.stickKnob.style.transform = `translate(${ox}px, ${oy}px)`;
      zone.classList.add('active');
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const r = zone.getBoundingClientRect();
      set(e.clientX - r.left, e.clientY - r.top);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; zone.classList.remove('active');
      this.input.setTouchStick(0, 0);
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  private touchEls = new Map<string, HTMLElement>();

  /** Context buttons. Existing buttons are kept (never recreated under a finger); removed ones are released first. */
  setTouchButtons(buttons: TouchButton[]) {
    if (!this.touch) return;
    const key = buttons.map((b) => b.action + b.label).join('|');
    if (key === this.touchKey) return;
    this.touchKey = key;
    const wanted = new Set(buttons.map((b) => `${b.action}:${b.label}`));
    for (const [k, el] of this.touchEls) {
      if (wanted.has(k)) continue;
      if (el.classList.contains('down')) this.input.virtualUp(el.dataset.action as Action);
      el.remove();
      this.touchEls.delete(k);
    }
    buttons.forEach((b) => {
      const k = `${b.action}:${b.label}`;
      let el = this.touchEls.get(k);
      if (!el) {
        el = h('button', { class: `tbtn ${b.tone ?? 'dark'} ${b.size ?? 'md'}`, 'data-action': b.action }, b.label);
        const btn = el;
        const up = () => { if (!btn.classList.contains('down')) return; btn.classList.remove('down'); this.input.virtualUp(b.action); };
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ } btn.classList.add('down'); this.input.virtualDown(b.action); });
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        this.touchEls.set(k, btn);
      }
      this.btnWrap.append(el); // (re)orders without recreating
    });
  }

  // ---------------------------------------------------------------- fixed pass pad (✕ ○ □ △ R1)
  private padEl: HTMLElement | null = null;
  private padBtns = new Map<Action, HTMLElement>();

  passPad(items: { action: Action; shape: PadShape; label: string; open: number; enabled: boolean }[] | null) {
    if (!this.padEl) {
      this.padEl = h('div', { class: 'pass-pad hidden' });
      this.root.append(this.padEl);
    }
    const pad = this.padEl;
    pad.classList.toggle('hidden', !items);
    this.root.classList.toggle('pad-on', !!items);
    if (!items) {
      for (const [a, b] of this.padBtns) if (b.classList.contains('down')) { b.classList.remove('down'); this.input.virtualUp(a); }
      return;
    }
    for (const it of items) {
      let b = this.padBtns.get(it.action);
      if (!b) {
        b = h('button', { class: `pp-btn pp-${it.shape}`, 'aria-label': PAD_SHAPES[it.shape].name, style: `--ic:${PAD_SHAPES[it.shape].color}` });
        b.innerHTML = (it.shape === 'r1' ? '<b class="pp-r1">R1</b>' : padGlyph(it.shape as Exclude<PadShape, 'r1'>)) + '<small></small>';
        const btn = b, action = it.action;
        const up = () => { if (!btn.classList.contains('down')) return; btn.classList.remove('down'); this.input.virtualUp(action); };
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* ignore */ } btn.classList.add('down'); this.input.virtualDown(action); });
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        pad.append(btn);
        this.padBtns.set(it.action, b);
      }
      const small = b.querySelector('small')!;
      if (small.textContent !== it.label) small.textContent = it.label;
      b.classList.toggle('open', it.enabled && it.open > 2.5);
      b.classList.toggle('off', !it.enabled);
    }
  }

  setControlsVisible(v: boolean) { this.touchEl.classList.toggle('hidden', !v || !this.touch); }

  scorebug(d: ScorebugData) {
    const key = JSON.stringify([d.homeScore, d.awayScore, d.quarter, Math.ceil(d.clock), d.down, d.spot, d.possession, d.timeouts, d.playClock === null ? null : Math.ceil(d.playClock), d.flag]);
    if (key === this.lastBug) return;
    this.lastBug = key;
    const side = (t: Team, score: number, idx: 0 | 1) => h('div', { class: `bug-team ${d.possession === idx ? 'has-ball' : ''}`, style: `--tc:${t.primary};--ts:${t.secondary}` },
      h('img', { src: logoURL(t, 64), alt: '' }),
      h('span', { class: 'abbr' }, t.abbr),
      h('span', { class: 'to' }, ...[0, 1, 2].map((i) => h('i', { class: i < d.timeouts[idx] ? 'on' : '' }))),
      h('span', { class: 'score' }, String(score)),
    );
    clear(this.bug);
    const q = d.quarter >= 5 ? 'OT' : `${d.quarter}${['ST', 'ND', 'RD', 'TH'][d.quarter - 1]}`;
    this.bug.append(
      side(d.away, d.awayScore, 1),
      side(d.home, d.homeScore, 0),
      h('div', { class: 'bug-clock' }, h('span', { class: 'q' }, q), h('span', { class: 'c' }, fmtClock(d.clock))),
      h('div', { class: `bug-down ${d.flag ? 'flag' : ''}` }, d.flag ? 'FLAG' : d.down, h('small', {}, d.spot)),
      h('div', { class: `bug-play ${d.playClock !== null && d.playClock < 6 ? 'low' : ''}` }, d.playClock === null ? '' : String(Math.ceil(d.playClock))),
    );
  }

  banner(title: string, sub = '', tone: 'blue' | 'gold' | 'red' | 'white' = 'blue', ms = 2200) {
    clear(this.bannerEl);
    this.bannerEl.className = `banner show ${tone}`;
    this.bannerEl.append(h('div', { class: 'b-title' }, title), sub ? h('div', { class: 'b-sub' }, sub) : '');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => this.bannerEl.classList.remove('show'), ms);
  }
  hideBanner() { this.bannerEl.classList.remove('show'); }

  private capEl: HTMLElement | null = null;
  private capTimer = 0;
  /** Narrator subtitle. */
  caption(text: string) {
    if (!this.capEl) { this.capEl = h('div', { class: 'caption' }); this.root.append(this.capEl); }
    this.capEl.textContent = `🎙 ${text}`;
    this.capEl.classList.add('show');
    clearTimeout(this.capTimer);
    this.capTimer = window.setTimeout(() => this.capEl?.classList.remove('show'), 3800);
  }

  toast(text: string, ms = 1600) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  hints(items: [string, string][]) {
    const key = items.map((i) => i.join(':')).join('|');
    if (this.hintEl.dataset.k === key) return;
    this.hintEl.dataset.k = key;
    clear(this.hintEl);
    if (this.touch) return;
    for (const [k, label] of items) this.hintEl.append(h('span', {}, k ? h('kbd', {}, k) : '', label));
  }

  icons(list: ReceiverIcon[]) {
    while (this.iconEls.length < list.length) {
      const i = this.iconEls.length;
      const el = h('div', { class: 'ricon' });
      this.iconLayer.append(el);
      this.iconEls[i] = el;
    }
    this.iconEls.forEach((el, i) => {
      const ic = list[i];
      if (!ic || !ic.visible) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.dataset.action = ic.action;
      const key = `${ic.shape}|${ic.key}`;
      if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = (ic.shape === 'r1' ? '<b class="pp-r1">R1</b>' : padGlyph(ic.shape)) + (ic.key ? `<small>${ic.key}</small>` : ''); }
      el.style.setProperty('--ic', PAD_SHAPES[ic.shape].color);
      el.style.transform = `translate(${ic.x.toFixed(0)}px, ${ic.y.toFixed(0)}px)`;
      el.classList.toggle('open', ic.open > 2.5);
      el.classList.toggle('covered', ic.open < 1.2);
    });
  }

  stamina(v: number | null) {
    this.staminaEl.classList.toggle('show', v !== null && v < 0.995);
    if (v !== null) (this.staminaEl.firstChild as HTMLElement).style.transform = `scaleX(${Math.max(0, v)})`;
  }

  kickMeter(phase: 'power' | 'accuracy' | 'done' | 'hidden', power: number, acc: number, ideal: number) {
    this.meterEl.classList.toggle('hidden', phase === 'hidden');
    if (phase === 'hidden') return;
    if (!this.meterEl.firstChild) {
      this.meterEl.append(
        h('div', { class: 'km-label' }, 'POTENCIA'),
        h('div', { class: 'km-power' }, h('i', { class: 'fill' }), h('i', { class: 'ideal' })),
        h('div', { class: 'km-label' }, 'PRECISIÓN'),
        h('div', { class: 'km-acc' }, h('i', { class: 'zone' }), h('i', { class: 'needle' })),
        h('div', { class: 'km-tip' }),
      );
    }
    const fill = this.meterEl.querySelector('.fill') as HTMLElement;
    const id = this.meterEl.querySelector('.ideal') as HTMLElement;
    const nd = this.meterEl.querySelector('.needle') as HTMLElement;
    const tip = this.meterEl.querySelector('.km-tip') as HTMLElement;
    fill.style.transform = `scaleX(${power})`;
    id.style.left = `${ideal * 100}%`;
    nd.style.left = `${acc * 100}%`;
    tip.textContent = phase === 'power' ? (this.touch ? 'Toca PATEAR para fijar la potencia' : 'Pulsa ESPACIO para fijar la potencia') : phase === 'accuracy' ? 'Detén la aguja en el centro' : '';
  }

  overlay(content: HTMLElement | null, cls = '') {
    clear(this.overlayEl);
    this.overlayEl.className = `overlay ${content ? '' : 'hidden'} ${cls}`;
    this.root.classList.toggle('modal', !!content);
    if (content) this.overlayEl.append(content);
  }
  get overlayOpen() { return !this.overlayEl.classList.contains('hidden'); }
}
