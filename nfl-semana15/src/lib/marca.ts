import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

loadFont({family: 'Anton', url: staticFile('fonts/anton.woff2')});
for (const w of ['600', '700', '800']) loadFont({family: 'Barlow', url: staticFile(`fonts/bc${w}.woff2`), weight: w});

export const TINTA = '#0d1210';
export const CAL = '#f6f3ea';
export const AMARILLO = '#ffd21f';
export const ANTON = 'Anton';
export const BARLOW = 'Barlow';
export const FPS = 60;
