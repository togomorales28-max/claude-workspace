// Genera el diseño de un herbario de 20 láminas + portada.
// Uso: node generar.js  -> herbario.html, herbario-impresion.html, herbario-diseno.png, herbario.pdf
const fs = require('fs');
const path = require('path');

const PLANTAS = [
  ['Hierbabuena', 'Mentha spicata', 'Lamiaceae', { leaf: 'oval', pairs: true, n: 7, w: .45, g: '#6f8f4e', flower: 'spike', fc: '#c9b3d9' }],
  ['Romero', 'Salvia rosmarinus', 'Lamiaceae', { leaf: 'needle', n: 22, g: '#5d7454', flower: 'dots', fc: '#9db3dd' }],
  ['Albahaca', 'Ocimum basilicum', 'Lamiaceae', { leaf: 'oval', pairs: true, n: 5, w: .6, L: 95, g: '#5f8a3e', flower: 'spike', fc: '#efe6f0' }],
  ['Manzanilla', 'Matricaria chamomilla', 'Asteraceae', { leaf: 'dissected', n: 7, g: '#7c9459', flower: 'daisy', fc: '#ffffff', branches: 3 }],
  ['Diente de león', 'Taraxacum officinale', 'Asteraceae', { leaf: 'rosette', g: '#6a8a45', flower: 'pom', fc: '#e8b923' }],
  ['Helecho', 'Nephrolepis exaltata', 'Nephrolepidaceae', { leaf: 'pinnate', n: 18, g: '#4f7a3c', flower: 'none' }],
  ['Trébol blanco', 'Trifolium repens', 'Fabaceae', { leaf: 'trifoliate', n: 4, g: '#5e8a46', flower: 'pom', fc: '#f3efe6' }],
  ['Ruda', 'Ruta graveolens', 'Rutaceae', { leaf: 'small', n: 12, g: '#7b9a86', flower: 'dots', fc: '#dcc23a' }],
  ['Lavanda', 'Lavandula angustifolia', 'Lamiaceae', { leaf: 'needle', n: 10, L: 55, g: '#8a9c7c', flower: 'spike', fc: '#8e74b8', branches: 3 }],
  ['Hiedra', 'Hedera helix', 'Araliaceae', { leaf: 'lobed', n: 6, g: '#3f6236', flower: 'none', vine: true }],
  ['Bugambilia', 'Bougainvillea glabra', 'Nyctaginaceae', { leaf: 'oval', n: 7, w: .55, L: 70, g: '#56803f', flower: 'bract', fc: '#c2337a' }],
  ['Malva', 'Malva sylvestris', 'Malvaceae', { leaf: 'round', n: 5, g: '#62874a', flower: 'five', fc: '#b06ab3' }],
  ['Cempasúchil', 'Tagetes erecta', 'Asteraceae', { leaf: 'pinnate', n: 6, g: '#4f7238', flower: 'pom', fc: '#e8890c', big: true }],
  ['Laurel', 'Laurus nobilis', 'Lauraceae', { leaf: 'lance', n: 9, w: .32, L: 100, g: '#4e6b3a', flower: 'none' }],
  ['Eucalipto', 'Eucalyptus globulus', 'Myrtaceae', { leaf: 'round', n: 8, pairs: true, L: 60, g: '#8aa3a0', flower: 'none' }],
  ['Ficus', 'Ficus benjamina', 'Moraceae', { leaf: 'lance', n: 11, w: .42, L: 65, g: '#47703a', flower: 'none' }],
  ['Tulipán (hibisco)', 'Hibiscus rosa-sinensis', 'Malvaceae', { leaf: 'oval', n: 6, w: .55, L: 85, g: '#3f6e33', flower: 'five', fc: '#d8343c', big: true }],
  ['Geranio', 'Pelargonium × hortorum', 'Geraniaceae', { leaf: 'round', n: 4, L: 80, g: '#6d8f45', flower: 'cluster', fc: '#e0525b' }],
  ['Orégano', 'Origanum vulgare', 'Lamiaceae', { leaf: 'small', pairs: true, n: 10, g: '#6b8a4c', flower: 'dots', fc: '#d8a8c8', branches: 3 }],
  ['Ciprés', 'Cupressus sempervirens', 'Cupressaceae', { leaf: 'scale', n: 9, g: '#3d5a3a', flower: 'cone', fc: '#8a6a4a' }],
];

// --- utilidades ---
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r = (a, b) => a + (b - a) * rnd();
const f = n => n.toFixed(1);
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};

