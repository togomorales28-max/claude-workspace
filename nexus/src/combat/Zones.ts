import * as THREE from 'three';
import type { Battle } from './Battle';
export type ZoneKind = 'agua' | 'fuego' | 'electrica' | 'vapor';
interface Zone { kind: ZoneKind; pos: THREE.Vector3; r: number; life: number; tick: number; dmg: number; fx?: { life: number }; id: number }
/** Zonas elementales que reaccionan entre sí: agua+rayo electrifica, agua+sol genera vapor. */
export class Zones {
  list: Zone[] = []; private id = 0; combos = 0;
  constructor(private b: Battle) { }
  add(kind: ZoneKind, pos: THREE.Vector3, r: number, life: number, dmg = 10) {
    const p = pos.clone(); p.y = this.b.phys.ground(p.x, Math.max(.2, p.y), p.z); const near = this.list.find(z => z.kind === kind && z.pos.distanceTo(p) < Math.min(z.r, r) * .6); if (near) { near.life = Math.max(near.life, life); if (near.fx) near.fx.life = Math.max(near.fx.life, life); return near; }
    const z: Zone = { kind, pos: p, r, life, tick: 0, dmg, id: ++this.id }; if (kind !== 'vapor') z.fx = this.b.fx.decal(p, r, kind, life, kind === 'electrica' ? 0x5fc4ff : 0xffffff); this.list.push(z); return z;
  }
  /** Reacciona un impacto elemental con las zonas que toca. Devuelve true si hubo combinación. */
  react(el: 'electrico' | 'solar' | 'viento', at: THREE.Vector3, r: number) {
    let any = false; for (const z of [...this.list]) { if (Math.hypot(z.pos.x - at.x, z.pos.z - at.z) > z.r + r || Math.abs(z.pos.y - at.y) > 7) continue;
      if (z.kind === 'agua' && el === 'electrico') { const f = this.list.find(q => q.kind === 'electrica' && q.pos.distanceTo(z.pos) < 1); if (f) { f.life = 6; if (f.fx) f.fx.life = 6; continue; } any = true; this.add('electrica', z.pos, z.r * 1.05, 6, 16); this.b.fx.shock(z.pos.clone().setY(z.pos.y + .1), z.r * 1.4, 0x6fd0ff, .6); this.b.combo('ZONA ELECTRIFICADA', 'agua + electricidad', 0x6fd0ff); this.b.audio.play('zap', { pos: z.pos }); }
      else if (z.kind === 'agua' && el === 'solar') { any = true; z.life = Math.min(z.life, .4); if (z.fx) z.fx.life = .4; this.add('vapor', z.pos, z.r * 1.5, 6, 6); this.b.combo('NUBE DE VAPOR', 'agua + energía solar', 0xd8ecff); this.b.audio.play('steam', { pos: z.pos }); }
      else if (z.kind === 'fuego' && el === 'viento') { any = true; } } return any;
  }
  has(kind: ZoneKind, at: THREE.Vector3, r = 0) { return this.list.some(z => z.kind === kind && Math.hypot(z.pos.x - at.x, z.pos.z - at.z) < z.r + r); }
  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) { const z = this.list[i]; z.life -= dt; if (z.life <= 0) { this.list.splice(i, 1); continue; }
      const q = new THREE.Vector3(z.pos.x + (Math.random() - .5) * z.r * 1.5, z.pos.y + .2, z.pos.z + (Math.random() - .5) * z.r * 1.5); if (z.kind === 'fuego' && Math.random() < dt * 22) this.b.fx.burst(q, { n: 2, color: 0xff6a10, color2: 0xffc050, speed: .6, up: 3, size: .8, life: .6 }); if (z.kind === 'electrica' && Math.random() < dt * 9) this.b.fx.bolt(q, q.clone().add(new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 2.2, (Math.random() - .5) * 4)), 0x7fd4ff, .04, .14, 1); if (z.kind === 'vapor' && Math.random() < dt * 26) this.b.fx.burst(q, { n: 1, color: 0xcfdde8, speed: .7, up: 1.3, size: 1.6, size2: 4.4, life: 2.2, type: 'smoke', alpha: .28 });
      if ((z.tick -= dt) > 0) continue; z.tick = .45; for (const e of this.b.enemies) { if (!e.alive || Math.hypot(e.pos.x - z.pos.x, e.pos.z - z.pos.z) > z.r || e.pos.y - z.pos.y > 2.6) continue; if (z.kind === 'agua') e.status.wet = Math.max(e.status.wet, 3); if (z.kind === 'fuego') e.status.burn = Math.max(e.status.burn, 2); if (z.kind === 'electrica') { e.takeHit({ dmg: z.dmg, from: z.pos, element: 'electrico', stagger: .3, silent: Math.random() < .5 }); } if (z.kind === 'vapor') { e.status.blind = 1; e.status.slow = 1; } } }
  }
  clear() { this.list = []; }
}
