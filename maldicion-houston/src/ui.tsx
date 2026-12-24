import type {CSSProperties, ReactNode} from 'react';
import {AMARILLO, ANTON, BC, LED, TINTA, back, cl, elas, mix, out, palabras, r, type Palabra} from './lib';

export const Abs: React.FC<{x?: number; y: number; w?: number; children?: ReactNode; style?: CSSProperties}> = ({x = 0, y, w = 1080 - 2 * x, children, style}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, display: 'flex', justifyContent: 'center', alignItems: 'center', ...style}}>{children}</div>
);
/** Texto grande con contorno */
export const Rotulo: React.FC<{t: string; tam?: number; color?: string; esc?: number; giro?: number; op?: number; borde?: number; style?: CSSProperties}> = ({t, tam = 150, color = '#fff', esc = 1, giro = 0, op = 1, borde = 0.12, style}) => (
  <div style={{fontFamily: ANTON, fontSize: tam, lineHeight: 1.12, color, WebkitTextStroke: `${tam * borde}px ${TINTA}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap', transform: `rotate(${giro}deg) scale(${esc})`, opacity: op, ...style}}>{t}</div>
);
/** Sello de goma: cae grande y se clava */
export const Sello: React.FC<{t: string; u: number; tam?: number; color?: string; giro?: number}> = ({t, u, tam = 170, color = '#ff2338', giro = -9}) => {
  if (u < 0) return null;
  const k = out(r(u, 0, 0.13));
  return <div style={{fontFamily: ANTON, fontSize: tam, lineHeight: 1.05, color, border: `${tam * 0.07}px solid ${color}`, borderRadius: tam * 0.12, padding: `${tam * 0.05}px ${tam * 0.2}px`, background: 'rgba(5,7,11,.82)', transform: `rotate(${giro}deg) scale(${mix(3, 1, k) + 0.05 * Math.sin(u * 40) * (1 - r(u, 0.13, 0.25)) * (k === 1 ? 1 : 0)})`, opacity: k, whiteSpace: 'nowrap'}}>{t}</div>;
};

/* ---- marcador electrónico ---- */
const SEG: Record<string, string> = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', '?': 'abge'};
const FORMA: Record<string, string> = {a: '10,4 50,4 43,13 17,13', b: '54,8 54,47 46,42 46,17', c: '54,53 54,92 46,83 46,58', d: '17,87 43,87 50,96 10,96', e: '6,53 14,58 14,83 6,92', f: '6,8 14,17 14,42 6,47', g: '15,45.5 45,45.5 50,50 45,54.5 15,54.5 10,50'};
export const Digitos: React.FC<{t: string; h: number; color?: string; op?: number}> = ({t, h, color = LED, op = 1}) => (
  <div style={{display: 'flex', gap: h * 0.06, filter: `drop-shadow(0 0 ${h * 0.05}px ${color})`}}>
    {[...t].map((ch, i) => ch === ':' ? (
      <svg key={i} width={h * 0.22} height={h} viewBox="0 0 22 100"><circle cx="11" cy="32" r="6.5" fill={color} opacity={op} /><circle cx="11" cy="68" r="6.5" fill={color} opacity={op} /></svg>
    ) : (
      <svg key={i} width={h * 0.6} height={h} viewBox="0 0 60 100">{Object.entries(FORMA).map(([k, p]) => { const si = SEG[ch]?.includes(k); return <polygon key={k} points={p} fill={color} opacity={si ? op : 0.07} />; })}</svg>
    ))}
  </div>
);
/** Texto de matriz de puntos */
export const Matriz: React.FC<{t: string; tam: number; color?: string; paso?: number; style?: CSSProperties}> = ({t, tam, color = '#fff', paso = 6, style}) => {
  const m = `radial-gradient(circle, #000 46%, transparent 56%)`;
  return <div style={{filter: `drop-shadow(0 0 ${tam * 0.09}px ${color})`, ...style}}><div style={{fontFamily: BC, fontWeight: 800, fontSize: tam, lineHeight: 1.1, letterSpacing: tam * 0.05, color, whiteSpace: 'nowrap', maskImage: m, WebkitMaskImage: m, maskSize: `${paso}px ${paso}px`, WebkitMaskSize: `${paso}px ${paso}px`}}>{t}</div></div>;
};
export const Tablero: React.FC<{w: number; children: ReactNode; style?: CSSProperties; borde?: string}> = ({w, children, style, borde = '#3a4350'}) => (
  <div style={{width: w, borderRadius: 26, padding: 14, background: `linear-gradient(160deg, ${borde}, #12161d 40%, #1d232d)`, boxShadow: '0 40px 90px rgba(0,0,0,.75), inset 0 2px 2px rgba(255,255,255,.25)', ...style}}>
    <div style={{borderRadius: 16, background: 'radial-gradient(circle at 50% 0%, #11161d, #040506 70%)', boxShadow: 'inset 0 0 50px #000', padding: '26px 30px', position: 'relative', overflow: 'hidden'}}>
      {children}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,0) 32%)'}} />
    </div>
  </div>
);
export const Fila: React.FC<{eq: string; n: string; color: string; h?: number; brillo?: number}> = ({eq, n, color, h = 190, brillo = 0}) => (
  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, padding: '14px 10px', background: `rgba(255,255,255,${brillo})`, borderRadius: 12}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 26}}><div style={{width: 18, height: h * 0.8, background: color, borderRadius: 6, boxShadow: `0 0 26px ${color}`}} /><Matriz t={eq} tam={h * 0.68} /></div>
    <Digitos t={n} h={h} />
  </div>
);

