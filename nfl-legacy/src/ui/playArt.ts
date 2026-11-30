// SVG play diagrams for the play-call screen, generated from playbook data.
import type { DefCall, OffPlay, Pt } from '../data/plays';
import { OFF_SLOTS, DEF_SLOTS, LINE_SLOTS } from '../data/plays';

const W = 100, H = 76;
const X = (lat: number) => 50 + lat * 2.3;
const Y = (down: number) => 54 - down * 1.55;

const COLORS: Record<string, string> = { X: '#7fb3ff', Z: '#ff6b6b', W: '#f29ad2', Y: '#3fe0b0', H: '#ffd23f', QB: '#ffffff', LT: '#9aa4b2', LG: '#9aa4b2', C: '#9aa4b2', RG: '#9aa4b2', RT: '#9aa4b2' };

export function offenseSVG(p: OffPlay): string {
  const parts: string[] = [];
  parts.push(`<line x1="2" y1="${Y(0)}" x2="98" y2="${Y(0)}" stroke="rgba(255,255,255,.35)" stroke-width=".6" stroke-dasharray="2 2"/>`);
  for (const s of OFF_SLOTS) {
    const [dx, dl] = p.formation[s];
    const x0 = X(dl), y0 = Y(dx);
    const route = s === (p.runner ?? 'H') && p.type === 'run' && p.runPath ? p.runPath.map(([a, b]) => [a, b] as Pt) : p.routes[s]?.pts.map(([a, b]) => [dx + a, dl + b] as Pt);
    if (route && route.length) {
      const pts = [[x0, y0], ...route.map(([a, b]) => [X(b), Y(a)])];
      const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
      const block = p.routes[s]?.block;
      const col = COLORS[s];
      parts.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linejoin="round" ${block ? 'stroke-dasharray="1.5 1.5"' : ''}/>`);
      const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 2];
      const ang = Math.atan2(ay - by, ax - bx);
      if (block) parts.push(`<line x1="${ax - Math.sin(ang) * 2.4}" y1="${ay + Math.cos(ang) * 2.4}" x2="${ax + Math.sin(ang) * 2.4}" y2="${ay - Math.cos(ang) * 2.4}" stroke="${col}" stroke-width="1.6"/>`);
      else {
        const a1 = ang + 2.6, a2 = ang - 2.6;
        parts.push(`<path d="M${ax} ${ay} L${ax + Math.cos(a1) * 3} ${ay + Math.sin(a1) * 3} L${ax + Math.cos(a2) * 3} ${ay + Math.sin(a2) * 3}Z" fill="${col}"/>`);
      }
    }
    parts.push(LINE_SLOTS.includes(s)
      ? `<rect x="${x0 - 2.2}" y="${y0 - 2.2}" width="4.4" height="4.4" fill="#0b0f16" stroke="${COLORS[s]}" stroke-width="1"/>`
      : `<circle cx="${x0}" cy="${y0}" r="2.4" fill="#0b0f16" stroke="${COLORS[s]}" stroke-width="1.2"/>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="play-art" aria-hidden="true">${parts.join('')}</svg>`;
}

const DEF_BASE: Record<string, Pt> = { X: [0, -17], Z: [0, 16], W: [0, -9], Y: [0, 3.9], H: [-5, -1.8] };

export function defenseSVG(c: DefCall): string {
  const parts: string[] = [];
  const Yd = (down: number) => 66 - down * 1.95;
  parts.push(`<line x1="2" y1="${Yd(0)}" x2="98" y2="${Yd(0)}" stroke="rgba(255,255,255,.35)" stroke-width=".6" stroke-dasharray="2 2"/>`);
  for (const s of DEF_SLOTS) {
    const a = c.assign[s];
    if (a.kind === 'zone') {
      const [d, l] = a.anchor;
      parts.push(`<ellipse cx="${X(l)}" cy="${Yd(d)}" rx="${a.radius * 1.6}" ry="${a.radius * 1.1}" fill="${d >= 12 ? 'rgba(77,163,255,.18)' : 'rgba(255,210,63,.16)'}" stroke="${d >= 12 ? 'rgba(77,163,255,.6)' : 'rgba(255,210,63,.55)'}" stroke-width=".6"/>`);
    }
  }
  for (const s of DEF_SLOTS) {
    const [d, l] = c.align[s];
    const x0 = X(l), y0 = Yd(d);
    const a = c.assign[s];
    if (a.kind === 'rush') parts.push(`<path d="M${x0} ${y0} L${x0} ${Yd(-4)}" stroke="#ff5d73" stroke-width="1.6"/><path d="M${x0} ${Yd(-4) + 3} L${x0 - 2} ${Yd(-4) - 0.5} L${x0 + 2} ${Yd(-4) - 0.5}Z" fill="#ff5d73" transform="rotate(180 ${x0} ${Yd(-4)})"/>`);
    if (a.kind === 'man') { const [bd, bl] = DEF_BASE[a.target]; parts.push(`<line x1="${x0}" y1="${y0}" x2="${X(bl)}" y2="${Yd(bd)}" stroke="#fff" stroke-width=".9" stroke-dasharray="1.5 1.5"/>`); }
    if (a.kind === 'zone') { const [ad, al] = a.anchor; parts.push(`<line x1="${x0}" y1="${y0}" x2="${X(al)}" y2="${Yd(ad)}" stroke="rgba(255,255,255,.7)" stroke-width=".9"/>`); }
    if (a.kind === 'spy') parts.push(`<circle cx="${x0}" cy="${y0}" r="4.2" fill="none" stroke="#ff9f1c" stroke-width=".8" stroke-dasharray="1 1"/>`);
    parts.push(`<path d="M${x0} ${y0 + 2.6} L${x0 - 2.6} ${y0 - 2} L${x0 + 2.6} ${y0 - 2}Z" fill="#0b0f16" stroke="#e7ecf3" stroke-width="1"/>`);
  }
  for (const [k, [d, l]] of Object.entries(DEF_BASE)) parts.push(`<circle cx="${X(l)}" cy="${Yd(d)}" r="1.6" fill="${COLORS[k]}" opacity=".55"/>`);
  return `<svg viewBox="0 0 ${W} ${H}" class="play-art" aria-hidden="true">${parts.join('')}</svg>`;
}
