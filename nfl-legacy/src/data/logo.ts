// Original procedural team logos, drawn with Canvas 2D. Used by menus (data URLs) and the 3D field (textures).
import { luminance, type Team } from './teams';
import { customLogoURL, customLogos, onCustomChange } from './custom';

type Ctx = CanvasRenderingContext2D;

function shapePath(ctx: Ctx, shape: Team['shape'], r: number) {
  ctx.beginPath();
  switch (shape) {
    case 'circle': ctx.arc(0, 0, r, 0, Math.PI * 2); break;
    case 'hex':
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); break;
    case 'diamond':
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.92, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.92, 0); ctx.closePath(); break;
    default:
      ctx.moveTo(-r * 0.85, -r * 0.85); ctx.lineTo(r * 0.85, -r * 0.85); ctx.lineTo(r * 0.85, -r * 0.05);
      ctx.quadraticCurveTo(r * 0.8, r * 0.7, 0, r); ctx.quadraticCurveTo(-r * 0.8, r * 0.7, -r * 0.85, -r * 0.05); ctx.closePath();
  }
}

function emblemPath(ctx: Ctx, e: Team['emblem'], r: number) {
  ctx.beginPath();
  switch (e) {
    case 'wave':
      for (let k = 0; k < 3; k++) {
        const y = -r * 0.35 + k * r * 0.35;
        ctx.moveTo(-r * 0.6, y);
        ctx.bezierCurveTo(-r * 0.3, y - r * 0.28, -r * 0.1, y + r * 0.28, r * 0.1, y);
        ctx.bezierCurveTo(r * 0.3, y - r * 0.28, r * 0.45, y + r * 0.2, r * 0.6, y - r * 0.05);
      }
      break;
    case 'star':
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.26 : r * 0.6; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); break;
    case 'claw':
      for (let k = -1; k <= 1; k++) {
        const x = k * r * 0.28;
        ctx.moveTo(x - r * 0.08, -r * 0.55); ctx.quadraticCurveTo(x + r * 0.22, -r * 0.1, x - r * 0.02, r * 0.55);
        ctx.lineTo(x - r * 0.12, r * 0.45); ctx.quadraticCurveTo(x + r * 0.05, -r * 0.05, x - r * 0.08, -r * 0.55);
      }
      break;
    case 'anvil':
      ctx.moveTo(-r * 0.62, -r * 0.3); ctx.lineTo(r * 0.62, -r * 0.3); ctx.lineTo(r * 0.4, -r * 0.08); ctx.lineTo(r * 0.16, -r * 0.08);
      ctx.lineTo(r * 0.22, r * 0.28); ctx.lineTo(r * 0.42, r * 0.28); ctx.lineTo(r * 0.42, r * 0.45); ctx.lineTo(-r * 0.42, r * 0.45);
      ctx.lineTo(-r * 0.42, r * 0.28); ctx.lineTo(-r * 0.22, r * 0.28); ctx.lineTo(-r * 0.16, -r * 0.08); ctx.lineTo(-r * 0.5, -r * 0.08); ctx.closePath();
      break;
    case 'bolt':
      ctx.moveTo(r * 0.12, -r * 0.68); ctx.lineTo(-r * 0.36, r * 0.06); ctx.lineTo(-r * 0.02, r * 0.06); ctx.lineTo(-r * 0.16, r * 0.68);
      ctx.lineTo(r * 0.38, -r * 0.1); ctx.lineTo(r * 0.04, -r * 0.1); ctx.closePath(); break;
    case 'peak':
      ctx.moveTo(-r * 0.66, r * 0.42); ctx.lineTo(-r * 0.18, -r * 0.42); ctx.lineTo(0, -r * 0.12); ctx.lineTo(r * 0.2, -r * 0.55);
      ctx.lineTo(r * 0.66, r * 0.42); ctx.closePath(); break;
    case 'crown':
      ctx.moveTo(-r * 0.56, r * 0.36); ctx.lineTo(-r * 0.62, -r * 0.38); ctx.lineTo(-r * 0.28, -r * 0.05); ctx.lineTo(0, -r * 0.5);
      ctx.lineTo(r * 0.28, -r * 0.05); ctx.lineTo(r * 0.62, -r * 0.38); ctx.lineTo(r * 0.56, r * 0.36); ctx.closePath(); break;
    case 'flame':
      ctx.moveTo(0, r * 0.62);
      ctx.bezierCurveTo(-r * 0.5, r * 0.55, -r * 0.5, 0, -r * 0.18, -r * 0.3);
      ctx.bezierCurveTo(-r * 0.2, -r * 0.05, -r * 0.05, 0, 0, r * 0.05);
      ctx.bezierCurveTo(0, -r * 0.3, r * 0.1, -r * 0.5, r * 0.05, -r * 0.7);
      ctx.bezierCurveTo(r * 0.45, -r * 0.35, r * 0.55, r * 0.5, 0, r * 0.62);
      ctx.closePath(); break;
    case 'anchor':
      ctx.moveTo(-r * 0.06, -r * 0.42); ctx.lineTo(r * 0.06, -r * 0.42); ctx.lineTo(r * 0.06, -r * 0.3); ctx.lineTo(r * 0.3, -r * 0.3);
      ctx.lineTo(r * 0.3, -r * 0.18); ctx.lineTo(r * 0.06, -r * 0.18); ctx.lineTo(r * 0.06, r * 0.45);
      ctx.quadraticCurveTo(r * 0.38, r * 0.4, r * 0.48, r * 0.12); ctx.lineTo(r * 0.6, r * 0.2); ctx.lineTo(r * 0.5, r * 0.02); ctx.lineTo(r * 0.36, r * 0.12);
      ctx.lineTo(r * 0.42, r * 0.16); ctx.quadraticCurveTo(r * 0.3, r * 0.56, 0, r * 0.6); ctx.quadraticCurveTo(-r * 0.3, r * 0.56, -r * 0.42, r * 0.16);
      ctx.lineTo(-r * 0.36, r * 0.12); ctx.lineTo(-r * 0.5, r * 0.02); ctx.lineTo(-r * 0.6, r * 0.2); ctx.lineTo(-r * 0.48, r * 0.12);
      ctx.quadraticCurveTo(-r * 0.38, r * 0.4, -r * 0.06, r * 0.45); ctx.lineTo(-r * 0.06, -r * 0.18); ctx.lineTo(-r * 0.3, -r * 0.18);
      ctx.lineTo(-r * 0.3, -r * 0.3); ctx.lineTo(-r * 0.06, -r * 0.3); ctx.closePath();
      ctx.moveTo(r * 0.12, -r * 0.55); ctx.arc(0, -r * 0.55, r * 0.12, 0, Math.PI * 2);
      break;
    case 'gear':
      for (let i = 0; i < 16; i++) {
        const a0 = (i * Math.PI) / 8, rr = i % 2 ? r * 0.44 : r * 0.58;
        ctx.lineTo(Math.cos(a0 - 0.18) * rr, Math.sin(a0 - 0.18) * rr);
        ctx.lineTo(Math.cos(a0 + 0.18) * rr, Math.sin(a0 + 0.18) * rr);
      }
      ctx.closePath();
      ctx.moveTo(r * 0.2, 0); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2, true);
      break;
    case 'letter': break;
    case 'fang':
      ctx.moveTo(-r * 0.5, -r * 0.45); ctx.lineTo(-r * 0.14, -r * 0.45); ctx.lineTo(-r * 0.3, r * 0.6); ctx.closePath();
      ctx.moveTo(r * 0.5, -r * 0.45); ctx.lineTo(r * 0.14, -r * 0.45); ctx.lineTo(r * 0.3, r * 0.6); ctx.closePath(); break;
  }
}

