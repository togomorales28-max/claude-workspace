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

/** Camiseta verde genérica: colores e iniciales, sin logotipos. */
export const Camiseta: React.FC<{w?: number}> = ({w = 640}) => (
  <G w={w} h={w} vb="0 0 600 600">
    <path d="M205 60 70 120 10 290l110 44 26-58v300h308V276l26 58 110-44-60-170-135-60c-30 44-160 44-190 0Z" fill="#203731" />
    <path d="M22 256l110 44M34 222l110 44M578 256l-110 44M566 222l-110 44" stroke="#ffb612" strokeWidth={18} fill="none" />
    <path d="M205 60c30 44 160 44 190 0" fill="none" stroke="#ffb612" strokeWidth={18} />
    <text x={300} y={290} textAnchor="middle" fontFamily={BARLOW} fontWeight={800} fontSize={56} fill="#ffb612" stroke="none">GREEN BAY</text>
    <text x={300} y={520} textAnchor="middle" fontFamily={ANTON} fontSize={210} fill="#fff" stroke="#ffb612" strokeWidth={10} paintOrder="stroke">25</text>
  </G>
);

export const Gota: React.FC<{w?: number}> = ({w = 90}) => (
  <G w={w} h={w * 1.4} vb="0 0 100 140"><path d="M50 10c24 40 40 58 40 82a40 40 0 0 1-80 0c0-24 16-42 40-82Z" fill="#6fd0ff" /><path d="M30 92a20 20 0 0 0 18 22" stroke="#fff" fill="none" /></G>
);

/** Aviso de chat: "Fulano salió del grupo". */
export const Aviso: React.FC<{quien: string; que: string; color: string}> = ({quien, que, color}) => (
  <div style={{width: 800, background: CAL, border: `7px solid ${TINTA}`, borderRadius: 26, display: 'flex', alignItems: 'center', gap: 22, padding: '12px 22px', boxSizing: 'border-box', fontFamily: BARLOW, color: TINTA}}>
    <div style={{width: 76, height: 76, borderRadius: 38, background: color, border: `6px solid ${TINTA}`, boxSizing: 'border-box', color: '#fff', fontFamily: ANTON, fontSize: 38, lineHeight: '58px', textAlign: 'center'}}>{quien[0]}</div>
    <div style={{fontSize: 46, lineHeight: 1.05, whiteSpace: 'nowrap'}}><b style={{fontWeight: 800}}>{quien}</b> <span style={{fontWeight: 600}}>{que}</span></div>
  </div>
);

export const Contrato: React.FC<{k: number[]; sello: number}> = ({k, sello}) => {
  const filas = [['EQUIPO', 'GREEN BAY'], ['VIGENCIA', '3 HORITAS'], ['RENOVACIÓN', 'JAMÁS'], ['DIGNIDAD', 'SE CONSERVA']];
  return (
    <div style={{position: 'relative', width: 800, height: 800, background: CAL, border: `9px solid ${TINTA}`, boxShadow: `16px 18px 0 ${TINTA}`, color: TINTA, fontFamily: BARLOW, padding: '28px 46px', boxSizing: 'border-box'}}>
      <div style={{fontFamily: ANTON, fontSize: 76, lineHeight: 1.15, textAlign: 'center'}}>CONTRATO DE<br />AFICIONADO TEMPORAL</div>
      <div style={{height: 8, background: TINTA, margin: '22px 0 12px'}} />
      {filas.map(([a, b], i) => (
        <div key={a} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', height: 92, borderBottom: '4px dashed rgba(13,18,16,.35)', clipPath: `inset(0 ${100 - (k[i] ?? 1) * 100}% 0 0)`}}>
          <span style={{fontWeight: 700, fontSize: 46}}>{a}</span><span style={{fontFamily: ANTON, fontSize: 60}}>{b}</span>
        </div>
      ))}
      <div style={{position: 'absolute', left: 46, bottom: 26, fontWeight: 700, fontSize: 34}}>Firma: un aficionado de Detroit</div>
      {sello > 0 ? <div style={{position: 'absolute', right: -40, bottom: 70, transform: `rotate(-14deg) scale(${2.4 - 1.4 * sello})`, opacity: Math.min(1, sello * 2), border: '12px solid #c8102e', color: '#c8102e', background: 'rgba(246,243,234,.92)', fontFamily: ANTON, fontSize: 84, lineHeight: 1.1, padding: '6px 30px 16px'}}>CASI INTACTA</div> : null}
    </div>
  );
};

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
