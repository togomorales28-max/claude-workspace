import React from 'react';
import {interpolate} from 'remotion';
import {easeOutBack} from '../lib/anim';
import {noAcc} from '../lib/textures';

const pixel = "'Press Start 2P'";

/** Notificacion estilo videojuego que baja desde arriba */
export const GameToast: React.FC<{f: number; from: number; to: number; title: string; text: string; color?: string}> = ({f, from, to, title, text, color = '#ffd400'}) => {
  if (f < from || f > to) return null;
  const inn = interpolate(f, [from, from + 8], [-260, 0], {extrapolateRight: 'clamp', easing: easeOutBack});
  const out = interpolate(f, [to - 6, to], [0, -260], {extrapolateLeft: 'clamp'});
  const chars = Math.floor((f - from - 4) * 1.6);
  return (
    <div style={{position: 'absolute', top: 190 + inn + out, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: 'rgba(8,10,24,0.88)', border: `6px solid ${color}`, padding: '26px 34px', boxShadow: '0 10px 0 rgba(0,0,0,0.5)', minWidth: 720, textAlign: 'center'}}>
        <div style={{fontFamily: pixel, fontSize: 28, color, marginBottom: 18}}>{noAcc(title)}</div>
        <div style={{fontFamily: pixel, fontSize: 46, color: '#fff'}}>{noAcc(text).slice(0, Math.max(0, chars))}</div>
      </div>
    </div>
  );
};

/** Ventana de mision */
export const QuestPopup: React.FC<{f: number; from: number; to: number; title: string; lines: string[]}> = ({f, from, to, title, lines}) => {
  if (f < from || f > to) return null;
  const s = interpolate(f, [from, from + 7], [0.3, 1], {extrapolateRight: 'clamp', easing: easeOutBack});
  const o = interpolate(f, [to - 5, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 260, left: 70, right: 70, transform: `scale(${s})`, opacity: o}}>
      <div style={{background: 'rgba(30,18,6,0.9)', border: '6px solid #ffb02e', padding: 30, boxShadow: '0 12px 0 rgba(0,0,0,0.5)'}}>
        <div style={{fontFamily: pixel, fontSize: 30, color: '#ffb02e', marginBottom: 22}}>{noAcc(title)}</div>
        {lines.map((l, i) => {
          const vis = f - from - 8 - i * 6 >= 0;
          return (
            <div key={i} style={{fontFamily: pixel, fontSize: 30, color: '#fff', marginTop: 14, opacity: vis ? 1 : 0, lineHeight: 1.4}}>
              {noAcc(l)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Barra de carga / reinicio */
export const LoadingBar: React.FC<{f: number; from: number; to: number; label: string; progress: number}> = ({f, from, to, label, progress}) => {
  if (f < from || f > to) return null;
  return (
    <div style={{position: 'absolute', top: 820, left: 110, right: 110, textAlign: 'center'}}>
      <div style={{fontFamily: pixel, fontSize: 40, color: '#5af0ff', marginBottom: 30, textShadow: '4px 4px 0 #000'}}>{noAcc(label)}</div>
      <div style={{border: '6px solid #5af0ff', height: 54, padding: 6, background: 'rgba(0,0,0,0.7)'}}>
        <div style={{height: '100%', width: `${Math.round(progress * 100)}%`, background: 'repeating-linear-gradient(90deg,#5af0ff 0 26px,#2aa0c0 26px 32px)'}} />
      </div>
      <div style={{fontFamily: pixel, fontSize: 30, color: '#fff', marginTop: 24}}>{Math.round(progress * 100)}%</div>
    </div>
  );
};

/** Etiqueta 2D sobre un personaje (nombre / precio) */
export const FloatTag: React.FC<{f: number; from: number; to?: number; x: number; y: number; text: string; color?: string; bg?: string; size?: number}> = ({
  f,
  from,
  to = 99999,
  x,
  y,
  text,
  color = '#fff',
  bg = 'rgba(8,10,24,0.85)',
  size = 34,
}) => {
  if (f < from || f > to) return null;
  const s = interpolate(f, [from, from + 6], [0.2, 1], {extrapolateRight: 'clamp', easing: easeOutBack});
  const fl = interpolate(f, [from, from + 40], [0, -30], {extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        transform: `translate(-50%, calc(-50% + ${fl}px)) scale(${s})`,
        fontFamily: pixel,
        fontSize: size,
        color,
        background: bg,
        padding: '14px 18px',
        border: '5px solid #000',
        whiteSpace: 'nowrap',
      }}
    >
      {noAcc(text)}
    </div>
  );
};

/** Flash blanco de transicion */
export const Flash: React.FC<{f: number; at: number; dur?: number; color?: string}> = ({f, at, dur = 8, color = '#fff'}) => {
  const o = interpolate(f, [at, at + 1, at + dur], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (o <= 0) return null;
  return <div style={{position: 'absolute', inset: 0, background: color, opacity: o}} />;
};
