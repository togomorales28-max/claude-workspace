// Generates the NFL LEGACY emblem as a self-contained SVG (font embedded).
// Usage: node scripts/make-logo.mjs  → src/assets/logo.svg
import { readFileSync, writeFileSync } from 'node:fs';

const font = readFileSync(new URL('../node_modules/@fontsource/graduate/files/graduate-latin-400-normal.woff2', import.meta.url)).toString('base64');

// Shield (crest) outline centered at x=500
const shield = 'M500 168 C590 196 690 206 790 196 L790 520 C790 700 660 800 500 862 C340 800 210 700 210 520 L210 196 C310 206 410 196 500 168 Z';
const shieldInner = 'M500 196 C585 222 676 232 764 224 L764 520 C764 684 646 776 500 834 C354 776 236 684 236 520 L236 224 C324 232 415 222 500 196 Z';

// varsity word with stacked outlines: crimson → navy → silver → gold
const word = (id, text, x, y, size, spacing, fill) => `
  <text id="${id}" x="${x}" y="${y}" text-anchor="middle" font-family="Graduate" font-size="${size}" letter-spacing="${spacing}">${text}</text>`;
const stack = (id, fill, w) => `
  <use href="#${id}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="${w * 2.9}" stroke-linejoin="round" transform="translate(0 10)" filter="url(#soft)"/>
  <use href="#${id}" fill="none" stroke="url(#crimson)" stroke-width="${w * 2.6}" stroke-linejoin="round"/>
  <use href="#${id}" fill="none" stroke="#0b1d3f" stroke-width="${w * 1.75}" stroke-linejoin="round"/>
  <use href="#${id}" fill="none" stroke="url(#silver)" stroke-width="${w * 0.9}" stroke-linejoin="round"/>
  <use href="#${id}" fill="${fill}"/>
  <use href="#${id}" fill="url(#shine)" opacity=".55"/>`;

const stars = [-1, 0, 1].map((k) => {
  const cx = 500 + k * 62, cy = 742 + Math.abs(k) * -6, r = k === 0 ? 17 : 13;
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.42 : r; return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
  return `<polygon points="${pts}" fill="url(#gold)" stroke="#0b1d3f" stroke-width="2"/>`;
}).join('');

// leather football with stitching
const ball = `
  <g transform="translate(500 448) rotate(-24)">
    <ellipse rx="236" ry="132" fill="url(#leather)"/>
    <ellipse rx="236" ry="132" fill="url(#pebble)" opacity=".55"/>
    <ellipse rx="236" ry="132" fill="url(#ballShade)"/>
    <path d="M-150 -102 Q-176 0 -150 102" fill="none" stroke="#f3efe6" stroke-width="9" opacity=".9"/>
    <path d="M150 -102 Q176 0 150 102" fill="none" stroke="#f3efe6" stroke-width="9" opacity=".9"/>
    <path d="M-232 0 Q0 -10 232 0" fill="none" stroke="#3b1d0c" stroke-width="3" stroke-dasharray="7 6" opacity=".7"/>
    <rect x="-70" y="-12" width="140" height="10" rx="4" fill="#f6f2e8"/>
    ${Array.from({ length: 8 }, (_, i) => `<rect x="${-58 + i * 16.5}" y="-25" width="6" height="36" rx="2.5" fill="#f6f2e8"/>`).join('')}
    <ellipse rx="220" ry="118" fill="none" stroke="#2a1208" stroke-width="2.5" stroke-dasharray="9 7" opacity=".75"/>
  </g>`;

const build = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bg ? '0 0 1000 1000' : '150 150 700 730'}" width="${bg ? 1000 : 700}" height="${bg ? 1000 : 730}">
<defs>
  <style>@font-face { font-family: 'Graduate'; src: url(data:font/woff2;base64,${font}) format('woff2'); }</style>
  <radialGradient id="bg" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="#16233f"/><stop offset=".55" stop-color="#070c18"/><stop offset="1" stop-color="#020306"/></radialGradient>
  <linearGradient id="beamL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".55"/><stop offset=".6" stop-color="#9db8ff" stop-opacity=".07"/><stop offset="1" stop-color="#9db8ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="beamR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".55"/><stop offset=".6" stop-color="#9db8ff" stop-opacity=".07"/><stop offset="1" stop-color="#9db8ff" stop-opacity="0"/></linearGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#e6efff" stop-opacity=".8"/><stop offset="1" stop-color="#9db8ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff7d6"/><stop offset=".2" stop-color="#f6d365"/><stop offset=".46" stop-color="#b8860b"/>
    <stop offset=".52" stop-color="#ffe7a0"/><stop offset=".78" stop-color="#9c6a00"/><stop offset="1" stop-color="#f3c74d"/>
  </linearGradient>
  <linearGradient id="silver" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#cfd6df"/><stop offset=".5" stop-color="#7c8592"/>
    <stop offset=".56" stop-color="#f2f5f8"/><stop offset="1" stop-color="#8d97a6"/>
  </linearGradient>
  <linearGradient id="crimson" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2203a"/><stop offset="1" stop-color="#7d0a1a"/></linearGradient>
  <linearGradient id="navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3a73"/><stop offset=".55" stop-color="#0c1f45"/><stop offset="1" stop-color="#06112a"/></linearGradient>
  <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="leather" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#a85a2a"/><stop offset=".6" stop-color="#6e3415"/><stop offset="1" stop-color="#3a1607"/></radialGradient>
  <radialGradient id="ballShade" cx="35%" cy="25%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
  <pattern id="pebble" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.4" fill="#2a1005"/><circle cx="7" cy="6.5" r="1.1" fill="#c77a45" opacity=".6"/></pattern>
  <pattern id="carbon" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="#fff" opacity=".035"/></pattern>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  <clipPath id="clipInner"><path d="${shieldInner}"/></clipPath>
