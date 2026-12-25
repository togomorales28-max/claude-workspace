import {Caja, Campo, Marco, Rotulo, Titular} from '../componentes/Base';
import {Confeti, Rayos, Tele} from '../componentes/Dibujos';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'gancho';
const PS = Object.values(PARTIDOS);

/** Los tres duelos del día y la tele que ya tiene dueño. */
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
  // tres duelos: filas de 258 px; 5.6 unidades = 1080 px
  const fila = (i: number) => 655 + i * 258;
  const u = 1080 / 5.6;
  const sube = (i: number) => ease(t, 0.05 + i * 0.14, 0.4, 'back.out(1.5)');
  return (
    <Marco id={ID} fondo={<><Campo a="#0b2f55" b="#0b2f55" corte={120} luz={0.9} /><Rayos t={t} color={AMARILLO} o={0.14} /></>}>
      <Titular y={185} t={190} en={-1}><span style={{color: AMARILLO}}>3 PARTIDAZOS</span></Titular>
      <Titular y={405} t={96} en={-1}>HOY EN LA NFL</Titular>
      {PS.map((p, i) => (
        <div key={p.id} style={{position: 'absolute', left: 60, width: 960, height: 240, top: fila(i) - 120, border: `8px solid ${CAL}`, boxSizing: 'border-box', background: `linear-gradient(100deg, ${p.visita.panel} 49.8%, ${p.local.panel} 50%)`}}>
          <div style={{position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) scale(${1 + 0.16 * Math.exp(-Math.max(0, t - tres - i * 0.16) * 6) * (t > tres + i * 0.16 ? 1 : 0)})`, background: AMARILLO, color: TINTA, border: `8px solid ${TINTA}`, fontFamily: ANTON, fontSize: 84, lineHeight: 1.1, padding: '0 24px 10px'}}>VS</div>
        </div>
      ))}
      <Escenario3D top={0} alto={1920} cascos={PS.flatMap((p, i) => {
        const y = (960 - fila(i)) / u, k = sube(i);
        const brinca = Math.max(0, Math.sin((t - tres - i * 0.16) * 9)) * (t > tres + i * 0.16 && t < tres + i * 0.16 + 0.35 ? 0.14 : 0);
        return [
          {equipo: p.visita, pose: {x: -1.5 - (1 - k) * 2.4, y: y + brinca, ry: 0.85, s: 0.58}},
          {equipo: p.local, pose: {x: 1.5 + (1 - k) * 2.4, y: y + brinca, ry: -0.85, s: 0.58}},
        ];
      })} />
      <Confeti t={t} en={tres} colores={[AMARILLO, CAL, '#0076b6', '#c8102e']} n={60} />
    </Marco>
  );
};
