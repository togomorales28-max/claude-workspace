import {AbsoluteFill} from 'remotion';
import {Caja, Campo, Marco, Titular} from '../componentes/Base';
import {Sofa} from '../componentes/Dibujos';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ, type Equipo} from '../data/equipos';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'despedida';
const PS = Object.values(PARTIDOS);

/** Los tres carteles a la vez, el sillón, la quiniela y la firma del canal. */
export const Despedida: React.FC = () => {
  const t = useT();
  const tres = cue(ID, 'tres') - 0.2;
  const seis = cue(ID, 'seis');
  const cero = cue(ID, 'cero') - 0.25;
  const sil = cue(ID, 'sillón');
  const aho = cue(ID, 'Ahora') - 0.12;
  const gan = cue(ID, 'ganadores');
  const firma = cue(ID, 'comentarios', 0, 'fin') + 0.3;
  if (t >= firma) {
    const a = ease(t, firma, 0.3, 'back.out(1.5)');
    const b = ease(t, firma + 0.1, 0.3, 'back.out(1.5)');
    return (
      <AbsoluteFill style={{background: AMARILLO, alignItems: 'center', justifyContent: 'center', color: TINTA}}>
        <div style={{textAlign: 'center', transform: `translateY(-60px) scale(${1 + (t - firma) * 0.015})`}}>
          <div style={{fontFamily: ANTON, fontSize: 158, lineHeight: 1.1, transform: `translateX(${(1 - a) * -1100}px)`}}>CURIOSIDADES</div>
          <div style={{fontFamily: ANTON, fontSize: 330, lineHeight: 1.1, color: AMARILLO, background: TINTA, display: 'inline-block', padding: '0 50px 14px', transform: `translateX(${(1 - b) * 1100}px)`}}>NFL</div>
          <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 60, marginTop: 34, opacity: ease(t, firma + 0.3, 0.25)}}>COMENTA TUS 3 GANADORES</div>
        </div>
      </AbsoluteFill>
    );
  }
  if (t >= aho) {
    // la palomita brinca de un equipo a otro: nadie se decide
    const paso = Math.floor(Math.max(0, t - gan) * 3.2);
    const on = (i: number, lado: number) => (t > gan && (paso + i) % 2 === lado ? ease(((t - gan) * 3.2) % 1, 0, 0.5) : 0);
    return (
      <Marco id={ID} fondo={<Campo a="#0c5a3a" b="#0c5a3a" corte={120} luz={0.8} />}>
        <Titular y={185} t={124} en={aho}>TUS <span style={{color: AMARILLO}}>3 GANADORES</span></Titular>
        {PS.map((p, i) => {
          const k = ease(t, aho + 0.12 + i * 0.12, 0.3, 'back.out(1.4)');
          const op = (e: Equipo, on: number) => (
            <div key={e.id} style={{flex: 1, height: 210, background: e.panel, color: e.tinta, border: `9px solid ${on > 0 ? AMARILLO : CAL}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 20, paddingLeft: 24, transform: `scale(${1 + 0.06 * on})`}}>
              <div style={{width: 84, height: 84, flexShrink: 0, background: CAL, border: `8px solid ${TINTA}`, boxSizing: 'border-box', position: 'relative'}}>
                {on > 0 ? <svg width={130} height={130} viewBox="0 0 100 100" style={{position: 'absolute', left: -14, top: -44, overflow: 'visible'}}><path d="M12 56l26 30L92 10" fill="none" stroke="#e01e2e" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - on} /></svg> : null}
              </div>
              <div style={{fontFamily: ANTON, fontSize: 60, lineHeight: 1.1}}>{e.nombre.toUpperCase()}</div>
            </div>
          );
          return (
            <div key={p.id} style={{position: 'absolute', left: 65, width: 950, top: 390 + i * 285, transform: `translateX(${(1 - k) * (i % 2 ? 1100 : -1100)}px) scale(${1 + 0.03 * Math.max(0, Math.sin((t - gan) * 9 - i)) * (t > gan && t < gan + 0.9 ? 1 : 0)})`}}>
              <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 44, color: '#fff', marginBottom: 4}}>{p.hora} {p.ampm} · CENTRO DE MÉXICO</div>
              <div style={{display: 'flex', gap: 18}}>{op(p.visita, on(i, 0))}{op(p.local, on(i, 1))}</div>
            </div>
          );
        })}
      </Marco>
    );
  }
  if (t >= cero) {
    const k = ease(t, cero, 0.35, 'back.out(1.2)');
    return (
      <Marco id={ID} fondo={<Campo a="#0b4f78" b="#0b4f78" corte={120} luz={0.9} />}>
        <Titular y={230} t={250} en={cero + 0.1}><span style={{color: AMARILLO}}>0</span></Titular>
        <Titular y={520} t={128} en={cero + 0.2}>EXCUSAS</Titular>
        <Caja x={540} y={1090 + (1 - k) * 900}><Sofa /></Caja>
        <Escenario3D top={660} alto={620} cascos={[EQ.BUF, EQ.SEA, EQ.CHI].map((equipo, i) => ({equipo, pose: {x: (i - 1) * 1.45, y: -0.12 - (1 - k) * 4 + Math.max(0, Math.sin((t - sil) * 11 - i)) * (t > sil && t < sil + 0.8 ? 0.16 : 0), ry: -0.5 + Math.sin(t * 2.4 + i) * 0.2, s: 0.78}}))} />
      </Marco>
    );
  }
  // tres enfrentamientos simultáneos: filas de 340 px; 5.6 unidades = 1080 px
  const fila = (i: number) => 420 + i * 345;
  const u = 1080 / 5.6;
  return (
    <Marco id={ID} fondo={<Campo a="#12211c" b="#12211c" corte={120} luz={1} />}>
      {PS.map((p, i) => {
        const k = ease(t, 0.12 + i * 0.12, 0.35, 'power3.out');
        return (
          <div key={p.id} style={{position: 'absolute', left: 30, width: 1020, height: 320, top: fila(i) - 160, transform: `translateX(${(1 - k) * (i % 2 ? 1100 : -1100)}px)`, border: `8px solid ${CAL}`, boxSizing: 'border-box', background: `linear-gradient(100deg, ${p.visita.panel} 49.8%, ${p.local.panel} 50%)`}}>
            <div style={{position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) scale(${ease(t, tres + i * 0.12, 0.3, 'back.out(2)')})`, background: AMARILLO, color: TINTA, border: `8px solid ${TINTA}`, textAlign: 'center', padding: '0 18px 8px', whiteSpace: 'nowrap'}}>
              <div style={{fontFamily: ANTON, fontSize: 64, lineHeight: 1.2}}>{p.hora} {p.ampm}</div>
              <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 30, lineHeight: 1}}>CENTRO DE MÉXICO</div>
            </div>
          </div>
        );
      })}
      <Escenario3D top={0} alto={1920} cascos={PS.flatMap((p, i) => {
        const y = (960 - fila(i)) / u;
        const k = ease(t, 0.2 + i * 0.12, 0.4, 'back.out(1.4)');
        const salto = Math.max(0, Math.sin((t - seis) * 10 - i * 0.7)) * (t > seis && t < seis + 0.7 ? 0.12 : 0);
        return [
          {equipo: p.visita, pose: {x: -1.72 - (1 - k) * 3, y: y + salto, ry: 0.85, s: 0.74}},
          {equipo: p.local, pose: {x: 1.72 + (1 - k) * 3, y: y + salto, ry: -0.85, s: 0.74}},
        ];
      })} />
    </Marco>
  );
};