// forma de hoja dibujada a lo largo del eje +x
function leafPath(shape, L, w) {
  const W = L * w;
  switch (shape) {
    case 'lance': return `M0,0 C${L * .3},${-W} ${L * .7},${-W * .7} ${L},0 C${L * .7},${W * .7} ${L * .3},${W} 0,0Z`;
    case 'round': return `M0,0 C${L * .1},${-L * .55} ${L},${-L * .55} ${L},0 C${L},${L * .55} ${L * .1},${L * .55} 0,0Z`;
    case 'small': return `M0,0 C${L * .3},${-L * .35} ${L},${-L * .3} ${L},0 C${L},${L * .3} ${L * .3},${L * .35} 0,0Z`;
    case 'lobed': {
      const s = L / 2;
      return `M0,0 C${s * .2},${-s * .9} ${s},${-s * 1.3} ${s * 1.2},${-s * .6} C${s * 1.5},${-s * .9} ${s * 2.1},${-s * .4} ${L},0 ` +
        `C${s * 2.1},${s * .4} ${s * 1.5},${s * .9} ${s * 1.2},${s * .6} C${s},${s * 1.3} ${s * .2},${s * .9} 0,0Z`;
    }
    default: return `M0,0 Q${L / 2},${-W * 1.3} ${L},0 Q${L / 2},${W * 1.3} 0,0Z`;
  }
}

function leaf(x, y, ang, shape, L, w, g) {
  const p = leafPath(shape, L, w);
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})">` +
    `<path d="${p}" fill="${g}" stroke="${shade(g, .65)}" stroke-width="1.2"/>` +
    `<path d="M2,0 L${L * .92},0" stroke="${shade(g, .6)}" stroke-width=".9" opacity=".8"/>` +
    (L > 50 ? [.3, .5, .7].map(t => `<path d="M${L * t},0 l${L * .12},${-L * .1} M${L * t},0 l${L * .12},${L * .1}" stroke="${shade(g, .6)}" stroke-width=".6" opacity=".6"/>`).join('') : '') +
    `</g>`;
}

function flower(x, y, type, fc, big, g) {
  const s = big ? 1.5 : 1;
  const dk = shade(fc, .75);
  let o = '';
  if (type === 'daisy') {
    for (let i = 0; i < 14; i++) o += `<ellipse cx="0" cy="-11" rx="3.2" ry="8" transform="rotate(${i * 360 / 14})" fill="${fc}" stroke="#cfc8b8" stroke-width=".6"/>`;
    o += `<circle r="6" fill="#e9b72a" stroke="#b98a14"/>`;
  } else if (type === 'pom') {
    for (let i = 0; i < 28; i++) { const a = rnd() * 6.28, d = r(0, 13 * s); o += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r(3, 5) * s)}" fill="${fc}" stroke="${dk}" stroke-width=".6"/>`; }
  } else if (type === 'five') {
    for (let i = 0; i < 5; i++) o += `<path d="M0,0 C${-14 * s},${-14 * s} ${-10 * s},${-30 * s} 0,${-28 * s} C${10 * s},${-30 * s} ${14 * s},${-14 * s} 0,0Z" transform="rotate(${i * 72})" fill="${fc}" stroke="${dk}" stroke-width="1"/>`;
    o += `<circle r="${3 * s}" fill="${dk}"/><path d="M0,0 L${8 * s},${-20 * s}" stroke="#e8c64a" stroke-width="2"/>`;
  } else if (type === 'cluster') {
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9, d = k ? 16 : 0, cx = Math.cos(a) * d, cy = Math.sin(a) * d;
      for (let i = 0; i < 5; i++) o += `<ellipse cx="${f(cx)}" cy="${f(cy - 6)}" rx="4" ry="6.5" transform="rotate(${i * 72} ${f(cx)} ${f(cy)})" fill="${fc}" stroke="${dk}" stroke-width=".6"/>`;
    }
  } else if (type === 'bract') {
    for (let k = 0; k < 4; k++) {
      const cx = (k - 1.5) * 16, cy = Math.abs(k - 1.5) * 6;
      for (let i = 0; i < 3; i++) o += `<path d="M0,0 Q-9,-10 0,-18 Q9,-10 0,0Z" transform="translate(${cx},${cy}) rotate(${i * 120})" fill="${fc}" stroke="${dk}" stroke-width=".8" opacity=".92"/>`;
    }
  } else if (type === 'cone') {
    for (let i = 0; i < 3; i++) o += `<circle cx="${i * 18 - 18}" cy="${i % 2 * 10}" r="9" fill="${fc}" stroke="${dk}"/><path d="M${i * 18 - 27},${i % 2 * 10} h18 M${i * 18 - 18},${i % 2 * 10 - 9} v18" stroke="${dk}" stroke-width=".8"/>`;
  }
  return `<g transform="translate(${f(x)},${f(y)})">${o}</g>`;
}

