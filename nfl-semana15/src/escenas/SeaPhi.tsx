import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {AbsoluteFill} from 'remotion';
import {Pluma} from '../componentes/Dibujos';
import {ease} from '../lib/gsap';
import {segmento} from '../lib/tiempo';

const ID = 'sea_phi';
/** Pelea de pájaros; luego se apaga la luz y cae una pluma. */
export const SeaPhi: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const res = cue(ID, 'resulta') - 0.1;
  const fin = segmento(ID)!.dur;
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    choque(tl, s, cue(ID, 'batalla') - 0.25);
    choque(tl, s, cue(ID, 'pájaros') - 0.3);
    gana(tl, s, 'a', res, {ax: -4.7, as: 1, duration: 0.6});
  });
  const o = ease(t, res + 0.2, 0.6, 'power2.inOut');
  const k = Math.min(1, Math.max(0, (t - res - 0.15) / (fin - res - 0.3)));
  return (
    <Marco id={ID} dia={p.dia} fondo={<><Campo a={p.a.panel} b={p.b.panel} luz={0.8} /><AbsoluteFill style={{background: '#04100f', opacity: o * 0.72}} /></>} marcador={<Marcador p={p} revela={0.6} dato="SMITH-NJIGBA: 14 TD, RÉCORD DEL EQUIPO" datoEn={cue(ID, 'batalla')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {t > res ? (
        <>
          <AbsoluteFill style={{opacity: o, background: 'linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,.05))', clipPath: 'polygon(42% 30%,58% 30%,80% 66%,20% 66%)'}} />
          <div style={{position: 'absolute', left: 290, top: 1200, width: 500, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,.2)', opacity: o}} />
          <Caja x={540 + Math.sin(t * 2.3) * 120 * (1 - k * 0.6)} y={840 + k * 270} r={Math.cos(t * 2.3) * 32 + 14}><Pluma color="#2a7f86" w={190} /></Caja>
        </>
      ) : null}
      <Caja x={540} y={820} s={1 - ease(t, res, 0.2)} o={t > cue(ID, 'batalla') ? 1 - o : 0}><Rotulo t={80}>PÍO, PÍO</Rotulo></Caja>
    </Marco>
  );
};
