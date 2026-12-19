import React from 'react';
import captions from './captions.json';
import {backOut, clamp, range} from './lib';

type Word = {w: string; s: number; e: number};
type Group = {words: Word[]; s: number; e: number};

// Agrupa palabras en bloques cortos (máx. 3 palabras o corte en puntuación).
const GROUPS: Group[] = (() => {
  const words = captions as Word[];
  const out: Group[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({words: cur, s: cur[0].s, e: cur[cur.length - 1].e});
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && (cur.length >= 3 || /[.,?!:;…]$/.test(prev.w) || w.s - prev.e > 0.35)) flush();
    cur.push(w);
  });
  flush();
  // extiende cada bloque hasta el siguiente si el hueco es pequeño
  out.forEach((g, i) => {
    const next = out[i + 1];
    g.e = next ? Math.min(next.s, g.e + 0.45) : g.e + 0.6;
  });
  return out;
})();

const KEY = ['sandía', 'luna', 'semilla', 'agua', 'problema', 'atmósfera', 'presión', 'invernadero', 'sobrevivir', 'gravedad', 'noventa', 'lunar', 'cara', 'comerías'];

export const Subtitles = ({t, fonts}: {t: number; fonts: {MONT: string}}) => {
  const g = GROUPS.find((x) => t >= x.s && t < x.e);
  if (!g) return null;
  const pop = backOut(range(g.s, g.s + 0.16, t), 2.2);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1300, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 34px', transform: `scale(${0.85 + 0.15 * pop})`}}>
      {g.words.map((w, i) => {
        const active = t >= w.s && t < (g.words[i + 1]?.s ?? g.e);
        const said = t >= w.s;
        const clean = w.w.toLowerCase().replace(/[¿?¡!.,…]/g, '');
        const key = KEY.includes(clean);
        const wp = backOut(range(w.s, w.s + 0.14, t), 2.5);
        const color = active ? (key ? '#ff4f6d' : '#ffe14d') : '#ffffff';
        return (
          <span
            key={i}
            style={{
              fontFamily: fonts.MONT,
              fontWeight: 900,
              fontSize: 88,
              lineHeight: '104px',
              color,
              opacity: said ? 1 : 0.55,
              transform: `translateY(${active ? -6 * clamp(wp) : 0}px) scale(${active ? 1 + 0.1 * wp : 1})`,
              display: 'inline-block',
              textTransform: 'uppercase',
              WebkitTextStroke: '10px #000',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 24px rgba(0,0,0,0.85)',
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};
