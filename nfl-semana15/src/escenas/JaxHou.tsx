import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Gorra} from '../componentes/Dibujos';

const ID = 'jax_hou';
export const JaxHou: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const g = cue(ID, 'gorrita');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', cue(ID, 'aseguró') - 0.2);
    tl.to(s, {ay: -0.45, as: 1.25, ary: 0.3, duration: 0.4}, g - 0.5)
      .to(s, {ay: -0.58, duration: 0.08, yoyo: true, repeat: 1}, g + 0.22)
      .to(s, {ary: 1.0, duration: 0.5, ease: 'sine.inOut'}, g + 0.7)
      .to(s, {ary: -0.4, duration: 0.6, ease: 'sine.inOut'}, g + 1.2);
  });
  const c = useEstado({y: -400, r: -30}, (tl, s) => {
    tl.to(s, {y: 862, duration: 0.5, ease: 'bounce.out'}, g - 0.15).to(s, {r: -5, duration: 0.45}, g - 0.1);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.55} dato="HOUSTON: 1 DE 13 EN TERCER DOWN" datoEn={cue(ID, 'Pocos')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {c.y > -300 ? <Caja x={545} y={c.y} r={c.r}><Gorra color="#006778" borde="#d7a22a" l1="CAMPEÓN" l2="AFC SUR" /></Caja> : null}
    </Marco>
  );
};
