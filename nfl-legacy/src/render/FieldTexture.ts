// Procedurally painted field: mowing stripes, yard lines, hash marks, numbers, end zones, midfield logo.
import * as THREE from 'three';
import { FIELD } from '../core/math';
import type { Team } from '../data/teams';
import { drawLogo } from '../data/logo';

export const FIELD_MARGIN = 4; // yards of painted sideline around the field
export const TEX_LEN = 120 + FIELD_MARGIN * 2;
export const TEX_WID = FIELD.halfWidth * 2 + FIELD_MARGIN * 2;

export function createFieldTexture(home: Team, away: Team, width: number, anisotropy: number): THREE.CanvasTexture {
  const W = width;
  const H = Math.round((W * TEX_WID) / TEX_LEN);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const s = W / TEX_LEN; // px per yard
  const X = (x: number) => (x + TEX_LEN / 2) * s;
  const Z = (z: number) => (z + TEX_WID / 2) * s;

  // base + mowing stripes (every 5 yards)
  ctx.fillStyle = '#1f5a2a';
  ctx.fillRect(0, 0, W, H);
  for (let i = -12; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#246832' : '#1d5c2b';
    ctx.fillRect(X(i * 5), Z(-FIELD.halfWidth), 5 * s, FIELD.halfWidth * 2 * s);
  }
  // subtle grain
  const rnd = mulberry(1234);
  for (let i = 0; i < W * H * 0.004; i++) {
    const g = rnd();
    ctx.fillStyle = g > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rnd() * W, rnd() * H, Math.max(1, s * 0.12), Math.max(1, s * 0.35));
  }

  // end zones
  const ez = (x0: number, team: Team, label: string, flip: boolean) => {
    const g = ctx.createLinearGradient(X(x0), 0, X(x0 + 10), 0);
    g.addColorStop(0, team.dark); g.addColorStop(0.5, team.primary); g.addColorStop(1, team.dark);
    ctx.fillStyle = g;
    ctx.fillRect(X(x0), Z(-FIELD.halfWidth), 10 * s, FIELD.halfWidth * 2 * s);
    ctx.save();
    ctx.translate(X(x0 + 5), Z(0));
    ctx.rotate(flip ? Math.PI / 2 : -Math.PI / 2);
    ctx.font = `italic 800 ${Math.round(6.2 * s)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = s * 0.35; ctx.strokeStyle = team.secondary;
    ctx.fillStyle = '#ffffff';
    const txt = label.toUpperCase();
    ctx.strokeText(txt, 0, 0);
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  };
  ez(-60, home, home.name, false);
  ez(50, away, away.name, true);

  const white = 'rgba(245,247,250,0.92)';
  ctx.fillStyle = white;
  const line = (x: number, w: number) => ctx.fillRect(X(x) - (w * s) / 2, Z(-FIELD.halfWidth), w * s, FIELD.halfWidth * 2 * s);
  // boundary
  const bw = 2; // 6ft border
  ctx.fillRect(X(-60) - bw * s, Z(-FIELD.halfWidth) - bw * s, (120 + bw * 2) * s, bw * s);
  ctx.fillRect(X(-60) - bw * s, Z(FIELD.halfWidth), (120 + bw * 2) * s, bw * s);
  ctx.fillRect(X(-60) - bw * s, Z(-FIELD.halfWidth), bw * s, FIELD.halfWidth * 2 * s);
  ctx.fillRect(X(60), Z(-FIELD.halfWidth), bw * s, FIELD.halfWidth * 2 * s);
  // yard lines
  for (let yl = -50; yl <= 50; yl += 5) line(yl, yl === -50 || yl === 50 ? 0.22 : 0.13);
  // hash marks & sideline ticks every yard
  for (let yl = -49; yl <= 49; yl++) {
    if (yl % 5 === 0) continue;
    for (const zc of [-FIELD.hash, FIELD.hash]) ctx.fillRect(X(yl) - 0.06 * s, Z(zc) - 0.33 * s, 0.12 * s, 0.67 * s);
    ctx.fillRect(X(yl) - 0.06 * s, Z(-FIELD.halfWidth + 0.3), 0.12 * s, 0.67 * s);
    ctx.fillRect(X(yl) - 0.06 * s, Z(FIELD.halfWidth - 0.97), 0.12 * s, 0.67 * s);
  }
  // 2-point conversion marks
  ctx.fillRect(X(-48) - 0.06 * s, Z(-0.5), 0.12 * s, 1 * s);
  ctx.fillRect(X(48) - 0.06 * s, Z(-0.5), 0.12 * s, 1 * s);

  // numbers: base toward the near sideline, 12 yd from it, 2 yd tall
  ctx.font = `600 ${Math.round(2.1 * s)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let yl = -40; yl <= 40; yl += 10) {
    const n = 50 - Math.abs(yl);
    const txt = String(n);
    for (const side of [-1, 1]) {
      const zc = side * (FIELD.halfWidth - 9);
      ctx.save();
      ctx.translate(X(yl), Z(zc));
      ctx.rotate(side > 0 ? 0 : Math.PI);
      ctx.fillStyle = white;
      ctx.fillText(txt[0], -0.75 * s, 0);
      ctx.fillText(txt[1], 0.75 * s, 0);
      // direction arrow toward the nearest goal
      if (n !== 50) {
        const toward = yl < 0 ? -1 : 1;
        const ax = (side > 0 ? toward : -toward) * 1.95 * s;
        ctx.beginPath();
        ctx.moveTo(ax + Math.sign(ax) * 0.45 * s, 0);
        ctx.lineTo(ax, -0.3 * s);
        ctx.lineTo(ax, 0.3 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  // midfield logo
  ctx.globalAlpha = 0.92;
  drawLogo(ctx, home, X(0), Z(0), 9 * s);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
