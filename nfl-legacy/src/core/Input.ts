// Unified input: keyboard, gamepad and on-screen touch controls mapped to game actions.

export type Action =
  | 'primary' | 'r1' | 'r2' | 'r3' | 'r4' | 'r5' | 'truck' | 'hurdle' | 'protect' | 'hitstick' | 'strip' | 'audible' | 'hotroute' | 'stiff' | 'juke' | 'spin' | 'slide' | 'swat' | 'switch' | 'sprint'
  | 'camera' | 'pause' | 'timeout' | 'replay';

export const THROW_ACTIONS: Action[] = ['r1', 'r2', 'r3', 'r4', 'r5'];

const KEYMAP: Record<string, Action[]> = {
  Space: ['primary'],
  Digit1: ['r1'], Digit2: ['r2'], Digit3: ['r3'], Digit4: ['r4'], Digit5: ['r5'], KeyU: ['r5'], KeyJ: ['r1'], KeyK: ['r2'], KeyL: ['r3'], Semicolon: ['r4'],
  Numpad1: ['r1'], Numpad2: ['r2'], Numpad3: ['r3'], Numpad4: ['r4'], Numpad5: ['r5'],
  KeyQ: ['juke'], KeyE: ['spin'], KeyX: ['slide', 'hotroute', 'strip'], KeyZ: ['hurdle', 'audible'], KeyG: ['truck'], KeyF: ['swat', 'stiff'], Tab: ['switch'], KeyC: ['switch', 'protect'],
  ShiftLeft: ['sprint'], ShiftRight: ['sprint'], KeyV: ['camera'], Escape: ['pause'], KeyP: ['pause'],
  KeyT: ['timeout'], KeyR: ['replay', 'hitstick'],
};

// Standard gamepad layout
const PADMAP: Record<number, Action[]> = {
  0: ['primary', 'r1'], 1: ['r2', 'switch'], 2: ['r3', 'slide', 'strip', 'audible'], 3: ['swat', 'r4', 'stiff', 'hotroute'], 4: ['juke'], 5: ['spin', 'r5'], 6: ['protect'], 7: ['sprint'],
  8: ['camera'], 9: ['pause'],
};

export interface ThrowRelease { action: Action; held: number; pressedAt: number }

export class Input {
  private down = new Map<Action, number>(); // action -> press time
  private sources = new Map<Action, Set<string>>();
  private pressedQ = new Set<Action>();
  private releases: ThrowRelease[] = [];
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private touchStick = { x: 0, y: 0 };
  private padPrev: boolean[] = [];
  private rsUp = false;
  private rsDown = false;
  enabled = true;
  /** Snapshot for the current frame */
  pressed = new Set<Action>();
  released: ThrowRelease[] = [];
  lastDevice: 'keyboard' | 'gamepad' | 'touch' = 'keyboard';

  constructor() {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      this.keys.add(e.code);
      this.lastDevice = 'keyboard';
      const acts = KEYMAP[e.code];
      if (acts) {
        if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
        if (!e.repeat) for (const a of acts) this.press(a, `k:${e.code}`);
      }
      if (e.code.startsWith('Arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      const acts = KEYMAP[e.code];
      if (acts) for (const a of acts) this.release(a, `k:${e.code}`);
    });
    window.addEventListener('blur', () => { this.keys.clear(); for (const a of [...this.down.keys()]) this.forceRelease(a); });
  }

  private press(a: Action, src: string) {
    let s = this.sources.get(a);
    if (!s) { s = new Set(); this.sources.set(a, s); }
    if (s.size === 0) { this.down.set(a, performance.now() / 1000); this.pressedQ.add(a); }
    s.add(src);
  }
  private release(a: Action, src: string) {
    const s = this.sources.get(a);
    if (!s || !s.has(src)) return;
    s.delete(src);
    if (s.size === 0) {
      const t0 = this.down.get(a) ?? performance.now() / 1000;
      this.down.delete(a);
      if (THROW_ACTIONS.includes(a)) this.releases.push({ action: a, held: performance.now() / 1000 - t0, pressedAt: t0 });
    }
  }
  private forceRelease(a: Action) { this.sources.get(a)?.clear(); this.down.delete(a); }

  virtualDown(a: Action) { this.lastDevice = 'touch'; this.press(a, 'touch'); }
  virtualUp(a: Action) { this.release(a, 'touch'); }
  setTouchStick(x: number, y: number) { this.touchStick.x = x; this.touchStick.y = y; if (x || y) this.lastDevice = 'touch'; }

  isDown(a: Action) { return this.down.has(a); }
  heldFor(a: Action) { const t = this.down.get(a); return t === undefined ? 0 : performance.now() / 1000 - t; }

  /** Call once per rendered frame before reading. */
  poll() {
    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && Array.from(pads).find((p) => p && p.connected);
    this.stick.x = 0; this.stick.y = 0;
    if (gp) {
      const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0;
      const m = Math.hypot(ax, ay);
      if (m > 0.18) { this.stick.x = ax; this.stick.y = -ay; this.lastDevice = 'gamepad'; }
      if (gp.buttons[12]?.pressed) this.stick.y = 1;
      if (gp.buttons[13]?.pressed) this.stick.y = -1;
      if (gp.buttons[14]?.pressed) this.stick.x = -1;
      if (gp.buttons[15]?.pressed) this.stick.x = 1;
      // right stick flicks: up = truck / hit stick, down = hurdle
      const ry = gp.axes[3] ?? 0;
      const up = ry < -0.7, down = ry > 0.7;
      if (up !== this.rsUp) { up ? (this.press('truck', 'rs'), this.press('hitstick', 'rs')) : (this.release('truck', 'rs'), this.release('hitstick', 'rs')); this.rsUp = up; }
      if (down !== this.rsDown) { down ? this.press('hurdle', 'rs') : this.release('hurdle', 'rs'); this.rsDown = down; }
      gp.buttons.forEach((b, i) => {
        const was = this.padPrev[i] ?? false;
        if (b.pressed !== was) {
          this.lastDevice = 'gamepad';
          for (const a of PADMAP[i] ?? []) b.pressed ? this.press(a, `p:${i}`) : this.release(a, `p:${i}`);
        }
        this.padPrev[i] = b.pressed;
      });
    }
    this.pressed = this.enabled ? new Set(this.pressedQ) : new Set();
    this.released = this.enabled ? this.releases.splice(0) : (this.releases.length = 0, []);
    this.pressedQ.clear();
  }

  /** Movement in screen space: x = right, y = up (forward). Magnitude 0..1. */
  move(): { x: number; y: number } {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = 0, y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    x += this.stick.x + this.touchStick.x;
    y += this.stick.y + this.touchStick.y;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }

  clear() {
    this.pressedQ.clear(); this.releases.length = 0; this.pressed.clear(); this.released = [];
  }
}

export const isTouchDevice = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
