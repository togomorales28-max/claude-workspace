import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {ANTON, BARLOW, CAL, TINTA} from '../lib/marca';

const ID = 'ten_ind';
/** El trámite de los Colts regresa rechazado. */
export const TenInd: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const rec = cue(ID, 'recordó');
  const tra = cue(ID, 'trámite');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', cue(ID, 'derrotó'));
    aparta(tl, s, rec + 0.1);
  });
  const c = useEstado({y: 2500, r: 14, s: 3.2, o: 0, tiembla: 0}, (tl, s) => {
    tl.to(s, {y: 1010, r: -3, duration: 0.45, ease: 'back.out(1.2)'}, rec + 0.2)
      .to(s, {o: 1, duration: 0.05}, tra - 0.02).to(s, {s: 1, duration: 0.14, ease: 'power3.in'}, tra - 0.02)
      .to(s, {tiembla: 12, duration: 0.05, yoyo: true, repeat: 5}, tra + 0.12);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.5} dato="POLLARD: 143 YARDAS POR TIERRA" datoEn={rec} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      <Caja x={540 + c.tiembla} y={c.y} r={c.r}>
        <div style={{width: 640, height: 520, background: CAL, border: `9px solid ${TINTA}`, boxShadow: `14px 16px 0 ${TINTA}`, padding: '26px 36px', boxSizing: 'border-box', color: TINTA, fontFamily: BARLOW, position: 'relative'}}>
          <div style={{fontFamily: ANTON, fontSize: 58, lineHeight: 1.1}}>SOLICITUD DE VICTORIA</div>
          <div style={{fontWeight: 700, fontSize: 36, borderBottom: `6px solid ${TINTA}`, paddingBottom: 12}}>Partido divisional · Forma 15-B</div>
          {[['Solicitante', 'Indianápolis'], ['Rival', 'Tennessee (3-11)'], ['Motivo', '“Es puro trámite”']].map(([a, b]) => (
            <div key={a} style={{display: 'flex', justifyContent: 'space-between', fontSize: 40, fontWeight: 600, marginTop: 24, borderBottom: '4px dotted #8b8f86', paddingBottom: 8}}><span>{a}</span><b style={{fontWeight: 800}}>{b}</b></div>
          ))}
          <div style={{position: 'absolute', left: 0, right: 0, top: 235, display: 'flex', justifyContent: 'center', opacity: c.o, transform: `rotate(-13deg) scale(${c.s})`}}>
            <span style={{fontFamily: ANTON, fontSize: 118, lineHeight: 1.1, color: '#c8102e', border: '14px solid #c8102e', padding: '6px 26px 16px', background: 'rgba(246,243,234,.82)'}}>RECHAZADO</span>
          </div>
        </div>
      </Caja>
    </Marco>
  );
};
