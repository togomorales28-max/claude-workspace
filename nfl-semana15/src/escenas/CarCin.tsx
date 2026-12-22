import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Cereal, Gorra} from '../componentes/Dibujos';

const ID = 'car_cin';
/** Desayuno de campeones. */
export const CarCin: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const des = cue(ID, 'desayunaron');
  const met = cue(ID, 'metieron');
  const cam = cue(ID, 'campeones');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    aparta(tl, s, des - 0.35, {ax: -1.6, as: 0.95, bx: 4.7});
    tl.to(s, {bx: 1.42, duration: 0.3}, met - 0.35);
    gana(tl, s, 'a', met, {as: 1.35});
    tl.to(s, {ay: -0.5, as: 1.2, duration: 0.35}, cam - 0.4);
  });
  const c = useEstado({x: 1500, y: 960, r: 20, g: -500}, (tl, s) => {
    tl.to(s, {x: 735, r: 5, duration: 0.45, ease: 'back.out(1.3)'}, des - 0.1)
      .to(s, {r: -5, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut'}, des + 0.4)
      .to(s, {x: 1600, r: 60, duration: 0.3, ease: 'power2.in'}, met - 0.4)
      .to(s, {g: 875, duration: 0.4, ease: 'bounce.out'}, cam);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={met - 0.1} dato="BRYCE YOUNG: 4 TD Y 340 YARDAS" datoEn={met + 0.9} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      <Caja x={c.x} y={c.y} r={c.r}><Cereal color="#0085ca" /></Caja>
      {c.g > 0 ? <Caja x={552} y={c.g} s={0.95} r={-4}><Gorra color="#101820" borde="#0085ca" l1="CAMPEÓN" l2="NFC SUR" /></Caja> : null}
    </Marco>
  );
};
