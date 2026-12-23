import * as THREE from 'three';
import { Actor } from '../combat/Actor';
import type { Battle, Shot } from '../combat/Battle';
import type { Hit } from '../combat/types';
import { CharacterModel } from '../characters/CharacterModel';
import type { Hero } from '../characters/Hero';
export type FoeKind = 'soldado' | 'vigia' | 'bruto' | 'custodio' | 'ancla' | 'muneco';
export interface FoeCfg { model: string; hp: number; scale: number; radius: number; height: number; speed: number; name: string; dmg: number; poise: number; color: number; score: number }
export const FOES: Record<'soldado' | 'vigia' | 'bruto', FoeCfg> = {
  soldado: { model: 'eco_soldado', hp: 78, scale: 1.02, radius: .4, height: 1.85, speed: 6.4, name: 'Eco errante', dmg: 13, poise: 12, color: 0x28c8ff, score: 1 },
  vigia: { model: 'eco_vigia', hp: 58, scale: 1.02, radius: .38, height: 1.8, speed: 7.5, name: 'Eco vigía', dmg: 12, poise: 6, color: 0xff3fae, score: 1.4 },
  bruto: { model: 'eco_bruto', hp: 300, scale: 1.45, radius: .75, height: 2.6, speed: 4.4, name: 'Eco titánico', dmg: 27, poise: 70, color: 0xff8a28, score: 4 },
};
export abstract class Foe extends Actor {
  targetable = true; boss = false; kind: FoeKind = 'soldado'; name = ''; color = 0xffffff; poise = 10; protected poiseHp = 10; state = 'nace'; st = 0; protected stunFor = 0; protected pulled = 0; protected dyingT = 0; gone = false; scoreValue = 1; protected air = false; anchored = false;
  constructor(b: Battle, model: string, scale: number, pos: THREE.Vector3, r: number, h: number) { super(b, new CharacterModel(b.assets, model, scale, true), pos, r, h); }
  set(s: string) { this.state = s; this.st = 0; }
  get hero(): Hero { return this.b.hero; }
  threatens(_h: Hero) { return false; }
  dodgeShot(_s: Shot) { return false; }
  stagger(t: number) { if (this.boss) return; this.stunFor = Math.max(this.stunFor, t); if (this.alive) { this.set('aturdido'); this.b.tokens.delete(this); this.model.play('Hit_Head', { restart: true, fade: .05, speed: .7 }); } }
  pull(v: THREE.Vector3, t: number) { if (this.anchored) return; if (this.poise > 50) v.multiplyScalar(.35); this.vel.copy(v); this.pulled = t; if (this.state !== 'aturdido' && this.poise < 50) { this.set('aturdido'); this.stunFor = .5; this.b.tokens.delete(this); this.model.play('Jump_Loop', { loop: true }); } }
  takeHit(h: Hit): boolean {
    if (!this.alive || this.state === 'nace') return false; let d = h.dmg * (this.resist[h.element ?? 'fisico'] ?? 1); if (h.element === 'electrico' && this.status.wet > 0) d *= 1.3; if (this.status.stun > 0) d *= 1.15; this.hp -= d; this.model.hit(h.element === 'solar' ? 0xffc080 : h.element === 'electrico' ? 0xaee4ff : 0xffffff); this.b.registerHit(this, d, h, !!h.crit); this.poiseHp -= (h.stagger ?? .2) * 20 + (h.heavy ? 22 : 0);
    if (this.hp <= 0) { this.die(h); return true; } this.react(h); return true;
  }
  protected react(h: Hit) { const broke = this.poiseHp <= 0; if (broke) this.poiseHp = this.poise; if (this.anchored) return; const light = this.poise < 50; if (light || broke) { const v = h.dir?.clone() ?? this.pos.clone().sub(h.from); v.y = 0; if (v.lengthSq() < .001) v.copy(this.forward).negate(); v.normalize().multiplyScalar((h.knock ?? 1) * (light ? 1 : .55)); if (!h.silent || h.knock) { this.vel.x = v.x; this.vel.z = v.z; } if (h.launch && !h.silent) { this.vel.y = h.launch * (light ? 1 : .4); this.grounded = false; } else if (!this.grounded && !h.silent && !this.air) this.vel.y = Math.max(this.vel.y, 2.6); if ((h.stagger ?? 0) > .2) { this.stunFor = Math.max(this.state === 'aturdido' ? this.stunFor - this.st : 0, h.stagger! + (h.launch ? .45 : 0)); this.set('aturdido'); this.b.tokens.delete(this); const big = (h.launch ?? 0) > 4 || (h.knock ?? 0) > 8; this.model.play(big ? 'knock' : Math.random() < .5 ? 'Hit_Chest' : 'Hit_Head', { restart: true, fade: .04, speed: big ? .9 : 1.1 }); } } }
  protected die(h: Hit) {
    this.alive = false; this.hp = 0; this.set('muere'); this.b.tokens.delete(this); this.b.stats.kills++; const v = h.dir?.clone() ?? this.pos.clone().sub(h.from); v.y = 0; v.normalize().multiplyScalar(Math.max(4, h.knock ?? 4)); this.vel.set(v.x, Math.max(3, h.launch ?? 3), v.z); this.model.play((h.launch ?? 0) > 5 ? 'knock' : 'Death01', { fade: .06, restart: true, speed: 1.3 }); this.col.setEnabled(false); this.b.audio.play('ecodie', { pos: this.pos }); this.dyingT = .75; this.b.onKill?.(this); if (!this.b.enemies.some(e => e.alive && !e.anchored) && !this.boss) this.b.slowmo(.3, .55);
  }
  /** se deshace en recuerdos: fragmentos que ascienden hacia la grieta */
  protected dieUpdate(dt: number) { this.dyingT -= dt; this.vel.y -= 20 * dt; this.pos.addScaledVector(this.vel, dt); this.vel.multiplyScalar(Math.exp(-dt * 2)); const g = 0; if (this.pos.y < g) this.pos.y = g; if (Math.random() < .8) this.b.fx.burst(this.center, { n: 2, color: this.color, speed: 1.6, up: 3.5, size: .28, life: .9, type: 'shard' }); this.model.power = 1 + (.75 - this.dyingT) * 9; if (this.dyingT <= 0 && !this.gone) { this.gone = true; this.b.fx.burst(this.center, { n: 26, color: this.color, color2: 0xffffff, speed: 5, up: 4, size: .3, life: 1.3, type: 'shard' }); this.b.fx.burst(this.center, { n: 10, color: this.color, speed: 5, size: 1.1, life: .5 }); } this.sync(); this.model.update(dt); }
  abstract update(dt: number): void;
}
