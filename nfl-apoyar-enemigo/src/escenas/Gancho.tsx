import {AbsoluteFill} from 'remotion';
import {Caja, Campo, Marco, Rotulo, Titular} from '../componentes/Base';
import {Aviso, Camiseta, Confeti, Gota, Rayos} from '../componentes/Dibujos';
import {Escenario3D} from '../componentes/Escenario3D';
import {EQ} from '../data/equipos';
import {ease} from '../lib/gsap';
import {CAL} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'gancho';
const AVISOS = [['Compadre', 'salió del grupo', '#0076b6'], ['Mi primo', 'te bloqueó', '#7b3fa0'], ['Mi papá', 'te desheredó', '#c8102e']] as const;

/** Confesión: avisos de amigos perdidos, foco dramático, grito verde y camiseta escondida bajo el casco. */
export const Gancho: React.FC = () => {
  const t = useT();
  const ami = cue(ID, 'amistades');
  const osc = cue(ID, 'Lions', 0, 'fin') + 0.05;
  const va = cue(ID, 'Vamos') - 0.06;
  const corte = cue(ID, 'Bay', 0, 'fin') + 0.12;
  const tr = cue(ID, 'Tranquilos') - 0.12;
  const sube = cue(ID, 'seguir') - 0.25;
  const baja = cue(ID, 'explicar') - 0.02;
  const verde = t >= va && t < tr;
  const helado = t >= corte && t < tr;
  if (verde) {
    const k = ease(t, va, 0.35, 'back.out(2)');
    const mira = ease(t, corte + 0.25, 0.4);
    const tt = Math.min(t, corte);
    return (
      <Marco id={ID} fondo={<AbsoluteFill style={{filter: helado ? 'grayscale(1) brightness(.6)' : undefined}}><Campo a={EQ.GB.panel} b={EQ.GB.panel} corte={120} luz={1.15} /><Rayos t={tt * 3} color="#ffb612" o={0.55} /></AbsoluteFill>}>
        <AbsoluteFill style={{filter: helado ? 'grayscale(1)' : undefined}}>
          <Escenario3D top={300} alto={1000} cascos={[{equipo: EQ.GB, pose: {x: 0, y: (1 - k) * 2.4, ry: -0.5 + Math.sin(tt * 6) * 0.12, rz: helado ? 0 : Math.sin(tt * 18) * 0.07, s: 0.2 + 1.55 * k}}]} />
          <Confeti t={tt} en={va + 0.1} n={90} />
        </AbsoluteFill>
        {helado ? <Escenario3D top={820} alto={620} cascos={[{equipo: EQ.DET, pose: {x: 4.2 - 2.4 * mira, y: -0.3, ry: -0.75, rz: 0.12 * mira, s: 1.05}}]} /> : null}
        {helado ? <Caja x={540} y={330} s={ease(t, corte + 0.1, 0.3, 'back.out(2)')}><Rotulo t={74} fondo={CAL}>(SILENCIO INCÓMODO)</Rotulo></Caja> : null}
      </Marco>
    );
  }
  if (t >= tr) {
    const cae = ease(t, tr, 0.4, 'back.out(1.4)');
    const alza = ease(t, sube, 0.28, 'back.out(1.6)') - ease(t, baja, 0.18, 'power3.in');
    const golpe = t > baja + 0.18 ? Math.exp(-(t - baja - 0.18) * 7) * Math.sin((t - baja) * 50) * 12 : 0;
    return (
      <Marco id={ID} fondo={<Campo a={EQ.DET.panel} b={EQ.DET.panel} corte={120} luz={0.8} />}>
        <AbsoluteFill style={{transform: `translateY(${golpe}px)`}}>
          <Caja x={540} y={975} s={cae} r={-2}><Camiseta w={700} /></Caja>
          <Escenario3D top={0} alto={1920} cascos={[{equipo: EQ.DET, pose: {x: Math.sin(t * 2.4) * 0.05, y: 0.58 + (1 - cae) * 4 + alza * 1.95, ry: -0.42 + Math.sin(t * 2.2) * 0.22, rz: alza * 0.16, s: 1.72}}]} />
        </AbsoluteFill>
        <Titular y={205} t={92} en={tr + 0.15} sale={sube}>AQUÍ NO HAY NADA</Titular>
        <Titular y={205} t={92} en={baja + 0.12} color="#ffd21f">NO VIERON NADA</Titular>
        <Caja x={860} y={470} s={ease(t, sube, 0.25, 'back.out(2)')} r={12}><Gota w={96} /></Caja>
      </Marco>
    );
  }
  const foco = ease(t, osc, 0.35);
  return (
    <Marco id={ID} fondo={<><Campo a={EQ.DET.panel} b={EQ.DET.panel} corte={120} luz={0.85} /><Rayos t={t} color="#b0b7bc" o={0.16} /></>}>
      <Escenario3D top={440} alto={820} cascos={[{equipo: EQ.DET, pose: {x: 0, y: 0.1 - 0.14 * foco, ry: -0.75 + 0.62 * foco + Math.sin(t * 2) * 0.1 * (1 - foco), rx: 0.1 * foco, s: 1.55 + 0.25 * foco}}]} />
      {foco > 0 ? <AbsoluteFill style={{opacity: foco, background: 'radial-gradient(circle at 540px 830px, rgba(2,8,12,0) 300px, rgba(2,8,12,.93) 620px)'}} /> : null}
      {foco > 0 ? <Caja x={830} y={560 + 150 * ease(t, osc + 0.25, 0.7, 'power1.in')} s={foco}><Gota w={84} /></Caja> : null}
      {foco < 1 ? <div style={{opacity: 1 - foco}}><Titular y={200} t={128} en={-1}>HOY ME TOCA<br /><span style={{color: '#ffb612', fontSize: 108}}>APOYAR A MI ENEMIGO</span></Titular></div> : null}
      {t < osc + 0.1 ? AVISOS.map(([q, w, c], i) => {
        const k = ease(t, ami - 0.35 + i * 0.42, 0.28, 'back.out(1.7)');
        return <div key={q} style={{position: 'absolute', left: 140, top: 905 + i * 118, opacity: Math.min(1, k * 3) * (1 - foco), transform: `translateX(${(1 - k) * 500}px) rotate(${i % 2 ? 1.2 : -1.2}deg)`}}><Aviso quien={q} que={w} color={c} /></div>;
      }) : null}
    </Marco>
  );
};
