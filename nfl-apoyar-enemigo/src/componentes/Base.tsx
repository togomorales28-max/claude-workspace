import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import {ENTRADA, ORDEN, type Partido} from '../data/episodio';
import type {Equipo} from '../data/equipos';
import {ease, mezcla} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cortes, segmento, useT} from '../lib/tiempo';
import {Subtitulos} from './Subtitulos';

export const oscurecer = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((b) => Math.round(((n >> b) & 255) * k)).join(',')})`;
};

/** Fondo de campo: dos mitades con el color de cada equipo y líneas de yardas. */
export const Campo: React.FC<{a: string; b: string; corte?: number; giro?: number; luz?: number}> = ({a, b, corte = 50, giro = 14, luz = 0.62}) => {
  const t = useT();
  return (
    <AbsoluteFill style={{background: oscurecer(a, luz)}}>
      <AbsoluteFill style={{background: oscurecer(b, luz), clipPath: `polygon(${corte + giro}% 0,100% 0,100% 100%,${corte - giro}% 100%)`}} />
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        <g stroke="#fff" opacity={0.1} strokeWidth={7}>
          {Array.from({length: 13}, (_, i) => {
            const y = ((i * 170 + t * 46) % 2210) - 170;
            return <g key={i}><line x1={0} x2={1080} y1={y} y2={y - 60} />{[330, 700].map((x) => [1, 2, 3, 4].map((k) => <line key={`${x}${k}`} x1={x} x2={x + 46} y1={y + k * 34 - (x / 1080) * 60} y2={y + k * 34 - ((x + 46) / 1080) * 60} />))}</g>;
          })}
        </g>
      </svg>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.42) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 58%, rgba(0,0,0,.5) 100%)'}} />
    </AbsoluteFill>
  );
};

const colorEntrada = (i: number) => ENTRADA[ORDEN[i]];

/** Cortinilla: cada escena se tapa con el color de la siguiente y esta se destapa con el mismo. */
export const Cortinilla: React.FC<{id: string}> = ({id}) => {
  const t = useT();
  const i = ORDEN.indexOf(id as (typeof ORDEN)[number]);
  const dur = segmento(id)?.dur ?? 0;
  const pinta = (tipo: number, k: number, color: string, sale: boolean) => {
    // k: 0 = destapado, 1 = tapado
    if (k <= 0) return null;
    const n = 6;
    return Array.from({length: n}, (_, j) => {
      const kk = Math.min(1, Math.max(0, k * 1.6 - (0.6 * (sale ? j : n - 1 - j)) / (n - 1)));
      const s: CSSProperties = {position: 'absolute', background: color};
      if (tipo === 0) Object.assign(s, {left: 0, width: 1080, top: (1920 / n) * j, height: 1920 / n + 1, transform: `translateX(${(sale ? 1 : -1) * (j % 2 ? 1 : -1) * (1 - kk) * 1090}px)`});
      else if (tipo === 1) Object.assign(s, {top: 0, height: 1920, left: (1080 / n) * j, width: 1080 / n + 1, transform: `translateY(${(sale ? 1 : -1) * (1 - kk) * 1930}px)`});
      else Object.assign(s, {top: -400, height: 2720, left: -330 + (1740 / n) * j, width: 1740 / n + 2, transform: `skewX(-14deg) scaleX(${kk})`, transformOrigin: sale ? 'left' : 'right'});
      return <div key={`${sale}${j}`} style={s} />;
    });
  };
  return (
    <AbsoluteFill>
      {t < 0.3 && i > 0 ? pinta(i % 3, 1 - ease(t, 0, 0.3, 'power2.inOut'), colorEntrada(i), false) : null}
      {t > dur - 0.2 && i < ORDEN.length - 1 ? pinta((i + 1) % 3, ease(t, dur - 0.2, 0.2 - 1 / 60, 'power2.in'), colorEntrada(i + 1), true) : null}
    </AbsoluteFill>
  );
};

/** Cinta superior: identidad del programa y avance por los tres partidos. */
export const Cinta: React.FC<{id: string; dia: string}> = ({id, dia}) => {
  const n = ORDEN.indexOf(id as (typeof ORDEN)[number]);
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 150}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: BARLOW, fontWeight: 800, fontSize: 38, color: '#fff'}}>
        <span style={{background: AMARILLO, color: TINTA, padding: '2px 18px 5px', transform: 'skewX(-10deg)'}}>CURIOSIDADES NFL</span>
        <span>{dia}</span>
      </div>
      <div style={{display: 'flex', gap: 9, marginTop: 14}}>
        {Array.from({length: 3}, (_, i) => <div key={i} style={{flex: 1, height: 9, background: i < n ? AMARILLO : 'rgba(255,255,255,.26)'}} />)}
      </div>
    </div>
  );
};

export const nombre = (e: Equipo) => e.nombre.toUpperCase();

/** Cartel del partido: récords que cuentan y hora del Centro de México. */
export const Cartel: React.FC<{p: Partido; en?: number; sale?: number}> = ({p, en = 0.1, sale = 999}) => {
  const t = useT();
  if (t < en || t > sale + 0.35) return null;
  const entra = ease(t, en, 0.45, 'back.out(1.3)') - ease(t, sale, 0.3, 'power3.in');
  const k = ease(t, en + 0.25, 0.8, 'power2.out');
  const h = ease(t, en + 0.75, 0.4, 'back.out(2)');
  const lado = (e: Equipo, r: readonly [number, number], izq: boolean) => (
    <div style={{position: 'absolute', top: 0, bottom: 0, [izq ? 'left' : 'right']: 0, width: '50%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: e.tinta}}>
      <div style={{fontFamily: BARLOW, fontWeight: 700, fontSize: 42, lineHeight: 1}}>{e.ciudad.toUpperCase()}</div>
      <div style={{fontFamily: ANTON, fontSize: 76, lineHeight: 1.2}}>{nombre(e)}</div>
      <div style={{fontFamily: ANTON, fontSize: 150, lineHeight: 1.12, fontVariantNumeric: 'tabular-nums'}}>{Math.round(r[0] * k)}-{Math.round(r[1] * k)}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: 50, width: 980, top: 262, transform: `translateY(${(1 - entra) * -760}px)`}}>
      <div style={{position: 'relative', height: 360, border: `9px solid ${CAL}`, background: p.visita.panel, overflow: 'hidden', boxShadow: `0 14px 0 ${TINTA}`}}>
        <div style={{position: 'absolute', inset: 0, background: p.local.panel, clipPath: 'polygon(55% 0,100% 0,100% 100%,45% 100%)'}} />
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}><line x1={55} x2={45} y1={0} y2={100} stroke={CAL} strokeWidth={1} /></svg>
        {lado(p.visita, p.rv, true)}
        {lado(p.local, p.rl, false)}
      </div>
      <div style={{display: 'flex', justifyContent: 'center', marginTop: -34}}>
        <div style={{position: 'relative', transform: `scale(${h}) rotate(${(1 - h) * -8}deg)`, background: AMARILLO, color: TINTA, border: `8px solid ${TINTA}`, padding: '2px 34px 10px', display: 'flex', alignItems: 'center', gap: 20}}>
          <span style={{fontFamily: ANTON, fontSize: 96, lineHeight: 1.15}}>{p.hora} {p.ampm}</span>
          <span style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 40, lineHeight: 0.98}}>CENTRO<br />DE MÉXICO</span>
        </div>
      </div>
    </div>
  );
};

export type Fila = {eq: Equipo; pg: number; pp: number; pos: number; nota?: string; brillo?: number; apaga?: number};
/** Clasificación animada: `pos` puede ser fraccionaria, así las filas se rebasan. */
export const Tabla: React.FC<{titulo: string; filas: Fila[]; y: number; en: number; sale?: number}> = ({titulo, filas, y, en, sale = 999}) => {
  const t = useT();
  if (t < en - 0.02 || t > sale + 0.3) return null;
  const s = ease(t, sale, 0.28, 'power3.in');
  const alto = 138;
  return (
    <div style={{position: 'absolute', left: 60, width: 960, top: y, transform: `translateX(${-1100 * s}px)`}}>
      <div style={{fontFamily: ANTON, fontSize: 62, lineHeight: 1.2, color: '#fff', background: TINTA, display: 'inline-block', padding: '4px 28px 12px', transform: `translateX(${(1 - ease(t, en, 0.3)) * -900}px)`}}>{titulo}</div>
      <div style={{position: 'relative', height: alto * filas.length}}>
        {filas.map((f, i) => {
          const k = ease(t, en + 0.08 + i * 0.07, 0.35, 'back.out(1.2)');
          const b = f.brillo ?? 0;
          return (
            <div key={f.eq.id} style={{position: 'absolute', left: 0, right: 0, top: f.pos * alto, height: alto - 12, zIndex: b > 0 ? 5 : 1, transform: `translateX(${(1 - k) * 1100}px) scale(${1 + b * 0.045})`, background: f.eq.panel, color: f.eq.tinta, border: `8px solid ${b > 0.5 ? AMARILLO : CAL}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', opacity: 1 - 0.55 * (f.apaga ?? 0)}}>
              <div style={{width: 96, height: '100%', background: TINTA, color: '#fff', fontFamily: ANTON, fontSize: 66, lineHeight: '104px', textAlign: 'center'}}>{Math.round(f.pos) + 1}</div>
              <div style={{fontFamily: ANTON, fontSize: 62, marginLeft: 26, lineHeight: 1}}>{nombre(f.eq)}</div>
              {f.nota ? <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 36, background: CAL, color: TINTA, padding: '2px 14px 6px', marginLeft: 22, whiteSpace: 'nowrap'}}>{f.nota}</div> : null}
              <div style={{marginLeft: 'auto', marginRight: 26, fontFamily: ANTON, fontSize: 74, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{f.pg}-{f.pp}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Título grande con contorno. */
export const Titular: React.FC<{y: number; t?: number; children: ReactNode; color?: string; en?: number; sale?: number}> = ({y, t: tam = 120, children, color = '#fff', en = 0, sale = 999}) => {
  const t = useT();
  if (t < en || t > sale) return null;
  const k = ease(t, en, 0.3, 'back.out(1.8)');
  return <div style={{position: 'absolute', width: 1080, top: y, textAlign: 'center', fontFamily: ANTON, fontSize: tam, lineHeight: 1.12, color, WebkitTextStroke: `16px ${TINTA}`, paintOrder: 'stroke', transform: `scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 2)}}>{children}</div>;
};

/** Cámara: corte dinámico cada ~2 s, en inicio de palabra, con latigazo corto. */
const PLANOS = [[1, 0, 0], [1.05, -8, 16], [1.02, 8, -6], [1.06, 6, 20], [1, -6, 6], [1.04, -8, 10]];
export const Camara: React.FC<{id: string; children: ReactNode; extra?: number}> = ({id, children, extra = 0}) => {
  const t = useT();
  const cs = cortes(id);
  const i = cs.findLastIndex((c) => t >= c);
  const k = ease(t, cs[i], 0.22, 'power3.out');
  const A = PLANOS[(Math.max(0, i - 1)) % PLANOS.length];
  const B = PLANOS[i % PLANOS.length];
  const m = (j: number) => mezcla(A[j], B[j], i === 0 ? 1 : k);
  const deriva = (t - cs[i]) * 0.008;
  return <AbsoluteFill style={{transform: `translate(${m(1)}px,${m(2)}px) scale(${m(0) + deriva + extra}) rotate(${i === 0 ? 0 : (1 - k) * (i % 2 ? -1.6 : 1.6)}deg)`, transformOrigin: '50% 48%'}}>{children}</AbsoluteFill>;
};

export const Marco: React.FC<{id: string; dia?: string; fondo: ReactNode; children?: ReactNode; marcador?: ReactNode; subY?: number}> = ({id, dia, fondo, children, marcador, subY}) => (
  <AbsoluteFill style={{background: TINTA, overflow: 'hidden'}}>
    <Camara id={id}>
      <AbsoluteFill style={{transform: 'scale(1.06)'}}>{fondo}</AbsoluteFill>
      {children}
    </Camara>
    {marcador}
    {dia ? <Cinta id={id} dia={dia} /> : null}
    <Subtitulos id={id} y={subY} />
    <Cortinilla id={id} />
  </AbsoluteFill>
);

export const Caja: React.FC<{x: number; y: number; s?: number; r?: number; o?: number; children: ReactNode; z?: number}> = ({x, y, s = 1, r = 0, o = 1, children, z}) => (
  <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, zIndex: z, opacity: o}}>
    <div style={{position: 'absolute', transform: `translate(-50%,-50%) rotate(${r}deg) scale(${s})`, width: 'max-content'}}>{children}</div>
  </div>
);

export const Rotulo: React.FC<{children: ReactNode; t?: number; fondo?: string; color?: string}> = ({children, t = 90, fondo = AMARILLO, color = TINTA}) => (
  <div style={{fontFamily: ANTON, fontSize: t, lineHeight: 1.1, background: fondo, color, padding: '8px 30px 14px', border: `8px solid ${TINTA}`, textAlign: 'center', whiteSpace: 'nowrap'}}>{children}</div>
);
