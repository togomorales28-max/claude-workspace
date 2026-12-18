import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import faces from './fonts.json';

// Fuentes alojadas localmente. Se cargan dentro del componente para que solo
// las pestañas que renderizan esperen por ellas.
export const useLocalFonts = () => {
  const [handle] = useState(() => delayRender('fuentes locales', {timeoutInMilliseconds: 60000}));
  useEffect(() => {
    if (!document.getElementById('promo-fonts')) {
      const el = document.createElement('style');
      el.id = 'promo-fonts';
      el.innerHTML = faces
        .map(
          (f) =>
            `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:block;src:url(${staticFile(
              'fonts/' + f.file,
            )}) format('woff2');unicode-range:${f.range};}`,
        )
        .join('\n');
      document.head.appendChild(el);
    }
    Promise.all(faces.map((f) => document.fonts.load(`${f.style} ${f.weight} 40px '${f.family}'`, 'AaÁáñ¿?')))
      .catch((e) => console.error(e))
      .finally(() => continueRender(handle));
  }, [handle]);
};

export const F = {
  serif: "'Instrument Serif', Georgia, serif",
  sans: "'Geist', 'Helvetica Neue', Arial, sans-serif",
  mono: "'Geist Mono', ui-monospace, monospace",
  hand: "'Caveat', cursive",
};

export const C = {
  ink: '#0B0B0D',
  ink2: '#141418',
  ink3: '#1E1E24',
  paper: '#F3F0EA',
  paper2: '#E7E2D8',
  muted: 'rgba(243,240,234,0.55)',
  coral: '#FF5B36',
  coralSoft: '#FF8A6B',
  sage: '#8FE3B8',
  warn: '#FF3B3B',
  gold: '#E9C46A',
};

export const FPS = 30;
// Cortes de escena (frames)
export const S = {
  hook: [0, 120],
  problem: [120, 270],
  solution: [270, 480],
  demo: [480, 816],
  close: [816, 1050],
};
// Subescenas de la demostración (frames absolutos)
export const D = {
  food: [480, 582],
  barber: [582, 660],
  salon: [660, 740],
  shop: [740, 816],
};
