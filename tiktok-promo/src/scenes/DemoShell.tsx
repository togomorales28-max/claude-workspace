import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {lerp, easeIO} from '../util';

export const DemoShell: React.FC<{
  len: number;
  idx: string;
  kind: string;
  feature: string;
  enterFrom?: 'right' | 'up';
  children: React.ReactNode;
  last?: boolean;
}> = ({len, idx, kind, feature, enterFrom = 'right', children, last}) => {
  const f = useCurrentFrame();
  const inP = lerp(f, [0, 14], [0, 1], easeIO);
  const outP = last ? 0 : lerp(f, [len - 2, len + 10], [0, 1], easeIO);
  const x = enterFrom === 'right' ? (1 - inP) * 1080 - outP * 1080 : -outP * 1080;
  const y = enterFrom === 'up' ? (1 - inP) * 1400 : 0;
  const rot = (1 - inP) * -14 + outP * 14;
  const lbl = lerp(f, [6, 18], [0, 1]);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          top: 120,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'baseline',
          gap: 18,
          color: C.paper,
          opacity: lbl * (1 - outP),
          transform: `translateY(${(1 - lbl) * 20}px)`,
        }}
      >
        <span style={{fontFamily: F.mono, fontSize: 22, letterSpacing: '0.14em', color: C.coral}}>{idx}</span>
        <span style={{fontFamily: F.mono, fontSize: 22, letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.7}}>{kind}</span>
        <span style={{fontFamily: F.serif, fontStyle: 'italic', fontSize: 44}}>{feature}</span>
      </div>
      <AbsoluteFill style={{perspective: 2000}}>
        <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) rotateY(${rot}deg)`}}>{children}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Botón con efecto de presión */
export const pressScale = (f: number, at: number) => (f >= at && f < at + 6 ? 0.93 : 1);
