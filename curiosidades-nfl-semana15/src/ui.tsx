import React from 'react';
import {AbsoluteFill} from 'remotion';
import {continueRender, delayRender, staticFile} from 'remotion';
import {E, clamp, mix, prog} from './anim';
import {T, Team, YELLOW} from './teams';

// Fuentes locales (Anton, Inter, Orbitron — licencia SIL OFL, uso comercial permitido)
const fuentes: [string, string, string][] = [['Anton', 'Anton.woff2', '400'], ['Inter', 'Inter.woff2', '100 900'], ['Orbitron', 'Orbitron.woff2', '400 900']];
if (typeof document !== 'undefined') {
  const h = delayRender('fuentes');
  Promise.all(fuentes.map(([f, file, w]) => {
    const ff = new FontFace(f, `url(${staticFile('fonts/' + file)}) format('woff2')`, {weight: w});
    return ff.load().then((x) => document.fonts.add(x));
  })).then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}
export const ANTON = 'Anton';
export const INTER = 'Inter';
export const LED = 'Orbitron';

// ------------------------------------------------------------------ Fondo de estadio
export const Stadium: React.FC<{t: number; tint?: string; dim?: number}> = ({t, tint = '#0b1f3a', dim = 0}) => {
  const beams = [0, 1, 2, 3, 4];
  return (
    <AbsoluteFill style={{background: `radial-gradient(120% 70% at 50% 35%, ${tint} 0%, #05070d 70%)`}}>
      {/* haces de luz */}
      {beams.map((i) => {
        const a = -35 + i * 17.5 + Math.sin(t * 0.7 + i * 1.7) * 6;
        return (
          <div key={i} style={{
            position: 'absolute', left: '50%', top: -200, width: 220, height: 1700, marginLeft: -110,
            transformOrigin: '50% 0%', transform: `rotate(${a}deg)`,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.20), rgba(255,255,255,0))',
            filter: 'blur(18px)', opacity: 0.55 * (1 - dim),
          }} />
        );
      })}
      {/* césped en perspectiva con yardas */}
      <div style={{position: 'absolute', left: -600, right: -600, bottom: -120, height: 900, perspective: 900}}>
        <div style={{
          position: 'absolute', inset: 0, transform: 'rotateX(68deg)', transformOrigin: '50% 100%',
          background: `repeating-linear-gradient(0deg, rgba(255,255,255,0.55) 0 4px, transparent 4px 120px),
                       repeating-linear-gradient(0deg, #14532d 0 120px, #166534 120px 240px)`,
          backgroundPositionY: `${(t * 260) % 240}px`, opacity: 0.85 * (1 - dim),
        }} />
      </div>
      {/* viñeta + grano */}
      <AbsoluteFill style={{background: 'radial-gradient(90% 60% at 50% 45%, transparent 40%, rgba(0,0,0,0.75) 100%)'}} />
      <AbsoluteFill style={{
        opacity: 0.08, mixBlendMode: 'overlay',
        backgroundImage: 'repeating-radial-gradient(circle at 17% 32%, #fff 0 1px, transparent 1px 3px)',
        transform: `translate(${(t * 997) % 7}px, ${(t * 613) % 5}px)`,
      }} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Marcador electrónico
const Digit: React.FC<{value: number; size: number; color: string; lit?: number}> = ({value, size, color, lit = 1}) => (
  <span style={{
    fontFamily: LED, fontWeight: 900, fontSize: size, color, lineHeight: 1, fontVariantNumeric: 'tabular-nums',
    textShadow: `0 0 ${18 * lit}px ${color}, 0 0 ${48 * lit}px ${color}`,
  }}>{String(value)}</span>
);

