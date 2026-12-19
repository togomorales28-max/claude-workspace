import React from 'react';
import {interpolate} from 'remotion';
import {easeOutBack} from '../lib/anim';

/** Titulo del video en la parte superior durante el gancho */
export const TitleBanner: React.FC<{f: number}> = ({f}) => {
  const s = interpolate(f, [0, 6], [1.25, 1], {extrapolateRight: 'clamp', easing: easeOutBack});
  const o = interpolate(f, [62, 76], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wob = Math.sin(f * 0.3) * 1.2;
  return (
    <div style={{position: 'absolute', top: 210, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: o, transform: `scale(${s}) rotate(${wob * 0.4}deg)`}}>
      <div
        style={{
          fontFamily: 'Luckiest Guy',
          fontSize: 92,
          lineHeight: 1.05,
          color: '#fff',
          WebkitTextStroke: '16px #000',
          paintOrder: 'stroke fill',
          textAlign: 'center',
          textShadow: '0 10px 0 rgba(0,0,0,0.5)',
        }}
      >
        TODOS EN NOGALES
        <br />
        SON <span style={{color: '#ffd400'}}>NPC</span>
      </div>
      <div
        style={{
          marginTop: 18,
          fontFamily: "'Press Start 2P'",
          fontSize: 40,
          color: '#000',
          background: '#ffd400',
          padding: '14px 22px',
          border: '6px solid #000',
          transform: `rotate(-3deg)`,
        }}
      >
        (EXCEPTO YO)
      </div>
    </div>
  );
};
