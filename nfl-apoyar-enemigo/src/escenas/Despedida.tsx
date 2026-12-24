import {AbsoluteFill} from 'remotion';
import {Campo, Marco, Titular} from '../componentes/Base';
import {Gota, Rayos} from '../componentes/Dibujos';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ, type Equipo} from '../data/equipos';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'despedida';
const PS = Object.values(PARTIDOS);

/** Los tres carteles a la vez, crisis de identidad, quiniela y confesión final con firma del canal. */
export const Despedida: React.FC = () => {
  const t = useT();
  const tres = cue(ID, 'tres') - 0.2;
  const seis = cue(ID, 'seis');
  const afi = cue(ID, 'aficionado') - 0.15;
  const cri = cue(ID, 'crisis');
  const aho = cue(ID, 'Ahora') - 0.12;
  const gan = cue(ID, 'ganadores');
  const gb = cue(ID, 'Green');
  const que = cue(ID, 'Qué', 1) - 0.15;
  const firma = cue(ID, 'eso', 0, 'fin') + 0.4;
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
  if (t >= que) {
    const z = ease(t, que, 1.6, 'power1.out');
    return (
      <Marco id={ID} fondo={<AbsoluteFill style={{background: '#04121c'}} />}>
        <Escenario3D top={360} alto={960} cascos={[
          {equipo: EQ.DET, pose: {x: -0.55, y: 0, ry: 0.25 - 0.45 * z, rx: 0.12 + 0.16 * z, rz: -0.1 * z, s: 1.4 + 0.1 * z}},
          {equipo: EQ.GB, pose: {x: 1.75, y: -0.35, z: -1.6, ry: -0.6, s: 0.9}},
        ]} />
        <AbsoluteFill style={{background: 'radial-gradient(circle at 460px 830px, rgba(2,8,12,0) 330px, rgba(2,8,12,.8) 760px)'}} />
        <div style={{position: 'absolute', left: 590, top: 760 + 330 * (((t - que) * 0.7) % 1), opacity: 1 - (((t - que) * 0.7) % 1)}}><Gota w={64} /></div>
      </Marco>
    );
  }
  if (t >= aho) {
    const sale = ease(t, gb + 0.75, 0.5, 'back.out(1.3)');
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
              <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 44, color: '#fff', marginBottom: 4}}>{p.hora} {p.ampm} SONORA</div>
              <div style={{display: 'flex', gap: 18}}>{op(p.visita, i === 0 ? ease(t, gb, 0.35) : 0)}{op(p.local, 0)}</div>
            </div>
          );
        })}
        {sale > 0 ? <Escenario3D top={640} alto={700} cascos={[{equipo: EQ.DET, pose: {x: 4.6 - 3 * sale, y: -0.4, ry: -0.75, rz: 0.1, s: 1.35}}]} /> : null}
      </Marco>
    );
  }
  if (t >= afi) {
    const v = Math.max(0, t - cri + 0.25);
    const esGB = v > 0 && Math.floor(v * 4.2) % 2 === 1;
    const g = ease((v * 4.2) % 1, 0, 0.6);
    const pose = {x: 0, y: 0, ry: -0.5 + (v > 0 ? (1 - g) * 1.7 : 0), rz: Math.sin(t * 9) * 0.05, s: 1.72 * ease(t, afi, 0.35, 'back.out(1.5)')};
    return (
      <Marco id={ID} fondo={<><Campo a={esGB ? EQ.GB.panel : EQ.DET.panel} b={esGB ? EQ.GB.panel : EQ.DET.panel} corte={120} luz={0.9} /><Rayos t={v * 4} color={esGB ? '#ffb612' : '#b0b7bc'} o={0.3} /></>}>
        <Titular y={230} t={140} en={cri - 0.1}>¿QUIÉN SOY?</Titular>
        <Escenario3D top={400} alto={920} cascos={[{equipo: EQ.DET, pose: {...pose, s: esGB ? 0 : pose.s}}, {equipo: EQ.GB, pose: {...pose, s: esGB ? pose.s : 0}}]} />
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
              <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 32, lineHeight: 1}}>SONORA</div>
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
