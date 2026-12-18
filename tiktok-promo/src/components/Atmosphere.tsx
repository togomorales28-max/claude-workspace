import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {rnd} from '../util';

/** Grano de película + viñeta. El grano se desplaza cada frame (12 fps de "obturador"). */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.11}) => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 2.5);
  const x = Math.floor(rnd(step) * 512);
  const y = Math.floor(rnd(step + 99) * 512);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 900}}>
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile('grain.png')})`,
          backgroundPosition: `${x}px ${y}px`,
          backgroundSize: '512px 512px',
          mixBlendMode: 'overlay',
          opacity,
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const MetaLabel: React.FC<{children: React.ReactNode; style?: React.CSSProperties; color?: string}> = ({
  children,
  style,
  color = 'rgba(243,240,234,0.6)',
}) => (
  <div
    style={{
      position: 'absolute',
      fontFamily: 'var(--mono)',
      fontSize: 22,
      letterSpacing: '0.14em',
      textTransform: 'uppercase',
      color,
      ...style,
    }}
  >
    {children}
  </div>
);
