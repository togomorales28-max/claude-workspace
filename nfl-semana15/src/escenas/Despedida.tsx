import {AbsoluteFill} from 'remotion';
import {Caja, Campo, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {EQ} from '../data/equipos';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, segmento, useT} from '../lib/tiempo';

const ID = 'despedida';
const FILA = [EQ.TB, EQ.ARI, EQ.IND, EQ.WSH, EQ.MIA, EQ.DAL];
/** Desfile de candidatos al ridículo; la cámara se queda en Dallas y cierra con la firma del canal. */
export const Despedida: React.FC = () => {
  const t = useT();
  const que = cue(ID, 'qué');
  const dal = cue(ID, 'aficionados') - 0.1;
  const firma = cue(ID, 'participar', 0, 'fin') + 0.55;
  const dur = segmento(ID)!.dur;
  const enDal = t >= dal;
  const j = Math.min(FILA.length - 2, Math.max(0, Math.floor((t - que) / ((dal - que) / (FILA.length - 1)))));
  const eq = enDal ? EQ.DAL : t < que ? EQ.DET : FILA[j];
  const ini = enDal ? dal : t < que ? 0.15 : que + (j * (dal - que)) / (FILA.length - 1);
  const k = ease(t, ini, 0.32, 'back.out(1.6)');
  const mira = enDal ? Math.sin(Math.max(0, t - dal - 0.6) * 2.2) * 0.35 : 0;
  if (t >= firma) {
    const a = ease(t, firma, 0.35, 'back.out(1.5)');
    const b = ease(t, firma + 0.12, 0.35, 'back.out(1.5)');
    return (
      <AbsoluteFill style={{background: AMARILLO, alignItems: 'center', justifyContent: 'center', color: TINTA}}>
        <div style={{textAlign: 'center', transform: `translateY(-60px) scale(${1 + (t - firma) * 0.015})`}}>
          <div style={{fontFamily: ANTON, fontSize: 158, lineHeight: 1.1, transform: `translateX(${(1 - a) * -1100}px)`}}>CURIOSIDADES</div>
          <div style={{fontFamily: ANTON, fontSize: 330, lineHeight: 1.1, color: AMARILLO, background: TINTA, display: 'inline-block', padding: '0 50px 14px', transform: `translateX(${(1 - b) * 1100}px)`}}>NFL</div>
          <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 56, marginTop: 34, opacity: ease(t, firma + 0.4, 0.3)}}>¿QUIÉN HIZO EL RIDÍCULO? COMENTA</div>
        </div>
        {t > dur ? null : null}
      </AbsoluteFill>
    );
  }
  return (
    <Marco id={ID} fondo={<Campo a={eq.panel} b={eq.panel} corte={120} luz={0.72} />}>
      <div style={{position: 'absolute', width: 1080, top: 210, textAlign: 'center', fontFamily: ANTON, fontSize: 128, lineHeight: 1.12, color: '#fff', WebkitTextStroke: `16px ${TINTA}`, paintOrder: 'stroke'}}>{t < que ? <>SEMANA 15<br />SOBREVIVIDA</> : <>¿QUIÉN HIZO<br />EL RIDÍCULO?</>}</div>
      <Escenario3D top={520} alto={740} cascos={[{equipo: eq, pose: {x: (1 - k) * 3, y: 0, ry: -0.45 + (1 - k) * 1.6 + mira, s: 1.5 + (enDal ? (t - dal) * 0.06 : 0)}}]} />
      <Caja x={540} y={1215} s={k}><Rotulo t={56} fondo={CAL}>{t < que ? 'DE MILAGRO' : enDal ? 'DALLAS, PÁSALE' : `CANDIDATO: ${eq.nombre.toUpperCase()}`}</Rotulo></Caja>
    </Marco>
  );
};