/** Draws the logo centered at (cx, cy) fitting a square of `size`. */
export function drawLogo(ctx: Ctx, team: Team, cx: number, cy: number, size: number, opts: { flat?: boolean } = {}) {
  const custom = customLogos.get(team.id);
  if (custom) {
    const k = Math.min(size / custom.width, size / custom.height);
    ctx.drawImage(custom, cx - (custom.width * k) / 2, cy - (custom.height * k) / 2, custom.width * k, custom.height * k);
    return;
  }
  const r = size * 0.46;
  ctx.save();
  ctx.translate(cx, cy);
  if (!opts.flat) {
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, team.primary); g.addColorStop(1, team.dark);
    ctx.fillStyle = g;
  } else ctx.fillStyle = team.primary;
  shapePath(ctx, team.shape, r);
  ctx.fill();
  ctx.lineWidth = r * 0.09; ctx.strokeStyle = team.secondary; ctx.stroke();
  shapePath(ctx, team.shape, r * 0.82);
  ctx.lineWidth = r * 0.025; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
  const ink = luminance(team.secondary) < 0.06 ? '#f1e7d8' : team.secondary;
  if (team.emblem === 'letter') {
    ctx.font = `italic 800 ${Math.round(r * 1.25)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeText(team.name[0], 0, r * 0.06);
    ctx.fillStyle = ink; ctx.fillText(team.name[0], 0, r * 0.06);
  } else {
    emblemPath(ctx, team.emblem, r);
    if (team.emblem === 'wave') { ctx.lineWidth = r * 0.11; ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.stroke(); }
    else { ctx.fillStyle = ink; ctx.fill('evenodd'); }
  }
  ctx.restore();
}

const cache = new Map<string, string>();
export function logoURL(team: Team, px = 160): string {
  const own = customLogoURL(team.id);
  if (own) return own;
  const key = `${team.id}:${px}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  drawLogo(ctx, team, px / 2, px / 2, px);
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

onCustomChange((teamId) => { for (const k of [...cache.keys()]) if (k.startsWith(`${teamId}:`)) cache.delete(k); });
