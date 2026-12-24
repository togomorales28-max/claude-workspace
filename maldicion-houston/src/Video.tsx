import {useEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {ANTON, BC, FPS, G, PLANOS, out, r} from './lib';
import {P} from './planos';
import {Entorno} from './three/Mundo';
import {Subtitulos} from './ui';

export const Video: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const [h] = useState(() => delayRender('tipografías')); const [ok, setOk] = useState(false);
  useEffect(() => { Promise.all([document.fonts.load(`100px ${ANTON}`, 'AÑ'), document.fonts.load(`800 100px "${BC}"`, 'AÑ')]).then(() => { setOk(true); continueRender(h); }); }, [h]);
  if (!ok) return <AbsoluteFill style={{background: '#000'}} />;
  const i = Math.max(0, PLANOS.findLastIndex((p) => t >= p.ini)); const pl = PLANOS[i], u = t - pl.ini, d = pl.fin - pl.ini, X = P[pl.id];
  const entra = 1 - out(r(u, 0, 0.22)), lado = i % 2 ? 1 : -1;
  return (
    <AbsoluteFill style={{background: '#05070b', overflow: 'hidden'}}>
      {/* cámara: empuje al entrar a cada plano */}
      <AbsoluteFill style={{transform: i ? `scale(${1 + 0.16 * entra}) translateX(${lado * 70 * entra}px)` : undefined}}>
        <AbsoluteFill style={{background: X.fondo ?? 'linear-gradient(180deg, #050a18 0%, #0b1c3a 45%, #02060a 100%)'}}>{X.detras?.(u, d, t)}</AbsoluteFill>
        {X.a3d ? <AbsoluteFill><ThreeCanvas key="c" width={1080} height={1920} dpr={1} gl={{antialias: true, alpha: true}}><Entorno i={X.env ?? 0.85} />{X.a3d(u, d, t)}</ThreeCanvas></AbsoluteFill> : null}
        {X.dom?.(u, d, t)}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.6) 100%), linear-gradient(180deg, transparent 62%, rgba(0,0,0,.45) 100%)'}} />
      <div style={{position: 'absolute', top: 150, left: 0, width: 1080, textAlign: 'center', fontFamily: BC, fontWeight: 800, fontSize: 40, letterSpacing: 7, color: 'rgba(255,255,255,.8)'}}>CURIOSIDADES <span style={{color: '#FFD60A'}}>NFL</span></div>
      {i ? <AbsoluteFill style={{background: '#fff', opacity: 0.5 * (1 - r(u, 0, 0.12))}} /> : null}
      {t > G.cero_reloj - 0.12 ? <AbsoluteFill style={{background: '#fff', opacity: 0.55 * (1 - r(t, G.cero_reloj - 0.12, 0.2))}} /> : null}
      <Subtitulos t={t} />
    </AbsoluteFill>
  );
};
