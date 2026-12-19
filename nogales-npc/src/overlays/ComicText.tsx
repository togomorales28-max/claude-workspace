import React from 'react';
import {interpolate} from 'remotion';
import {easeOutBack} from '../lib/anim';

/** Onomatopeya de comic que aparece con rebote (¡BONK!, ¡PIIII!) */
export const ComicText: React.FC<{f: number; at: number; text: string; x: number; y: number; color?: string; dur?: number; size?: number; rot?: number}> = ({
  f,
  at,
  text,
  x,
  y,
  color = '#ffd400',
  dur = 16,
  size = 150,
  rot = -8,
}) => {
  const t = f - at;
  if (t < 0 || t > dur) return null;
  const s = interpolate(t, [0, 5], [0.2, 1], {extrapolateRight: 'clamp', easing: easeOutBack});
  const o = interpolate(t, [dur - 4, dur], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        transform: `translate(-50%,-50%) scale(${s}) rotate(${rot + Math.sin(t) * 2}deg)`,
        fontFamily: 'Luckiest Guy',
        fontSize: size,
        color,
        opacity: o,
        WebkitTextStroke: '14px #000',
        paintOrder: 'stroke fill',
        textShadow: '0 12px 0 rgba(0,0,0,0.45)',
        whiteSpace: 'nowrap',
        letterSpacing: 4,
      }}
    >
      {text}
    </div>
  );
};
