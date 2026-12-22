import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {AbsoluteFill} from 'remotion';
import {Corazon, Escoba} from '../componentes/Dibujos';
import {ease} from '../lib/gsap';
import {ANTON, BARLOW, TINTA} from '../lib/marca';
import {segmento} from '../lib/tiempo';

const ID = 'det_min';
const AZUL = '#0076b6';
const PLATA = '#c3cacf';
const Rayos: React.FC<{t: number; o: number}> = ({t, o}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', opacity: o}}>
    <g transform={`translate(540 950) rotate(${t * 7})`}>{Array.from({length: 16}, (_, i) => <path key={i} d="M0 0L-130-1500H130Z" transform={`rotate(${i * 22.5})`} fill={PLATA} opacity={0.17} />)}</g>
  </svg>
);
/** Domingo por la noche: épica Honolulu, tres infartos, barrida, once victorias y un recado para Chicago. */
export const DetMin: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const por = cue(ID, 'Porque');
  const tres = cue(ID, 'tres');
  const inf = cue(ID, 'infartos');
  const der = cue(ID, 'derrotó');
  const bar = cue(ID, 'barrida');
  const once = cue(ID, 'once');
  const chi = cue(ID, 'Chicago');
  const hab = cue(ID, 'hablar');
  const fin = segmento(ID)!.dur;
  const s = useDuelo((tl, s) => {
    tl.set(s, {ax: 0, as: 0.3, ary: -2.6}, 0.02).to(s, {as: 1.5, ary: 0.5, duration: 1.1, ease: 'power3.out'}, 0.05);
    aparta(tl, s, por - 0.15, {ax: 0, ay: 0.62, as: 0.86});
    tl.to(s, {ax: -1.42, ay: 0, as: 1.05, ary: 1.05, duration: 0.35}, der - 0.55).to(s, {bx: 1.42, duration: 0.35}, der - 0.55);
    gana(tl, s, 'a', der);
    aparta(tl, s, bar - 0.2, {ax: -1.75, as: 0.95, ary: 0.9});
    tl.set(s, {bx: 3.6, by: -0.35, brz: 0, bs: 0.8, bry: -1.05}, bar - 0.2)
      .to(s, {bx: 1.5, duration: 0.3}, bar - 0.15)
      .to(s, {bx: 5.4, brz: -7, duration: 0.7, ease: 'power2.in'}, bar + 0.35)
      .to(s, {ax: 0, ay: 0.35, as: 1.15, ary: 0.3, duration: 0.4}, once - 0.4)
      .to(s, {ay: 0, as: 2.1, ary: 0.12, duration: 0.5, ease: 'power3.inOut'}, chi - 0.35)
      .to(s, {as: 2.9, arx: -0.12, duration: 0.7, ease: 'power2.out'}, hab + 0.45);
  });
  const e = useEstado({x: 1500, r: 30}, (tl, s) => {
    tl.to(s, {x: 860, r: 18, duration: 0.3}, bar - 0.1).to(s, {x: 560, r: -20, duration: 0.25, ease: 'sine.inOut'}, bar + 0.2).to(s, {x: 1000, r: 28, duration: 0.3, ease: 'power2.in'}, bar + 0.45).to(s, {x: 1600, duration: 0.3}, once - 0.45);
  });
  const oscuro = ease(t, chi - 0.35, 0.35);
  const rug = Math.max(0, t - hab - 0.45);
  const tiembla = rug > 0 && rug < 0.9 ? (1 - rug / 0.9) * 16 : 0;
  return (
    <Marco id={ID} dia={p.dia} fondo={<><Campo a={AZUL} b={t < der - 0.5 || t > once - 0.4 ? AZUL : p.b.panel} luz={0.78} /><Rayos t={t} o={1} /><AbsoluteFill style={{background: '#021420', opacity: oscuro * 0.86}} /></>} marcador={t < chi - 0.3 ? <Marcador p={p} revela={der - 0.1} dato="7 CAPTURAS: SU MÁXIMO DEL AÑO" datoEn={der + 0.9} /> : null}>
      <AbsoluteFill style={{transform: `translate(${Math.sin(t * 90) * tiembla}px,${Math.cos(t * 77) * tiembla}px)`}}>
        <Escenario3D top={t < chi - 0.3 ? 655 : 420} alto={t < chi - 0.3 ? 680 : 900} cascos={poses(s, p.a, p.b, t)} />
      </AbsoluteFill>
      {t > tres - 0.7 && t < der - 0.4 ? [0, 1, 2].map((i) => (
        <Caja key={i} x={250 + i * 290} y={1165} s={ease(t, tres - 0.7 + i * 0.12, 0.3, 'back.out(2)') * (1 + 0.07 * Math.sin(t * 16 + i))}><Corazon w={225} roto={ease(t, inf - 0.05 + i * 0.3, 0.3, 'back.out(2)')} /></Caja>
      )) : null}
      {e.x < 1450 ? <Caja x={e.x} y={890} r={e.r}><Escoba color={AZUL} /></Caja> : null}
      {t > once - 0.35 && t < chi - 0.3 ? (
        <div style={{position: 'absolute', left: 60, width: 960, top: 1120, display: 'flex', gap: 10}}>
          {Array.from({length: 11}, (_, i) => <div key={i} style={{flex: 1, height: 132, background: PLATA, border: `7px solid ${TINTA}`, fontFamily: ANTON, fontSize: i > 8 ? 54 : 66, lineHeight: '114px', textAlign: 'center', color: AZUL, transform: `scale(${ease(t, once - 0.35 + i * 0.05, 0.22, 'back.out(2)')})`}}>{i + 1}</div>)}
        </div>
      ) : null}
      {t > chi - 0.3 ? <div style={{position: 'absolute', top: 262, width: 1080, textAlign: 'center', fontFamily: BARLOW, fontWeight: 800, fontSize: 50, color: PLATA, opacity: ease(t, chi, 0.4)}}>DETROIT 11-3 · CHICAGO 11-3</div> : null}
      {rug > 0 && t < fin ? <AbsoluteFill style={{boxShadow: `inset 0 0 ${260 * Math.max(0, 1 - rug)}px ${AZUL}`}} /> : null}
    </Marco>
  );
};
