import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {MetaLabel} from '../components/Atmosphere';
import {lerp, sp, rnd, easeIn} from '../util';

// Escena local: 0–150 (abs 120–270)
const float = (f: number, seed: number, amp = 6) => ({
  x: Math.sin(f / 22 + seed) * amp,
  y: Math.cos(f / 27 + seed * 2) * amp,
  r: Math.sin(f / 35 + seed) * 0.8,
});

const Card: React.FC<{
  f: number;
  delay: number;
  seed: number;
  x: number;
  y: number;
  w: number;
  rot: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({f, delay, seed, x, y, w, rot, children, style}) => {
  const k = sp(f, delay, {damping: 14, stiffness: 120, mass: 0.9});
  const fl = float(f, seed);
  // salida: todo se comprime hacia el centro
  const ex = lerp(f, [128, 150], [0, 1], easeIn);
  const cx = 540 - (x + w / 2);
  const cy = 760 - y;
  // entrada: desde el centro (de donde explotan las notificaciones)
  const tx = (1 - k) * (540 - (x + w / 2)) + ex * cx * 0.9 + fl.x;
  const ty = (1 - k) * (700 - y) + ex * cy * 0.9 + fl.y;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        transform: `translate(${tx}px, ${ty}px) rotate(${rot * k + fl.r + ex * rot * 2}deg) scale(${(0.4 + 0.6 * k) * (1 - ex * 0.75)})`,
        opacity: Math.min(1, k * 2) * (1 - ex * 0.6),
        filter: ex > 0.05 ? `blur(${ex * 10}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const Strike: React.FC<{f: number; at: number; color?: string}> = ({f, at, color = '#C0392B'}) => {
  const p = lerp(f, [at, at + 8], [0, 1]);
  return (
    <div
      style={{
        position: 'absolute',
        left: -4,
        top: '52%',
        height: 3.5,
        width: `${p * 104}%`,
        background: color,
        borderRadius: 2,
        transform: 'rotate(-1.5deg)',
      }}
    />
  );
};

export const S2Problem: React.FC = () => {
  const f = useCurrentFrame();
  const flashIn = lerp(f, [0, 10], [1, 0]);
  // cronómetro de tiempo perdido
  const mins = Math.floor(lerp(f, [10, 128], [0, 192], (t) => t));
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const stress = lerp(f, [0, 130], [0, 1], (t) => t);
  const jitter = (s: number) => (f > 60 ? (rnd(Math.floor(f / 2) + s) - 0.5) * stress * 3 : 0);
  const notebook = [
    {t: '2 hamb. dobles — Carlos', s: 34, c: '✓'},
    {t: '3 tacos pastor — Valeria', s: 0, c: ''},
    {t: '1 pastel choco — ¿pagó?', s: 0, c: '?'},
    {t: 'envío Roma — ¿dirección?', s: 74, c: ''},
    {t: 'cotización 40 pers. — Fer', s: 0, c: ''},
    {t: 'Mariana — mandar menú', s: 96, c: ''},
  ];
  const exitAll = lerp(f, [128, 150], [0, 1], easeIn);

  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(70% 50% at 50% 50%, rgba(255,59,59,${0.04 + stress * 0.1}) 0%, rgba(0,0,0,0) 70%)`,
        }}
      />
      {/* cuadrícula tenue de escritorio */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          opacity: 1 - exitAll,
        }}
      />

      {/* cronómetro */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 150,
          display: 'flex',
          justifyContent: 'center',
          opacity: lerp(f, [6, 16], [0, 1]) * (1 - exitAll),
          transform: `translateY(${lerp(f, [6, 20], [20, 0])}px)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '16px 28px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.14)',
            background: 'rgba(255,255,255,0.04)',
            fontFamily: F.mono,
            color: C.paper,
          }}
        >
          <span style={{fontSize: 20, letterSpacing: '0.12em', opacity: 0.6}}>HOY, EN MENSAJES</span>
          <span style={{fontSize: 40, fontWeight: 500, color: C.coral, fontVariantNumeric: 'tabular-nums'}}>
            {hh}h {String(mm).padStart(2, '0')}m
          </span>
        </div>
      </div>

      {/* libreta de pedidos */}
      <Card f={f} delay={4} seed={1} x={60} y={330} w={500} rot={-5}>
        <div
          style={{
            background: '#F4EFE2',
            borderRadius: 10,
            padding: '30px 30px 34px 64px',
            boxShadow: '0 40px 80px -20px rgba(0,0,0,0.8)',
            backgroundImage:
              'linear-gradient(90deg, transparent 46px, rgba(214,80,80,0.5) 46px, rgba(214,80,80,0.5) 48px, transparent 48px), repeating-linear-gradient(transparent 0 51px, rgba(70,110,160,0.25) 51px 52px)',
            backgroundPosition: '0 0, 0 22px',
            fontFamily: F.hand,
            color: '#23324a',
            transform: `translate(${jitter(1)}px, ${jitter(2)}px)`,
          }}
        >
          <div style={{fontSize: 44, fontWeight: 700, lineHeight: '52px'}}>Pedidos — mar 17</div>
          {notebook.map((n, i) => (
            <div key={i} style={{position: 'relative', fontSize: 33, lineHeight: '52px', opacity: lerp(f, [10 + i * 7, 16 + i * 7], [0, 1])}}>
              <span style={{position: 'relative'}}>
                {n.t}
                {n.s > 0 && <Strike f={f} at={n.s} />}
              </span>
              {n.c === '?' && (
                <svg
                  style={{position: 'absolute', left: 200, top: -2, overflow: 'visible'}}
                  width="140"
                  height="56"
                  viewBox="0 0 140 56"
                >
                  <ellipse
                    cx="70"
                    cy="28"
                    rx="72"
                    ry="26"
                    fill="none"
                    stroke="#C0392B"
                    strokeWidth="3.5"
                    strokeDasharray="460"
                    strokeDashoffset={460 * (1 - lerp(f, [52, 66], [0, 1]))}
                    transform="rotate(-4 70 28)"
                  />
                </svg>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* agenda con citas empalmadas */}
      <Card f={f} delay={10} seed={2} x={590} y={300} w={420} rot={5}>
        <div
          style={{
            background: '#FFE27A',
            padding: '26px 26px 30px',
            borderRadius: 4,
            boxShadow: '0 40px 70px -20px rgba(0,0,0,0.75)',
            fontFamily: F.sans,
            color: '#2b2410',
            transform: `translate(${jitter(3)}px, ${jitter(4)}px)`,
          }}
        >
          <div style={{fontFamily: F.hand, fontSize: 40, fontWeight: 700, marginBottom: 10}}>Citas — jueves</div>
          {[
            ['4:00', 'Diego · corte', false],
            ['5:00', 'Ana · corte', true],
            ['5:00', 'Sofía · tinte', true],
            ['6:30', '¿? (no confirmó)', false],
          ].map(([h, n, clash], i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 14,
                alignItems: 'center',
                fontSize: 25,
                padding: '9px 12px',
                marginBottom: 6,
                borderRadius: 8,
                background: clash && f > 44 ? `rgba(220,40,40,${0.18 + 0.08 * Math.sin(f / 3)})` : 'rgba(0,0,0,0.05)',
                opacity: lerp(f, [16 + i * 6, 22 + i * 6], [0, 1]),
              }}
            >
              <span style={{fontFamily: F.mono, fontSize: 21, opacity: 0.7}}>{h as string}</span>
              <span style={{fontFamily: F.hand, fontSize: 32, fontWeight: 700}}>{n as string}</span>
            </div>
          ))}
          <div
            style={{
              marginTop: 10,
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: '0.08em',
              color: '#B3261E',
              opacity: lerp(f, [46, 54], [0, 1]),
            }}
          >
            ⚠ DOS CITAS A LA MISMA HORA
          </div>
        </div>
      </Card>

      {/* conversación que termina en cliente perdido */}
      <Card f={f} delay={18} seed={3} x={560} y={790} w={440} rot={-2}>
        <div
          style={{
            background: '#1A1A1F',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 30,
            padding: 22,
            boxShadow: '0 40px 80px -20px rgba(0,0,0,0.85)',
            fontFamily: F.sans,
            transform: `translate(${jitter(5)}px, ${jitter(6)}px)`,
          }}
        >
          {[
            {t: '¿Sigue disponible?', at: 26, h: '10:02'},
            {t: '¿Hola?', at: 44, h: '11:15'},
            {t: '???', at: 60, h: '12:30'},
            {t: 'Ya no, gracias. Pedí en otro lado.', at: 80, h: '13:04'},
          ].map((b, i) => {
            const k = sp(f, b.at, {damping: 13, stiffness: 220, mass: 0.6});
            return (
              <div
                key={i}
                style={{
                  background: i === 3 ? '#3A1F1C' : '#2A2A31',
                  color: i === 3 ? '#FFB4A6' : '#EDEDF0',
                  fontSize: 25,
                  padding: '13px 18px',
                  borderRadius: '20px 20px 20px 6px',
                  marginBottom: 10,
                  width: 'fit-content',
                  maxWidth: 360,
                  opacity: k,
                  transform: `scale(${0.7 + 0.3 * k})`,
                  transformOrigin: '0 100%',
                }}
              >
                {b.t}
                <span style={{fontSize: 15, opacity: 0.45, marginLeft: 10}}>{b.h}</span>
              </div>
            );
          })}
          <div
            style={{
              marginTop: 6,
              display: 'inline-block',
              padding: '8px 16px',
              borderRadius: 999,
              background: C.warn,
              color: '#fff',
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: '0.1em',
              opacity: lerp(f, [92, 98], [0, 1]),
              transform: `scale(${0.8 + 0.2 * sp(f, 92, {damping: 9, stiffness: 300})})`,
            }}
          >
            CLIENTE PERDIDO
          </div>
        </div>
      </Card>

      {/* etiquetas pendientes */}
      {[
        {x: 100, y: 1010, t: 'Sin responder · 23', d: 30, s: 7, r: -6},
        {x: 210, y: 1110, t: 'Pago sin confirmar', d: 48, s: 8, r: 4},
        {x: 70, y: 1200, t: 'Pendiente', d: 66, s: 9, r: -3},
      ].map((p, i) => (
        <Card key={i} f={f} delay={p.d} seed={p.s} x={p.x} y={p.y} w={340} rot={p.r}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '14px 22px',
              borderRadius: 999,
              border: '1.5px solid rgba(255,91,54,0.6)',
              background: 'rgba(255,91,54,0.12)',
              color: C.coralSoft,
              fontFamily: F.sans,
              fontWeight: 600,
              fontSize: 26,
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{width: 10, height: 10, borderRadius: 5, background: C.coral}} />
            {p.t}
          </div>
        </Card>
      ))}

      <MetaLabel style={{left: 70, top: 240, fontFamily: F.mono, opacity: lerp(f, [10, 20], [0, 1]) * (1 - exitAll)}}>
        Todo a mano. Todos los días.
      </MetaLabel>

      {/* destello de entrada desde la escena 1 */}
      <AbsoluteFill style={{background: C.paper, opacity: flashIn * 0.12, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
