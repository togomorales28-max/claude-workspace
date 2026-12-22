import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Calendario} from '../componentes/Dibujos';

const ID = 'sf_lac';
export const SfLac: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const fin = cue(ID, 'viernes');
  const los = cue(ID, 'Los');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', cue(ID, 'metió'));
    aparta(tl, s, los - 0.05, {ax: -1.75, as: 0.8, ary: 0.9});
  });
  const c = useEstado({x: 1700, hoja: 0, s: 1}, (tl, s) => {
    tl.to(s, {x: 700, duration: 0.45, ease: 'back.out(1.2)'}, los)
      .to(s, {hoja: 1, duration: 0.28, ease: 'power2.in'}, fin - 0.12)
      .to(s, {s: 1.12, duration: 0.12, yoyo: true, repeat: 1}, fin + 0.14);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.6} dato="PURDY: 3 PASES DE TD" datoEn={cue(ID, 'hizo')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      <Caja x={c.x} y={1010} s={0.98 * c.s} r={3}>
        {c.hoja > 0.97 ? <Calendario arriba="POR FIN" grande="VIERNES" tam={128} /> : <Calendario arriba="TODAVÍA ES" grande="JUEVES" tam={140} hoja={c.hoja} />}
      </Caja>
    </Marco>
  );
};
