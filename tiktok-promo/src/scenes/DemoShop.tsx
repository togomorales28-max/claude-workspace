import React from 'react';
import {useCurrentFrame} from 'remotion';
import {F} from '../theme';
import {Phone, StatusBar, Tap} from '../components/Devices';
import {lerp, sp, easeIO} from '../util';
import {DemoShell, pressScale} from './DemoShell';

export const SHOP_LEN = 76 + 20;
export const SHOP_TAPS = [16, 46];
const CLAY = '#B8653F';

type P = {n: string; p: number; cat: 'taza' | 'plato' | 'jarron'; c1: string; c2: string};
const PRODUCTS: P[] = [
  {n: 'Jarrón Duna', p: 690, cat: 'jarron', c1: '#D9C3A5', c2: '#B49671'},
  {n: 'Taza Barro', p: 240, cat: 'taza', c1: '#B8653F', c2: '#8E4A2C'},
  {n: 'Plato Maíz', p: 310, cat: 'plato', c1: '#E8DFCF', c2: '#CDBFA6'},
  {n: 'Taza Niebla', p: 260, cat: 'taza', c1: '#9FAFA6', c2: '#78887F'},
  {n: 'Plato Obsidiana', p: 350, cat: 'plato', c1: '#3A3634', c2: '#1F1C1B'},
  {n: 'Taza Arena', p: 240, cat: 'taza', c1: '#E2C9A0', c2: '#C4A576'},
];

const Pot: React.FC<{p: P}> = ({p}) => (
  <svg viewBox="0 0 100 100" width="100%" height="100%">
    <ellipse cx="50" cy="86" rx="30" ry="5" fill="rgba(0,0,0,0.12)" />
    {p.cat === 'taza' && (
      <>
        <path d="M68 44 q16 2 14 16 q-2 12 -16 10" fill="none" stroke={p.c2} strokeWidth="6" />
        <path d="M26 34 L72 34 L68 80 Q66 86 58 86 L40 86 Q32 86 30 80 Z" fill={p.c1} />
        <ellipse cx="49" cy="34" rx="23" ry="6" fill={p.c2} />
      </>
    )}
    {p.cat === 'plato' && (
      <>
        <ellipse cx="50" cy="62" rx="40" ry="18" fill={p.c2} />
        <ellipse cx="50" cy="58" rx="40" ry="18" fill={p.c1} />
        <ellipse cx="50" cy="58" rx="24" ry="10" fill={p.c2} opacity="0.5" />
      </>
    )}
    {p.cat === 'jarron' && (
      <>
        <path d="M40 14 L60 14 L58 26 Q78 40 72 64 Q66 86 50 86 Q34 86 28 64 Q22 40 42 26 Z" fill={p.c1} />
        <path d="M30 52 Q50 58 70 52" stroke={p.c2} strokeWidth="3" fill="none" />
        <ellipse cx="50" cy="14" rx="10" ry="3" fill={p.c2} />
      </>
    )}
  </svg>
);

