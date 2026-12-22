import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, segmento, useT} from '../lib/tiempo';
import {Calendario} from '../componentes/Dibujos';
import {ease} from '../lib/gsap';

const ID = 'dal_lar';
const HOJAS = ['2026', '2027', '2028', '2029', '2030', '2034', '2041', '2058', '2079', '2099'];
/** "El próximo año sí". Y el siguiente. Y el otro. */
export const DalLar: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const ya = cue(ID, 'alguien');
  const prox = cue(ID, 'próximo');
  const tope = segmento(ID)!.dur - 0.75;
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'b', cue(ID, 'Dallas') + 0.1);
    aparta(tl, s, ya - 0.2, {bx: 4.7, ax: -4.7, ay: 0, arz: 0});
    tl.to(s, {ax: -1.7, as: 0.92, ary: 0.9, duration: 0.4}, ya + 0.1).to(s, {arz: 0.2, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 9}, prox);
  });
  const x = useEstado({x: 1600, n: 0, s: 1}, (tl, s) => {
    tl.to(s, {x: 715, duration: 0.45, ease: 'back.out(1.2)'}, ya + 0.1)
      .to(s, {n: HOJAS.length - 1.001, duration: tope - prox + 0.2, ease: 'power2.in'}, prox - 0.2)
      .to(s, {s: 1.1, duration: 0.12, yoyo: true, repeat: 1}, tope);
  });
  const i = Math.floor(x.n);
  const h = x.n - i;
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.55} dato="DALLAS: ELIMINADO DE PLAYOFFS" datoEn={cue(ID, 'seguramente')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      <Caja x={x.x} y={1005} s={x.s} r={3}><Calendario arriba="ESTE SÍ" grande={HOJAS[i]} sigue={HOJAS[Math.min(i + 1, HOJAS.length - 1)]} tam={190} hoja={i < HOJAS.length - 1 ? h : 0} /></Caja>
      <Caja x={540} y={1300} s={ease(t, tope, 0.3, 'back.out(2)')}><Rotulo t={48}>AHORA SÍ ES EL BUENO</Rotulo></Caja>
    </Marco>
  );
};
