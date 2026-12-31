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
  const m = `radial-gradient(circle, #000 52%, rgba(0,0,0,.62) 70%)`;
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
    <div style={{display: 'flex', alignItems: 'center', gap: 26}}><div style={{width: 18, height: h * 0.8, background: color, borderRadius: 6, boxShadow: `0 0 26px ${color}`}} /><Matriz t={eq} tam={h * (eq.length > 11 ? 0.44 : eq.length > 8 ? 0.5 : 0.68)} paso={eq.length > 8 ? 5 : 6} /></div>
    {n.includes('?') ? <div style={{fontFamily: ANTON, fontSize: h * 0.95, lineHeight: 1, color: LED, textShadow: `0 0 ${h * 0.12}px ${LED}`, letterSpacing: 8}}>{n}</div> : <Digitos t={n} h={h} />}
  </div>
);

/* ---- camiseta histórica (dorso) ---- */
export const Camiseta: React.FC<{num: string; nombre: string; base: string; oscuro: string; claro: string; numero: string; w: number; franja: string}> = ({num, nombre, base, oscuro, claro, numero, w, franja}) => { const id = 'j' + num + base.slice(1); return (
  <svg viewBox="0 0 600 640" width={w} style={{filter: 'drop-shadow(0 40px 50px rgba(0,0,0,.65))', overflow: 'visible'}}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={claro} /><stop offset=".5" stopColor={base} /><stop offset="1" stopColor={oscuro} /></linearGradient>
      <pattern id={id + 'm'} width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.5" fill="rgba(0,0,0,.2)" /></pattern>
      <linearGradient id={id + 's'} x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".4" /><stop offset=".2" stopColor="#fff" stopOpacity=".1" /><stop offset=".45" stopColor="#000" stopOpacity=".14" /><stop offset=".62" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient></defs>
    {[`url(#${id})`, `url(#${id}m)`, `url(#${id}s)`].map((f) => <path key={f} d="M205 52 Q300 84 395 52 L500 100 Q575 150 592 300 L470 332 L458 250 Q452 450 466 630 Q300 652 134 630 Q148 450 142 250 L130 332 L8 300 Q25 150 100 100 Z" fill={f} />)}
    <path d="M205 52 Q300 84 395 52 L386 38 Q300 66 214 38 Z" fill={oscuro} />
    {[0, 26].map((d) => <path key={d} d={`M${16 + d * 0.15} ${252 + d} L132 ${284 + d} M${584 - d * 0.15} ${252 + d} L468 ${284 + d}`} stroke={franja} strokeWidth="13" />)}
    <path d="M205 640 Q200 520 178 470 M420 636 Q410 560 432 480 M190 200 Q220 230 214 290" stroke="rgba(0,0,0,.22)" strokeWidth="7" fill="none" />
    <text x="300" y="172" textAnchor="middle" fontFamily="Anton" fontSize="68" letterSpacing="5" fill={numero}>{nombre}</text>
    <text x="300" y="500" textAnchor="middle" fontFamily="Anton" fontSize="330" fill={numero} stroke={franja === numero ? oscuro : franja} strokeWidth="12" paintOrder="stroke">{num}</text>
  </svg>); };
export const SFJ = {base: '#a5101f', oscuro: '#4c0510', claro: '#cf2436', numero: '#f6f1e6', franja: '#f6f1e6'}, KCJ = {base: '#d0152d', oscuro: '#620713', claro: '#ee3a4e', numero: '#ffffff', franja: '#ffc02e'};

