import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Carta} from '../componentes/Dibujos';
import {ease, mezcla} from '../lib/gsap';
import {ANTON, AMARILLO, TINTA} from '../lib/marca';

const ID = 'buf_chi';
const copos = Array.from({length: 46}, (_, i) => ({x: (i * 397) % 1080, v: 190 + ((i * 83) % 190), r: 5 + (i % 5) * 2.4, f: i * 1.7}));
/** 14-0 abajo, remontada, racha de 8 rota y carta de agradecimiento desde Detroit. */
export const BufChi: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const c14 = cue(ID, 'catorce');
  const rem = cue(ID, 'casa');
  const ocho = cue(ID, 'ocho');
  const gr = cue(ID, 'Gracias');
  const at = cue(ID, 'Atentamente');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    tl.to(s, {ax: -1.9, as: 0.78, bx: 0.95, bs: 1.3, duration: 0.4}, c14)
      .to(s, {ax: -1.42, as: 1.05, bx: 1.42, bs: 1.05, duration: 0.4}, rem);
    gana(tl, s, 'a', cue(ID, 'remontando'));
    aparta(tl, s, ocho - 0.3, {ax: 0, ay: 0.42, as: 0.86});
    aparta(tl, s, gr - 0.15, {ax: -4.7});
  });
  const k1 = ease(t, c14, 0.4, 'power2.out');
  const k2 = ease(t, rem, 1.1, 'power2.inOut');
  const va = Math.round(mezcla(0, 34, k2));
  const vb = Math.round(mezcla(14 * k1, 28, k2));
  const cartaS = ease(t, gr - 0.1, 0.45, 'back.out(1.4)');
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={{...p, tag: t < rem ? '1ER CUARTO' : 'FINAL'}} va={va} vb={vb} revela={rem + 0.6} dato="ALLEN: 4 PASES DE TD · 12-2" datoEn={rem + 1.2} />}>
      {copos.map((q, i) => <div key={i} style={{position: 'absolute', left: q.x + Math.sin(t * 1.4 + q.f) * 40, top: ((q.f * 300 + t * q.v) % 2000) - 40, width: q.r * 2, height: q.r * 2, borderRadius: '50%', background: '#fff', opacity: 0.8}} />)}
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {t < rem ? (
        <>
          <Caja x={290} y={1262} s={ease(t, cue(ID, 'Soldado'), 0.3, 'back.out(2)')}><Rotulo t={46}>SOLDADO DEL INVIERNO</Rotulo></Caja>
          <Caja x={800} y={1262} s={ease(t, cue(ID, 'Hombre'), 0.3, 'back.out(2)')}><Rotulo t={46}>HOMBRE DE HIELO</Rotulo></Caja>
        </>
      ) : null}
      {t > ocho - 0.2 && t < gr ? (
        <div style={{position: 'absolute', left: 90, width: 900, top: 1150, display: 'flex', justifyContent: 'space-between'}}>
          {Array.from({length: 8}, (_, i) => {
            const e = ease(t, ocho - 0.2 + i * 0.045, 0.2, 'back.out(2)');
            const cae = Math.max(0, t - cue(ID, 'consecutivas') - i * 0.05);
            return <div key={i} style={{width: 98, height: 112, background: cae > 0 ? '#6b7478' : '#c83803', border: `7px solid ${TINTA}`, fontFamily: ANTON, fontSize: 70, lineHeight: '96px', color: '#fff', textAlign: 'center', boxSizing: 'border-box', transform: `translateY(${cae * cae * 1500}px) rotate(${cae * (i % 2 ? 160 : -160)}deg) scale(${e})`}}>V</div>;
          })}
        </div>
      ) : null}
      {t > gr - 0.1 ? <Caja x={540} y={1010} s={cartaS} r={-3 + (1 - cartaS) * 20}><Carta l1="¡GRACIAS!" l2="Atentamente," l3="un aficionado de Detroit" k1={ease(t, gr, 0.45, 'none')} k2={ease(t, at, 1.3, 'none')} /></Caja> : null}
      {t > at + 1.6 ? <Caja x={860} y={1190} s={ease(t, at + 1.6, 0.3, 'back.out(3)')} r={12}><div style={{fontFamily: ANTON, fontSize: 60, background: AMARILLO, border: `8px solid ${TINTA}`, padding: '4px 22px 10px', color: TINTA}}>:)</div></Caja> : null}
    </Marco>
  );
};
