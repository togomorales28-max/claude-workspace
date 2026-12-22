import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import {ORDEN, PARTIDOS, type Partido} from '../data/episodio';
import {EQ, type Equipo} from '../data/equipos';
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

const colorEntrada = (i: number) => {
  const id = ORDEN[i];
  if (id === 'ne_kc') return EQ.NE.panel;
  return id in PARTIDOS ? PARTIDOS[id as keyof typeof PARTIDOS].a.panel : AMARILLO;
};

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

/** Cinta superior: identidad del programa, día y avance por los 16 partidos. */
export const Cinta: React.FC<{id: string; dia: string}> = ({id, dia}) => {
  const n = ORDEN.indexOf(id as (typeof ORDEN)[number]);
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 150}}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: BARLOW, fontWeight: 800, fontSize: 38, color: '#fff'}}>
        <span style={{background: AMARILLO, color: TINTA, padding: '2px 18px 5px', transform: 'skewX(-10deg)'}}>SEMANA 15</span>
        <span>{dia}</span>
      </div>
      <div style={{display: 'flex', gap: 7, marginTop: 14}}>
        {Array.from({length: 16}, (_, i) => <div key={i} style={{flex: 1, height: 9, background: i < n ? AMARILLO : 'rgba(255,255,255,.26)'}} />)}
      </div>
    </div>
  );
};

export const nombre = (e: Equipo) => e.nombre.toUpperCase();

/** Marcador: una sola barra con costura diagonal que se inclina hacia el ganador. */
export const Marcador: React.FC<{p: Partido; revela?: number; va?: number; vb?: number; dato?: string; datoEn?: number; escala?: number}> = ({p, revela = 0.45, va, vb, dato, datoEn = 1.6, escala = 1}) => {
  const t = useT();
  const entra = ease(t, 0.12, 0.45, 'back.out(1.3)');
  const k = ease(t, revela, 0.75, 'power2.out');
  const na = va ?? Math.round(p.pa * k);
  const nb = vb ?? Math.round(p.pb * k);
  const res = ease(t, revela + 0.7, 0.4, 'back.out(1.6)');
  const dif = Math.sign(p.pa - p.pb) * res;
  const costura = 50 + dif * 8;
  const lado = (e: Equipo, n: number, gana: number, izq: boolean) => {
    const w = izq ? costura : 100 - costura;
    return (
      <div style={{position: 'absolute', top: 0, bottom: 0, [izq ? 'left' : 'right']: 0, width: `${w}%`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: e.tinta, opacity: gana < 0 ? 1 - 0.38 * res : 1}}>
        <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 50, lineHeight: 1, letterSpacing: 0.5}}>{nombre(e)}</div>
        <div style={{fontFamily: ANTON, fontSize: 232, lineHeight: 1.18, fontVariantNumeric: 'tabular-nums', transform: `scale(${1 + (gana > 0 ? 0.1 * res : -0.1 * res)})`}}>{n}</div>
      </div>
    );
  };
  const d = dato ? ease(t, datoEn, 0.35, 'power3.out') : 0;
  return (
    <div style={{position: 'absolute', left: 50, width: 980, top: 262, transform: `translateY(${(1 - entra) * -700}px) scale(${escala})`, transformOrigin: '50% 0'}}>
      <div style={{position: 'relative', height: 372, border: `9px solid ${CAL}`, background: p.a.panel, overflow: 'hidden', boxShadow: `0 14px 0 ${TINTA}`}}>
        <div style={{position: 'absolute', inset: 0, background: p.b.panel, clipPath: `polygon(${costura + 5}% 0,100% 0,100% 100%,${costura - 5}% 100%)`}} />
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}><line x1={costura + 5} x2={costura - 5} y1={0} y2={100} stroke={CAL} strokeWidth={1} /></svg>
        {lado(p.a, na, p.pa - p.pb, true)}
        {lado(p.b, nb, p.pb - p.pa, false)}
      </div>
      <div style={{position: 'relative', display: 'flex', justifyContent: 'center', marginTop: -20}}>
        <span style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 36, color: TINTA, background: CAL, padding: '1px 22px 5px'}}>{t < revela + 0.6 && !p.tag ? 'EN JUEGO' : (p.tag ?? 'FINAL')}</span>
      </div>
      {dato ? <div style={{textAlign: 'center', marginTop: 12, opacity: d, transform: `translateY(${(1 - d) * 24}px)`}}><span style={{fontFamily: BARLOW, fontWeight: 700, fontSize: 40, color: '#fff', background: TINTA, padding: '6px 22px 10px'}}>{dato}</span></div> : null}
    </div>
  );
};

/** Cámara: corte dinámico cada ~2 s, en inicio de palabra, con latigazo corto. */
const PLANOS = [[1, 0, 0], [1.09, -14, 26], [1.03, 16, -8], [1.12, 10, 34], [1, -8, 6], [1.07, -18, 14]];
export const Camara: React.FC<{id: string; children: ReactNode; extra?: number}> = ({id, children, extra = 0}) => {
  const t = useT();
  const cs = cortes(id);
  const i = cs.findLastIndex((c) => t >= c);
  const k = ease(t, cs[i], 0.22, 'power3.out');
  const A = PLANOS[(Math.max(0, i - 1)) % PLANOS.length];
  const B = PLANOS[i % PLANOS.length];
  const m = (j: number) => mezcla(A[j], B[j], i === 0 ? 1 : k);
  const deriva = (t - cs[i]) * 0.012;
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