</defs>

${bg ? `<!-- night stadium -->
<rect width="1000" height="1000" fill="url(#bg)"/>
<polygon points="40,0 150,0 620,1000 260,1000" fill="url(#beamL)" opacity=".55"/>
<polygon points="850,0 960,0 740,1000 380,1000" fill="url(#beamR)" opacity=".55"/>
${[[70, 40, 60], [140, 26, 44], [930, 40, 60], [860, 26, 44]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#lamp)"/>`).join('')}
${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 389) % 1000}" cy="${880 + ((i * 53) % 110)}" r="${1 + (i % 3)}" fill="#cfe0ff" opacity="${0.15 + (i % 4) * 0.08}"/>`).join('')}
<ellipse cx="500" cy="540" rx="330" ry="360" fill="#2f6bff" opacity=".22" filter="url(#glow)"/>` : ''}

<!-- crest -->
<path d="${shield}" fill="#000" opacity=".6" transform="translate(0 14)" filter="url(#soft)"/>
<path d="${shield}" fill="url(#crimson)"/>
<path d="${shield}" fill="none" stroke="url(#gold)" stroke-width="7"/>
<path d="${shieldInner}" fill="url(#navy)" stroke="url(#silver)" stroke-width="5"/>
<g clip-path="url(#clipInner)">
  <rect x="200" y="180" width="600" height="700" fill="url(#carbon)"/>
  ${ball}
  <rect x="200" y="180" width="600" height="700" fill="url(#navy)" opacity=".35"/>
</g>
<!-- stitched inner seam -->
<path d="M500 214 C582 238 668 248 748 241 L748 520 C748 672 638 760 500 816 C362 760 252 672 252 520 L252 241 C332 248 418 238 500 214 Z" fill="none" stroke="#f1e6cc" stroke-width="3" stroke-dasharray="11 8" opacity=".55"/>

<!-- NFL plate -->
<path d="M386 236 L614 236 L596 300 L404 300 Z" fill="url(#navy)" stroke="url(#silver)" stroke-width="4"/>
${word('t-nfl', 'NFL', 500, 288, 60, 10)}
${stack('t-nfl', 'url(#silver)', 2.2)}

<!-- LEGACY -->
${word('t-legacy', 'LEGACY', 500, 548, 150, 2)}
${stack('t-legacy', 'url(#gold)', 6)}

<!-- ribbon -->
<path d="M168 610 L262 596 L250 628 L262 660 L168 674 L196 642 Z" fill="#7d0a1a"/>
<path d="M832 610 L738 596 L750 628 L738 660 L832 674 L804 642 Z" fill="#7d0a1a"/>
<path d="M240 590 Q500 560 760 590 L760 666 Q500 636 240 666 Z" fill="url(#crimson)" stroke="url(#gold)" stroke-width="4"/>
<path id="ribbonText" d="M262 640 Q500 610 738 640" fill="none"/>
<text font-family="Graduate" font-size="34" letter-spacing="5" fill="url(#silver)" stroke="#3a0610" stroke-width="1.2"><textPath href="#ribbonText" startOffset="50%" text-anchor="middle">AMERICAN FOOTBALL</textPath></text>

${stars}
<text x="500" y="806" text-anchor="middle" font-family="Graduate" font-size="22" letter-spacing="8" fill="url(#silver)">EST · 2026</text>
</svg>
`;

writeFileSync(new URL('../src/assets/logo.svg', import.meta.url), build(true));
writeFileSync(new URL('../src/assets/logo-emblem.svg', import.meta.url), build(false));
console.log('logo.svg + logo-emblem.svg written');
