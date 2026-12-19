import React from 'react';
import {clamp, rand} from './anim';
import {FPS, scene} from './timeline';

/** Frame absoluto donde empieza la escena actual */
export const SceneStart = React.createContext(0);

/**
 * Glitches progresivos: casi nada al inicio, cada vez mas frecuentes y
 * fuertes conforme avanza la historia. El final (loop) queda limpio para
 * empatar con el primer frame.
 */
export const baseGlitch = (abs: number) => {
  const t = abs / FPS;
  if (t < 14 || abs >= scene('loop').startFrame) return 0;
  const level = Math.pow(clamp((t - 14) / 56), 1.4);
  const slot = Math.floor(abs / 3);
  const p = 0.035 + level * 0.22;
  if (rand(slot * 1.37 + 5) < p) return 0.12 + level * 0.75 * rand(slot + 0.5);
  return level * 0.08;
};
