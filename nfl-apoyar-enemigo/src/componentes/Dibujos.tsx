import type {ReactNode} from 'react';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';

/** Ilustraciones propias en SVG, mismo trazo para todas. */
const G: React.FC<{w: number; h: number; vb: string; children: ReactNode}> = ({w, h, vb, children}) => (
  <svg width={w} height={h} viewBox={vb} style={{display: 'block', overflow: 'visible'}}><g stroke={TINTA} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">{children}</g></svg>
);

const Hoja: React.FC<{arriba: string; texto: string; tam: number}> = ({arriba, texto, tam}) => (
  <>
    <div style={{background: '#d3122f', color: '#fff', fontFamily: ANTON, fontSize: 66, textAlign: 'center', padding: '4px 0 12px', borderBottom: `9px solid ${TINTA}`}}>{arriba}</div>
    <div style={{fontFamily: ANTON, fontSize: tam, lineHeight: '320px', textAlign: 'center', color: TINTA, whiteSpace: 'nowrap'}}>{texto}</div>
  </>
);
/** hoja: 0 = plana, 1 = arrancada; debajo se ve `sigue`. */
export const Calendario: React.FC<{arriba: string; grande: string; sigueArriba?: string; sigue?: string; hoja?: number; tam?: number; w?: number}> = ({arriba, grande, sigueArriba, sigue, hoja = 0, tam = 210, w = 480}) => (
  <div style={{position: 'relative', width: w, height: 470, perspective: 1400}}>
    <div style={{position: 'absolute', inset: 0, background: CAL, border: `9px solid ${TINTA}`, transform: 'translate(12px,14px)'}} />
    <div style={{position: 'absolute', inset: 0, background: CAL, border: `9px solid ${TINTA}`}}><Hoja arriba={sigueArriba ?? arriba} texto={sigue ?? grande} tam={tam} /></div>
    {hoja < 0.97 ? <div style={{position: 'absolute', inset: 0, background: CAL, border: `9px solid ${TINTA}`, transformOrigin: '50% 0', transform: `rotateX(${hoja * 88}deg)`}}><Hoja arriba={arriba} texto={grande} tam={tam} /></div> : null}
    {[0.24, 0.76].map((x) => <div key={x} style={{position: 'absolute', left: `calc(${x * 100}% - 13px)`, top: -30, width: 26, height: 66, borderRadius: 13, background: '#aeb6bd', border: `7px solid ${TINTA}`, boxSizing: 'border-box'}} />)}
  </div>
);

export const Corazon: React.FC<{roto: number; w?: number}> = ({roto, w = 230}) => {
  const L = 'M100 60C80 10 10 14 12 80c2 56 56 86 88 116l-14-40 22-28-24-26 16-42Z';
  const R = 'M100 60c20-50 90-46 88 20-2 56-56 86-88 116l-14-40 22-28-24-26 16-42Z';
  return (
    <G w={w} h={w * 1.05} vb="0 0 200 210">
      <g transform={`translate(${-12 * roto} ${8 * roto}) rotate(${-9 * roto} 60 190)`}><path d={L} fill={roto > 0.1 ? '#7f8a90' : '#e0263c'} /></g>
      <g transform={`translate(${12 * roto} ${8 * roto}) rotate(${9 * roto} 140 190)`}><path d={R} fill={roto > 0.1 ? '#7f8a90' : '#e0263c'} /></g>
    </G>
  );
};

/** Caja de regalo con los colores del duelo; `abre` levanta la tapa. */
export const Regalo: React.FC<{a: string; b: string; abre: number}> = ({a, b, abre}) => (
  <G w={420} h={330} vb="0 0 420 330">
    <path d="M30 110h180v210H30Z" fill={a} /><path d="M210 110h180v210H210Z" fill={b} />
    <path d="M182 110h56v210h-56Z" fill={AMARILLO} />
    <g transform={`translate(${abre * 130} ${-abre * 190}) rotate(${abre * 34} 210 80)`} opacity={abre > 0.98 ? 0 : 1}>
      <path d="M12 62h396v58H12Z" fill={CAL} /><path d="M182 62h56v58h-56Z" fill={AMARILLO} />
      <path d="M210 62C150-10 90 6 110 40c10 18 60 24 100 22 40 2 90-4 100-22 20-34-40-50-100 22Z" fill={AMARILLO} />
    </g>
  </G>
);

export const Tele: React.FC<{a: string; b: string}> = ({a, b}) => (
  <G w={940} h={640} vb="0 0 940 640">
    <path d="M330 560h280l40 60H290Z" fill="#3b4348" />
    <rect x={20} y={20} width={900} height={540} rx={26} fill="#171d20" />
    <path d="M56 56h470L416 524H56Z" fill={a} strokeWidth={0} stroke="none" /><path d="M526 56h358v468H416Z" fill={b} stroke="none" />
    <path d="M526 56L416 524" stroke={CAL} strokeWidth={10} />
    <rect x={76} y={72} width={150} height={56} fill="#e01e2e" strokeWidth={5} /><text x={151} y={115} textAnchor="middle" fontFamily={ANTON} fontSize={42} fill="#fff" stroke="none">EN VIVO</text>
  </G>
);

