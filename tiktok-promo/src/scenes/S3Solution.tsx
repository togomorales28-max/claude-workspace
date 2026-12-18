import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Laptop, Phone, StatusBar} from '../components/Devices';
import {MetaLabel} from '../components/Atmosphere';
import {lerp, sp, easeIO, easeIn} from '../util';

// Escena local 0–210 (abs 270–480)
const Skel: React.FC<{f: number; at: number; w: number | string; h: number; r?: number; children?: React.ReactNode; style?: React.CSSProperties}> = ({
  f,
  at,
  w,
  h,
  r = 8,
  children,
  style,
}) => {
  const p = lerp(f, [at, at + 10], [0, 1]);
  const appear = lerp(f, [at - 16, at - 8], [0, 1]);
  const shimmer = ((f * 18) % 600) - 200;
  return (
    <div style={{position: 'relative', width: w, height: h, borderRadius: r, opacity: appear, ...style}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: r,
          background: `linear-gradient(90deg, #ECE8E1 0%, #F6F3EE ${50}%, #ECE8E1 100%)`,
          backgroundSize: '600px 100%',
          backgroundPosition: `${shimmer}px 0`,
          opacity: 1 - p,
        }}
      />
      <div style={{position: 'absolute', inset: 0, opacity: p, transform: `translateY(${(1 - p) * 8}px)`}}>{children}</div>
    </div>
  );
};

const Site: React.FC<{f: number}> = ({f}) => (
  <div style={{position: 'absolute', inset: 0, background: '#FAF7F1', fontFamily: F.sans, color: '#1c1a17'}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '22px 34px'}}>
      <Skel f={f} at={26} w={150} h={28}>
        <div style={{fontFamily: F.serif, fontSize: 28, lineHeight: '28px'}}>Casa Olivo</div>
      </Skel>
      <Skel f={f} at={30} w={330} h={22}>
        <div style={{display: 'flex', gap: 24, fontSize: 14, color: '#6b645a', justifyContent: 'flex-end', alignItems: 'center', height: 22}}>
          <span>Menú</span>
          <span>Reservas</span>
          <span>Contacto</span>
          <span style={{background: '#1c1a17', color: '#fff', padding: '5px 12px', borderRadius: 999}}>Pedir</span>
        </div>
      </Skel>
    </div>
    <div style={{display: 'flex', gap: 26, padding: '14px 34px'}}>
      <div style={{flex: 1}}>
        <Skel f={f} at={36} w={'100%'} h={150}>
          <div style={{fontFamily: F.serif, fontSize: 62, lineHeight: 0.98, letterSpacing: '-0.01em'}}>
            Cocina de
            <br />
            <i style={{color: '#B5562F'}}>temporada.</i>
          </div>
        </Skel>
        <Skel f={f} at={42} w={'86%'} h={44} style={{marginTop: 14}}>
          <div style={{fontSize: 15, color: '#6b645a', lineHeight: 1.45}}>Ingredientes locales, recetas de familia. Reserva o pide en línea.</div>
        </Skel>
        <Skel f={f} at={48} w={210} h={46} r={999} style={{marginTop: 18}}>
          <div
            style={{
              height: 46,
              borderRadius: 999,
              background: '#B5562F',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 600,
              fontSize: 16,
            }}
          >
            Reservar mesa →
          </div>
        </Skel>
      </div>
      <Skel f={f} at={40} w={330} h={300} r={18}>
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 18,
            background:
              'radial-gradient(circle at 55% 45%, #F3C98B 0 18%, #D98A4E 19% 30%, #7D3B22 31% 34%, rgba(0,0,0,0) 35%), radial-gradient(circle at 30% 75%, #8FA36B 0 9%, rgba(0,0,0,0) 10%), radial-gradient(circle at 78% 22%, #E7D9C2 0 10%, rgba(0,0,0,0) 11%), linear-gradient(160deg,#3B2A22,#1E1612)',
          }}
        />
      </Skel>
    </div>
    <div style={{display: 'flex', gap: 16, padding: '16px 34px'}}>
      {[0, 1, 2].map((i) => (
        <Skel key={i} f={f} at={54 + i * 4} w={'33%'} h={70} r={12}>
          <div style={{height: 70, borderRadius: 12, background: '#F0EADF', padding: '12px 16px', fontSize: 14}}>
            <div style={{fontWeight: 600}}>{['Desayunos', 'Comida', 'Para llevar'][i]}</div>
            <div style={{color: '#8a8378', marginTop: 4}}>{['8:00 – 12:00', '13:00 – 18:00', 'Pide en línea'][i]}</div>
          </div>
        </Skel>
      ))}
    </div>
  </div>
);