/* ---- calendario de hojas ---- */
export const Calendario: React.FC<{arriba: string; grande: string; giro?: number; hoja?: number; w?: number; tam?: number; color?: string; viejo?: number; circulo?: number}> = ({arriba, grande, giro = -3, hoja = 0, w = 660, tam = 300, color = '#b3121f', viejo = 0, circulo = 0}) => (
  <div style={{width: w, position: 'relative', transform: `perspective(1500px) rotateX(${8 - 10 * hoja}deg) rotate(${giro}deg)`}}>
    {[3, 2, 1].map((i) => <div key={i} style={{position: 'absolute', inset: 0, borderRadius: 22, background: '#cfc9ba', transform: `translate(${i * 5}px, ${i * 9}px)`, boxShadow: '0 20px 40px rgba(0,0,0,.35)'}} />)}
    <div style={{position: 'relative', borderRadius: 22, overflow: 'hidden', textAlign: 'center', background: viejo ? 'radial-gradient(circle, #efe0bb, #cfb27a)' : 'linear-gradient(170deg, #fffdf6, #e6e1d3)'}}>
      <div style={{background: `linear-gradient(180deg, ${color}, #5c0812)`, color: '#fff', fontFamily: ANTON, fontSize: w * 0.125, lineHeight: 1.6, letterSpacing: 3}}>{arriba}</div>
      <div style={{fontFamily: ANTON, fontSize: tam, lineHeight: 1.25, color: TINTA, transformOrigin: 'top', transform: hoja > 0 && hoja < 1 ? `scaleY(${1 - 0.6 * Math.sin(hoja * 3.14)}) skewX(${6 * Math.sin(hoja * 3.14)}deg)` : undefined}}>{grande}</div>
    </div>
    {[0.2, 0.8].map((x) => <div key={x} style={{position: 'absolute', left: `${x * 100}%`, top: -30, width: 24, height: 72, marginLeft: -12, borderRadius: 12, background: 'linear-gradient(90deg, #777, #f2f2f2, #666)'}} />)}
    {circulo > 0 ? <svg viewBox="0 0 100 60" preserveAspectRatio="none" style={{position: 'absolute', left: '4%', top: '28%', width: '92%', height: '70%', overflow: 'visible'}}><path d="M55 4 C10 0 0 22 4 36 C10 60 88 62 96 34 C102 8 60 0 34 8" fill="none" stroke="#e01127" strokeWidth="2.6" strokeLinecap="round" pathLength={1} strokeDasharray={`${circulo} 1`} /></svg> : null}
  </div>
);

/* ---- celular ---- */
export const Celular: React.FC<{children: ReactNode; style?: CSSProperties; fondo?: string}> = ({children, style, fondo = '#f4f5f7'}) => (
  <div style={{width: 620, height: 1060, borderRadius: 84, padding: 20, background: 'linear-gradient(135deg, #6b727d, #15181d 30%, #0a0c0f 70%, #59606b)', boxShadow: '0 60px 120px rgba(0,0,0,.75)', ...style}}>
    <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 66, overflow: 'hidden', background: fondo, fontFamily: BC, color: '#14161a'}}>
      <div style={{position: 'absolute', left: '50%', top: 20, marginLeft: -80, width: 160, height: 40, borderRadius: 20, background: '#000', zIndex: 3}} />{children}
    </div>
  </div>
);
export const Etiqueta: React.FC<{t: string; tam?: number; fondo?: string; color?: string; style?: CSSProperties}> = ({t, tam = 54, fondo = AMARILLO, color = TINTA, style}) => <div style={{fontFamily: BC, fontWeight: 800, fontSize: tam, lineHeight: 1.2, letterSpacing: 3, color, background: fondo, padding: `${tam * 0.12}px ${tam * 0.45}px`, whiteSpace: 'nowrap', ...style}}>{t}</div>;

/* ---- subtítulos ---- */
const grupos: Palabra[][] = (() => {
  const o: Palabra[][] = []; let g: Palabra[] = [];
  palabras.forEach((p, i) => {
    if (g.length && (g.length >= 4 || g.reduce((n, x) => n + x.w.length + 1, 0) + p.w.length > 19)) { o.push(g); g = []; }
    g.push(p);
    if (/[.,?!]$/.test(p.w) || palabras[i + 1]?.linea !== p.linea) { o.push(g); g = []; }
  });
  for (let i = 0; i < o.length - 1; i++) { const u = o[i][o[i].length - 1]; if (o[i].length > 1 && o[i + 1].length < 4 && u.w.length <= 3 && !/[.,?!\d]$/.test(u.w) && o[i + 1][0].linea === u.linea && o[i + 1].reduce((n, x) => n + x.w.length + 1, 0) < 19) o[i + 1].unshift(o[i].pop()!); }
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