export const Scoreboard: React.FC<{
  home: string; hs: number; away: string; as: number; t: number; label?: string; width?: number; count?: number; pulse?: number; final?: string;
}> = ({home, hs, away, as, t, label = 'FINAL', width = 940, count = 0.9, pulse = 0, final}) => {
  const a = T[home], b = T[away];
  const p = E.expo(prog(t, 0.05, count));
  const enter = E.back(prog(t, 0, 0.45));
  const winA = hs > as, winB = as > hs;
  const side = (tm: Team, s: number, win: boolean) => (
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
      <div style={{
        background: tm.accent, color: '#fff', fontFamily: ANTON, fontSize: 64, padding: '4px 22px', borderRadius: 10,
        letterSpacing: 2, boxShadow: `0 0 30px ${tm.accent}aa`, opacity: hs === as || win ? 1 : 0.75,
      }}>{tm.abbr}</div>
      <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 30, color: '#cbd5e1', letterSpacing: 3, textTransform: 'uppercase'}}>{tm.name}</div>
      <Digit value={Math.round(s * p)} size={170} color={win || hs === as ? YELLOW : '#ffffff'} lit={1 + pulse} />
    </div>
  );
  return (
    <div style={{
      width, transform: `scale(${mix(0.6, 1, enter) * (1 + pulse * 0.04)}) translateY(${Math.sin(t * 1.6) * 8}px) rotateZ(${Math.sin(t * 0.9) * 0.6}deg)`, opacity: clamp(enter * 2),
      background: 'linear-gradient(180deg, #111827, #05070b)', borderRadius: 34, padding: '26px 28px 30px',
      border: '4px solid #2b3446', boxShadow: '0 30px 80px rgba(0,0,0,.7), inset 0 0 60px rgba(0,0,0,.8)', position: 'relative', overflow: 'hidden',
    }}>
      {/* matriz de LEDs */}
      <div style={{position: 'absolute', inset: 0, opacity: 0.25, backgroundImage: 'radial-gradient(circle, #3b4252 1.6px, transparent 2px)', backgroundSize: '9px 9px'}} />
      <div style={{position: 'relative', textAlign: 'center', fontFamily: LED, fontWeight: 700, color: '#f87171', fontSize: 30, letterSpacing: 8, marginBottom: 10, textShadow: '0 0 12px #f87171'}}>
        {label}
      </div>
      <div style={{position: 'relative', display: 'flex', alignItems: 'center'}}>
        {side(a, hs, winA)}
        <div style={{fontFamily: LED, fontSize: 80, color: '#475569', margin: '60px 6px 0'}}>–</div>
        {side(b, as, winB)}
      </div>
      {final && <div style={{position: 'relative', textAlign: 'center', marginTop: 8, fontFamily: INTER, fontWeight: 800, fontSize: 28, color: '#94a3b8', letterSpacing: 2}}>{final}</div>}
    </div>
  );
};

