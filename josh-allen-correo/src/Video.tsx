import {useEffect, useReducer, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {DUR, F, FPS, PLANOS, r, sua} from './lib';
import {P} from './planos';
import {Cine, esperar, listas} from './three/cine';
import {Marca, Subtitulos} from './ui';

export const Video: React.FC = () => {
  const t = useCurrentFrame() / FPS; const [, pinta] = useReducer((x: number) => x + 1, 0);
  const [h] = useState(() => delayRender('tipografía')); const [ok, setOk] = useState(false);
  useEffect(() => { Promise.all([500, 800, 900].map((w) => document.fonts.load(`${w} 100px "${F}"`, 'AÑ7'))).then(() => { setOk(true); continueRender(h); }); }, [h]);
  const pl = PLANOS[Math.max(0, PLANOS.findLastIndex((p) => t >= p.ini))], u = t - pl.ini, d = pl.fin - pl.ini, X = P[pl.id], tx = X.tex ?? [];
  const falta = tx.length > 0 && !listas(tx); useEffect(() => { if (falta) esperar(tx, pinta); }, [falta, pl.id]);
  if (falta) { delayUna(pl.id, tx); return <AbsoluteFill style={{background: '#000'}} />; }
  if (!ok) return <AbsoluteFill style={{background: '#000'}} />;
  // transiciones: foco (pérdida y recuperación de enfoque), negro, luz
  const o = X.o?.(u, d, t) ?? {}; let {desenfoque = 0, expo = 1, destello = 0} = o; let tapa = 0;
  const ap = (tipo: string | undefined, k: number) => { if (k <= 0) return; if (tipo === 'foco') { desenfoque = Math.max(desenfoque, k); expo *= 1 - 0.25 * k; } if (tipo === 'negro') { expo *= 1 - k; tapa = Math.max(tapa, k); } if (tipo === 'luz') { destello = Math.max(destello, k * k * 2.2); desenfoque = Math.max(desenfoque, k * 0.7); } };
  const di = X.dIn ?? 0.35, ds = X.dOut ?? 0.3; ap(X.entra, 1 - sua(r(u, 0, di))); ap(X.sale, sua(r(u, d - ds, ds)));
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <AbsoluteFill><ThreeCanvas key="c" width={1080} height={1920} dpr={1} gl={{antialias: false, alpha: false}} shadows="percentage"><Cine t={t} {...o} desenfoque={desenfoque} expo={expo} destello={destello} />{X.a3d(u, d, t)}</ThreeCanvas></AbsoluteFill>
      {X.sinSub ? null : <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(2,4,10,.32) 0%, transparent 22%, transparent 58%, rgba(2,4,10,.5) 82%, rgba(2,4,10,.62) 100%)'}} />}
      {X.velo ? <AbsoluteFill style={{background: 'radial-gradient(ellipse 760px 260px at 50% 1425px, rgba(4,9,24,.78) 0%, rgba(4,9,24,.62) 45%, rgba(4,9,24,.22) 78%, transparent 100%)', opacity: typeof X.velo === 'function' ? X.velo(u) : X.velo}} /> : null}
      <AbsoluteFill style={{opacity: 1 - tapa}}>{X.dom?.(u, d, t)}</AbsoluteFill>
      <Marca op={X.sinMarca ? 0 : 1} />
      {X.sinSub ? null : <Subtitulos t={t} y={X.subY} />}
      <AbsoluteFill style={{background: '#000', opacity: sua(r(t, DUR - 0.5, 0.45))}} />
    </AbsoluteFill>
  );
};
/** retiene el fotograma desde el primer render, antes de que corra el efecto */
const PEND = new Set<string>(); const delayUna = (id: string, tx: string[]) => { if (PEND.has(id)) return; PEND.add(id); const h = delayRender('plano ' + id); const v = setInterval(() => { if (listas(tx)) { clearInterval(v); requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h))); } }, 20); };
