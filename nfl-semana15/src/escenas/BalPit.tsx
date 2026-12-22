import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {AbsoluteFill} from 'remotion';
import {ease} from '../lib/gsap';
import {ANTON, BARLOW, CAL, TINTA} from '../lib/marca';

const ID = 'bal_pit';
/** Todo se detiene: 13-13 en silencio durante dos segundos y luego reparto amistoso. */
export const BalPit: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const pausa = cue(ID, 'Espera') + 0.05;
  const dos = cue(ID, 'Dos');
  const od = cue(ID, 'odian');
  const am = cue(ID, 'repartirse');
  const s = useDuelo((tl, s) => {
    tl.to(s, {ax: -1.42, bx: 1.42, duration: 0.35}, dos - 0.1);
    choque(tl, s, od - 0.3);
    tl.to(s, {ax: -1.75, bx: 1.75, as: 0.86, bs: 0.86, duration: 0.4}, am - 0.3)
      .to(s, {arz: 0.13, brz: -0.13, duration: 0.3, yoyo: true, repeat: 5, ease: 'sine.inOut'}, am + 0.3);
  });
  const quieto = t < dos - 0.12;
  const z = ease(t, pausa, 2.6, 'power1.out');
  const c = useEstado({s: 0, ab: 0}, (tl, s) => {
    tl.to(s, {s: 1, duration: 0.35, ease: 'back.out(1.6)'}, am - 0.25).to(s, {ab: 1, duration: 0.4, ease: 'back.out(1.4)'}, am + 0.25);
  });
  if (quieto) {
    return (
      <Marco id={ID} fondo={<AbsoluteFill style={{background: '#1b1e1d'}} />} subY={1420}>
        <div style={{position: 'absolute', width: 1080, top: 560, textAlign: 'center', color: CAL, transform: `scale(${1 + z * 0.07})`}}>
          <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 58, display: 'flex', justifyContent: 'space-between', padding: '0 130px'}}><span>RAVENS</span><span>STEELERS</span></div>
          <div style={{fontFamily: ANTON, fontSize: 430, lineHeight: 1.12, whiteSpace: 'nowrap'}}>13-13</div>
          <div style={{fontFamily: BARLOW, fontWeight: 700, fontSize: 46, opacity: 0.75}}>FINAL · TIEMPO EXTRA</div>
        </div>
      </Marco>
    );
  }
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} va={13} vb={13} dato="7 SERIES PARA VER UN PRIMER DOWN" datoEn={od} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {c.s > 0 ? (
        <Caja x={540} y={1005} s={c.s}>
          <svg width={420} height={420} viewBox="-210 -210 420 420" style={{overflow: 'visible', display: 'block'}}>
            {[-1, 1].map((l) => (
              <g key={l} transform={`translate(${l * c.ab * 34} 0)`} stroke={TINTA} strokeWidth={10} strokeLinejoin="round">
                <path d={l < 0 ? 'M0-180A180 180 0 0 0 0 180Z' : 'M0-180A180 180 0 0 1 0 180Z'} fill="#e3a14b" />
                <path d={l < 0 ? 'M0-146A146 146 0 0 0 0 146Z' : 'M0-146A146 146 0 0 1 0 146Z'} fill="#ffd21f" strokeWidth={6} />
                {[[70, -70], [48, 60], [104, 20]].map(([x, y], i) => <circle key={i} cx={l * x} cy={y} r={20} fill="#c8372d" strokeWidth={6} />)}
                <text x={l * 62} y={24} textAnchor="middle" fontFamily={ANTON} fontSize={92} fill="#fff" strokeWidth={14} paintOrder="stroke">13</text>
              </g>
            ))}
          </svg>
        </Caja>
      ) : null}
      <Caja x={540} y={1285} s={ease(t, cue(ID, 'amigos') - 0.1, 0.3, 'back.out(2)')}><Rotulo t={50}>MITAD Y MITAD, COMPADRE</Rotulo></Caja>
    </Marco>
  );
};