function spikeOrDots(x, y, ang, type, fc) {
  let o = '';
  const n = type === 'spike' ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const t = i * (type === 'spike' ? 5.5 : 7);
    const cx = x + Math.sin(ang) * t, cy = y - Math.cos(ang) * t;
    if (type === 'spike') o += `<ellipse cx="${f(cx - 3)}" cy="${f(cy)}" rx="3" ry="4" fill="${fc}" stroke="${shade(fc, .7)}" stroke-width=".5"/><ellipse cx="${f(cx + 3)}" cy="${f(cy)}" rx="3" ry="4" fill="${fc}" stroke="${shade(fc, .7)}" stroke-width=".5"/>`;
    else o += `<circle cx="${f(cx + r(-6, 6))}" cy="${f(cy)}" r="3.4" fill="${fc}" stroke="${shade(fc, .7)}" stroke-width=".5"/>`;
  }
  return o;
}

// ejemplar completo dentro de la lámina (600x800)
function specimen(cfg, idx) {
  seed = 1000 + idx * 97;
  const g = cfg.g, stem = shade(g, .6);
  let back = '', front = '', tapes = '';
  const L = cfg.L || 70, w = cfg.w || .4;

  if (cfg.leaf === 'rosette') {
    for (let i = 0; i < 9; i++) {
      const a = -160 + i * 17.5 + r(-4, 4), len = r(130, 190);
      back += `<g transform="translate(300,540) rotate(${f(a)})">` +
        `<path d="M0,0 ${Array.from({ length: 7 }, (_, k) => `L${f(len * (k + .5) / 7)},${f(-(10 + k * 2.5))} L${f(len * (k + 1) / 7)},-4`).join(' ')} L${len},0 ` +
        `${Array.from({ length: 7 }, (_, k) => `L${f(len * (6.5 - k) / 7)},${f(10 + (6 - k) * 2.5)} L${f(len * (6 - k) / 7)},4`).join(' ')}Z" fill="${g}" stroke="${shade(g, .65)}"/>` +
        `<path d="M0,0 L${len},0" stroke="${shade(g, .6)}"/></g>`;
    }
    for (let k = 0; k < 2; k++) {
      const tx = 270 + k * 70, ty = 150 + k * 40;
      back += `<path d="M300,540 Q${tx - 20},${(540 + ty) / 2} ${tx},${ty}" fill="none" stroke="#8a9a5a" stroke-width="3"/>`;
      front += flower(tx, ty, 'pom', cfg.fc, true);
    }
    back += `<path d="M300,540 l-8,40 M300,540 l6,46 M300,540 l-2,34" stroke="#b49a72" stroke-width="2.5"/>`;
    tapes += tape(300, 470, 10) + tape(285, 330, -25);
    return back + front + tapes;
  }

  const nb = cfg.branches || 1;
  for (let b = 0; b < nb; b++) {
    const x0 = 300 + (b - (nb - 1) / 2) * 18, y0 = 545;
    const top = cfg.vine ? 120 : r(120, 160) + (b % 2) * 25;
    const sway = (b - (nb - 1) / 2) * 70 + r(-25, 25);
    const cx = x0 + sway * .2 + (cfg.vine ? 120 : 0), x1 = x0 + sway;
    back += `<path d="M${x0},${y0} Q${f(cx)},${f((y0 + top) / 2)} ${f(x1)},${f(top)}" fill="none" stroke="${stem}" stroke-width="${cfg.leaf === 'pinnate' && !cfg.big ? 2.5 : 3.2}" stroke-linecap="round"/>`;
    if (b === 0) back += `<path d="M${x0},${y0} l-10,32 M${x0},${y0} l4,40 M${x0},${y0} l14,28" stroke="#a98f6a" stroke-width="2"/>`;
    const pt = t => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * ((y0 + top) / 2) + t * t * top];
    const n = cfg.n, nb2 = nb > 1 ? Math.ceil(n * .7) : n;
    for (let i = 0; i < nb2; i++) {
      const t = .12 + .8 * i / Math.max(1, nb2 - 1);
      const [x, y] = pt(t);
      const size = L * (1.05 - t * .45) * (nb > 1 ? .8 : 1);
      const sides = cfg.pairs ? [-1, 1] : [i % 2 ? -1 : 1];
      for (const sd of sides) {
        const base = sd > 0 ? -35 : -145;
        const ang = base + r(-10, 10) + (sd > 0 ? t * 10 : -t * 10);
        switch (cfg.leaf) {
          case 'needle':
            back += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})"><path d="M0,0 L${f(size * .55)},0" stroke="${g}" stroke-width="3.5" stroke-linecap="round"/></g>`; break;
          case 'pinnate': {
            const len = size * (cfg.big ? 1.1 : 1.9);
            let p = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})"><path d="M0,0 L${f(len)},0" stroke="${stem}" stroke-width="1.2"/>`;
            const m = cfg.big ? 5 : 12;
            for (let k = 1; k <= m; k++) { const lx = len * k / (m + 1), ls = (cfg.big ? 14 : 15) * (1 - k / (m + 2)); p += leafAt(lx, 0, -60, ls, g) + leafAt(lx, 0, 60, ls, g); }
            back += p + '</g>'; break;
          }
          case 'dissected': {
            let p = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})" stroke="${g}" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M0,0 L${f(size * .7)},0"/>`;
            for (let k = 1; k < 5; k++) p += `<path d="M${f(size * .14 * k)},0 l8,-9 M${f(size * .14 * k)},0 l8,9 M${f(size * .14 * k + 4)},-4 l6,-2"/>`;
            back += p + '</g>'; break;
          }
          case 'trifoliate': {
            const sx = x + Math.cos(ang * Math.PI / 180) * 70, sy = y + Math.sin(ang * Math.PI / 180) * 70;
            back += `<path d="M${f(x)},${f(y)} L${f(sx)},${f(sy)}" stroke="${stem}" stroke-width="1.6"/>`;
            for (const a of [-60, -90, -120]) back += leaf(sx, sy, ang + 90 + a, 'round', 28, .5, g);
            back += `<path d="M${f(sx - 10)},${f(sy - 6)} q10,-6 20,0" stroke="#e8ecd8" stroke-width="2" fill="none" opacity=".8"/>`;
            break;
          }
          case 'scale': {
            let p = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(ang)})">`;
            for (let k = 0; k < 9; k++) p += `<path d="M${k * 7},0 l8,-4 l3,4 l-3,4z" fill="${g}" stroke="${shade(g, .7)}" stroke-width=".6"/>`;
            for (let k = 2; k < 8; k += 2) p += `<g transform="translate(${k * 7},0) rotate(${k % 4 ? 35 : -35})">` + Array.from({ length: 4 }, (_, j) => `<path d="M${j * 6},0 l7,-3 l2,3 l-2,3z" fill="${g}"/>`).join('') + '</g>';
            back += p + '</g>'; break;
          }
          default:
            back += leaf(x, y, ang, cfg.leaf, size, w, shade(g, r(.92, 1.08)));
        }
      }
      if (cfg.flower === 'dots' || cfg.flower === 'spike') { if (i === nb2 - 1) front += spikeOrDots(x1, top, sway * .004, cfg.flower, cfg.fc); }
    }
    if (!['none', 'dots', 'spike'].includes(cfg.flower)) front += flower(x1, top - 5, cfg.flower, cfg.fc, cfg.big, g);
    if (cfg.flower === 'cone') front += flower(x1 + 50, top + 120, 'cone', cfg.fc);
    if (b === 0) { const [tx, ty] = pt(.25), [ux, uy] = pt(.6); tapes += tape(tx, ty, -12) + tape(ux, uy, 18); }
  }
  return back + front + tapes;
}
const leafAt = (x, y, ang, L, g) => `<g transform="translate(${f(x)},${f(y)}) rotate(${ang})"><path d="${leafPath('oval', L, .35)}" fill="${g}" stroke="${shade(g, .7)}" stroke-width=".6"/></g>`;
const tape = (x, y, a) => `<rect x="-22" y="-7" width="44" height="14" transform="translate(${f(x)},${f(y)}) rotate(${a})" fill="#efe3bf" opacity=".85" stroke="#d6c79c" stroke-width=".8"/>`;

