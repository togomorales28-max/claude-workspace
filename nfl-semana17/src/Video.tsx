import {useEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {ANTON, BC, FPS, PLANOS, azar, r} from './lib';
import {P} from './planos';
import {Entorno} from './three/Mundo';
import {cargarFotos} from './three/Foto';
import {cargarCasco} from './three/Casco';
import {Subtitulos} from './ui';

/** película vieja: virado sepia, rayones, motas y parpadeo */
const Pelicula: React.FC<{t: number}> = ({t}) => { const f = Math.floor(t * 18); return (<>
  <AbsoluteFill style={{background: '#c08a3e', mixBlendMode: 'color', opacity: 0.55}} /><AbsoluteFill style={{background: '#000', opacity: 0.05 + 0.1 * azar(f)}} />
  <svg width="1080" height="1920" style={{position: 'absolute'}}>{[0, 1, 2].map((i) => azar(f + i * 50) > 0.45 ? <line key={i} x1={azar(f + i * 9) * 1080} x2={azar(f + i * 9) * 1080 + 6} y1="0" y2="1920" stroke="#fff3d6" strokeWidth="2" opacity="0.35" /> : null)}{Array.from({length: 9}, (_, i) => <circle key={i} cx={azar(f * 3 + i) * 1080} cy={azar(f * 7 + i) * 1920} r={2 + azar(f + i) * 6} fill="#170d03" opacity="0.6" />)}</svg>
  {[0, 1].map((k) => <div key={k} style={{position: 'absolute', top: 0, bottom: 0, [k ? 'right' : 'left']: 0, width: 46, background: `repeating-linear-gradient(180deg, #0a0602 0 34px, #e9d3a0 34px 74px, #0a0602 74px 108px)`, backgroundPositionY: (t * 900) % 108, borderLeft: '9px solid #0a0602', borderRight: '9px solid #0a0602'}} />)}</>); };
/** grano fino de cine */
let GRANO = '';
const Grano: React.FC<{t: number}> = ({t}) => {
  if (!GRANO) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 255 * azar(i * 1.37); im.data.set([v, v, v, 34], i * 4); } g.putImageData(im, 0, 0); GRANO = c.toDataURL(); }
  const f = Math.floor(t * 24); return <AbsoluteFill style={{backgroundImage: `url(${GRANO})`, backgroundPosition: `${azar(f) * 256}px ${azar(f + 5) * 256}px`, mixBlendMode: 'overlay', opacity: 0.55}} />;
};

export const Video: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const [h] = useState(() => delayRender('tipografías y fotos')); const [ok, setOk] = useState(false);
  useEffect(() => { Promise.all([document.fonts.load(`100px ${ANTON}`, 'AÑ'), document.fonts.load(`800 100px "${BC}"`, 'AÑ'), cargarFotos(), cargarCasco()]).then(() => { setOk(true); continueRender(h); }); }, [h]);
  if (!ok) return <AbsoluteFill style={{background: '#000'}} />;
  const i = Math.max(0, PLANOS.findLastIndex((p) => t >= p.ini)); const pl = PLANOS[i], u = t - pl.ini, d = pl.fin - pl.ini, X = P[pl.id];
  // paneo continuo: el plano sale acelerando y el siguiente entra frenando en la misma dirección
  const corte = ['silencio', 'ojos', 'tension', 'campeon', 'no', 'importante'].includes(pl.id), corteSig = ['silencio', 'ojos', 'tension', 'campeon', 'no', 'importante'].includes(PLANOS[i + 1]?.id);
  const sale = corteSig ? 0 : pl.id === 'fin' ? 0 : r(t, pl.fin - 0.15, 0.15) ** 3, entra = i && !corte ? (1 - r(u, 0, 0.26)) ** 3 : 0, k = Math.max(sale, entra);
  const x = 175 * (entra - sale), borron = k > 0.04 ? 16 * k : 0;
  return (
    <AbsoluteFill style={{background: '#05070b', overflow: 'hidden'}}>
      {/* cámara: empuje al entrar a cada plano */}
      <AbsoluteFill style={{transform: k ? `translateX(${x}px) scale(${1 + 0.36 * k})` : undefined, filter: borron ? `blur(${borron}px)` : undefined}}>
        <AbsoluteFill style={{background: X.fondo ?? 'linear-gradient(180deg, #050a18 0%, #0b1c3a 45%, #02060a 100%)'}}>{X.detras?.(u, d, t)}</AbsoluteFill>
        {X.a3d ? <AbsoluteFill><ThreeCanvas key="c" width={1080} height={1920} dpr={1} gl={{antialias: true, alpha: true}}><Entorno i={X.env ?? 0.85} />{X.a3d(u, d, t)}</ThreeCanvas></AbsoluteFill> : null}
        {X.dom?.(u, d, t)}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.6) 100%), linear-gradient(180deg, transparent 62%, rgba(0,0,0,.45) 100%)'}} />
      {X.retro ? <Pelicula t={t} /> : null}
      <Grano t={t} />
      <div style={{position: 'absolute', top: 150, left: 0, width: 1080, textAlign: 'center', fontFamily: BC, fontWeight: 800, fontSize: 40, letterSpacing: 7, color: 'rgba(255,255,255,.8)'}}>CURIOSIDADES <span style={{color: '#FFD60A'}}>NFL</span></div>
      <Subtitulos t={t} />
    </AbsoluteFill>
  );
};