const Dash: React.FC<{f: number}> = ({f}) => {
  const n = Math.round(lerp(f, [70, 120], [0, 24]));
  const orders = [
    {id: '#1042', who: 'Carlos M.', t: '2 hamb. dobles', s: 'Listo', at: 80},
    {id: '#1043', who: 'Valeria', t: '3 tacos, 1 horchata', s: 'Preparando', at: 86},
    {id: '#1044', who: 'Mariana', t: 'Menú degustación', s: 'Nuevo', at: 92},
  ];
  return (
    <div style={{position: 'absolute', inset: 0, background: '#F6F4F0', fontFamily: F.sans, color: '#151515', padding: '58px 18px 0'}}>
      <StatusBar />
      <div style={{fontSize: 13, color: '#8a8a8a'}}>Martes 17</div>
      <div style={{fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em'}}>Hoy</div>
      <div style={{display: 'flex', gap: 8, marginTop: 12}}>
        {[
          ['Pedidos', String(n)],
          ['Citas', String(Math.round(lerp(f, [74, 120], [0, 9])))],
        ].map(([k, v], i) => (
          <Skel key={k} f={f} at={66 + i * 4} w={'50%'} h={78} r={16}>
            <div style={{height: 78, borderRadius: 16, background: i ? '#151515' : '#fff', color: i ? '#fff' : '#151515', padding: '10px 14px'}}>
              <div style={{fontSize: 12, opacity: 0.6}}>{k}</div>
              <div style={{fontSize: 32, fontWeight: 700, fontVariantNumeric: 'tabular-nums'}}>{v}</div>
            </div>
          </Skel>
        ))}
      </div>
      <div style={{fontSize: 13, fontWeight: 600, margin: '16px 0 8px'}}>Pedidos recientes</div>
      {orders.map((o) => {
        const k = sp(f, o.at, {damping: 16, stiffness: 180});
        return (
          <div
            key={o.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#fff',
              borderRadius: 14,
              padding: '10px 12px',
              marginBottom: 7,
              opacity: k,
              transform: `translateX(${(1 - k) * 40}px)`,
            }}
          >
            <div>
              <div style={{fontSize: 13, fontWeight: 600}}>
                {o.who} <span style={{color: '#aaa', fontWeight: 400}}>{o.id}</span>
              </div>
              <div style={{fontSize: 12, color: '#777'}}>{o.t}</div>
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: '4px 9px',
                borderRadius: 999,
                background: o.s === 'Listo' ? '#DDF6E8' : o.s === 'Nuevo' ? '#FFE4DC' : '#F1EEE6',
                color: o.s === 'Listo' ? '#1F8A4C' : o.s === 'Nuevo' ? '#D2421F' : '#6b645a',
              }}
            >
              {o.s}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const Chip: React.FC<{f: number; at: number; x: number; y: number; dot: string; text: string; sub: string; seed: number}> = ({
  f,
  at,
  x,
  y,
  dot,
  text,
  sub,
  seed,
}) => {
  const k = sp(f, at, {damping: 13, stiffness: 160});
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + Math.sin(f / 20 + seed) * 6,
        display: 'flex',
        gap: 14,
        alignItems: 'center',
        padding: '14px 22px 14px 16px',
        borderRadius: 20,
        background: 'rgba(28,28,33,0.82)',
        border: '1px solid rgba(255,255,255,0.12)',
        boxShadow: '0 30px 60px -20px rgba(0,0,0,0.8)',
        fontFamily: F.sans,
        color: C.paper,
        opacity: k,
        transform: `scale(${0.6 + 0.4 * k}) translateY(${(1 - k) * 30}px)`,
        backdropFilter: 'blur(12px)',
        zIndex: 30,
      }}
    >
      <div style={{width: 40, height: 40, borderRadius: 12, background: dot, display: 'grid', placeItems: 'center'}}>
        <svg width="20" height="20" viewBox="0 0 20 20">
          <path d="M4 10.5l4 4 8-9" stroke="#0B0B0D" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div>
        <div style={{fontSize: 23, fontWeight: 600}}>{text}</div>
        <div style={{fontSize: 17, opacity: 0.55}}>{sub}</div>
      </div>
    </div>
  );
};

export const S3Solution: React.FC = () => {
  const f = useCurrentFrame();
  // barrido de entrada
  const wipe = lerp(f, [0, 14], [0, 1], easeIO);
  const head = (d: number) => sp(f, d, {damping: 20, stiffness: 120});
  const lap = sp(f, 12, {damping: 20, stiffness: 90});
  const ph = sp(f, 40, {damping: 18, stiffness: 100});
  const drift = lerp(f, [0, 210], [0, 1], (t) => t);
  const exit = lerp(f, [194, 212], [0, 1], easeIn);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          clipPath: `inset(${(1 - wipe) * 100}% 0 0 0)`,
          background: 'radial-gradient(80% 50% at 50% 55%, #1d1c22 0%, #0B0B0D 70%)',
        }}
      >
        <AbsoluteFill
          style={{
            background: 'radial-gradient(40% 30% at 50% 58%, rgba(255,91,54,0.16), rgba(0,0,0,0) 70%)',
          }}
        />
        <AbsoluteFill style={{transform: `scale(${1 + exit * 0.5})`, opacity: 1 - exit, filter: exit > 0 ? `blur(${exit * 14}px)` : undefined}}>
          <MetaLabel style={{left: 0, right: 0, textAlign: 'center', top: 150, fontFamily: F.mono, opacity: head(14)}}>
            <span style={{color: C.coral}}>—</span>&nbsp; La solución &nbsp;<span style={{color: C.coral}}>—</span>
          </MetaLabel>
          <div
            style={{
              position: 'absolute',
              top: 196,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontFamily: F.serif,
              color: C.paper,
              fontSize: 98,
              lineHeight: 0.98,
              letterSpacing: '-0.02em',
            }}
          >
            <div style={{overflow: 'hidden', height: 100}}>
              <div style={{transform: `translateY(${(1 - head(18)) * 105}%)`}}>Web + microapps</div>
            </div>
            <div style={{overflow: 'hidden', height: 104}}>
              <div style={{transform: `translateY(${(1 - head(26)) * 105}%)`, fontStyle: 'italic', color: C.coral}}>a tu medida</div>
            </div>
          </div>

          <div style={{position: 'absolute', inset: 0, perspective: 2200}}>
            <Laptop
              w={820}
              style={{
                left: 110,
                top: 470,
                transform: `translateY(${(1 - lap) * 500 - drift * 20}px) rotateX(${(1 - lap) * 30 + 6}deg) rotateY(${-6 + drift * 6}deg)`,
                opacity: Math.min(1, lap * 1.5),
              }}
            >
              <Site f={f} />
            </Laptop>
            <Phone
              w={300}
              h={636}
              style={{
                left: 690,
                top: 620,
                transform: `translateY(${(1 - ph) * 700 - drift * 40}px) rotateY(${-10 + drift * 6}deg) rotateZ(${(1 - ph) * 8 + 3}deg)`,
                zIndex: 10,
              }}
              screenBg="#F6F4F0"
            >
              <Dash f={f} />
            </Phone>
            <Chip f={f} at={112} x={40} y={1040} dot={C.sage} text="Nuevo pedido · $218" sub="Pagado en línea" seed={1} />
            <Chip f={f} at={132} x={110} y={1150} dot={C.coral} text="Cita confirmada" sub="Jue 18 · 17:30" seed={2} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* línea del barrido */}
      {wipe > 0 && wipe < 1 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${(1 - wipe) * 100}%`,
            height: 6,
            background: C.coral,
            boxShadow: `0 0 40px 10px rgba(255,91,54,0.6)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
