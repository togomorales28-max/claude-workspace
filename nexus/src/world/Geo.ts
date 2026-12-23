import * as THREE from 'three';
/** Constructor de mallas fusionadas: posición, normal, uv en metros, datos de fachada y color. */
export class Geo {
  p: number[] = []; n: number[] = []; uv: number[] = []; d: number[] = []; c: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], u0: number, u1: number, v0: number, v1: number, dat: number[], col: THREE.Color) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const [P, U, V] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]] as [number[], number, number][]) { this.p.push(...P); this.n.push(nx, ny, nz); this.uv.push(U, V); this.d.push(...dat); this.c.push(col.r, col.g, col.b); }
  }
  /** prisma con contorno XZ (antihorario visto desde arriba) */
  prism(o: [number, number][], y0: number, y1: number, dat: number[], col: THREE.Color, roof: number[] | null, top = 1, bottom = false) {
    let u = 0; const n = o.length, cx = o.reduce((s, q) => s + q[0], 0) / n, cz = o.reduce((s, q) => s + q[1], 0) / n; const t = o.map(([x, z]) => [cx + (x - cx) * top, cz + (z - cz) * top] as [number, number]);
    for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n], ta = t[i], tb = t[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [ta[0], y1, ta[1]], [tb[0], y1, tb[1]], u, u + L, y0, y1, dat, col); u += Math.round(L / 1.5) * 1.5 + 3; }
    const cap = (q: [number, number][], y: number, up: boolean, dd: number[]) => { for (let i = 1; i < n - 1; i++) { const A = q[0], B = q[i], C = q[i + 1]; const T = up ? [A, C, B] : [A, B, C]; for (const P of T) { this.p.push(P[0], y, P[1]); this.n.push(0, up ? 1 : -1, 0); this.uv.push(P[0], P[1]); this.d.push(...dd); this.c.push(col.r, col.g, col.b); } } };
    if (roof) cap(t, y1, true, roof); if (bottom) cap(o, y0, false, roof ?? dat);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, dat: number[], col: THREE.Color, rot = 0, bottom = true) {
    const c = Math.cos(rot), s = Math.sin(rot), q = ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as [number, number][]).map(([a, b]) => [x + a * c + b * s, z - a * s + b * c] as [number, number]); this.prism(q, y, y + h, dat, col, dat, 1, bottom);
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aDat', new THREE.Float32BufferAttribute(this.d, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g;
  }
}
export const rect = (x: number, z: number, w: number, d: number, ch = 0): [number, number][] => { const a = w / 2, b = d / 2; return ch ? [[x - a + ch, z - b], [x + a - ch, z - b], [x + a, z - b + ch], [x + a, z + b - ch], [x + a - ch, z + b], [x - a + ch, z + b], [x - a, z + b - ch], [x - a, z - b + ch]] : [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]; };
export const ngon = (x: number, z: number, r: number, n: number, rot = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = rot + i / n * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
export function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
