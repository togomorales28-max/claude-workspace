import {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {AMARILLO, ANTON, BC, CALIDO, DUR, NARANJA, cl, gs, palabras, r, type Palabra} from './lib';

/** ficha de datos de transmisión: barra inclinada que entra con inercia */
export const Dato: React.FC<{a: string; b: string; u: number; color: string}> = ({a, b, u, color}) => { const k = gs(u, 0.05, 0.4, 'back.out(1.3)'), q = gs(u, 0.16, 0.35, 'power3.out'); return (
  <div style={{position: 'absolute', left: 90, top: 250, display: 'flex', height: 76, transform: `translateX(${-700 * (1 - k)}px) skewX(-9deg)`, filter: 'drop-shadow(0 12px 22px rgba(0,0,0,.6))'}}>
    <div style={{width: 14, background: color, marginRight: 6}} /><div style={{background: '#101014', borderTop: '2px solid #3a3a44', padding: '0 26px', display: 'flex', alignItems: 'center', fontFamily: BC, fontWeight: 800, fontSize: 46, color: CALIDO, whiteSpace: 'nowrap'}}><span style={{transform: 'skewX(9deg)'}}>{a}</span></div>
    <div style={{overflow: 'hidden'}}><div style={{height: '100%', background: color, padding: '0 24px', display: 'flex', alignItems: 'center', fontFamily: BC, fontWeight: 800, fontSize: 46, color: '#fff', whiteSpace: 'nowrap', transform: `translateX(${-100 * (1 - q)}%)`}}><span style={{transform: 'skewX(9deg)'}}>{b}</span></div></div>
  </div>); };

const LARGAS = 17; // letras por bloque
/** bloques de 1 a 4 palabras que no cruzan frases ni pausas */
const bloques = (() => { const B: Palabra[][] = []; palabras.forEach((p, i) => { const u = B[B.length - 1], a = palabras[i - 1]; const junta = u && a && a.linea === p.linea && u.length < 4 && !/[.,?!:]$/.test(a.w) && p.ini - a.fin < 0.35 && u.reduce((s, x) => s + x.w.length, 0) + p.w.length <= LARGAS; if (junta) u.push(p); else B.push([p]); }); return B; })();
/** subtítulos palabra por palabra; solo las claves cambian de color y tamaño */
export const Subtitulos: React.FC<{t: number; y?: number; sin?: string[]}> = ({t, y = 1330, sin = []}) => {
  const i = bloques.findLastIndex((b) => t >= b[0].ini - 0.04); if (i < 0) return null; const b = bloques[i]; if (sin.includes(b[0].linea)) return null; const sig = bloques[i + 1]?.[0].ini ?? DUR, fin = Math.min(b[b.length - 1].fin + 0.35, sig - 0.04); if (t > fin) return null;
  return <div style={{position: 'absolute', left: 70, width: 900, top: y, minHeight: 150, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 20, rowGap: 0}}>{b.map((p, j) => { const k = gs(t, p.ini - 0.04, 0.26, 'back.out(2.2)'), v = t >= p.ini - 0.04, on = t <= p.fin + 0.04;
    return <span key={j} style={{fontFamily: ANTON, fontSize: p.clave ? 100 : 84, lineHeight: 1.16, color: p.clave ? AMARILLO : CALIDO, opacity: v ? 1 : 0, textTransform: 'uppercase', display: 'inline-block', transform: `translateY(${(1 - k) * 34}px) scale(${0.72 + 0.28 * k + (p.clave && on ? 0.04 : 0)})`, WebkitTextStroke: '13px #0b0b0e', paintOrder: 'stroke fill', textShadow: '0 9px 20px rgba(0,0,0,.65)'}}>{p.w}</span>; })}</div>;
};
/** titular del gancho: dos renglones que caen y se van con la cámara */
export const Titular: React.FC<{t: number; fin: number}> = ({t, fin}) => { const s = gs(t, fin - 0.3, 0.3, 'power3.in'); if (s >= 1) return null; const L: [string, number, string, number][] = [['BALTIMORE', 184, '#fff6e6', 0], ['TERMINÓ EL AÑO DE LA', 78, '#fff6e6', 0.1], ['PEOR MANERA', 146, NARANJA, 0.2], ['POSIBLE', 92, AMARILLO, 0.34]];
  return <div style={{position: 'absolute', top: 940, left: 0, width: 1080, transform: `translateY(${-s * 260}px)`, opacity: 1 - s}}>{L.map(([x, tam, c, a]) => { const k = gs(t, 0.03 + a * 0.5, 0.3, 'power3.out'); return <div key={x} style={{opacity: r(t, 0.02 + a * 0.5, 0.07), textAlign: 'center', fontFamily: ANTON, fontSize: tam, lineHeight: 1.1, color: c, transform: `scale(${1.7 - 0.7 * k}) skewX(-5deg)`, WebkitTextStroke: '15px #0b0b0e', paintOrder: 'stroke fill', textShadow: '0 12px 30px rgba(0,0,0,.7)'}}>{x}</div>; })}</div>; };
/** firma del canal */
export const Firma: React.FC<{op?: number}> = ({op = 1}) => <div style={{opacity: op, position: 'absolute', top: 158, left: 0, width: 1080, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, fontFamily: ANTON, fontSize: 38, letterSpacing: 5, color: 'rgba(255,246,230,.88)', textShadow: '0 3px 12px rgba(0,0,0,.8)'}}>CURIOSIDADES<span style={{background: AMARILLO, color: '#0c0c0f', padding: '0 12px 3px', letterSpacing: 2, textShadow: 'none', transform: 'skewX(-9deg)'}}>NFL</span></div>;
