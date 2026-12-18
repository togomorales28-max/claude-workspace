import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Phone, StatusBar, Tap} from '../components/Devices';
import {lerp, sp} from '../util';
import {DemoShell, pressScale} from './DemoShell';

export const FOOD_LEN = 102;
// toques (frames locales) — también usados para el diseño sonoro
export const FOOD_TAPS = [26, 42, 60, 78];

const Burger = () => (
  <svg viewBox="0 0 100 100" width="100%" height="100%">
    <ellipse cx="50" cy="38" rx="36" ry="20" fill="#E3A15A" />
    <ellipse cx="50" cy="42" rx="36" ry="14" fill="#D18E46" />
    {[36, 46, 58, 66, 42, 54].map((x, i) => (
      <ellipse key={i} cx={x} cy={28 + (i % 2) * 5} rx="1.6" ry="1" fill="#FBE9C9" />
    ))}
    <path d="M14 52 L86 52 L80 58 L20 58Z" fill="#7BB661" />
    <path d="M16 55 L84 55 L72 66 L50 58 L28 66Z" fill="#F4C542" />
    <rect x="14" y="58" width="72" height="12" rx="6" fill="#5B2E1E" />
    <rect x="15" y="72" width="70" height="12" rx="6" fill="#E3A15A" />
  </svg>
);
const Fries = () => (
  <svg viewBox="0 0 100 100" width="100%" height="100%">
    {[30, 38, 46, 54, 62, 70, 42, 58].map((x, i) => (
      <rect key={i} x={x - 3} y={14 + (i % 3) * 5} width="7" height="46" rx="2" fill={i % 2 ? '#F7C948' : '#F1B82D'} transform={`rotate(${(i - 4) * 3} ${x} 60)`} />
    ))}
    <path d="M24 44 L76 44 L70 88 L30 88Z" fill="#D93A2B" />
    <path d="M24 44 L76 44 L74 52 L26 52Z" fill="#B82E21" />
  </svg>
);
const Drink = () => (
  <svg viewBox="0 0 100 100" width="100%" height="100%">
    <rect x="56" y="6" width="5" height="40" rx="2" fill="#2E2E2E" transform="rotate(12 58 26)" />
    <path d="M30 26 L70 26 L64 88 L36 88Z" fill="#E9F3D2" opacity="0.9" />
    <path d="M32 40 L68 40 L64 88 L36 88Z" fill="#CDE68A" />
    <circle cx="44" cy="58" r="5" fill="#fff" opacity="0.6" />
    <circle cx="58" cy="70" r="4" fill="#fff" opacity="0.5" />
    <circle cx="68" cy="30" r="10" fill="#9BCB3C" stroke="#E9F3D2" strokeWidth="3" />
  </svg>
);

const ITEMS = [
  {n: 'Doble Brasa', d: 'Doble carne, cheddar, cebolla tatemada', p: 149, I: Burger, bg: '#FBE7D3'},
  {n: 'Papas trufadas', d: 'Aceite de trufa y parmesano', p: 69, I: Fries, bg: '#FCE3DF'},
  {n: 'Limonada de la casa', d: 'Hierbabuena y jengibre', p: 45, I: Drink, bg: '#EEF6DC'},
];

