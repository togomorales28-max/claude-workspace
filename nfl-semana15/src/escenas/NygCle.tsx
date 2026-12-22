import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {ease} from '../lib/gsap';
import {AMARILLO, TINTA} from '../lib/marca';

const ID = 'nyg_cle';
/** La cara de un aficionado de los Giants aprendiendo a sonreír. */
export const NygCle: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const si = cue(ID, 'aficionados');
  const son = cue(ID, 'sonreír');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', cue(ID, 'derrotaron'));
    aparta(tl, s, si - 0.3);
  });
  const c = useEstado({s: 0, curva: -70, ojo: 1, r: 0}, (tl, s) => {
    tl.to(s, {s: 1, duration: 0.4, ease: 'back.out(1.6)'}, si - 0.15)
      .to(s, {curva: -20, duration: 0.3}, son - 0.35)
      .to(s, {curva: 95, duration: 0.7, ease: 'elastic.out(1,0.6)'}, son)
      .to(s, {ojo: 0.1, duration: 0.07, yoyo: true, repeat: 1}, son + 0.75)
      .to(s, {r: 7, duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut'}, son + 0.3);
  });
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.55} dato="ABDUL CARTER: 10 TACLEADAS" datoEn={1.3} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {c.s > 0 ? (
        <Caja x={540} y={1010} s={c.s * 0.95} r={c.r}>
          <svg width={560} height={560} viewBox="0 0 560 560" style={{overflow: 'visible', display: 'block'}}>
            <g stroke={TINTA} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
              <circle cx={280} cy={290} r={225} fill={AMARILLO} />
              <path d="M66 250C70 90 170 30 280 30s210 60 214 220C380 200 180 200 66 250Z" fill="#0b2f8a" />
              <path d="M60 252c140-60 300-60 440 0" fill="none" stroke="#a71930" strokeWidth={26} />
              <circle cx={280} cy={30} r={24} fill="#a71930" />
              <ellipse cx={200} cy={310} rx={20} ry={30 * c.ojo} fill={TINTA} />
              <ellipse cx={360} cy={310} rx={20} ry={30 * c.ojo} fill={TINTA} />
              <path d={`M175 ${410 - c.curva * 0.25}Q280 ${410 + c.curva} 385 ${410 - c.curva * 0.25}${c.curva > 40 ? 'Z' : ''}`} fill={c.curva > 40 ? '#fff' : 'none'} />
              {c.curva < 0 ? <path d="M390 340q24 40 0 54q-24-14 0-54Z" fill="#7cc6ee" strokeWidth={8} /> : null}
            </g>
          </svg>
        </Caja>
      ) : null}
      <Caja x={540} y={1300} s={ease(t, son + 0.25, 0.3, 'back.out(2)')}><Rotulo t={46}>LÍDERES DEL ESTE · 8-5-1</Rotulo></Caja>
    </Marco>
  );
};
