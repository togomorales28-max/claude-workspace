import {useEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {ANTON, BC, FPS, G, MANO, PLANOS, PLUMON, cl, ini, r} from './lib';
import {Cam, Entorno, Sol, cargarFuente} from './motor/base';
import {Estadio} from './motor/Estadio';
import {Post, type Look} from './motor/Post';
import {cargarCasco} from './motor/Objetos';
import {APERTURA} from './escenas/a_apertura';
import {PARTIDO} from './escenas/b_partido';
import {EXTRA} from './escenas/c_extra';
import {REMATE} from './escenas/d_remate';
import type {Plano} from './escenas/tipos';
import {Firma, Subtitulos, Titular} from './ui';

const P: Record<string, Plano> = {...APERTURA, ...PARTIDO, ...EXTRA, ...REMATE};
/** corta: en la versión de 65-75 s el letrero OVERTIME entra dentro del apagón */
export const Video: React.FC<{corta?: boolean}> = ({corta}) => {
  const t0 = useCurrentFrame() / FPS, mueve = corta && t0 >= ini('apagon') + 0.66 && t0 < ini('overtime'), t = mueve ? G.interesante - 0.02 + (t0 - ini('apagon') - 0.66) : t0;
  const [h] = useState(() => delayRender('tipografías y modelos', {timeoutInMilliseconds: 120000})); const [ok, setOk] = useState(false);
  useEffect(() => { Promise.all([...[ANTON, `"${PLUMON}"`].map((f) => document.fonts.load(`100px ${f}`, 'AÑáó¿')), ...[600, 700, 800].map((w) => document.fonts.load(`${w} 100px "${BC}"`, 'AÑ')), document.fonts.load(`700 100px ${MANO}`, 'Aá'), cargarFuente(), cargarCasco()]).then(() => { setOk(true); continueRender(h); }); }, [h]);
  if (!ok) return <AbsoluteFill style={{background: '#000'}} />;
  const i = Math.max(0, PLANOS.findLastIndex((p) => t >= p.ini)), pl = PLANOS[i], u = mueve ? t0 - ini('apagon') - 0.66 : t - pl.ini, d = mueve ? ini('overtime') - ini('apagon') - 0.66 : pl.fin - pl.ini, X = P[pl.id], sig = P[PLANOS[i + 1]?.id];
  // transiciones: cada plano declara cómo entra; el látigo se reparte entre la salida de uno y la entrada del otro
  const L: Partial<Look> = {...X.look?.(u, d, t)}, e1 = 1 - r(u, 0, 0.2), s1 = mueve ? 0 : r(t, pl.fin - 0.13, 0.13); let dir: [number, number] = [0, 0], rad = L.rad ?? 0, fl = L.flash ?? [1, 1, 1, 0]; const signo = i % 2 ? 1 : -1;
  if (X.entra === 'latigo') dir = [0.3 * signo * e1 ** 2, 0.02 * e1]; if (X.entra === 'arriba') dir = [0, 0.26 * e1 ** 2]; if (X.entra === 'zoom') rad += 0.28 * e1 ** 2; if (X.entra === 'destello' && fl[3] === 0) fl = [1, 0.72, 0.45, 0.7 * e1 ** 2];
  if (s1 > 0 && sig) { if (sig.entra === 'latigo') dir = [-0.3 * signo * s1 ** 2, 0]; if (sig.entra === 'arriba') dir = [0, 0.22 * s1 ** 2]; if (sig.entra === 'zoom') rad += 0.2 * s1 ** 2; }
  const c = X.cam(u, d, t), desp = X.entra === 'latigo' ? e1 ** 3 * 0.25 * signo : 0, sol = X.sol?.(u, d, t) ?? {i: 1.6, m: [0, 0, 0] as [number, number, number], radio: 20}, LZ = X.luz?.(u, d, t) ?? {};
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <ThreeCanvas width={1080} height={1920} dpr={1} shadows={{type: THREE.PCFShadowMap}} gl={{antialias: false, alpha: false, powerPreference: 'high-performance'}} style={{background: '#000'}}>
        <Cam {...c} giro={(c.giro ?? 0) + desp * 0.4} /><Entorno i={X.env ?? 0.9} /><Sol {...sol} />
        {X.sinEstadio ? null : <Estadio t={t} {...LZ} />}
        {X.a3d(u, d, t)}<Post t={t} look={{...L, dir, rad, flash: fl}} />
      </ThreeCanvas>
      {/* el velo cambia 1/255 por fotograma: obliga al navegador a repintar toda la capa y evita restos de texto anterior */}
      <AbsoluteFill style={{background: `rgba(0,0,0,${Math.round(t0 * FPS) % 2 ? 0.004 : 0.008})`, willChange: 'transform'}}>
      {X.dom?.(u, d, t)}
      {L.negro === 1 ? null : <><AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.42) 0%, transparent 14%, transparent 62%, rgba(0,0,0,.5) 100%)'}} /><Firma op={X.firma?.(u, d) ?? 1} /></>}
      <Titular t={t} fin={ini('torre') + 0.1} />
      {X.sinSub ? null : <Subtitulos sin={corta ? ['c1', 'f2', 'h2', 'j1', 'k2', 'k3'] : []} t={t0} y={t < ini('torre') + 0.1 ? 1500 : X.subY ?? 1330} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
