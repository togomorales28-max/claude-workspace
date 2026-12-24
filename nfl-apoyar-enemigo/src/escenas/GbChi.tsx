import {Caja, Campo, Cartel, Marco, Rotulo, Tabla, Titular} from '../componentes/Base';
import {Confeti, Contrato, Rayos} from '../componentes/Dibujos';
import {choque, poses, useDuelo} from '../componentes/duelo';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ} from '../data/equipos';
import {ease} from '../lib/gsap';
import {CAL} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'gb_chi';
const p = PARTIDOS.gb_chi;
/** Clásico de 1921, clasificación en vivo y contrato de aficionado temporal. */
export const GbChi: React.FC = () => {
  const t = useT();
  const com = cue(ID, 'comenzamos') - 0.15;
  const ant = cue(ID, 'antiguos') - 0.05;
  const pack = cue(ID, 'Packers') - 0.3;
  const play = cue(ID, 'playoffs');
  const bears = cue(ID, 'Bears') - 0.1;
  const lions = cue(ID, 'Lions') - 0.1;
  const once = cue(ID, 'once');
  const der = cue(ID, 'derrota');
  const mar = cue(ID, 'maravilla');
  const asi = cue(ID, 'Así') - 0.12;
  const green = cue(ID, 'Green', 1);
  const pero = cue(ID, 'Pero') - 0.12;
  const hor = cue(ID, 'horitas');
  const dig = cue(ID, 'dignidad');
  const s = useDuelo((tl, d) => choque(tl, d, com));
  if (t >= pero) {
    const k = ease(t, pero, 0.4, 'back.out(1.3)');
    return (
      <Marco id={ID} dia="GB VS. CHI" fondo={<Campo a={EQ.GB.panel} b={EQ.DET.panel} luz={0.7} />}>
        <Caja x={530} y={820 + (1 - k) * 1300} r={-2.5 + (1 - k) * 20}><Contrato k={[1, ease(t, hor - 0.35, 0.35), ease(t, hor + 0.35, 0.3), ease(t, dig - 0.15, 0.3)]} sello={ease(t, dig + 0.35, 0.16, 'power3.in')} /></Caja>
      </Marco>
    );
  }
  if (t >= asi) {
    const q = ease(t, green - 0.1, 0.42, 'bounce.out');
    const gira = ease(t, green + 0.9, 0.5);
    return (
      <Marco id={ID} dia="GB VS. CHI" fondo={<><Campo a={EQ.GB.panel} b={EQ.GB.panel} corte={120} luz={1} /><Rayos t={t} color="#ffb612" o={0.3} /></>}>
        <Titular y={270} t={98} en={green}>MODO QUESO<br /><span style={{color: '#ffb612'}}>ACTIVADO</span></Titular>
        <Escenario3D top={420} alto={960} cascos={[{equipo: EQ.DET, queso: q, pose: {x: 0, y: -0.55, ry: -0.75 + gira * 0.7 + Math.sin(t * 2) * 0.05, rx: 0.12, s: 1.6 * ease(t, asi, 0.35, 'back.out(1.5)')}}]} />
      </Marco>
    );
  }
  const cambio = ease(t, der + 0.35, 0.5, 'back.inOut(1.4)');
  const cae = t > der;
  const br = (a: number, b: number) => ease(t, a, 0.2) - ease(t, b, 0.2);
  const foco = t < bears ? EQ.GB : t < lions ? EQ.CHI : EQ.DET;
  const desde = t < bears ? pack : t < lions ? bears : lions;
  return (
    <Marco id={ID} dia="GB VS. CHI" fondo={<><Campo a={p.visita.panel} b={t > lions ? EQ.DET.panel : p.local.panel} luz={0.62} />{t > mar ? <Rayos t={t} color="#fff" o={0.14} /> : null}</>}
      marcador={<><Cartel p={p} en={com} sale={pack} />
      <Tabla titulo="NFC NORTE" y={262} en={pack + 0.1} filas={[
        {eq: EQ.CHI, pg: 11, pp: cae ? 4 : 3, pos: cambio, brillo: br(bears, lions), nota: cae ? 'SI PIERDE' : t > bears ? 'DEFIENDE' : undefined},
        {eq: EQ.DET, pg: 11, pp: 3, pos: 1 - cambio, brillo: ease(t, lions, 0.2), nota: t > mar ? '¡QUÉ BONITO!' : t > once ? 'TAMBIÉN 11' : undefined},
        {eq: EQ.MIN, pg: 10, pp: 4, pos: 2, apaga: 1},
        {eq: EQ.GB, pg: 8, pp: 6, pos: 3, brillo: br(pack + 0.4, bears), nota: t > play ? 'HOY, FUERA' : undefined},
      ]} />
      </>}>
      <Titular y={330} t={250} en={0.12} sale={com}><span style={{color: '#ffd21f'}}>3</span></Titular>
      <Titular y={620} t={150} en={0.3} sale={com}>PARTIDAZOS<br />HOY</Titular>
      {t < pack ? <Escenario3D top={700} alto={620} cascos={poses(s, p.visita, p.local, t)} /> : null}
      {t < pack ? <Caja x={540} y={1240} s={ease(t, ant, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={64} fondo={CAL}>RIVALES DESDE 1921</Rotulo></Caja> : null}
      {t >= pack ? <Escenario3D top={905} alto={440} cascos={[{equipo: foco, pose: {x: 0, y: 0, ry: -0.8 + (1 - ease(t, desde, 0.45)) * 2.2 + Math.sin(t * 2) * 0.12, s: 0.98 * ease(t, desde, 0.3, 'back.out(1.6)')}}]} /> : null}
      <Confeti t={t} en={mar} colores={['#0076b6', '#b0b7bc', '#ffffff']} />
    </Marco>
  );
};
