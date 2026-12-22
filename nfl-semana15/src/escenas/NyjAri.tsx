import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';

const ID = 'nyj_ari';
/** ¿Los Jets? Revisión oficial, por duplicado. */
export const NyjAri: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const n35 = cue(ID, '35');
  const rep = cue(ID, 'Repito');
  const rev = cue(ID, 'Revisé');
  const dos = cue(ID, 'dos');
  const otra = cue(ID, 'otra');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', n35, {as: 1.3});
    tl.to(s, {ary: 0.55 + Math.PI * 2, as: 1.4, duration: 0.7, ease: 'power3.inOut'}, rep - 0.05);
    aparta(tl, s, rev - 0.15);
  });
  const c = useEstado({y: 2500, linea: 0, s: 0}, (tl, s) => {
    tl.to(s, {y: 990, duration: 0.4, ease: 'back.out(1.2)'}, rev - 0.05).to(s, {linea: 1, duration: 0.75, ease: 'sine.inOut', yoyo: true, repeat: 5}, rev + 0.2)
      .to(s, {s: 1, duration: 0.3, ease: 'back.out(2)'}, otra - 0.05);
  });
  const fila = (n: number, en: number) => {
    const k = ease(t, en, 0.25, 'back.out(2.4)');
    return (
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 20}}>
        <span style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 54}}>REVISIÓN {n}</span>
        <span style={{fontFamily: ANTON, fontSize: 92, lineHeight: 1.15}}>35-14</span>
        <svg width={84} height={84} viewBox="0 0 84 84" style={{transform: `scale(${k})`}}><rect width={84} height={84} fill="#2f9e44" /><path d="M18 44l18 18 32-40" stroke="#fff" strokeWidth={13} fill="none" /></svg>
      </div>
    );
  };
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={n35 - 0.4} dato="SU MARCADOR MÁS ALTO DEL AÑO" datoEn={rep + 0.2} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      <Caja x={540} y={c.y}>
        <div style={{width: 800, height: 420, boxSizing: 'border-box', background: TINTA, border: `10px solid ${CAL}`, color: CAL, padding: '22px 40px', position: 'relative', overflow: 'hidden'}}>
          <div style={{fontFamily: ANTON, fontSize: 56, color: AMARILLO, lineHeight: 1.15}}>JUGADA BAJO REVISIÓN</div>
          {fila(1, rev + 0.55)}
          {fila(2, dos + 0.35)}
          <div style={{position: 'absolute', left: 0, right: 0, height: 7, top: 100 + c.linea * 290, background: AMARILLO, opacity: 0.8}} />
        </div>
      </Caja>
      <Caja x={560} y={1225} s={c.s} r={-4}><Rotulo t={62}>SÍ ES LA NFL</Rotulo></Caja>
    </Marco>
  );
};
