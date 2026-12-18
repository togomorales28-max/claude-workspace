import React from 'react';
import {C} from '../theme';

export const PHONE_W = 470;
export const PHONE_H = 1000;

export const Phone: React.FC<{
  children?: React.ReactNode;
  style?: React.CSSProperties;
  w?: number;
  h?: number;
  screenBg?: string;
  island?: boolean;
}> = ({children, style, w = PHONE_W, h = PHONE_H, screenBg = '#fff', island = true}) => {
  const bezel = Math.round(w * 0.028);
  const r = Math.round(w * 0.16);
  return (
    <div
      style={{
        position: 'absolute',
        width: w,
        height: h,
        borderRadius: r,
        background: 'linear-gradient(145deg,#3a3a40 0%,#121215 35%,#0a0a0c 65%,#2c2c31 100%)',
        padding: bezel,
        boxShadow:
          '0 0 0 1.5px rgba(255,255,255,0.10) inset, 0 60px 120px -30px rgba(0,0,0,0.85), 0 30px 60px -20px rgba(0,0,0,0.6)',
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: r - bezel,
          overflow: 'hidden',
          background: screenBg,
        }}
      >
        {children}
        {island && (
          <div
            style={{
              position: 'absolute',
              top: w * 0.028,
              left: '50%',
              transform: 'translateX(-50%)',
              width: w * 0.27,
              height: w * 0.075,
              borderRadius: 999,
              background: '#000',
              zIndex: 50,
            }}
          />
        )}
        {/* reflejo sutil del cristal */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(115deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 28%)',
            pointerEvents: 'none',
            zIndex: 60,
          }}
        />
      </div>
    </div>
  );
};

export const StatusBar: React.FC<{dark?: boolean; time?: string}> = ({dark = false, time = '9:41'}) => {
  const col = dark ? '#fff' : '#111';
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 46,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 34px 0 40px',
        fontSize: 15,
        fontWeight: 600,
        color: col,
        zIndex: 40,
      }}
    >
      <span>{time}</span>
      <span style={{display: 'flex', gap: 6, alignItems: 'center'}}>
        <svg width="18" height="11" viewBox="0 0 18 11">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.6} y={8 - i * 2.6} width="3.2" height={3 + i * 2.6} rx="0.8" fill={col} />
          ))}
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12">
          <rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke={col} opacity="0.5" />
          <rect x="2" y="2" width="16" height="8" rx="1.6" fill={col} />
          <rect x="22.5" y="4" width="1.6" height="4" rx="0.8" fill={col} opacity="0.5" />
        </svg>
      </span>
    </div>
  );
};

export const Laptop: React.FC<{children?: React.ReactNode; style?: React.CSSProperties; w?: number}> = ({
  children,
  style,
  w = 900,
}) => {
  const sh = w * 0.625;
  return (
    <div style={{position: 'absolute', width: w, ...style}}>
      <div
        style={{
          width: w,
          height: sh,
          borderRadius: 26,
          background: 'linear-gradient(160deg,#2b2b30,#0d0d10)',
          padding: 14,
          paddingBottom: 18,
          boxShadow: '0 0 0 1.5px rgba(255,255,255,0.09) inset, 0 50px 100px -30px rgba(0,0,0,0.9)',
        }}
      >
        <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 12, overflow: 'hidden', background: '#fff'}}>
          {children}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(120deg, rgba(255,255,255,0.08), rgba(255,255,255,0) 35%)',
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
      <div
        style={{
          width: w * 1.14,
          marginLeft: -w * 0.07,
          height: 22,
          borderRadius: '0 0 20px 20px',
          background: 'linear-gradient(180deg,#5a5a61 0%,#2a2a2f 40%,#141417 100%)',
          boxShadow: '0 30px 50px -10px rgba(0,0,0,0.8)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            transform: 'translateX(-50%)',
            width: w * 0.16,
            height: 8,
            borderRadius: '0 0 8px 8px',
            background: '#1a1a1e',
          }}
        />
      </div>
    </div>
  );
};

/** Indicador de toque: dedo virtual + onda */
export const Tap: React.FC<{frame: number; at: number; x: number; y: number; dark?: boolean}> = ({frame, at, x, y, dark}) => {
  const t = frame - at;
  if (t < -14 || t > 22) return null;
  const approach = Math.min(1, Math.max(0, (t + 14) / 14));
  const press = t >= 0 && t < 5 ? 0.82 : 1;
  const out = t > 8 ? Math.max(0, 1 - (t - 8) / 14) : 1;
  const ring = t >= 0 ? t / 16 : 0;
  const col = dark ? '255,255,255' : '20,20,24';
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, zIndex: 100, pointerEvents: 'none'}}>
      {t >= 0 && (
        <div
          style={{
            position: 'absolute',
            left: -60,
            top: -60,
            width: 120,
            height: 120,
            borderRadius: '50%',
            border: `3px solid rgba(${col},${0.5 * (1 - ring)})`,
            transform: `scale(${0.3 + ring * 0.9})`,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left: -28,
          top: -28,
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: `rgba(${col},0.22)`,
          border: `2px solid rgba(${col},0.55)`,
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          opacity: approach * out,
          transform: `translate(${(1 - approach) * 40}px, ${(1 - approach) * 60}px) scale(${press})`,
          backdropFilter: 'blur(2px)',
        }}
      />
    </div>
  );
};