const PAPER = `<defs>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .25  0 0 0 .08 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>`;

function lamina(i) {
  const [comun, cient, fam, cfg] = PLANTAS[i];
  const num = String(i + 1).padStart(2, '0');
  const line = (y, label, val, italic) => `<text x="292" y="${y}" class="lb">${label}</text>` +
    (val ? `<text x="392" y="${y}" class="vl" ${italic ? 'font-style="italic"' : ''}>${val}</text>` : '') +
    `<line x1="392" y1="${y + 4}" x2="552" y2="${y + 4}" stroke="#b9ae92" stroke-width=".8"/>`;
  return `<svg viewBox="0 0 600 800" xmlns="http://www.w3.org/2000/svg">${PAPER}
  <style>.lb{font:600 10px Georgia,serif;fill:#6b5d43;letter-spacing:.5px;text-transform:uppercase}.vl{font:14px Georgia,serif;fill:#2f3a2a}</style>
  <rect width="600" height="800" fill="#f5efdf"/><rect width="600" height="800" filter="url(#grain)"/>
  <rect x="18" y="18" width="564" height="764" fill="none" stroke="#c9bc98" stroke-width="1"/>
  <text x="36" y="48" font-family="Georgia,serif" font-size="12" fill="#7a6a4b" letter-spacing="3">HERBARIO</text>
  <text x="564" y="48" text-anchor="end" font-family="Georgia,serif" font-size="12" fill="#7a6a4b" letter-spacing="2">LÁMINA ${num} / 20</text>
  <line x1="36" y1="58" x2="564" y2="58" stroke="#d3c6a2"/>
  ${specimen(cfg, i)}
  <g>
    <rect x="276" y="598" width="290" height="166" fill="#fbf8ef" stroke="#8c7b55" stroke-width="1.2"/>
    <rect x="281" y="603" width="280" height="156" fill="none" stroke="#c9bc98" stroke-width=".8"/>
    <text x="421" y="624" text-anchor="middle" font-family="Georgia,serif" font-size="11" letter-spacing="3" fill="#4f6b3a">FICHA DE IDENTIFICACIÓN</text>
    ${line(648, 'Nombre común', comun)}
    ${line(670, 'Científico', cient, true)}
    ${line(692, 'Familia', fam)}
    ${line(714, 'Lugar', '')}
    ${line(736, 'Fecha', '')}
    ${line(754, 'Colector', '')}
  </g>
  <g transform="translate(36,700)">
    ${[0, 1, 2, 3, 4, 5].map(k => `<line x1="${k * 30}" y1="0" x2="${k * 30}" y2="${k % 5 ? 6 : 10}" stroke="#6b5d43"/><text x="${k * 30}" y="22" font-size="9" text-anchor="middle" fill="#6b5d43" font-family="Georgia,serif">${k}</text>`).join('')}
    <line x1="0" y1="0" x2="150" y2="0" stroke="#6b5d43"/><text x="160" y="8" font-size="9" fill="#6b5d43" font-family="Georgia,serif">cm</text>
    <circle cx="200" cy="38" r="26" fill="none" stroke="#a5523e" stroke-width="1.5" opacity=".7"/>
    <text x="200" y="35" text-anchor="middle" font-size="8" fill="#a5523e" font-family="Georgia,serif" letter-spacing="1" opacity=".8">EJEMPLAR</text>
    <text x="200" y="49" text-anchor="middle" font-size="14" fill="#a5523e" font-family="Georgia,serif" opacity=".8">Nº ${num}</text>
  </g>
</svg>`;
}

