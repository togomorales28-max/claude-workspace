import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Tap} from '../components/Devices';
import {lerp, sp, easeIO} from '../util';

// local 0–234 (abs 816–1050)
export const CLOSE_TAP = 150;

const Mask: React.FC<{k: number; children: React.ReactNode; h: number}> = ({k, children, h}) => (
  <div style={{overflow: 'hidden', height: h, paddingBottom: 6}}>
    <div style={{transform: `translateY(${(1 - k) * 110}%)`}}>{children}</div>
  </div>
);

export const S5Close: React.FC = () => {
  const f = useCurrentFrame();
  const reveal = lerp(f, [0, 20], [0, 1], easeIO);
  const k = (d: number) => sp(f, d, {damping: 20, stiffness: 120});
  const draw = lerp(f, [12, 40], [0, 1], easeIO);
  const cta = sp(f, 70, {damping: 12, stiffness: 160});
  const shine = ((f - 100) % 60) / 60;
  const pulse = f > CLOSE_TAP ? sp(f, CLOSE_TAP, {damping: 8, stiffness: 300, mass: 0.5}) : 1;
  const line = lerp(f, [92, 120], [0, 1], easeIO);
  const glow = 0.18 + 0.05 * Math.sin(f / 14);

  return (
    <AbsoluteFill style={{clipPath: `circle(${reveal * 120}% at 50% 50%)`, background: C.ink}}>
      <AbsoluteFill style={{background: `radial-gradient(60% 40% at 50% 62%, rgba(255,91,54,${glow}) 0%, rgba(0,0,0,0) 70%)`}} />
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '90px 90px',
          maskImage: 'radial-gradient(60% 50% at 50% 50%, #000 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(60% 50% at 50% 50%, #000 0%, transparent 100%)',
        }}
      />
      {/* monograma */}
      <div style={{position: 'absolute', left: 540 - 70, top: 250, width: 140, height: 140}}>
        <svg width="140" height="140" viewBox="0 0 140 140" style={{position: 'absolute', inset: 0}}>
          <rect
            x="3"
            y="3"
            width="134"
            height="134"
            rx="38"
            fill="none"
            stroke={C.coral}
            strokeWidth="3"
            strokeDasharray="520"
            strokeDashoffset={520 * (1 - draw)}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            fontFamily: F.serif,
            fontSize: 70,
            color: C.paper,
            letterSpacing: '-0.04em',
            opacity: lerp(f, [26, 40], [0, 1]),
            transform: `scale(${0.85 + 0.15 * k(26)})`,
          }}
        >
          <span>
            J<i style={{color: C.coral}}>M</i>
          </span>
        </div>
      </div>

      <div style={{position: 'absolute', left: 60, right: 60, top: 450, textAlign: 'center', fontFamily: F.serif, color: C.paper, fontSize: 112, lineHeight: 1.0, letterSpacing: '-0.025em'}}>
        <Mask k={k(34)} h={116}>Páginas web</Mask>
        <Mask k={k(42)} h={116}>y microapps</Mask>
        <Mask k={k(50)} h={120}>
          <i style={{color: C.coral}}>a medida.</i>
        </Mask>
      </div>

      {/* CTA */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 870,
          display: 'flex',
          justifyContent: 'center',
          opacity: Math.min(1, cta * 1.5),
          transform: `translateY(${(1 - cta) * 40}px) scale(${(0.9 + 0.1 * cta) * (f >= CLOSE_TAP && f < CLOSE_TAP + 6 ? 0.95 : 1)})`,
        }}
      >
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '30px 44px',
            borderRadius: 999,
            background: C.coral,
            color: C.ink,
            fontFamily: F.sans,
            fontWeight: 700,
            fontSize: 40,
            letterSpacing: '-0.015em',
            boxShadow: `0 30px 60px -20px rgba(255,91,54,0.7), 0 0 0 ${f > CLOSE_TAP ? (1 - Math.min(1, (f - CLOSE_TAP) / 20)) * 30 : 0}px rgba(255,91,54,0.25)`,
          }}
        >
          Solicita tu demostración gratuita
          <svg width="34" height="34" viewBox="0 0 24 24" style={{transform: `translateX(${Math.sin(f / 8) * 3}px)`}}>
            <path d="M5 12h13M13 6l6 6-6 6" stroke={C.ink} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {f > 100 && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: 120,
                left: `${-20 + shine * 140}%`,
                background: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)',
                transform: 'skewX(-20deg)',
              }}
            />
          )}
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1010,
          textAlign: 'center',
          fontFamily: F.sans,
          fontSize: 26,
          color: C.muted,
          opacity: lerp(f, [96, 110], [0, 1]),
        }}
      >
        Escríbeme por mensaje directo
      </div>

      {/* firma */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
        <div style={{width: 520 * line, height: 1, background: 'rgba(243,240,234,0.3)'}} />
        <div
          style={{
            fontFamily: F.sans,
            fontSize: 36,
            fontWeight: 600,
            color: C.paper,
            letterSpacing: '-0.01em',
            opacity: lerp(f, [104, 118], [0, 1]),
            transform: `translateY(${lerp(f, [104, 120], [16, 0])}px)`,
          }}
        >
          Jese Morales <span style={{color: C.coral, fontWeight: 400, margin: '0 10px'}}>|</span>
          <span style={{fontWeight: 400, opacity: 0.75}}>Desarrollo digital</span>
        </div>
      </div>
      <Tap frame={f} at={CLOSE_TAP} x={760} y={930} dark />
    </AbsoluteFill>
  );
};
