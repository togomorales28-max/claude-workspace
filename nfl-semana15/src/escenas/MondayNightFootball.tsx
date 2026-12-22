import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

export const LISTO: boolean = true;
const ID = 'ne_kc';
const ROJO = '#d3122f';

const Fila: React.FC<{n: string; v: string; k: number; bien?: boolean}> = ({n, v, k, bien}) => (
  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 104, borderBottom: '4px solid #9fb6cf', opacity: Math.min(1, k * 2), transform: `translateX(${(1 - k) * -60}px)`}}>
    <span style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 56}}>{n}</span>
    <span style={{fontFamily: ANTON, fontSize: 66, color: bien ? '#2f9e44' : ROJO}}>{v}</span>
  </div>
);

/** Lunes por la noche: Walker le hace la tarea a Mahomes y los Patriots suman de tres en tres. */
export const MondayNightFootball: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const mah = cue(ID, 'Mahomes');
  const cero = cue(ID, 'cero');
  const ken = cue(ID, 'Kenneth');
  const dos = cue(ID, 'dos');
  const tarea = cue(ID, 'tarea');
  const nueva = cue(ID, 'Nueva');
  const pat = [0, 1, 2].map((i) => cue(ID, 'pateó', i));
  const alc = cue(ID, 'alcanza');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'b', cue(ID, 'derrotaron') + 0.1);
    aparta(tl, s, mah - 0.2, {bx: 4.7});
    tl.set(s, {ax: -4.7, ay: 0, arz: 0, as: 1.15, ary: 0.55}, nueva - 0.3).to(s, {ax: 0, ay: 0.4, duration: 0.45, ease: 'back.out(1.2)'}, nueva - 0.15);
    pat.forEach((x) => tl.to(s, {arz: -0.22, duration: 0.1, yoyo: true, repeat: 1, ease: 'sine.inOut'}, x));
    tl.to(s, {ay: 0.15, arx: 0.35, duration: 0.5}, alc);
  });
  const hoja = ease(t, mah - 0.1, 0.4, 'back.out(1.3)') * (1 - ease(t, nueva - 0.35, 0.25, 'power2.in'));
  const sello = ease(t, tarea + 0.05, 0.2, 'power3.in');
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.55} dato="WALKER: 2 TD POR TIERRA" datoEn={dos} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {hoja > 0 ? (
        <Caja x={540} y={1050} s={hoja} r={-2}>
          <div style={{position: 'relative', width: 780, height: 480, boxSizing: 'border-box', padding: '26px 50px', background: CAL, border: `9px solid ${TINTA}`, boxShadow: `14px 16px 0 ${TINTA}`, color: TINTA}}>
            <div style={{fontFamily: ANTON, fontSize: 74, lineHeight: 1.2}}>TAREA EN EQUIPO</div>
            <div style={{fontFamily: BARLOW, fontWeight: 700, fontSize: 40, borderBottom: '4px solid #9fb6cf', paddingBottom: 12}}>Materia: anotar</div>
            <Fila n="Mahomes" v="0 PASES DE TD" k={ease(t, cero - 0.1, 0.3)} />
            <Fila n="Walker" v="2 TD" k={ease(t, ken, 0.3)} bien />
            {sello > 0 ? (
              <div style={{position: 'absolute', right: 26, top: 22, width: 168, height: 168, boxSizing: 'border-box', borderRadius: '50%', border: `12px solid ${ROJO}`, color: ROJO, fontFamily: ANTON, fontSize: 92, lineHeight: '134px', textAlign: 'center', opacity: sello, transform: `rotate(12deg) scale(${2.4 - 1.4 * sello})`}}>10</div>
            ) : null}
          </div>
        </Caja>
      ) : null}
      {pat.map((x, i) => (
        <Caja key={i} x={250 + i * 290} y={1240} s={ease(t, x, 0.28, 'back.out(2.2)')} r={(i - 1) * 4}>
          <div style={{width: 210, height: 150, boxSizing: 'border-box', background: i % 2 ? CAL : AMARILLO, border: `9px solid ${TINTA}`, color: TINTA, fontFamily: ANTON, fontSize: 104, lineHeight: '126px', textAlign: 'center'}}>+3</div>
        </Caja>
      ))}
      <Caja x={540} y={1330} s={ease(t, alc, 0.3, 'back.out(2)')}><Rotulo t={46} fondo={CAL}>SE QUEDARON A 4 PUNTOS</Rotulo></Caja>
    </Marco>
  );
};