function portada() {
  seed = 42;
  let wreath = '';
  const cols = ['#8fae6a', '#b8c98f', '#6f8f4e', '#a3b880'];
  for (let i = 0; i < 34; i++) {
    const a = -60 + i * (300 / 33), rad = 150;
    const x = 300 + Math.cos(a * Math.PI / 180) * rad, y = 380 + Math.sin(a * Math.PI / 180) * rad;
    wreath += leaf(x, y, a + 90 + (i % 2 ? 35 : -35), 'oval', r(28, 40), .4, cols[i % 4]);
  }
  for (const [x, y, c] of [[178, 470, '#f0d36a'], [422, 470, '#e89a9a'], [205, 255, '#f3efe6'], [395, 255, '#c9b3d9']]) wreath += flower(x, y, 'daisy', c, false);
  return `<svg viewBox="0 0 600 800" xmlns="http://www.w3.org/2000/svg">${PAPER}
  <rect width="600" height="800" fill="#2e4636"/><rect width="600" height="800" filter="url(#grain)" opacity=".6"/>
  <rect x="24" y="24" width="552" height="752" fill="none" stroke="#e9dfc4" stroke-width="2"/>
  <rect x="34" y="34" width="532" height="732" fill="none" stroke="#e9dfc4" stroke-width=".8"/>
  <text x="300" y="96" text-anchor="middle" font-family="Georgia,serif" font-size="13" letter-spacing="6" fill="#d8caa3">COLECCIÓN BOTÁNICA</text>
  <g>${wreath}</g>
  <path d="M300,500 Q292,420 300,330 M300,420 q-30,-20 -40,-55 M300,390 q30,-15 42,-50" stroke="#b8c98f" stroke-width="2.5" fill="none"/>
  ${leaf(300, 330, -90, 'oval', 50, .45, '#b8c98f')}${leaf(260, 365, -125, 'oval', 34, .45, '#8fae6a')}${leaf(342, 340, -55, 'oval', 34, .45, '#8fae6a')}
  <text x="300" y="610" text-anchor="middle" font-family="Georgia,serif" font-size="68" letter-spacing="10" fill="#f3ead2">HERBARIO</text>
  <text x="300" y="645" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="17" fill="#d8caa3">20 ejemplares de plantas</text>
  ${['Nombre', 'Grupo', 'Escuela', 'Fecha'].map((t, k) => {
    const x = k % 2 ? 320 : 80, y = 700 + Math.floor(k / 2) * 34;
    return `<text x="${x}" y="${y}" font-family="Georgia,serif" font-size="11" letter-spacing="2" fill="#d8caa3">${t.toUpperCase()}</text><line x1="${x + 70}" y1="${y + 2}" x2="${x + 200}" y2="${y + 2}" stroke="#d8caa3" stroke-width=".8"/>`;
  }).join('')}
</svg>`;
}

