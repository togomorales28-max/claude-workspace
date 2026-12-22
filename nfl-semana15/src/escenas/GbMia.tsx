import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Lupa} from '../componentes/Dibujos';
import {ease} from '../lib/gsap';
import {ANTON, TINTA, CAL, BARLOW} from '../lib/marca';

const ID = 'gb_mia';
/** Trece derrotas y una victoria que hay que buscar con lupa. */
export const GbMia: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const der = cue(ID, 'derrota');
  const alt = cue(ID, 'estas');
  const enc = cue(ID, 'encontrar');
  const des = cue(ID, 'descubrimiento');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', der - 0.2);
    aparta(tl, s, alt - 0.25);
  });
  const l = useEstado({x: 1500, y: 900, s: 0.8}, (tl, s) => {
    tl.to(s, {x: 330, y: 1000, duration: 0.5}, enc - 0.3)
      .to(s, {x: 760, y: 850, duration: 0.55, ease: 'power2.inOut'}, enc + 0.35)
      .to(s, {x: 590, y: 1030, s: 1, duration: 0.5, ease: 'back.out(1.4)'}, des - 0.45);
  });
  const hallado = ease(t, des - 0.1, 0.3, 'back.out(2.5)');
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.5} dato="MIAMI: 1 GANADO, 13 PERDIDOS" datoEn={cue(ID, 'trece')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {t > alt - 0.2 ? (
        <div style={{position: 'absolute', left: 85, top: 810, width: 910, display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 14}}>
          {Array.from({length: 14}, (_, i) => {
            const v = i === 5; // llegó a 8 derrotas al hilo: su única victoria fue en el juego 6
            return <div key={i} style={{height: 196, background: v ? '#2f9e44' : '#22302f', border: `8px solid ${TINTA}`, fontFamily: ANTON, fontSize: 116, lineHeight: '170px', textAlign: 'center', color: v ? '#fff' : '#8fa3a1', transform: `scale(${ease(t, alt - 0.2 + i * 0.03, 0.25, 'back.out(1.8)')})`}}>{v ? 'V' : 'D'}</div>;
          })}
        </div>
      ) : null}
      {l.x < 1300 ? (
        <Caja x={l.x + 20} y={l.y + 60} s={l.s}>
          <Lupa>
            <g stroke="none" textAnchor="middle" fill={TINTA}>
              <text x={240} y={hallado > 0 ? 270 : 300} fontFamily={ANTON} fontSize={hallado > 0 ? 190 : 170}>{hallado > 0 ? 'V' : '?'}</text>
              {hallado > 0 ? <text x={240} y={340} fontFamily={BARLOW} fontWeight={800} fontSize={44 * hallado}>ESPECIE RARA</text> : null}
            </g>
          </Lupa>
        </Caja>
      ) : null}
      {hallado > 0 ? <Caja x={400} y={1282} s={hallado}><Rotulo t={48} fondo={CAL}>DESCUBRIMIENTO CIENTÍFICO</Rotulo></Caja> : null}
    </Marco>
  );
};
