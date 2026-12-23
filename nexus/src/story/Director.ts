import * as THREE from 'three';
import gsap from 'gsap';
import type { Game } from '../Game';
export class Aborted extends Error { }
type Shot = { pos: [number, number, number]; look: [number, number, number]; fov?: number; roll?: number };
/** Guion por corrutinas ligadas al bucle del juego: cinemáticas, diálogos y objetivos. */
export class Director {
  private waits: { f: () => boolean; ok: () => void; no: (e: Error) => void }[] = []; private dead = false; skipping = false; inCine = false; private tw: gsap.core.Tween[] = []; private clock = 0; private sayT = 0; private queue: [string, string, string, number][] = [];
  constructor(public g: Game) { }
  update(dt: number) { this.clock += dt; if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.g.menus.say(null, ''); if (this.sayT <= 0 && this.queue.length && !this.inCine) { const [w, t, c, d] = this.queue.shift()!; this.g.menus.say(w, t, c); this.sayT = d; } for (let i = this.waits.length - 1; i >= 0; i--) { const w = this.waits[i]; if (w.f()) { this.waits.splice(i, 1); w.ok(); } } }
  abort() { this.dead = true; this.tw.forEach(t => t.kill()); this.tw = []; this.queue = []; const w = this.waits; this.waits = []; w.forEach(x => x.no(new Aborted())); this.g.menus.say(null, ''); if (this.inCine) this.end(); }
  pause(p: boolean) { this.tw.forEach(t => t.paused(p)); }
  until(f: () => boolean) { if (this.dead) return Promise.reject(new Aborted()); return new Promise<void>((ok, no) => this.waits.push({ f, ok, no })); }
  wait(s: number) { const e = this.clock + s; return this.until(() => this.clock >= e || (this.inCine && this.skipping)); }
  begin() { this.inCine = true; this.skipping = false; this.sayT = 0; this.queue = []; const g = this.g; g.b.frozen = true; g.menus.letterbox(true); g.hud.root.hidden = true; g.touch.root.hidden = true; g.b.hero.vel.set(0, 0, 0); g.b.hero.set('cine'); const c = g.cam.cam; const l = new THREE.Vector3(0, 0, -10).applyQuaternion(c.quaternion).add(c.position); g.cam.cine = { pos: c.position.clone(), look: l, fov: c.fov, roll: 0 }; }
  end() { this.inCine = false; this.skipping = false; const g = this.g; this.tw.forEach(t => t.kill()); this.tw = []; g.b.frozen = false; g.menus.letterbox(false); g.menus.say(null, ''); g.showPlayUi(); if (g.b.hero.state === 'cine') g.b.hero.set('libre'); g.cam.cine = null; g.cam.snap(g.b.hero.pos); g.b.hero.invul = 1.2; }
  /** movimiento de cámara entre dos encuadres */
  shot(a: Shot, b: Shot, t: number, ease = 'sine.inOut') { const c = this.g.cam.cine; if (!c) return; this.tw.forEach(x => x.kill()); c.pos.set(...a.pos); c.look.set(...a.look); c.fov = a.fov ?? 50; c.roll = a.roll ?? 0; this.tw = [gsap.to(c.pos, { x: b.pos[0], y: b.pos[1], z: b.pos[2], duration: t, ease }), gsap.to(c.look, { x: b.look[0], y: b.look[1], z: b.look[2], duration: t, ease }), gsap.to(c, { fov: b.fov ?? a.fov ?? 50, roll: b.roll ?? 0, duration: t, ease })]; }
  /** línea en cinemática: espera a que se lea */
  async line(who: string, text: string, color: string, t?: number) { if (this.skipping) return; this.g.menus.say(who, text, color); await this.wait(t ?? Math.max(1.9, .9 + text.length * .052)); this.g.menus.say(null, ''); }
  /** línea durante la partida, sin detener la acción */
  bark(who: string, text: string, color: string, t = Math.max(2.4, 1.2 + text.length * .055)) { this.queue.push([who, text, color, t]); }
}
