import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, TINTA} from '../lib/marca';

const ID = 'atl_wsh';
/** Seis derrotas al hilo... y un puntito que cabe en la punta del dedo. */
export const AtlWsh: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const seis = cue(ID, 'seis') - 0.45;
  const pun = cue(ID, 'puntito');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', cue(ID, 'gana'));
    aparta(tl, s, seis - 0.15, {ax: 0, ay: 0.4, as: 0.88});
    aparta(tl, s, pun - 0.5, {ax: -1.45, ay: -0.1, as: 1.05, ary: 0.95});
  });
  const c = useEstado({s: 0, x: 0}, (tl, s) => {
    tl.to(s, {s: 0.12, duration: 0.25, ease: 'back.out(3)'}, pun).to(s, {s: 1, duration: 0.45, ease: 'back.out(1.6)'}, cue(ID, 'exagerar') - 0.1);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.6} dato="REMONTADA CON 25 SEGUNDOS EN EL RELOJ" datoEn={cue(ID, 'gana')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {t > seis && t < pun - 0.3 ? (
        <div style={{position: 'absolute', left: 70, width: 940, top: 1090, display: 'flex', justifyContent: 'space-between'}}>
          {['D', 'D', 'D', 'D', 'D', 'D', 'V'].map((x, i) => (
            <div key={i} style={{width: 122, height: 130, boxSizing: 'border-box', background: x === 'V' ? '#2f9e44' : '#22302f', border: `8px solid ${TINTA}`, fontFamily: ANTON, fontSize: 82, lineHeight: '108px', textAlign: 'center', color: x === 'V' ? '#fff' : '#8fa3a1', transform: `scale(${ease(t, seis + i * 0.13 + (i === 6 ? 0.3 : 0), 0.25, 'back.out(2)') * (i === 6 ? 1.14 : 1)})`}}>{x}</div>
          ))}
        </div>
      ) : null}
      {c.s > 0 ? (
        <Caja x={735} y={970}>
          <svg width={520} height={520} viewBox="-260 -260 520 520" style={{overflow: 'visible', display: 'block'}}>
            <circle r={230} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="26 22" transform={`rotate(${t * 22})`} />
            <g transform={`scale(${c.s})`}><circle r={150} fill={AMARILLO} stroke={TINTA} strokeWidth={10} /><text y={58} textAnchor="middle" fontFamily={ANTON} fontSize={160} fill={TINTA}>+1</text></g>
          </svg>
        </Caja>
      ) : null}
    </Marco>
  );
};
