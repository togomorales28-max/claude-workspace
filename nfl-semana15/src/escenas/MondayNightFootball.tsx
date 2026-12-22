import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {ease} from '../lib/gsap';
import {ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

export const LISTO: boolean = true;
const ID = 'ne_kc';
const ROJO = '#d3122f';

const Ficha: React.FC<{nombre: string; n: number; color: string}> = ({nombre, n, color}) => (
  <div style={{width: 430, height: 400, boxSizing: 'border-box', background: CAL, border: `9px solid ${TINTA}`, boxShadow: `12px 14px 0 ${TINTA}`, textAlign: 'center', color: TINTA, overflow: 'hidden'}}>
    <div style={{background: color, color: '#fff', fontFamily: ANTON, fontSize: 64, lineHeight: '92px', borderBottom: `9px solid ${TINTA}`}}>{nombre}</div>
    <div style={{fontFamily: ANTON, fontSize: 196, lineHeight: '218px'}}>{n}</div>
    <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 44, lineHeight: '50px'}}>PASES DE TD</div>
  </div>
);

/** Lunes por la noche: los Chiefs ya lo tenían, hasta que quedaron ocho segundos. */
export const MondayNightFootball: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const bolsa = cue(ID, 'bolsa');
  const pero = cue(ID, 'Pero');
  const ocho = cue(ID, 'ocho');
  const anot = cue(ID, 'anotaron');
  const mah = cue(ID, 'Mahomes');
  const cero = cue(ID, 'cero');
  const tom = cue(ID, 'Tommy');
  const dos = cue(ID, 'dos');
  const si = cue(ID, 'Sí');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    tl.to(s, {bx: 0.95, bs: 1.25, ax: -1.75, as: 0.85, duration: 0.4}, bolsa - 0.25);
    aparta(tl, s, pero - 0.1, {ax: -1.42, bx: 1.42, as: 0.95, bs: 0.95, ay: 0.5, by: 0.5});
    gana(tl, s, 'a', anot);
    aparta(tl, s, mah - 0.25, {ax: -4.7});
    tl.set(s, {ax: -4.7, ay: 0, as: 1.4, ary: 0.4}, si - 0.35).to(s, {ax: 0, duration: 0.45, ease: 'back.out(1.3)'}, si - 0.2);
  });
  // iba 16-20 hasta el touchdown del final
  const va = Math.round(16 * ease(t, 0.55, 0.7, 'power2.out') + 7 * ease(t, anot, 0.35, 'power2.out'));
  const vb = Math.round(20 * ease(t, 0.55, 0.7, 'power2.out'));
  const reloj = ease(t, pero, 0.3, 'back.out(1.8)') * (1 - ease(t, anot - 0.05, 0.2, 'power2.in'));
  const seg = Math.max(8, Math.round(27 - 19 * ease(t, pero, ocho - pero, 'power1.in')));
  const fuera = 1 - ease(t, si - 0.4, 0.2, 'power2.in');
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} va={va} vb={vb} revela={anot - 0.15} dato="TD DE HENRY A 8 SEGUNDOS DEL FINAL" datoEn={anot + 0.5} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {reloj > 0 ? (
        <Caja x={540} y={860} s={reloj * (seg === 8 ? 1.06 + 0.04 * Math.sin(t * 20) : 1)}>
          <div style={{width: 470, height: 230, boxSizing: 'border-box', background: TINTA, border: `9px solid ${CAL}`, color: '#ff4b3e', fontFamily: ANTON, fontSize: 168, lineHeight: '206px', textAlign: 'center', fontVariantNumeric: 'tabular-nums'}}>0:{String(seg).padStart(2, '0')}</div>
        </Caja>
      ) : null}
      {t > mah - 0.2 && fuera > 0 ? (
        <>
          <Caja x={795} y={1010} s={ease(t, mah - 0.15, 0.35, 'back.out(1.5)') * fuera} r={2}><Ficha nombre="MAHOMES" n={0} color={ROJO} /></Caja>
          <Caja x={285} y={1010} s={ease(t, tom - 0.15, 0.35, 'back.out(1.5)') * fuera} r={-2}><Ficha nombre="DEVITO" n={t < dos ? 0 : t < dos + 0.18 ? 1 : 2} color={p.a.panel} /></Caja>
        </>
      ) : null}
      {t < cero ? null : <Caja x={540} y={1305} s={ease(t, si, 0.3, 'back.out(2)')}><Rotulo t={52}>ESE MISMO</Rotulo></Caja>}
    </Marco>
  );
};
