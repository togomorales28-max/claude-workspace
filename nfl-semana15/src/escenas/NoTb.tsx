import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {Barco} from '../componentes/Dibujos';
import {ease} from '../lib/gsap';
import {segmento} from '../lib/tiempo';

const ID = 'no_tb';
const ola = (t: number, y: number, a: number, f: number) => `M-60 1920V${y}` + Array.from({length: 25}, (_, i) => `L${i * 50 - 60} ${y + Math.sin(i * 0.75 + t * f) * a}`).join('') + 'V1920Z';
/** El barco de Tampa se va a pique. */
export const NoTb: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const st = cue(ID, 'Saints');
  const hun = cue(ID, 'hundir');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    gana(tl, s, 'a', st, {as: 1.15});
    aparta(tl, s, st + 1.05, {ax: -4.7});
  });
  const mar = ease(t, st + 0.95, 0.5, 'power3.out');
  const dur = segmento(ID)!.dur;
  const k = Math.max(0, Math.min(1, (t - hun + 0.1) / (dur - hun - 0.1)));
  const y = 1150 + (1 - mar) * 900;
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.6} dato="5 ROBOS DE BALÓN DE LOS SAINTS" datoEn={cue(ID, 'agradecerle')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {mar > 0 ? (
        <>
          <svg width={1080} height={1920} style={{position: 'absolute'}}><path d={ola(t, y - 40, 16, 2.6)} fill="#0f5f86" /></svg>
          <Caja x={540 + (1 - mar) * -700} y={965 + Math.sin(t * 3) * 8 + k * k * 430} r={Math.sin(t * 2.4) * 3 + k * 38}><Barco color="#b30b0b" vela="#d50a0a" /></Caja>
          <svg width={1080} height={1920} style={{position: 'absolute'}}>
            <path d={ola(t + 2, y + 50, 20, 3.1)} fill="#0b4a6b" stroke="#0d1210" strokeWidth={8} />
            {k > 0 ? Array.from({length: 12}, (_, i) => { const q = (t * 1.4 + i * 0.31) % 1; return <circle key={i} cx={420 + ((i * 71) % 260)} cy={y + 190 - q * 170} r={9 + (i % 4) * 6} fill="none" stroke="#cfe8f2" strokeWidth={6} opacity={k * (1 - q)} />; }) : null}
          </svg>
        </>
      ) : null}
    </Marco>
  );
};
