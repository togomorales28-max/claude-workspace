import {Caja, Campo, Cartel, Marco, Rotulo, Titular} from '../componentes/Base';
import {Fregadero, Rayos} from '../componentes/Dibujos';
import {choque, poses, useDuelo} from '../componentes/duelo';
import {Escenario3D} from '../componentes/Escenario3D';
import {PARTIDOS} from '../data/episodio';
import {EQ, type Equipo} from '../data/equipos';
import {ease} from '../lib/gsap';
import {AMARILLO, ANTON, BARLOW, CAL, TINTA} from '../lib/marca';
import {cue, useT} from '../lib/tiempo';

const ID = 'buf_den';
const p = PARTIDOS.buf_den;

const Resultado: React.FC<{a: Equipo; pa: number; b: Equipo; pb: number; en: number; pie: string; pieEn: number}> = ({a, pa, b, pb, en, pie, pieEn}) => {
  const t = useT();
  const k = ease(t, en, 0.35, 'back.out(1.4)');
  const n = ease(t, en + 0.1, 0.6);
  return (
    <div style={{position: 'absolute', left: 70, width: 940, top: 290, transform: `translateX(${(1 - k) * 1100}px)`}}>
      <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 46, color: '#fff', marginBottom: 12}}>SEMANA 15 · FINAL</div>
      <div style={{display: 'flex', border: `9px solid ${CAL}`, boxShadow: `0 14px 0 ${TINTA}`}}>
        {([[a, pa], [b, pb]] as const).map(([e, x], i) => (
          <div key={e.id} style={{flex: 1, background: e.panel, color: e.tinta, textAlign: 'center', padding: '14px 0 22px', opacity: i ? 1 - 0.35 * ease(t, en + 0.7, 0.3) : 1}}>
            <div style={{fontFamily: ANTON, fontSize: 70, lineHeight: 1.2}}>{e.nombre.toUpperCase()}</div>
            <div style={{fontFamily: ANTON, fontSize: 210, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums'}}>{Math.round(x * n)}</div>
          </div>
        ))}
      </div>
      <div style={{textAlign: 'center', marginTop: -6, transform: `scale(${ease(t, pieEn, 0.25, 'back.out(2.4)')}) rotate(-2deg)`}}><span style={{display: 'inline-block', fontFamily: ANTON, fontSize: 72, background: AMARILLO, color: TINTA, border: `8px solid ${TINTA}`, padding: '2px 30px 12px'}}>{pie}</span></div>
    </div>
  );
};