/* ---- tarjeta deportiva ---- */
export const Tarjeta: React.FC<{nombre: [string, string]; num: string; pos: string; estado: string; color: string; gris?: number; children?: ReactNode}> = ({nombre, num, pos, estado, color, gris = 0, children}) => (
  <div style={{width: 690, height: 960, borderRadius: 40, padding: 16, background: `linear-gradient(135deg, #f6e7a8, #b8892b 25%, #fff3c4 48%, #a87820 72%, #f3dc92)`, boxShadow: '0 50px 110px rgba(0,0,0,.7)', position: 'relative'}}>
    <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 28, overflow: 'hidden', background: 'radial-gradient(circle at 50% 38%, #0c8a92, #004c54 45%, #021c20 100%)', filter: `grayscale(${gris})`}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-conic-gradient(from 0deg at 50% 40%, rgba(255,255,255,.07) 0 6deg, transparent 6deg 14deg)'}} />
      <div style={{position: 'absolute', left: 30, top: 22, fontFamily: ANTON, fontSize: 96, color: '#fff', lineHeight: 1.1}}>{pos}</div>
      <div style={{position: 'absolute', right: 30, top: 34, fontFamily: BC, fontWeight: 800, fontSize: 44, color: '#d7e4e6', letterSpacing: 3}}>PHILADELPHIA</div>
      <svg viewBox="0 0 600 640" style={{position: 'absolute', left: 30, top: 110, width: 598}}>
        <defs><linearGradient id="jer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0a7b84" /><stop offset=".55" stopColor="#00525a" /><stop offset="1" stopColor="#002a2f" /></linearGradient></defs>
        <path d="M205 60 Q300 125 395 60 L500 105 Q575 150 590 300 L470 330 L458 250 L462 640 L138 640 L142 250 L130 330 L10 300 Q25 150 100 105 Z" fill="url(#jer)" stroke="#021a1d" strokeWidth="7" />
        <path d="M205 60 Q300 125 395 60 L380 45 Q300 95 220 45 Z" fill="#0d1214" />
        <path d="M22 262 L133 288 M578 262 L467 288" stroke="#d5dde0" strokeWidth="16" /><path d="M18 290 L131 317 M582 290 L469 317" stroke="#0d1214" strokeWidth="10" />
        <text x="300" y="455" textAnchor="middle" fontFamily="Anton" fontSize="300" fill="#fff" stroke="#0d1214" strokeWidth="16" paintOrder="stroke">{num}</text>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '22px 34px 26px', background: 'linear-gradient(180deg, rgba(2,16,18,.86), #02100f)', borderTop: `8px solid ${color}`}}>
        <div style={{fontFamily: BC, fontWeight: 700, fontSize: 54, lineHeight: 1, color: '#dbe6e8', letterSpacing: 4}}>{nombre[0]}</div>
        <div style={{fontFamily: ANTON, fontSize: 118, lineHeight: 1.12, color: '#fff'}}>{nombre[1]}</div>
        <div style={{fontFamily: BC, fontWeight: 800, fontSize: 46, color: TINTA, background: color, padding: '2px 22px', borderRadius: 10, display: 'inline-block'}}>{estado}</div>
      </div>
    </div>
    {children}
  </div>
);

/* ---- subtítulos ---- */
const grupos: Palabra[][] = (() => {
  const o: Palabra[][] = []; let g: Palabra[] = [];
  palabras.forEach((p, i) => {
    if (g.length && (g.length >= 4 || g.reduce((n, x) => n + x.w.length + 1, 0) + p.w.length > 19)) { o.push(g); g = []; }
    g.push(p);
    if (/[.,?!]$/.test(p.w) || palabras[i + 1]?.linea !== p.linea) { o.push(g); g = []; }
  });
  for (let i = 0; i < o.length - 1; i++) { const u = o[i][o[i].length - 1]; if (o[i].length > 1 && u.w.length <= 3 && !/[.,?!\d]$/.test(u.w) && o[i + 1][0].linea === u.linea && o[i + 1].reduce((n, x) => n + x.w.length + 1, 0) < 19) o[i + 1].unshift(o[i].pop()!); }
  return o;
})();
export const Subtitulos: React.FC<{t: number}> = ({t}) => {
  const i = grupos.findLastIndex((g) => t >= g[0].ini - 0.04); if (i < 0) return null;
  const g = grupos[i]; if (t > g[g.length - 1].fin + 0.45) return null;
  return (
    <div style={{position: 'absolute', left: 80, width: 890, top: 1425, transform: 'translateY(-50%)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 32}}>
      {g.map((p, k) => { const e = back(r(t, p.ini - 0.04, 0.15)), v = t >= p.ini - 0.04, act = v && t < p.fin + 0.03; return (
        <span key={k} style={{fontFamily: ANTON, fontSize: 96, lineHeight: 1.18, textTransform: 'uppercase', color: p.clave ? AMARILLO : '#fff', WebkitTextStroke: `17px ${TINTA}`, paintOrder: 'stroke fill', opacity: v ? 1 : 0, transform: `translateY(${(1 - e) * 26}px) scale(${mix(0.8, act && p.clave ? 1.04 : 1, e)})`}}>{p.w.replace(/[.,]+$/, '')}</span>); })}
    </div>
  );
};
export const Pop: React.FC<{u: number; a?: number; children: ReactNode; el?: boolean; desde?: number}> = ({u, a = 0, children, el, desde = 0.3}) => u < a ? null : <div style={{transform: `scale(${mix(desde, 1, el ? elas(r(u, a, 0.8)) : back(r(u, a, 0.28)))})`, opacity: cl((u - a) * 14)}}>{children}</div>;
