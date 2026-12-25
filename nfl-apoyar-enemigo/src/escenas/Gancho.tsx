import {Caja, Campo, Marco, Rotulo, Titular} from '../componentes/Base';
import {Confeti, Rayos, Regalo, Tele} from '../componentes/Dibujos';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {ease} from '../lib/gsap';
import {CAL} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'gancho';
const PS = Object.values(PARTIDOS);
const NAVIDAD = ['#c8102e', '#ffd21f', '#f6f3ea', '#0c7a43'];

/** Tres regalos que se abren con un duelo adentro, y la tele que ya tiene dueño. */
export const Gancho: React.FC = () => {
  const t = useT();
  const tres = cue(ID, 'tres') - 0.05;
  const asi = cue(ID, 'Así') - 0.12;
  const due = cue(ID, 'dueño') - 0.05;
  if (t >= asi) {
    const k = ease(t, asi, 0.35, 'back.out(1.3)');
    const i = Math.floor((t - asi) / 0.55) % 3;
    const p = PS[i];
    const g = ease(((t - asi) % 0.55) / 0.55, 0, 0.6);
    return (
      <Marco id={ID} fondo={<Campo a="#0c5a3a" b="#0c5a3a" corte={120} luz={0.85} />}>
        <Titular y={210} t={112} en={asi + 0.1}>HOY LA TELE<br /><span style={{color: '#ffd21f'}}>TIENE DUEÑO</span></Titular>
        <Caja x={540} y={900} s={k}><Tele a={p.visita.panel} b={p.local.panel} /></Caja>
        <Escenario3D top={600} alto={560} cascos={[
          {equipo: p.visita, pose: {x: -1.02 - (1 - g) * 0.5, y: 0.1, ry: 0.9, s: 0.86 * k}},
          {equipo: p.local, pose: {x: 1.02 + (1 - g) * 0.5, y: 0.1, ry: -0.9, s: 0.86 * k}},
        ]} />
        <Caja x={540} y={1262} s={ease(t, due, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={70} fondo={CAL}>NO SE PRESTA EL CONTROL</Rotulo></Caja>
      </Marco>
    );
  }
  return (
    <Marco id={ID} fondo={<><Campo a="#a30f25" b="#a30f25" corte={120} luz={0.85} /><Rayos t={t} color="#ffd21f" o={0.16} /></>}>
      <Titular y={190} t={118} en={-1}>LA NFL NOS TRAJO<br /><span style={{color: '#ffd21f', fontSize: 150}}>3 REGALOS</span></Titular>
      {PS.map((p, i) => {
        const x = [280, 800, 540][i], y = [800, 800, 1165][i];
        const ab = ease(t, tres + i * 0.2, 0.4, 'back.out(1.6)');
        const tiembla = t < tres + i * 0.2 ? Math.sin(t * 26 + i * 2) * 3 * Math.min(1, t) : 0;
        return <Caja key={p.id} x={x} y={y} s={0.94} r={tiembla}><Regalo a={p.visita.panel} b={p.local.panel} abre={ab} /></Caja>;
      })}
      <Escenario3D top={0} alto={1920} cascos={PS.flatMap((p, i) => {
        const u = 1080 / 5.6;
        const x = ([280, 800, 540][i] - 540) / u, y = (960 - [800, 800, 1165][i]) / u;
        const ab = ease(t, tres + 0.05 + i * 0.2, 0.4, 'back.out(1.7)');
        return [{equipo: p.visita, pose: {x: x - 0.52, y: y - 0.1 + ab * 0.92, z: 0.2, ry: 0.7, rz: 0.12, s: 0.5 * ab}}, {equipo: p.local, pose: {x: x + 0.52, y: y - 0.1 + ab * 0.92, ry: -0.7, rz: -0.12, s: 0.5 * ab}}];
      })} />
      <Confeti t={t} en={tres} colores={NAVIDAD} n={80} />
    </Marco>
  );
};