const pages = [portada(), ...PLANTAS.map((_, i) => lamina(i))];
const dir = __dirname;

// Vista general (una sola imagen): portada grande + 20 láminas
const grid = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#e6e1d6;font-family:Georgia,serif}
.wrap{padding:48px 56px 56px;width:1688px}
h1{margin:0 0 4px;font-weight:400;letter-spacing:6px;color:#2e4636;font-size:30px}
p{margin:0 0 28px;color:#6b5d43;font-style:italic}
.g{display:grid;grid-template-columns:repeat(6,1fr);gap:22px}
.g svg{width:100%;display:block;box-shadow:0 6px 18px rgba(40,30,10,.18),0 1px 2px rgba(40,30,10,.2)}
.cover{grid-column:span 2;grid-row:span 2}
</style></head><body><div class="wrap"><h1>HERBARIO · DISEÑO</h1><p>Portada + 20 láminas con ficha de identificación</p>
<div class="g"><div class="cover">${pages[0]}</div>${pages.slice(1).map(s => `<div>${s}</div>`).join('')}</div></div></body></html>`;
fs.writeFileSync(path.join(dir, 'herbario.html'), grid);

// Versión para imprimir: una lámina por hoja carta
const print = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page{size:letter;margin:0}body{margin:0}.p{width:8.5in;height:11in;display:flex;align-items:center;justify-content:center;page-break-after:always;background:#f5efdf}
.p svg{height:11in;width:auto}</style></head><body>${pages.map(s => `<div class="p">${s.replace(/<rect[^>]*filter="url\(#grain\)"[^>]*\/>/g, '')}</div>`).join('')}</body></html>`;
fs.writeFileSync(path.join(dir, 'herbario-impresion.html'), print);

(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 2 });
  await pg.goto('file://' + path.join(dir, 'herbario.html'));
  await pg.locator('.wrap').screenshot({ path: path.join(dir, 'herbario-diseno.png') });
  await pg.goto('file://' + path.join(dir, 'herbario-impresion.html'));
  await pg.pdf({ path: path.join(dir, 'herbario.pdf'), format: 'Letter', printBackground: true });

  // Solo la portada: PNG en alta resolución y PDF de una hoja carta
  const cover = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page{size:letter;margin:0}html,body{margin:0;background:#2e4636}svg{display:block;width:8.5in;height:11in}</style></head><body>${pages[0]}</body></html>`;
  fs.writeFileSync(path.join(dir, 'portada.html'), cover);
  const pc = await b.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 3 });
  await pc.goto('file://' + path.join(dir, 'portada.html'));
  await pc.screenshot({ path: path.join(dir, 'portada.png') });
  await pc.evaluate(() => document.querySelectorAll('rect[filter]').forEach(e => e.remove()));
  await pc.pdf({ path: path.join(dir, 'portada.pdf'), format: 'Letter', printBackground: true });
  await b.close();
})();