/** Duelo de sembrados 1 y 2, bloques 23-5, resultados previos y la negociación de los platos. */
export const BufDen: React.FC = () => {
  const t = useT();
  const fin = cue(ID, 'final') - 0.05;
  const buf = cue(ID, 'Buffalo');
  const entre = cue(ID, 'Entre') - 0.1;
  const vein = cue(ID, 'veintitrés');
  const cin = cue(ID, 'cinco');
  const bills = cue(ID, 'Bills') - 0.3;
  const racha = cue(ID, 'racha');
  const mien = cue(ID, 'mientras') - 0.08;
  const punt = cue(ID, 'puntito');
  const asi = cue(ID, 'Así') - 0.12;
  const plat = cue(ID, 'platos');
  const neg = cue(ID, 'negociando');
  const porq = cue(ID, 'porque') - 0.05;
  const perder = cue(ID, 'perder');
  const s = useDuelo((tl, d) => { choque(tl, d, 0.35); choque(tl, d, buf - 0.1); });
  const s2 = useDuelo((tl, d) => choque(tl, d, porq + 0.05));
  if (t >= porq) return (
    <Marco id={ID} dia="BUF VS. DEN" fondo={<><Campo a={p.visita.panel} b={p.local.panel} luz={0.8} /><Rayos t={t} color="#fff" o={0.16} /></>}>
      <Titular y={270} t={150} en={porq}>3:30 PM<br /><span style={{color: AMARILLO, fontSize: 104}}>CENTRO DE MÉXICO</span></Titular>
      <Escenario3D top={600} alto={680} cascos={poses(s2, p.visita, p.local, t)} />
      <Caja x={540} y={1235} s={ease(t, perder - 0.1, 0.25, 'back.out(2)')} r={-2}><Rotulo t={68} fondo={CAL}>PROHIBIDO PARPADEAR</Rotulo></Caja>
    </Marco>
  );
  if (t >= asi) {
    const n = 2 + 9 * ease(t, plat - 0.5, 1.1, 'none');
    return (
      <Marco id={ID} dia="BUF VS. DEN" fondo={<Campo a="#0085ca" b="#0085ca" corte={120} luz={0.72} />}>
        <Caja x={540} y={930} s={ease(t, asi, 0.35, 'back.out(1.3)')}><Fregadero n={n} t={t} /></Caja>
        {t > neg - 0.1 ? <Caja x={540} y={455} s={ease(t, neg - 0.1, 0.28, 'back.out(1.8)')} r={-2}>
          <div style={{background: CAL, border: `9px solid ${TINTA}`, padding: '18px 44px 26px', textAlign: 'center', color: TINTA}}>
            <div style={{fontFamily: BARLOW, fontWeight: 800, fontSize: 48}}>PROPUESTA FORMAL</div>
            <div style={{fontFamily: ANTON, fontSize: 76, lineHeight: 1.2}}>1 PARTIDO = 1 SEMANA<br />LAVANDO YO</div>
          </div>
        </Caja> : <Titular y={300} t={110} en={asi + 0.1}>MIENTRAS TANTO,<br />EN LA COCINA…</Titular>}
      </Marco>
    );
  }
  if (t >= mien) {
    const z = ease(t, punt - 0.05, 0.3, 'back.out(2)');
    return (
      <Marco id={ID} dia="BUF VS. DEN" fondo={<Campo a={EQ.DEN.panel} b="#1a1a1a" luz={0.6} />}>
        <Resultado a={EQ.DEN} pa={31} b={EQ.LV} pb={30} en={mien} pie="POR 1 MISERABLE PUNTITO" pieEn={punt - 0.3} />
        <Escenario3D top={825} alto={560} cascos={[{equipo: EQ.DEN, pose: {x: 0, y: 0, ry: -0.6 + Math.sin(t * 2) * 0.1, rz: z * Math.sin(t * 34) * 0.05, s: 1.25 * ease(t, mien, 0.35, 'back.out(1.5)')}}]} />
      </Marco>
    );
  }
  if (t >= bills) {
    const g = ease(t, racha, 0.45, 'power2.in');
    return (
      <Marco id={ID} dia="BUF VS. DEN" fondo={<Campo a={EQ.BUF.panel} b={EQ.CHI.panel} luz={0.6} />}>
        <Resultado a={EQ.BUF} pa={34} b={EQ.CHI} pb={28} en={bills} pie="ADIÓS, RACHA" pieEn={racha} />
        <Escenario3D top={825} alto={560} cascos={[
          {equipo: EQ.BUF, pose: {x: -1.25 + 1.25 * g, y: 0, ry: 0.8, rz: -0.2 * Math.sin(Math.PI * g), s: 1.12 * ease(t, bills, 0.35, 'back.out(1.5)')}},
          {equipo: EQ.CHI, pose: {x: 1.3 + 5 * ease(t, racha + 0.3, 0.6), y: 0.8 * ease(t, racha + 0.3, 0.6), ry: -0.8, rz: -6 * ease(t, racha + 0.3, 0.7), s: 1.05 * ease(t, bills, 0.35, 'back.out(1.5)')}},
        ]} />
      </Marco>
    );
  }
  const g = Math.round(23 * ease(t, vein - 0.35, 0.85, 'none'));
  const d = Math.round(5 * ease(t, cin - 0.2, 0.5, 'none'));
  return (
    <Marco id={ID} dia="BUF VS. DEN" fondo={<Campo a={p.visita.panel} b={p.local.panel} luz={0.66} />} marcador={<Cartel p={p} en={0.15} sale={entre} />}>
      {t < entre ? <Escenario3D top={700} alto={620} cascos={poses(s, p.visita, p.local, t)} /> : null}
      {t < entre ? <Caja x={540} y={1240} s={ease(t, fin, 0.25, 'back.out(2.2)')} r={-3}><Rotulo t={60} fondo={CAL}>LOS DOS MEJORES DE LA AFC</Rotulo></Caja> : null}
      {t >= entre ? (
        <>
          <div style={{position: 'absolute', top: 270, width: 1080, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 36, fontFamily: ANTON, fontVariantNumeric: 'tabular-nums', WebkitTextStroke: `16px ${TINTA}`, paintOrder: 'stroke', transform: `scale(${ease(t, entre, 0.3, 'back.out(1.6)')})`}}>
            <span style={{fontSize: 330, lineHeight: 1.1, color: AMARILLO}}>{g}</span><span style={{fontSize: 200, color: '#fff'}}>-</span><span style={{fontSize: 330, lineHeight: 1.1, color: '#fff'}}>{d}</span>
          </div>
          <div style={{position: 'absolute', top: 660, left: 90, width: 900, display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 14}}>
            {Array.from({length: 28}, (_, i) => {
              const gana = i < 23;
              const on = gana ? i < g : i - 23 < d;
              const eq = i < 12 ? EQ.BUF : EQ.DEN;
              return <div key={i} style={{height: 128, boxSizing: 'border-box', border: `7px solid ${TINTA}`, background: on ? (gana ? eq.panel : '#c8102e') : 'rgba(0,0,0,.35)', color: '#fff', fontFamily: ANTON, fontSize: gana ? 56 : 80, lineHeight: gana ? '110px' : '104px', textAlign: 'center', transform: `scale(${on ? 1 : 0.86})`}}>{on ? (gana ? eq.id : 'X') : ''}</div>;
            })}
          </div>
        </>
      ) : null}
    </Marco>
  );
};
