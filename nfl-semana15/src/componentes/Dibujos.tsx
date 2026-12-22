import type {ReactNode} from 'react';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';

/** Ilustraciones propias en SVG, mismo trazo para todas. */
const G: React.FC<{w: number; h: number; vb: string; children: ReactNode}> = ({w, h, vb, children}) => (
  <svg width={w} height={h} viewBox={vb} style={{display: 'block', overflow: 'visible'}}><g stroke={TINTA} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">{children}</g></svg>
);

export const Pluma: React.FC<{color: string; w?: number}> = ({color, w = 200}) => (
  <G w={w} h={w * 2.2} vb="0 0 200 440">
    <path d="M100 20C170 70 182 170 164 250l-26 8 18 14c-8 34-24 62-52 84-34-18-56-52-62-92l24-14-28-8C22 160 48 70 100 20Z" fill={color} />
    <path d="M100 70C108 180 106 300 100 424" fill="none" strokeWidth={10} stroke={CAL} />
    <path d="M102 150l40-34M104 200l46-34M104 250l42-30M100 170L62 138M102 220L56 186M103 270L62 236" fill="none" strokeWidth={5} stroke={CAL} />
  </G>
);

export const Barco: React.FC<{color: string; vela: string}> = ({color, vela}) => (
  <G w={560} h={560} vb="0 0 560 560">
    <path d="M280 40v340M170 90v290M400 100v280" fill="none" strokeWidth={14} stroke="#4b2f1a" />
    <path d="M280 70c80 20 100 110 78 170-50-14-110-14-156 0-18-60 6-150 78-170Z" fill={vela} />
    <path d="M170 130c44 16 54 80 42 122-30-8-66-8-96 0-8-46 12-104 54-122ZM400 140c44 16 54 76 42 116-30-8-60-8-90 0-8-44 10-100 48-116Z" fill={CAL} />
    <path d="M280 40l64 16-64 22Z" fill={AMARILLO} />
    <path d="M40 350h480c-10 84-60 142-120 150H170C100 490 54 430 40 350Z" fill={color} />
    <path d="M58 398h448" stroke={AMARILLO} strokeWidth={12} />
    {[150, 235, 320, 405].map((x) => <circle key={x} cx={x} cy={440} r={17} fill={TINTA} />)}
  </G>
);

export const Cereal: React.FC<{color: string}> = ({color}) => (
  <G w={440} h={580} vb="0 0 440 580">
    <path d="M360 40l60 40v470l-60 20Z" fill="#075b86" />
    <path d="M20 40h340v530H20Z" fill={color} />
    <path d="M20 40h340l-24-30H52Z" fill={CAL} />
    <text x={190} y={136} textAnchor="middle" fontFamily={ANTON} fontSize={74} fill={AMARILLO} stroke={TINTA} strokeWidth={12} paintOrder="stroke">PANTERITAS</text>
    <text x={190} y={184} textAnchor="middle" fontFamily={BARLOW} fontWeight={800} fontSize={34} fill="#fff" stroke="none">CON 45 VITAMINAS</text>
    <path d="M70 360h240c0 80-50 130-120 130S70 440 70 360Z" fill={CAL} />
    <ellipse cx={190} cy={360} rx={120} ry={34} fill="#fff" />
    {[[130, 350], [175, 338], [225, 344], [260, 358], [160, 368], [210, 370]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx={23} ry={14} fill="#a5561f" strokeWidth={5} /><path d={`M${x - 9} ${y}h18`} strokeWidth={4} stroke={CAL} /></g>)}
    <path d="M250 330l80-90" strokeWidth={16} stroke="#aeb6bd" />
    <text x={190} y={545} textAnchor="middle" fontFamily={BARLOW} fontWeight={800} fontSize={34} fill="#fff" stroke="none">SIN PIEDAD AÑADIDA</text>
  </G>
);

export const Lupa: React.FC<{children?: ReactNode}> = ({children}) => (
  <G w={520} h={640} vb="0 0 520 640">
    <path d="M365 430l105 160" strokeWidth={62} stroke={TINTA} /><path d="M365 430l105 160" strokeWidth={42} stroke={AMARILLO} />
    <circle cx={240} cy={240} r={205} fill="rgba(255,255,255,.93)" strokeWidth={34} />
    <circle cx={240} cy={240} r={205} fill="none" stroke={CAL} strokeWidth={14} />
    {children}
    <path d="M110 170a150 150 0 0 1 80-78" fill="none" stroke="#fff" strokeWidth={18} opacity={0.9} />
  </G>
);

export const Gorra: React.FC<{color: string; borde: string; l1: string; l2: string}> = ({color, borde, l1, l2}) => (
  <G w={560} h={330} vb="0 0 560 330">
    <path d="M90 232C80 90 170 24 280 24s200 66 190 208Z" fill={color} />
    <path d="M280 24c-50 60-66 130-66 208M280 24c50 60 66 130 66 208" fill="none" strokeWidth={5} opacity={0.5} />
    <circle cx={280} cy={24} r={15} fill={borde} />
    <path d="M60 236c120-40 320-40 440 0 20 30 10 56-10 66-120-44-300-44-420 0-20-10-30-36-10-66Z" fill={borde} />
    <text x={280} y={146} textAnchor="middle" fontFamily={ANTON} fontSize={72} fill="#fff" stroke={TINTA} strokeWidth={12} paintOrder="stroke">{l1}</text>
    <text x={280} y={198} textAnchor="middle" fontFamily={ANTON} fontSize={42} fill={AMARILLO} stroke={TINTA} strokeWidth={9} paintOrder="stroke">{l2}</text>
  </G>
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

export const Escoba: React.FC<{color: string}> = ({color}) => (
  <G w={260} h={760} vb="0 0 260 760">
    <path d="M130 20v500" strokeWidth={40} /><path d="M130 20v500" strokeWidth={24} stroke="#c98a45" />
    <path d="M78 500h104l22 60H56Z" fill={color} />
    <path d="M56 560h148c16 70 30 120 42 170H14c12-50 26-100 42-170Z" fill={AMARILLO} />
    <path d="M86 580l-20 140M118 580l-8 146M146 580l8 146M176 580l20 140" fill="none" strokeWidth={6} />
  </G>
);

export const Carta: React.FC<{l1: string; l2: string; l3: string; k1: number; k2: number}> = ({l1, l2, l3, k1, k2}) => (
  <div style={{width: 700, height: 440, background: CAL, border: `9px solid ${TINTA}`, boxShadow: `14px 16px 0 ${TINTA}`, position: 'relative', fontFamily: BARLOW, color: TINTA}}>
    <div style={{position: 'absolute', right: 30, top: 28, width: 104, height: 124, background: '#0076b6', border: `7px dashed ${CAL}`, outline: `6px solid ${TINTA}`, color: '#fff', fontFamily: ANTON, fontSize: 50, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>DET</div>
    <div style={{position: 'absolute', left: 44, top: 60, fontFamily: ANTON, fontSize: 84, clipPath: `inset(-20% ${100 - k1 * 100}% -20% 0)`, whiteSpace: 'nowrap'}}>{l1}</div>
    <div style={{position: 'absolute', left: 44, top: 226, fontWeight: 700, fontSize: 52, lineHeight: 1.15, clipPath: `inset(0 ${100 - k2 * 100}% 0 0)`, whiteSpace: 'nowrap'}}>{l2}<br /><b style={{fontWeight: 800, color: '#0076b6', fontSize: 62}}>{l3}</b></div>
  </div>
);
