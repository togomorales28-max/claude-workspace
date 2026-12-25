import {Caja, Campo, Cartel, Marco, Rotulo, Tabla, Titular} from '../componentes/Base';
import {Enojo, Rayos} from '../componentes/Dibujos';
import {choque, poses, useDuelo} from '../componentes/duelo';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ} from '../data/equipos';
import {ease} from '../lib/gsap';
import {CAL} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'gb_chi';
const p = PARTIDOS.gb_chi;
/** Clásico de 1921, clasificación en vivo y la rivalidad de más de cien años. */
export const GbChi: React.FC = () => {
  const t = useT();
  const com = 0.12;
  const ant = cue(ID, 'antiguos') - 0.05;
  const pack = cue(ID, 'Packers') - 0.3;
  const play = cue(ID, 'playoffs');
  const bears = cue(ID, 'Bears') - 0.1;
  const llevan = cue(ID, 'Llevan') - 0.12;
  const cien = cue(ID, 'cien') - 0.1;
  const bien = cue(ID, 'bien');
  const s = useDuelo((tl, d) => choque(tl, d, 0.4));
  if (t >= llevan) {
    const f = Math.max(0, t - bien + 0.12);
    const c = t > bien - 0.12 ? Math.abs(Math.cos(f * 13)) * Math.exp(-f * 0.9) : 1;
    const k = ease(t, llevan, 0.35, 'back.out(1.5)');
    return (
      <Marco id={ID} dia="GB VS. CHI" fondo={<><Campo a={p.visita.panel} b={p.local.panel} luz={0.85} /><Rayos t={t} color="#fff" o={0.14} /></>}>
        <Titular y={262} t={190} en={cien}><span style={{color: '#ffd21f'}}>+100 AÑOS</span></Titular>
        <Escenario3D top={520} alto={800} cascos={[
          {equipo: p.visita, pose: {x: -1.05 - 0.6 * c, y: 0, ry: 1.25, rz: -0.14, s: 1.12 * k}},
          {equipo: p.local, pose: {x: 1.05 + 0.6 * c, y: 0, ry: -1.25, rz: 0.14, s: 1.12 * k}},
        ]} />
        {[260, 820].map((x, i) => <Caja key={x} x={x} y={630} s={ease(t, bien + i * 0.1, 0.22, 'back.out(3)') * (1 + 0.12 * Math.sin(t * 22 + i))}><Enojo w={160} /></Caja>)}
        <Caja x={540} y={1255} s={ease(t, bien + 0.05, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={70} fondo={CAL}>Y SIGUEN SIN HABLARSE</Rotulo></Caja>
      </Marco>
    );
  }
  const br = (a: number, b: number) => ease(t, a, 0.2) - ease(t, b, 0.2);
  const foco = t < bears ? EQ.GB : EQ.CHI;
  const desde = t < bears ? pack : bears;
  return (
    <Marco id={ID} dia="GB VS. CHI" fondo={<><Campo a={p.visita.panel} b={p.local.panel} luz={0.62} /></>}
      marcador={<><Cartel p={p} en={com} sale={pack} />
      <Tabla titulo="NFC NORTE" y={262} en={pack + 0.1} filas={[
        {eq: EQ.CHI, pg: 11, pp: 3, pos: 0, brillo: br(bears, 999), nota: t > bears ? 'DEFIENDE' : undefined},
        {eq: EQ.DET, pg: 11, pp: 3, pos: 1},
        {eq: EQ.MIN, pg: 10, pp: 4, pos: 2, apaga: 1},
        {eq: EQ.GB, pg: 8, pp: 6, pos: 3, brillo: br(pack + 0.4, bears), nota: t > play ? 'HOY, FUERA' : undefined},
      ]} />
      </>}>
      {t < pack ? <Escenario3D top={700} alto={620} cascos={poses(s, p.visita, p.local, t)} /> : null}
      {t < pack ? <Caja x={540} y={1240} s={ease(t, ant, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={64} fondo={CAL}>RIVALES DESDE 1921</Rotulo></Caja> : null}
      {t >= pack ? <Escenario3D top={905} alto={440} cascos={[{equipo: foco, pose: {x: 0, y: 0, ry: -0.8 + (1 - ease(t, desde, 0.45)) * 2.2 + Math.sin(t * 2) * 0.12, s: 0.98 * ease(t, desde, 0.3, 'back.out(1.6)')}}]} /> : null}
    </Marco>
  );
};