export const DemoShop: React.FC = () => {
  const f = useCurrentFrame();
  const [t1, t2] = SHOP_TAPS;
  const filt = lerp(f, [t1 + 2, t1 + 18], [0, 1], easeIO);
  const toast = sp(f, t2 + 2, {damping: 14, stiffness: 200});
  const toastOut = lerp(f, [t2 + 26, t2 + 34], [0, 1]);
  const badge = f >= t2 ? sp(f, t2 + 2, {damping: 8, stiffness: 400, mass: 0.4}) : 0;
  const PX = 318;
  const PY = 243;
  const cellW = (444 - 44 - 14) / 2;
  const cellH = 262;
  const pos = (slot: number) => ({x: (slot % 2) * (cellW + 14), y: Math.floor(slot / 2) * (cellH + 14)});
  let tazaIdx = 0;
  const chipX = [0, 76, 168, 262];

  return (
    <DemoShell len={SHOP_LEN} idx="04" kind="Tienda" feature="catálogo digital" last>
      <Phone style={{left: 305, top: 230}} screenBg="#F4EEE6">
        <StatusBar />
        <div style={{position: 'absolute', inset: 0, padding: '62px 22px 0', fontFamily: F.sans, color: '#2A211C'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
            <div>
              <div style={{fontFamily: F.serif, fontSize: 38, lineHeight: 1}}>Tierra</div>
              <div style={{fontSize: 14, opacity: 0.6, marginTop: 4}}>Cerámica hecha a mano · Oaxaca</div>
            </div>
            <div style={{position: 'relative', width: 46, height: 46, borderRadius: 23, background: '#2A211C', display: 'grid', placeItems: 'center'}}>
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7L6 7zm3 0a3 3 0 016 0" stroke="#fff" strokeWidth="2" fill="none" /></svg>
              {badge > 0 && (
                <div style={{position: 'absolute', right: -4, top: -4, width: 22, height: 22, borderRadius: 11, background: CLAY, color: '#fff', fontSize: 12, fontWeight: 700, display: 'grid', placeItems: 'center', transform: `scale(${badge})`}}>
                  1
                </div>
              )}
            </div>
          </div>
          <div style={{position: 'relative', display: 'flex', gap: 8, margin: '18px 0 16px', height: 40}}>
            <div
              style={{
                position: 'absolute',
                left: lerp(filt, [0, 1], [chipX[0], chipX[1]], (t) => t),
                width: lerp(filt, [0, 1], [68, 84], (t) => t),
                height: 40,
                borderRadius: 999,
                background: '#2A211C',
              }}
            />
            {['Todo', 'Tazas', 'Platos', 'Jarrones'].map((c, i) => {
              const active = (i === 0 && filt < 0.5) || (i === 1 && filt >= 0.5);
              return (
                <div
                  key={c}
                  style={{
                    position: 'relative',
                    padding: '0 16px',
                    height: 40,
                    lineHeight: '40px',
                    borderRadius: 999,
                    fontSize: 15,
                    fontWeight: 600,
                    color: active ? '#fff' : '#6b5d52',
                    border: active ? 'none' : '1px solid rgba(42,33,28,0.15)',
                    transform: `scale(${i === 1 ? pressScale(f, t1) : 1})`,
                  }}
                >
                  {c}
                </div>
              );
            })}
          </div>
          <div style={{position: 'relative'}}>
            {PRODUCTS.map((p, i) => {
              const from = pos(i);
              const isTaza = p.cat === 'taza';
              const to = isTaza ? pos(tazaIdx++) : from;
              const x = from.x + (to.x - from.x) * filt;
              const y = from.y + (to.y - from.y) * filt;
              const vis = isTaza ? 1 : 1 - filt;
              const sel = i === 1;
              return (
                <div
                  key={p.n}
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: cellW,
                    height: cellH,
                    borderRadius: 22,
                    background: '#fff',
                    padding: 10,
                    opacity: vis,
                    transform: `scale(${(0.85 + 0.15 * vis) * (sel ? pressScale(f, t2) : 1)})`,
                    boxShadow: '0 12px 26px -16px rgba(60,40,20,0.35)',
                  }}
                >
                  <div style={{height: 160, borderRadius: 16, background: '#F1EAE0', padding: 14}}>
                    <Pot p={p} />
                  </div>
                  <div style={{fontSize: 16, fontWeight: 600, marginTop: 10}}>{p.n}</div>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4}}>
                    <span style={{fontSize: 16, opacity: 0.7, fontFamily: F.mono}}>${p.p}</span>
                    <span
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        background: sel && f >= t2 ? CLAY : '#F1EAE0',
                        color: sel && f >= t2 ? '#fff' : '#2A211C',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 700,
                        fontSize: sel && f >= t2 ? 15 : 20,
                      }}
                    >
                      {sel && f >= t2 ? '✓' : '+'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {/* aviso */}
        <div
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 30,
            padding: '16px 20px',
            borderRadius: 20,
            background: '#2A211C',
            color: '#fff',
            fontFamily: F.sans,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            transform: `translateY(${(1 - toast) * 150 + toastOut * 150}px)`,
          }}
        >
          <span style={{fontSize: 17}}>
            <b>Taza Barro</b> agregada
          </span>
          <span style={{fontSize: 15, color: '#F1C9B4', fontWeight: 600}}>Pedir ahora →</span>
        </div>
      </Phone>
      <Tap frame={f} at={t1} x={PX + 22 + chipX[1] + 38} y={PY + 62 + 38 + 22 + 18 + 20} />
      <Tap frame={f} at={t2} x={PX + 22 + cellW - 10 - 16 + 4} y={PY + 62 + 38 + 22 + 18 + 40 + 16 + 10 + 160 + 10 + 22 + 4 + 16} />
    </DemoShell>
  );
};
