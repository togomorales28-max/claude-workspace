import {AbsoluteFill} from 'remotion';
import {Campo, Cinta, Marco, Rotulo, Caja} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {EQ, type Equipo} from '../data/equipos';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, segmento, useT} from '../lib/tiempo';

const ID = 'gancho';

/** Ráfaga inicial: casco + cifra a pantalla completa. Todas las cifras salen de los partidos del episodio. */
export const Gancho: React.FC = () => {
  const t = useT();
  const c = (w: string, n = 0) => cue(ID, w, n);
  const bien = c('Bienvenidos');
  const cortes: {t: number; e: Equipo; f: Equipo; n: string; txt: string; giro: number}[] = [
    {t: 0, e: EQ.DAL, f: EQ.LAR, n: '23-30', txt: 'OTRA VEZ, DALLAS', giro: 0.9},
    {t: c('haciendo'), e: EQ.DAL, f: EQ.DAL, n: '5-9', txt: 'MARCA DE LOS COWBOYS', giro: -0.7},
    {t: c('Baltimore'), e: EQ.BAL, f: EQ.BAL, n: '13', txt: 'BALTIMORE', giro: 0.9},
    {t: c('Pittsburgh'), e: EQ.PIT, f: EQ.PIT, n: '13', txt: 'PITTSBURGH', giro: -0.9},
    {t: c('ganar'), e: EQ.PIT, f: EQ.BAL, n: '13-13', txt: 'SÍ, EN SERIO', giro: 0.4},
    {t: c('mis'), e: EQ.DET, f: EQ.DET, n: '27-24', txt: 'DETROIT, COMO SIEMPRE', giro: 0.8},
    {t: c('otro'), e: EQ.DET, f: EQ.MIN, n: '+3', txt: 'DE VENTAJA. TRES.', giro: -0.5},
  ];
  const i = cortes.findLastIndex((x) => t >= x.t);
  const k = cortes[i];
  const d = t - k.t;
  const p = ease(t, k.t, 0.3, 'back.out(1.8)');
  const titulo = t >= bien - 0.05;
  const s = segmento(ID)!;
  const L = (j: number) => ease(t, bien - 0.05 + j * 0.1, 0.4, 'back.out(1.5)');
  return (
    <Marco id={ID} fondo={titulo ? <AbsoluteFill style={{background: AMARILLO}} /> : <Campo a={k.e.panel} b={k.f.panel} corte={k.e === k.f ? 120 : 50} luz={0.8} />} subY={titulo ? 1430 : 1390}>
      {!titulo ? (
        <>
          <div style={{position: 'absolute', width: 1080, top: 250, textAlign: 'center', fontFamily: ANTON, fontSize: k.n.length > 3 ? 370 : 480, lineHeight: 1.15, color: '#fff', WebkitTextStroke: `20px ${TINTA}`, paintOrder: 'stroke', transform: `scale(${1.25 - 0.25 * p + d * 0.03})`}}>{k.n}</div>
          <Escenario3D top={640} alto={600} cascos={[{equipo: k.e, pose: {x: (1 - p) * -1.6 * Math.sign(k.giro), y: 0, ry: k.giro + (1 - p) * 2.4 + d * 0.22, rz: (1 - p) * 0.3, s: 1.34 + d * 0.04}}]} />
          <Caja x={540} y={1215} s={p}><Rotulo t={58} fondo={CAL}>{k.txt}</Rotulo></Caja>
        </>
      ) : (
        <>
          <Escenario3D top={960} alto={400} cascos={[{equipo: EQ.DET, pose: {x: -1.5 - (1 - L(2)) * 3, y: 0, ry: 0.95, s: 0.84}}, {equipo: EQ.KC, pose: {x: 1.5 + (1 - L(2)) * 3, y: 0, ry: -0.95, s: 0.84}}]} />
          <div style={{position: 'absolute', left: 0, width: 1080, top: 300, textAlign: 'center', fontFamily: ANTON, color: TINTA, lineHeight: 1.08}}>
            <div style={{fontSize: 100, transform: `translateX(${(1 - L(0)) * -1100}px)`}}>LA SEMANA</div>
            <div style={{fontSize: 400, lineHeight: 1.02, transform: `scale(${L(1)})`}}>15</div>
            <div style={{fontSize: 100, transform: `translateX(${(1 - L(2)) * 1100}px)`}}>EN TRES MINUTOS</div>
          </div>
          <div style={{position: 'absolute', width: 1080, top: 216, textAlign: 'center', fontFamily: BARLOW, fontWeight: 800, fontSize: 46, color: TINTA, opacity: L(1)}}>16 PARTIDOS. CERO PIEDAD.</div>
        </>
      )}
      {!titulo && t > s.dur ? <Cinta id={ID} dia="" /> : null}
    </Marco>
  );
};
