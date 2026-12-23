import { save } from './Save';
export type Action = 'attack' | 'heavy' | 'block' | 'jump' | 'run' | 'q' | 'e' | 'r' | 'f' | 'ult' | 'swap' | 'dodge' | 'lock' | 'pause' | 'down' | 'interact';
const KEYS: Record<string, Action> = { Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'q', KeyE: 'e', KeyR: 'r', KeyF: 'f', KeyX: 'ult', Tab: 'swap', ControlLeft: 'dodge', ControlRight: 'dodge', KeyC: 'dodge', KeyT: 'lock', Escape: 'pause', KeyP: 'pause', KeyZ: 'down', KeyG: 'interact', KeyV: 'heavy' };
/** Entrada unificada: teclado+ratón, táctil y mando escriben en las mismas acciones. */
export class Input {
  move = { x: 0, y: 0 }; look = { x: 0, y: 0 }; held = new Set<Action>(); private pressed = new Set<Action>(); private released = new Set<Action>(); private keys = new Set<string>();
  touchMove: { x: number; y: number } | null = null; enabled = false; locked = false; private padPrev = 0;
  constructor(public el: HTMLElement) {
    addEventListener('keydown', e => {
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.press('pause'); return; }
      if (!this.enabled) return;
      if (KEYS[e.code] || e.ctrlKey || /^(Arrow|Key[WASD])/.test(e.code)) e.preventDefault();
      if (e.repeat) return; this.keys.add(e.code); const a = KEYS[e.code]; if (a) this.press(a);
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); const a = KEYS[e.code]; if (a) this.release(a); });
    addEventListener('blur', () => this.clear());
    // Ctrl+W es atajo del navegador: se pide confirmación para no perder la partida
    addEventListener('beforeunload', e => { if (this.enabled && this.held.has('dodge')) e.preventDefault(); });
    el.addEventListener('mousedown', e => { if (!this.enabled) return; if (!this.locked) { this.capture(); if (!document.pointerLockElement && e.button === 0 && this.lockFailed) this.press('attack'); return; } this.press(e.button === 2 ? 'block' : e.button === 1 ? 'lock' : 'attack'); });
    addEventListener('mouseup', e => { if (e.button === 0) this.release('attack'); if (e.button === 2) this.release('block'); });
    el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { /* algunos navegadores emiten un salto enorme al capturar el ratón */ if (performance.now() - this.lockAt < 120 || Math.abs(e.movementX) + Math.abs(e.movementY) > 400) return; if (this.enabled && (this.locked || (this.lockFailed && e.buttons))) { this.look.x += e.movementX * .0023 * save.settings.sens; this.look.y += e.movementY * .0023 * save.settings.sens; } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) this.lockAt = performance.now(); const own = this.freeing; if (!this.locked) this.freeing = false; if (was && !this.locked && this.enabled && !own) this.press('pause'); });
    document.addEventListener('pointerlockerror', () => { this.lockFailed = true; this.locked = true; });
  }
  lockFailed = false; private freeing = false; private lockAt = -1e9;
  capture() { if (matchMedia('(pointer: coarse)').matches) return; try { const p = this.el.requestPointerLock() as any; p?.catch?.(() => { this.lockFailed = true; this.locked = true; }); } catch { this.lockFailed = true; this.locked = true; } }
  free() { if (document.pointerLockElement) { this.freeing = true; document.exitPointerLock(); } }
  press(a: Action) { if (!this.held.has(a)) this.pressed.add(a); this.held.add(a); }
  release(a: Action) { if (this.held.delete(a)) this.released.add(a); }
  hit(a: Action) { return this.pressed.has(a); }
  up(a: Action) { return this.released.has(a); }
  consume(a: Action) { return this.pressed.delete(a); }
  clear() { this.keys.clear(); this.held.clear(); this.pressed.clear(); this.released.clear(); this.look.x = this.look.y = 0; }
  poll(dt: number) {
    const k = this.keys; let x = +(k.has('KeyD') || k.has('ArrowRight')) - +(k.has('KeyA') || k.has('ArrowLeft')), y = +(k.has('KeyW') || k.has('ArrowUp')) - +(k.has('KeyS') || k.has('ArrowDown'));
    const p = navigator.getGamepads?.().find(Boolean);
    if (p) {
      const dz = (v: number) => Math.abs(v) > .18 ? v : 0; x += dz(p.axes[0]); y -= dz(p.axes[1]); this.look.x += dz(p.axes[2]) * dt * 3; this.look.y += dz(p.axes[3]) * dt * 2;
      const map: Action[] = ['jump', 'dodge', 'attack', 'heavy', 'q', 'e', 'r', 'f', 'swap', 'pause', 'run', 'lock', 'ult', 'down', 'block', 'interact']; let bits = 0;
      p.buttons.forEach((b, i) => { if (!map[i]) return; const on = b.pressed, was = !!(this.padPrev & 1 << i); if (on) bits |= 1 << i; if (on && !was) this.press(map[i]); if (!on && was) this.release(map[i]); }); this.padPrev = bits;
    }
    if (this.touchMove) { x = this.touchMove.x; y = this.touchMove.y; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.move.x = x; this.move.y = y;
  }
  endFrame() { this.pressed.clear(); this.released.clear(); this.look.x = this.look.y = 0; }
}