/** Fregadero con torre de platos que crece y se tambalea. */
export const Fregadero: React.FC<{n: number; t: number}> = ({n, t}) => (
  <G w={860} h={720} vb="0 0 860 720">
    <path d="M620 470V300c0-90 130-90 130 0v26" fill="none" strokeWidth={54} /><path d="M620 470V300c0-90 130-90 130 0v26" fill="none" strokeWidth={36} stroke="#aeb6bd" />
    {[0, 1, 2].map((i) => { const y = 340 + ((t * 260 + i * 60) % 170); return <path key={i} d={`M750 ${y}v26`} stroke="#6fd0ff" strokeWidth={14} />; })}
    {Array.from({length: Math.max(0, Math.floor(n))}, (_, i) => {
      const x = 330 + Math.sin(t * 5 + i * 0.35) * (i * 2.6);
      const w = i % 4 === 3 ? 120 : 190;
      return <g key={i}><path d={`M${x - w} ${478 - i * 34}h${w * 2}c-20 26-60 34-${w - 40} 34h-${80}c-${w - 100} 0-${w - 80}-8-${w - 40}-34Z`} fill={['#f6f3ea', '#9cc9e8', '#f6f3ea', '#ffb27a'][i % 4]} strokeWidth={7} /></g>;
    })}
    <path d="M40 480h780v210H40Z" fill="#cfd6da" /><path d="M20 462h820v44H20Z" fill="#aeb6bd" />
    {[[110, 460, 42], [180, 446, 52], [260, 462, 40], [480, 456, 46], [560, 444, 54], [640, 462, 38]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y + Math.sin(t * 3 + i) * 5} r={r} fill="#fff" strokeWidth={6} />)}
    <text x={430} y={622} textAnchor="middle" fontFamily={ANTON} fontSize={78} fill={TINTA} stroke="none">HOY NO, MI AMOR</text>
  </G>
);

export const Boleto: React.FC = () => (
  <G w={560} h={250} vb="0 0 560 250">
    <path d="M10 10h540v70a45 45 0 0 0 0 90v70H10v-70a45 45 0 0 0 0-90Z" fill={AMARILLO} />
    <path d="M130 14v222" strokeDasharray="16 16" />
    <text x={78} y={148} textAnchor="middle" fontFamily={ANTON} fontSize={64} fill={TINTA} stroke="none" transform="rotate(-90 78 128)">1 LUGAR</text>
    <text x={322} y={104} textAnchor="middle" fontFamily={BARLOW} fontWeight={800} fontSize={48} fill={TINTA} stroke="none">BOLETO DE</text>
    <text x={322} y={200} textAnchor="middle" fontFamily={ANTON} fontSize={96} fill="#c8102e" stroke="none">COMODÍN</text>
  </G>
);

export const Sofa: React.FC = () => (
  <G w={960} h={420} vb="0 0 960 420">
    <path d="M120 40c0-30 720-30 720 0v220H120Z" fill="#a8482f" /><path d="M480 24v230" />
    <path d="M110 220h740v120H110Z" fill="#c25a3c" /><path d="M480 222v116" />
    <path d="M30 140c0-50 110-50 110 0v230H30ZM820 140c0-50 110-50 110 0v230H820Z" fill="#a8482f" />
    <path d="M70 370v40M890 370v40" strokeWidth={26} />
  </G>
);

export const Enojo: React.FC<{w?: number}> = ({w = 150}) => (
  <G w={w} h={w} vb="0 0 100 100"><path d="M36 8c4 22-6 30-28 28M64 8c-4 22 6 30 28 28M36 92c4-22-6-30-28-28M64 92c-4-22 6-30 28-28" stroke={TINTA} strokeWidth={20} fill="none" /><path d="M36 8c4 22-6 30-28 28M64 8c-4 22 6 30 28 28M36 92c4-22-6-30-28-28M64 92c-4-22 6-30 28-28" stroke="#ff2d2d" strokeWidth={11} fill="none" /></G>
);

const TIRA = ['#ffb612', '#203731', '#f6f3ea', '#0076b6', '#ffd21f'];
/** Confeti determinista desde `en`. */
export const Confeti: React.FC<{t: number; en: number; colores?: string[]; n?: number}> = ({t, en, colores = TIRA, n = 70}) => {
  const d = t - en;
  if (d < 0 || d > 3.4) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {Array.from({length: n}, (_, i) => {
        const a = ((i * 97) % 100) / 100, b = ((i * 61 + 13) % 100) / 100;
        const izq = i % 2 ? 1 : -1;
        const x = 540 + izq * 560 - izq * (260 + a * 620) * (1 - Math.exp(-d * 2.6));
        const y = 1250 - (900 + b * 700) * (1 - Math.exp(-d * 2.6)) + 420 * d * d;
        return <rect key={i} x={-13} y={-8} width={26} height={16} fill={colores[i % colores.length]} transform={`translate(${x} ${y}) rotate(${i * 40 + d * (300 + a * 500)}) scale(1 ${Math.cos(d * 9 + i)})`} />;
      })}
    </svg>
  );
};

export const Rayos: React.FC<{t: number; color: string; o?: number; cy?: number}> = ({t, color, o = 0.4, cy = 900}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o}}>
    <g transform={`translate(540 ${cy}) rotate(${t * 14})`}>{Array.from({length: 12}, (_, i) => <path key={i} d="M0 0L-190 -1700H190Z" fill={color} transform={`rotate(${i * 30})`} />)}</g>
  </svg>
);
