import {Caja, Campo, Marcador, Marco, Rotulo} from '../componentes/Base';
import {Escenario3D} from '../componentes/Escenario3D';
import {aparta, choque, gana, poses, useDuelo} from '../componentes/duelo';
import {PARTIDOS} from '../data/episodio';
import {useEstado} from '../lib/gsap';
import {cue, useT} from '../lib/tiempo';
import {ease} from '../lib/gsap';
import {BARLOW, TINTA, ANTON} from '../lib/marca';

const ID = 'den_lv';
const latido = (x: number, amp: number) => {
  const q = ((x % 230) + 230) % 230;
  if (q > 60 && q < 78) return -amp * 0.22 * Math.sin(((q - 60) / 18) * Math.PI);
  if (q >= 92 && q < 100) return amp * 0.25 * ((q - 92) / 8);
  if (q >= 100 && q < 112) return amp * 0.25 - amp * 1.25 * ((q - 100) / 12);
  if (q >= 112 && q < 126) return -amp + amp * 1.4 * ((q - 112) / 14);
  if (q >= 126 && q < 134) return amp * 0.4 * (1 - (q - 126) / 8);
  if (q > 150 && q < 182) return -amp * 0.28 * Math.sin(((q - 150) / 32) * Math.PI);
  return 0;
};
/** Tarde tranquila, según el electrocardiograma. */
export const DenLv: React.FC = () => {
  const t = useT();
  const p = PARTIDOS[ID];
  const si = cue(ID, 'Si');
  const tran = cue(ID, 'tranquila');
  const dudo = cue(ID, 'dudo');
  const s = useDuelo((tl, s) => {
    choque(tl, s);
    choque(tl, s, 0.9);
    gana(tl, s, 'a', cue(ID, 'solo'));
    aparta(tl, s, si - 0.15, {ax: 0, ay: 0.55, as: 0.92});
  });
  const c = useEstado({s: 0, amp: 40, bpm: 72}, (tl, s) => {
    tl.to(s, {s: 1, duration: 0.35}, si).to(s, {amp: 12, bpm: 60, duration: 0.3}, tran).to(s, {amp: 125, bpm: 187, duration: 0.3, ease: 'power4.in'}, dudo - 0.2);
  });
  const pts = Array.from({length: 226}, (_, i) => `${i * 4},${130 + latido(i * 4 + t * 420, c.amp)}`).join(' ');
  const mal = c.bpm > 120;
  return (
    <Marco id={ID} dia={p.dia} fondo={<Campo a={p.a.panel} b={p.b.panel} />} marcador={<Marcador p={p} revela={0.6} dato="TD DE FRANKLIN A 40 SEGUNDOS DEL FINAL" datoEn={cue(ID, 'sobrevivió')} />}>
      <Escenario3D top={655} alto={680} cascos={poses(s, p.a, p.b, t)} />
      {c.s > 0 ? (
        <Caja x={540} y={1120} s={c.s}>
          <div style={{width: 920, height: 270, background: TINTA, border: '9px solid #f6f3ea', boxSizing: 'border-box', position: 'relative', overflow: 'hidden'}}>
            <svg width={902} height={252} style={{position: 'absolute'}}>
              {Array.from({length: 18}, (_, i) => <line key={i} x1={i * 52} x2={i * 52} y1={0} y2={252} stroke="#26332e" strokeWidth={3} />)}
              {Array.from({length: 5}, (_, i) => <line key={i} y1={i * 52} y2={i * 52} x1={0} x2={902} stroke="#26332e" strokeWidth={3} />)}
              <polyline points={pts} fill="none" stroke={mal ? '#ff4b3e' : '#5fe08a'} strokeWidth={9} strokeLinejoin="round" />
            </svg>
            <div style={{position: 'absolute', right: 0, top: 0, background: TINTA, padding: '4px 20px 6px 24px', fontFamily: ANTON, fontSize: 74, lineHeight: 1.15, color: mal ? '#ff4b3e' : '#5fe08a', textAlign: 'right'}}>{Math.round(c.bpm)}<span style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 34, marginLeft: 10}}>LPM</span></div>
          </div>
        </Caja>
      ) : null}
      <Caja x={280} y={1245} s={ease(t, dudo, 0.25, 'back.out(2)')} r={-3}><Rotulo t={46}>AFICIONADO DE DENVER</Rotulo></Caja>
    </Marco>
  );
};