// ------------------------------------------------------------------ Chip de estadística
export const StatChip: React.FC<{t: number; big: string; small: string; color?: string; from?: 'left' | 'right'}> = ({t, big, small, color = YELLOW, from = 'left'}) => {
  const p = E.back(prog(t, 0, 0.4));
  const dx = (from === 'left' ? -1 : 1) * (1 - p) * 700 + Math.sin(t * 1.7) * 10;
  return (
    <div style={{
      transform: `translateX(${dx}px) translateY(${Math.sin(t * 2.3) * 6}px) skewX(-8deg) rotate(${Math.sin(t * 1.3) * 0.8}deg)`, background: 'rgba(8,12,22,.88)', borderLeft: `14px solid ${color}`,
      padding: '18px 30px', borderRadius: 12, boxShadow: '0 20px 50px rgba(0,0,0,.6)', maxWidth: 900,
    }}>
      <div style={{transform: 'skewX(8deg)'}}>
        <div style={{fontFamily: ANTON, fontSize: 82, color, lineHeight: 1}}>{big}</div>
        <div style={{fontFamily: INTER, fontWeight: 800, fontSize: 34, color: '#fff', marginTop: 6, textTransform: 'uppercase', letterSpacing: 1}}>{small}</div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ Sello (campeón, eliminado, etc.)
export const Stamp: React.FC<{t: number; text: string; color?: string; rot?: number; size?: number}> = ({t, text, color = YELLOW, rot = -8, size = 92}) => {
  const p = prog(t, 0, 0.35);
  const s = mix(2.6, 1, E.out(p));
  return (
    <div style={{
      transform: `rotate(${rot}deg) scale(${s})`, opacity: clamp(p * 3), border: `10px solid ${color}`, color,
      fontFamily: ANTON, fontSize: size, padding: '6px 34px', borderRadius: 18, letterSpacing: 3,
      textShadow: `0 0 24px ${color}88`, boxShadow: `0 0 40px ${color}55, inset 0 0 30px ${color}33`, background: 'rgba(0,0,0,.35)', whiteSpace: 'nowrap',
    }}>{text}</div>
  );
};

// ------------------------------------------------------------------ Marca Curiosidades NFL
export const Brand: React.FC<{scale?: number}> = ({scale = 1}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 14 * scale, transform: `scale(${scale})`}}>
    <svg width={74} height={74} viewBox="0 0 100 100">
      <defs><linearGradient id="bg" x1="0" x2="1"><stop offset="0" stopColor="#FFD60A" /><stop offset="1" stopColor="#FF8A00" /></linearGradient></defs>
      <circle cx="50" cy="50" r="47" fill="#0b1020" stroke="url(#bg)" strokeWidth="6" />
      <ellipse cx="50" cy="50" rx="30" ry="18" transform="rotate(-35 50 50)" fill="#8B4513" stroke="#fff" strokeWidth="3" />
      <path d="M38 50 L62 50 M44 45 L44 55 M50 45 L50 55 M56 45 L56 55" stroke="#fff" strokeWidth="3" transform="rotate(-35 50 50)" />
      <text x="50" y="92" fontSize="13" textAnchor="middle" fill="#FFD60A" fontWeight="900">?</text>
    </svg>
    <div style={{lineHeight: 0.95}}>
      <div style={{fontFamily: ANTON, fontSize: 40, color: '#fff', letterSpacing: 2}}>CURIOSIDADES</div>
      <div style={{fontFamily: ANTON, fontSize: 40, color: YELLOW, letterSpacing: 10}}>NFL</div>
    </div>
  </div>
);

// ------------------------------------------------------------------ Subtítulos (≤ 4 palabras, clave en amarillo)
export type Sub = {start: number; end: number; words: {w: string; key: boolean; t: number}[]};
export const Subtitles: React.FC<{subs: Sub[]; time: number}> = ({subs, time}) => {
  const s = subs.find((x) => time >= x.start && time < x.end);
  if (!s) return null;
  const p = E.back(prog(time, s.start, 0.18));
  return (
    <div style={{
      position: 'absolute', left: 60, right: 60, top: 1240, display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
      gap: '0 22px', transform: `scale(${mix(0.75, 1, p)})`,
    }}>
      {s.words.map((w, i) => {
        const on = time >= w.t - 0.02;
        const pop = E.back(prog(time, w.t - 0.02, 0.16));
        return (
          <span key={i} style={{
            fontFamily: ANTON, fontSize: w.key ? 112 : 100, lineHeight: 1.12, textTransform: 'uppercase',
            color: w.key ? YELLOW : '#fff', opacity: on ? 1 : 0.35,
            transform: `translateY(${(1 - pop) * 20}px) scale(${on ? mix(1.25, 1, pop) : 1})`, display: 'inline-block',
            WebkitTextStroke: '6px #000', paintOrder: 'stroke fill',
            textShadow: '0 8px 0 rgba(0,0,0,.85), 0 0 30px rgba(0,0,0,.6)',
          }}>{w.w}</span>
        );
      })}
    </div>
  );
};

// ------------------------------------------------------------------ Reloj de juego
export const GameClock: React.FC<{seconds: number; color?: string}> = ({seconds, color = '#f87171'}) => {
  const s = Math.max(0, seconds);
  const mm = Math.floor(s / 60), ss = Math.floor(s % 60), cs = Math.floor((s * 10) % 10);
  return (
    <div style={{fontFamily: LED, fontWeight: 900, fontSize: 150, color, textShadow: `0 0 30px ${color}`, background: '#05070b', padding: '10px 40px', borderRadius: 24, border: '4px solid #2b3446'}}>
      {String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}<span style={{fontSize: 80}}>.{cs}</span>
    </div>
  );
};