export const DemoFood: React.FC = () => {
  const f = useCurrentFrame();
  const [t1, t2, t3, t4] = FOOD_TAPS;
  const qty = [f >= t1 ? 1 : 0, f >= t2 ? 1 : 0, 0];
  const count = qty.reduce((a, b) => a + b, 0);
  const total = qty.reduce((a, q, i) => a + q * ITEMS[i].p, 0);
  const bar = sp(f, t1 + 2, {damping: 16, stiffness: 200});
  const bump = f >= t2 ? sp(f, t2, {damping: 8, stiffness: 400, mass: 0.4}) : 1;
  const sheet = sp(f, t3 + 2, {damping: 20, stiffness: 170});
  const done = sp(f, t4 + 3, {damping: 14, stiffness: 160});
  const check = lerp(f, [t4 + 6, t4 + 18], [0, 1]);
  const phoneIn = sp(f, 0, {damping: 18, stiffness: 110});
  // posiciones de pantalla (dentro del teléfono)
  const PX = 305 + 13; // borde de pantalla en el lienzo
  const PY = 230 + 13;

  return (
    <DemoShell len={FOOD_LEN} idx="01" kind="Restaurante" feature="pedidos en línea">
      <Phone style={{left: 305, top: 230, transform: `scale(${0.94 + phoneIn * 0.06})`}} screenBg="#FBF6EE">
        <StatusBar />
        <div style={{position: 'absolute', inset: 0, padding: '60px 22px 0', fontFamily: F.sans, color: '#1d1712'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <div>
              <div style={{fontFamily: F.serif, fontSize: 40, lineHeight: 1}}>Brasa &amp; Co.</div>
              <div style={{fontSize: 14, color: '#8a7c6c', marginTop: 4}}>Entrega 25–35 min · Abierto</div>
            </div>
            <div style={{width: 46, height: 46, borderRadius: 23, background: '#1d1712', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700}}>
              {count > 0 ? (
                <span style={{display: 'inline-block', transform: `scale(${bump})`}}>{count}</span>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7L6 7zm3 0a3 3 0 016 0" stroke="#fff" strokeWidth="2" fill="none" /></svg>
              )}
            </div>
          </div>
          <div style={{display: 'flex', gap: 8, margin: '18px 0 16px'}}>
            {['Hamburguesas', 'Entradas', 'Bebidas', 'Postres'].map((c, i) => (
              <div
                key={c}
                style={{
                  padding: '9px 15px',
                  borderRadius: 999,
                  fontSize: 14,
                  fontWeight: 600,
                  background: i === 0 ? '#1d1712' : '#F0E8DC',
                  color: i === 0 ? '#fff' : '#5c5045',
                  whiteSpace: 'nowrap',
                }}
              >
                {c}
              </div>
            ))}
          </div>
          {ITEMS.map((it, i) => {
            const added = qty[i] > 0;
            const tAt = i === 0 ? t1 : t2;
            const pk = added ? sp(f, tAt, {damping: 10, stiffness: 300, mass: 0.5}) : 0;
            return (
              <div
                key={it.n}
                style={{
                  display: 'flex',
                  gap: 14,
                  alignItems: 'center',
                  background: '#fff',
                  borderRadius: 22,
                  padding: 12,
                  marginBottom: 12,
                  boxShadow: '0 1px 0 rgba(0,0,0,0.04), 0 10px 24px -14px rgba(60,40,20,0.25)',
                }}
              >
                <div style={{width: 104, height: 104, borderRadius: 18, background: it.bg, padding: 8, flexShrink: 0}}>
                  <it.I />
                </div>
                <div style={{flex: 1}}>
                  <div style={{fontSize: 19, fontWeight: 700}}>{it.n}</div>
                  <div style={{fontSize: 13.5, color: '#8a7c6c', marginTop: 3, lineHeight: 1.3}}>{it.d}</div>
                  <div style={{fontSize: 18, fontWeight: 700, marginTop: 8}}>${it.p}</div>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: added ? '#1d1712' : '#F0E8DC',
                    color: added ? '#fff' : '#1d1712',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: added ? 18 : 26,
                    fontWeight: 700,
                    transform: `scale(${pressScale(f, tAt) * (added ? 0.8 + 0.2 * pk : 1)})`,
                    alignSelf: 'flex-end',
                  }}
                >
                  {added ? '1' : '+'}
                </div>
              </div>
            );
          })}
        </div>
        {/* barra del carrito */}
        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 26,
            height: 70,
            borderRadius: 22,
            background: C.coral,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 22px',
            fontFamily: F.sans,
            fontWeight: 700,
            fontSize: 19,
            transform: `translateY(${(1 - bar) * 140}px) scale(${pressScale(f, t3)})`,
            boxShadow: '0 16px 30px -10px rgba(255,91,54,0.6)',
          }}
        >
          <span>
            Ver pedido · {count} {count === 1 ? 'artículo' : 'artículos'}
          </span>
          <span style={{fontVariantNumeric: 'tabular-nums'}}>${total}</span>
        </div>
        {/* hoja de pedido */}
        <AbsoluteFill style={{background: `rgba(0,0,0,${sheet * 0.35})`, pointerEvents: 'none'}} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 560,
            borderRadius: '30px 30px 0 0',
            background: '#fff',
            transform: `translateY(${(1 - sheet) * 600}px)`,
            padding: '16px 26px',
            fontFamily: F.sans,
            color: '#1d1712',
          }}
        >
          <div style={{width: 44, height: 5, borderRadius: 3, background: '#ddd', margin: '0 auto 18px'}} />
          <div style={{opacity: 1 - done, transform: `translateY(${-done * 20}px)`}}>
            <div style={{fontSize: 26, fontWeight: 700, marginBottom: 14}}>Tu pedido</div>
            {ITEMS.slice(0, 2).map((it) => (
              <div key={it.n} style={{display: 'flex', justifyContent: 'space-between', fontSize: 18, padding: '12px 0', borderBottom: '1px solid #f0ebe4'}}>
                <span>1× {it.n}</span>
                <span style={{fontWeight: 600}}>${it.p}</span>
              </div>
            ))}
            <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 700, padding: '16px 0'}}>
              <span>Total</span>
              <span>${total}</span>
            </div>
            <div
              style={{
                height: 66,
                borderRadius: 20,
                background: '#1d1712',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontSize: 19,
                fontWeight: 700,
                transform: `scale(${pressScale(f, t4)})`,
              }}
            >
              Confirmar pedido
            </div>
          </div>
          {/* éxito */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 70,
              textAlign: 'center',
              opacity: done,
              transform: `scale(${0.85 + 0.15 * done})`,
            }}
          >
            <svg width="120" height="120" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="#E4F7EC" />
              <circle cx="60" cy="60" r="54" fill="none" stroke="#1F8A4C" strokeWidth="5" strokeDasharray="340" strokeDashoffset={340 * (1 - check)} transform="rotate(-90 60 60)" />
              <path d="M38 62 l15 15 l30 -32" fill="none" stroke="#1F8A4C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="80" strokeDashoffset={80 * (1 - lerp(f, [t4 + 12, t4 + 22], [0, 1]))} />
            </svg>
            <div style={{fontSize: 28, fontWeight: 700, marginTop: 14}}>¡Pedido recibido!</div>
            <div style={{fontSize: 17, color: '#8a7c6c', marginTop: 6}}>#1045 · Listo en 20 min</div>
          </div>
        </div>
      </Phone>
      <Tap frame={f} at={t1} x={PX + 444 - 22 - 12 - 22} y={PY + 60 + 46 + 18 + 37 + 16 + 12 + 104 - 22 + 0} />
      <Tap frame={f} at={t2} x={PX + 444 - 22 - 12 - 22} y={PY + 60 + 46 + 18 + 37 + 16 + 12 + 104 - 22 + 140} />
      <Tap frame={f} at={t3} x={PX + 222} y={PY + 974 - 26 - 35} />
      <Tap frame={f} at={t4} x={PX + 222} y={PY + 974 - 560 + 16 + 23 + 26 + 50 + 14 + 2 * 50 + 56 + 33} />
    </DemoShell>
  );
};
