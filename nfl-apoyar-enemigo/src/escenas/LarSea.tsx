import {AbsoluteFill} from 'remotion';
import {Caja, Campo, Cartel, Marco, Rotulo, Tabla, Titular} from '../componentes/Base';
import {Boleto, Calendario, Corazon, Enojo, Rayos, Sofa} from '../componentes/Dibujos';
import {choque, poses, useDuelo} from '../componentes/duelo';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ} from '../data/equipos';
import {ease} from '../lib/gsap';
import {CAL} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'lar_sea';
const p = PARTIDOS.lar_sea;
/** Jalón por el boleto de comodín, calendario de la revancha y terapia de pareja. */
export const LarSea: React.FC = () => {
  const t = useT();
  const san = cue(ID, 'San') - 0.2;
  const div = cue(ID, 'división');
  const asi = cue(ID, 'así') - 0.05;
  const com = cue(ID, 'comodín');
  const pero = cue(ID, 'Pero') - 0.1;
  const inte = cue(ID, 'interesante');
  const estos = cue(ID, 'Estos', 1) - 0.15;
  const otra = cue(ID, 'otra');
  const ult = cue(ID, 'última');
  const osea = cue(ID, 'O') - 0.1;
  const odi = cue(ID, 'odiándose');
  const sem = cue(ID, 'en', 1) - 0.08;
  const arr = cue(ID, 'arreglar');
  const dif = cue(ID, 'diferencias');
  const s = useDuelo((tl, d) => choque(tl, d, 0.4));
  const dia = 'LAR VS. SEA';
  if (t >= sem) {
    const k = ease(t, sem, 0.4, 'back.out(1.2)');
    const cura = ease(t, arr, 0.6, 'power2.inOut');
    const junta = ease(t, dif, 0.5);
    return (
      <Marco id={ID} dia={dia} fondo={<Campo a="#3a7d6b" b="#3a7d6b" corte={120} luz={0.75} />}>
        <Titular y={265} t={118} en={sem}>TERAPIA DE PAREJA<br /><span style={{color: '#ffd21f', fontSize: 92}}>SEMANA 18</span></Titular>
        <Caja x={540} y={1085 + (1 - k) * 900}><Sofa /></Caja>
        <Escenario3D top={640} alto={640} cascos={[
          {equipo: p.visita, pose: {x: -1.35 + 0.22 * junta, y: -0.05 - (1 - k) * 4, ry: -0.75 + 1.35 * cura, rz: -0.1 * junta, s: 0.98}},
          {equipo: p.local, pose: {x: 1.35 - 0.22 * junta, y: -0.05 - (1 - k) * 4, ry: 0.75 - 1.35 * cura, rz: 0.1 * junta, s: 0.98}},
        ]} />
        <Caja x={540} y={665} s={ease(t, sem + 0.25, 0.3, 'back.out(2)') * (1 + junta * 0.15 * Math.sin(t * 12))}><Corazon w={190} roto={1 - cura} /></Caja>
      </Marco>
    );
  }
  if (t >= osea) {
    const f = Math.max(0, t - odi + 0.15);
    const c = t > odi - 0.15 ? Math.abs(Math.cos(f * 13)) * Math.exp(-f * 0.9) : 1;
    return (
      <Marco id={ID} dia={dia} fondo={<><Campo a="#8f1212" b="#5c0b0b" luz={0.9} /><Rayos t={t * 2} color="#ff5a1f" o={0.3} /></>}>
        <Titular y={280} t={150} en={osea + 0.1} sale={odi}>SI HOY…</Titular>
        <Titular y={280} t={150} en={odi}><span style={{color: '#ffd21f'}}>¡SE ODIAN!</span></Titular>
        <Escenario3D top={520} alto={800} cascos={[
          {equipo: p.visita, pose: {x: -1.12 - 0.75 * c, y: 0, ry: 1.25, rz: -0.18, s: 1.2 * ease(t, osea, 0.3, 'back.out(1.5)')}},
          {equipo: p.local, pose: {x: 1.12 + 0.75 * c, y: 0, ry: -1.25, rz: 0.18, s: 1.2 * ease(t, osea, 0.3, 'back.out(1.5)')}},
        ]} />
        {[[250, 640], [830, 640]].map(([x, y], i) => <Caja key={i} x={x} y={y} s={ease(t, odi + i * 0.1, 0.22, 'back.out(3)') * (1 + 0.12 * Math.sin(t * 22 + i))}><Enojo w={170} /></Caja>)}
      </Marco>
    );
  }
  if (t >= estos) return (
    <Marco id={ID} dia={dia} fondo={<Campo a={EQ.LAR.casco} b={p.local.panel} luz={0.55} />}>
      <Caja x={540} y={580} s={ease(t, estos, 0.35, 'back.out(1.4)') * 1.25}><Calendario arriba="SEMANA" grande="16" sigueArriba="SEMANA" sigue="18" hoja={ease(t, otra - 0.1, 0.55, 'power2.in')} tam={250} /></Caja>
      <Escenario3D top={880} alto={420} cascos={[
        {equipo: p.visita, pose: {x: -1.5, y: 0, ry: 0.9 + Math.sin(t * 2) * 0.08, s: 0.95 * ease(t, estos + 0.1, 0.3, 'back.out(1.5)')}},
        {equipo: p.local, pose: {x: 1.5, y: 0, ry: -0.9 + Math.sin(t * 2.2) * 0.08, s: 0.95 * ease(t, estos + 0.2, 0.3, 'back.out(1.5)')}},
      ]} />
      <Caja x={540} y={1262} s={ease(t, ult, 0.25, 'back.out(2)')} r={-2}><Rotulo t={66}>LA REVANCHA</Rotulo></Caja>
    </Marco>
  );
  if (t >= pero) {
    const z = ease(t, pero, 0.9, 'power2.out');
    return (
      <Marco id={ID} dia={dia} fondo={<AbsoluteFill style={{background: '#050b14'}}><Rayos t={t} color="#003594" o={0.45} /></AbsoluteFill>}>
        <Titular y={300} t={170} en={inte - 0.05}><span style={{color: '#ffd21f'}}>OJO AQUÍ</span></Titular>
        <Escenario3D top={520} alto={800} cascos={[
          {equipo: p.visita, pose: {x: -1.25, y: 0, ry: 0.7 - 0.55 * z, rx: 0.1, s: 0.8 + 0.4 * z}},
          {equipo: p.local, pose: {x: 1.25, y: 0, ry: -0.7 + 0.55 * z, rx: 0.1, s: 0.8 + 0.4 * z}},
        ]} />
      </Marco>
    );
  }
  if (t >= asi) {
    const j = Math.sin((t - asi) * 7) * 0.32;
    const k = ease(t, asi, 0.35, 'back.out(1.4)');
    return (
      <Marco id={ID} dia={dia} fondo={<Campo a={EQ.LAR.casco} b={p.local.panel} luz={0.78} />}>
        <Titular y={275} t={120} en={asi + 0.1}>LOS DOS<br />LO QUIEREN</Titular>
        <Escenario3D top={600} alto={720} cascos={[
          {equipo: p.visita, pose: {x: -1.55 + j * 0.8 - (1 - k) * 3, y: -0.25, ry: 0.95, rz: 0.16 + j * 0.4, s: 1.05}},
          {equipo: p.local, pose: {x: 1.55 + j * 0.8 + (1 - k) * 3, y: -0.25, ry: -0.95, rz: -0.16 + j * 0.4, s: 1.05}},
        ]} />
        <Caja x={540 + j * 190} y={800 - 130 * ease(t, com, 0.3, 'back.out(2)')} r={j * 16} s={k * (0.92 + 0.28 * ease(t, com, 0.3, 'back.out(2)'))}><Boleto /></Caja>
      </Marco>
    );
  }
  return (
    <Marco id={ID} dia={dia} fondo={<Campo a={t > san ? EQ.SF.panel : EQ.LAR.casco} b={p.local.panel} luz={0.66} />} marcador={<><Cartel p={p} en={0.15} sale={san} />
      <Tabla titulo="NFC OESTE" y={262} en={san + 0.1} filas={[
        {eq: EQ.SF, pg: 13, pp: 1, pos: 0, brillo: ease(t, div - 0.1, 0.2), nota: t > div - 0.1 ? 'CAMPEÓN' : undefined},
        {eq: EQ.SEA, pg: 9, pp: 5, pos: 1},
        {eq: EQ.LAR, pg: 8, pp: 6, pos: 2},
        {eq: EQ.ARI, pg: 4, pp: 10, pos: 3, apaga: 1},
      ]} />
      </>}>
      {t < san ? <Escenario3D top={700} alto={620} cascos={poses(s, p.visita, p.local, t)} /> : null}
      {t >= san ? <Escenario3D top={905} alto={440} cascos={[{equipo: EQ.SF, pose: {x: 0, y: 0, ry: -0.7 + (1 - ease(t, san, 0.5)) * 2.4, s: ease(t, san, 0.3, 'back.out(1.6)')}}]} /> : null}
      {t < san ? <Caja x={540} y={1240} s={ease(t, 1.1, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={62} fondo={CAL}>PARA CERRAR LA NOCHE</Rotulo></Caja> : null}
    </Marco>
  );
};
