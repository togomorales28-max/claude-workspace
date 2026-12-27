// Los planos del video. Cada uno recibe u = segundos desde que empieza, d = duración, t = segundo absoluto.
import type {ReactNode} from 'react';
import {AMARILLO, ANTON, BC, G, LED, ORO, PLANOS, ROJO, TINTA, azar, back, cl, gs, inn, io, lineaGsap, mix, out, r, tiembla, type IdPlano} from './lib';
import {Casco} from './three/Casco';
import {Arco, Balon, Cadena, Caja, Cam, CanchaTactica, Destello, Estadio, Humo, Luces, Nube, Piso, Sombra, Texto3D, Trofeo} from './three/Mundo';
import {Abs, Calendario, Camiseta, Celular, Digitos, Etiqueta, Fila, KCJ, Matriz, Pop, Rotulo, SFJ, Sello, Tablero} from './ui';

type Fn = (u: number, d: number, t: number) => ReactNode;
export type Plano = {fondo?: string; env?: number; retro?: boolean; a3d?: Fn; dom?: Fn; detras?: Fn};
const F = {
  oro: 'radial-gradient(circle at 50% 40%, #7a5215 0%, #2b1a06 48%, #060402 100%)',
  rojo: 'radial-gradient(circle at 50% 40%, #9c1024 0%, #36060f 48%, #070203 100%)',
  negro: 'radial-gradient(circle at 50% 40%, #2b2f38 0%, #0e1015 50%, #030405 100%)',
  noche: 'radial-gradient(circle at 50% 35%, #1a2436 0%, #090d16 50%, #020306 100%)',
  toxico: 'radial-gradient(circle at 50% 42%, #1f5a2c 0%, #0a2411 45%, #020603 100%)',
  sepia: 'radial-gradient(circle at 50% 42%, #a9854e 0%, #533b1c 55%, #1a1107 100%)',
  lluvia: 'linear-gradient(180deg, #2a3440 0%, #131a22 55%, #05080b 100%)',
};
const ini = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini])) as Record<IdPlano, number>;
const Rayos: React.FC<{g: number; op?: number; c?: string}> = ({g, op = 0.14, c = '#fff'}) => <div style={{position: 'absolute', left: -700, top: -450, width: 2480, height: 2480, opacity: op, background: `repeating-conic-gradient(from ${g}deg, ${c} 0 7deg, transparent 7deg 24deg)`, maskImage: 'radial-gradient(circle, #000 5%, transparent 58%)', WebkitMaskImage: 'radial-gradient(circle, #000 5%, transparent 58%)'}} />;
/** reflectores de estadio que barren el fondo */
const Focos: React.FC<{t: number; c?: string; op?: number}> = ({t, c = '#ffe2ae', op = 0.34}) => <>{[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', left: 540 + (i - 1.5) * 330 - 230, top: -260, width: 460, height: 1900, opacity: op, transformOrigin: '50% 0', transform: `rotate(${(1.5 - i) * 9 + 9 * Math.sin(t * 0.9 + i * 1.7)}deg)`, background: `linear-gradient(180deg, ${c}, transparent 82%)`, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)', filter: 'blur(16px)'}} />)}</>;
const Lluvia: React.FC<{t: number}> = ({t}) => <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: 90}, (_, i) => { const y = ((azar(i) + t * (1.5 + azar(i + 4))) % 1) * 2100 - 100, x = azar(i + 9) * 1200 - 60; return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 70} stroke="#bcd3e6" strokeWidth={2 + azar(i) * 2} opacity={0.2 + azar(i + 2) * 0.35} />; })}</svg>;
const Confeti: React.FC<{q: number; c: string[]; n?: number}> = ({q, c, n = 90}) => q <= 0 ? null : <>{Array.from({length: n}, (_, i) => <mesh key={i} position={[(azar(i) - 0.5) * 7, 4.6 - q * (1.8 + azar(i + 3) * 2) + azar(i + 20) * 4, -1.5 + azar(i + 8) * 4]} rotation={[q * 7 * azar(i), q * 6, i]}><planeGeometry args={[0.1, 0.17]} /><meshBasicMaterial color={c[i % c.length]} side={2} /></mesh>)}</>;
const Titular: React.FC<{u: number; a?: number; y?: number; t: string; tam?: number; color?: string; giro?: number}> = ({u, a = 0.05, y = 240, t, tam = 130, color = '#fff', giro}) => <Abs y={y}><Pop u={u} a={a} desde={1.5}><Rotulo t={t} tam={tam} color={color} giro={giro} /></Pop></Abs>;
/** marcador electrónico de dos equipos */
const Marcador: React.FC<{sup: string; der?: ReactNode; a: [string, string, string]; b: [string, string, string]; u: number; brillo?: 0 | 1 | 2; y?: number; pie?: string; w?: number}> = ({sup, der, a, b, u, brillo = 0, y = 300, pie, w = 920}) => (
  <Abs y={y}><Tablero w={w} style={{transform: `perspective(1600px) rotateY(${mix(-26, -3, gs(u, 0, 0.8))}deg) rotateX(4deg) scale(${mix(0.8, 1, gs(u, 0, 0.45, 'back.out(1.6)'))})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, minHeight: 96}}><Matriz t={sup} tam={60} paso={5} color="#ffd9a0" />{der}</div>
    <Fila eq={a[0]} n={a[1]} color={a[2]} h={176} brillo={brillo === 1 ? 0.1 + 0.05 * Math.sin(u * 14) : 0} /><Fila eq={b[0]} n={b[1]} color={b[2]} h={176} brillo={brillo === 2 ? 0.1 + 0.05 * Math.sin(u * 14) : 0} />
    {pie ? <div style={{display: 'flex', justifyContent: 'center', marginTop: 14}}><Matriz t={pie} tam={50} paso={5} color="#9fb4c8" /></div> : null}
  </Tablero></Abs>
);
const SF = 'SAN FRANCISCO', KC = 'KANSAS CITY';
const Num: React.FC<{t: string; h?: number; color?: string}> = ({t, h = 92, color = '#ff4455'}) => <Digitos t={t} h={h} color={color} />;

/** remontada del Super Bowl 54: puntos y reloj reales de cada touchdown */
const PASOS = [{kc: 17, reloj: '6:13'}, {kc: 24, reloj: '2:44'}, {kc: 31, reloj: '1:12'}];

/* ---- serie ganadora del Super Bowl 58: yardas reales por jugada (13 jugadas, 75 yardas). La posición lateral es esquemática ---- */
const SERIE: [number, number, 'p' | 'c'][] = [[72, 1, 'c'], [66, -9, 'p'], [66, 0, 'c'], [58, 7, 'c'], [61, 9, 'p'], [54, -7, 'p'], [41, 12, 'p'], [37, 9, 'p'], [32, 8, 'p'], [13, -1, 'c'], [10, 0, 'c'], [3, 1, 'p'], [-4, 13, 'p']];
const PTS = SERIE.map((q, i) => ({a: i ? SERIE[i - 1] : ([75, 0, 'c'] as [number, number, 'c']), b: q}));
const tactica = lineaGsap({n: 0, cx: -75, cy: 16, cz: 30, mx: -62}, (tl, s) => {
  tl.to(s, {n: 12, duration: 1.75, ease: 'power1.inOut'}, 0.1).to(s, {cx: -22, cy: 15, cz: 27, mx: -14, duration: 1.95, ease: 'power2.inOut'}, 0);
});
const balonEn = (n: number) => { const i = Math.min(12, Math.floor(n)), k = Math.min(1, n - i), {a, b} = PTS[i], h = b[2] === 'p' ? Math.max(1.6, Math.abs(a[0] - b[0]) * 0.32) : 0.5; return {p: [-mix(a[0], b[0], k), 0.9 + 4 * h * k * (1 - k), mix(a[1], b[1], k)] as [number, number, number], h}; };
const Serie: React.FC<{n: number}> = ({n}) => <>{PTS.map(({a, b}, i) => <Arco key={i} a={[-a[0], 0.35, a[1]]} b={[-b[0], 0.35, b[1]]} h={b[2] === 'p' ? Math.max(1.6, Math.abs(a[0] - b[0]) * 0.32) : 0.25} k={cl(n - i)} color={b[2] === 'p' ? '#ffd60a' : '#ff4a5e'} />)}{PTS.map(({b}, i) => n > i + 0.9 ? <mesh key={i} position={[-b[0], 0.15, b[1]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 1.05, 28]} /><meshBasicMaterial color="#fff" /></mesh> : null)}</>;

export const P: Record<IdPlano, Plano> = {
  /* ═══ ESCENA 1 · GANCHO ═══ */
  gancho: {
    fondo: F.oro, detras: (_u, _d, t) => <Focos t={t} />,
    a3d: (u, d, t) => { const k = gs(u, 0, d, 'power2.out'); return (<>
      <Cam p={[mix(-2.6, 0.5, k), mix(1.5, 0.75, k), mix(11.5, 8.6, k)]} m={[0, -0.35, 0]} /><Luces b="#ffc978" /><Piso y={-1.35} color="#ffb84d" op={0.55} s={11} />
      {Array.from({length: 6}, (_, i) => { const a = (i / 6) * 6.283 + 0.52 + t * 0.32; return <Trofeo key={i} p={[Math.cos(a) * 1.95, -1.35, Math.sin(a) * 1.95 - 0.2]} giro={-a + t} s={0.62 * gs(u, 0.05 + i * 0.07, 0.45, 'back.out(1.8)')} />; })}
      <Casco eq="SF" p={[0, 0.35 + 0.05 * Math.sin(t * 2), 0]} rot={[0.06, -0.95 + u * 0.3, 0]} s={mix(0.8, 1.02, gs(u, 0, 0.4, 'back.out(2)'))} /></>); },
    dom: (_u, _d, t) => (<Abs y={235} style={{gap: 34, alignItems: 'flex-end'}}><Pop u={t - G.trece + 0.05} desde={1.8}><div style={{textAlign: 'center'}}><Rotulo t="13" tam={270} color={AMARILLO} /><Etiqueta t="GANADOS" tam={44} /></div></Pop>{t > G.trece ? <Pop u={t - G.una + 0.05} desde={1.8}><div style={{textAlign: 'center'}}><Rotulo t="1" tam={270} /><Etiqueta t="PERDIDO" tam={44} fondo="#fff" /></div></Pop> : null}</Abs>),
  },
  mejores: {
    fondo: F.oro, detras: (u, _d, t) => <><Rayos g={u * 14} c={ORO} op={0.2} /><Focos t={t + 2} op={0.25} /></>,
    a3d: (u, d) => (<><Cam p={[mix(2.6, 1.3, u / d), -1.0, mix(5.4, 4.7, u / d)]} m={[0, -0.12, 0]} giro={-0.08} /><Luces b="#ffc978" i={1.2} /><Casco eq="SF" p={[0, 0.12, 0]} rot={[-0.08, 0.35 + u * 0.18, 0]} /><Destello p={[-0.6 + u * 0.8, 0.95, 0.75]} s={1.3} op={0.8 * Math.sin(cl(u / d) * 3.14)} color="#fff3d0" /></>),
    dom: (u) => <Titular u={u} t="LOS MÁS BRAVOS" tam={128} color={AMARILLO} />,
  },
  miedo: {
    fondo: F.negro,
    detras: (u) => <div style={{position: 'absolute', inset: 0, opacity: gs(u, 0.1, 0.8), background: 'radial-gradient(circle at 50% 24%, rgba(230,20,45,.95) 0%, rgba(110,5,20,.55) 32%, transparent 62%)'}} />,
    a3d: (u, _d, t) => { const k = gs(u, 0.1, 0.9), s = 0.035 * Math.sin(t * 47) * r(u, 0.4, 0.3); return (<><Cam p={[0, 0.1, mix(8.4, 7.7, r(u, 0, 2.2))]} m={[0, 0.15, 0]} /><Luces b="#ff2238" i={0.9} />
      <Casco eq="KC" p={[0, mix(-1.5, 1.45, k), -2.6]} rot={[0.22, 0.1 * Math.sin(t * 1.3), 0]} s={2.0} ojos="#ff2a2a" ojosI={1.7} />
      <Humo t={t} n={16} colores={['#d3122b', '#4a0510']} op={0.5 * k} radio={2.4} y={-0.9} alto={2.6} e={2.2} />
      <Casco eq="SF" p={[s, -1.0, 1.2]} rot={[0.12, 0.25 + s * 3, s]} s={0.62} /></>); },
  },
  doce: {
    fondo: F.rojo, detras: (u) => <Rayos g={-u * 18} op={0.16} />,
    a3d: (u, _d, t) => (<><Cam p={[mix(-2, 0.9, gs(u, 0, 1.6)), 0.4, 8.6]} m={[0, -0.25, 0]} giro={0.03 * tiembla(u, 0.16, 0.4)} /><Luces b="#ffb066" />
      <Texto3D s="+12" e={1.25} p={[0, 1.15, mix(7, 0, inn(r(u, 0, 0.16)))]} rot={[0.05, 0.22 * Math.sin(t * 1.5), 0]} metal={0.8} brillo={0.25} /><Texto3D s="AÑOS" e={0.78 * gs(u, 0.18, 0.3, 'back.out(2)')} p={[0, -0.55, 0.2]} rot={[0.05, -0.15 * Math.sin(t * 1.5), 0]} color="#ffffff" /></>),
    dom: (u) => <Abs y={1090}><Pop u={u} a={0.35}><Etiqueta t="SIN GANARLES" tam={78} fondo="#fff" /></Pop></Abs>,
  },
  toxica: {
    fondo: F.toxico,
    a3d: (u, d, t) => (<><Cam p={[mix(1.4, -0.6, u / d), 0.2, mix(7.4, 6.6, u / d)]} m={[0, -0.3, 0]} /><Luces b="#5dff86" /><Humo t={t} n={18} colores={['#46ff7e', '#9be35a']} op={0.5} radio={2.2} y={-1.5} />
      <Casco eq="SF" p={[-0.92, 0.1, 0]} rot={[0.05, 0.95, 0]} s={0.74} /><Casco eq="KC" p={[0.92, 0.1, 0]} rot={[0.05, -0.95, 0]} s={0.74} /></>),
    dom: (u) => <Abs y={250}><Pop u={u} a={0.1} el><svg width="330" height="300" viewBox="0 0 110 100"><defs><linearGradient id="cz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a70" /><stop offset="1" stopColor="#99081c" /></linearGradient></defs>{[-1, 1].map((k) => <g key={k} transform={`translate(${k * 7 * gs(u, 0.7, 0.25)} 0) rotate(${k * 9 * gs(u, 0.7, 0.25)} 55 95)`}><path d={k < 0 ? 'M55 95 C5 60 2 35 12 18 C24 2 46 6 55 26 L47 44 L60 58 L50 74 Z' : 'M55 95 C105 60 108 35 98 18 C86 2 64 6 55 26 L47 44 L60 58 L50 74 Z'} fill="url(#cz)" stroke="#05070b" strokeWidth="2.5" /></g>)}</svg></Pop></Abs>,
  },
  titulo: {
    fondo: F.toxico,
    detras: () => <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(168deg, rgba(190,16,38,.95) 0 49.6%, #fff 49.6% 50.4%, rgba(176,124,38,.95) 50.4%)'}} />,
    a3d: (u) => { const k = gs(u, 0, 0.35), s = 0.08 * tiembla(u, 0.24, 0.5, 50); return (<><Cam p={[s, 0.15 + s, 8.6]} m={[0, -0.2, 0]} /><Luces /><Casco eq="KC" p={[mix(-4, -0.62, k), 1.6, 0]} rot={[0.05, 0.7, 0]} s={0.8} /><Casco eq="SF" p={[mix(4, 0.62, k), -1.15, 0]} rot={[0.05, -0.7, 0]} s={0.8} /></>); },
    dom: (u) => (<><Abs y={690}><Pop u={u} a={0.1} desde={2}><Rotulo t="CHIEFS" tam={215} color="#fff" giro={-4} /></Pop></Abs><Abs y={880}><Pop u={u} a={0.18} desde={2}><Rotulo t="VS" tam={110} color={AMARILLO} giro={-4} /></Pop></Abs><Abs y={965}><Pop u={u} a={0.24} desde={2}><Rotulo t="49ERS" tam={215} color="#fff" giro={-4} /></Pop></Abs></>),
  },
  /* ═══ ESCENA 2 · EL ORIGEN ═══ */
  rebobina: {
    fondo: F.sepia, retro: true,
    dom: (u, _d, t) => { const T = G.a1971 + 0.55 - ini.rebobina, q = gs(u, 0.05, T, 'power2.inOut'), a = Math.round(mix(2026, 1971, q)), v = q > 0 && q < 1 ? 1 : 0; return (<>
      <Abs y={215} style={{justifyContent: 'space-between', width: 860, left: 110}}>{[0, 1].map((k) => <svg key={k} width="270" height="270" viewBox="-50 -50 100 100" style={{transform: `rotate(${-q * 1500}deg)`, filter: 'drop-shadow(0 14px 14px rgba(0,0,0,.5))'}}><circle r="47" fill="#241a0e" stroke="#0d0803" strokeWidth="3" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={27 * Math.cos(i * 1.2566)} cy={27 * Math.sin(i * 1.2566)} r="11.5" fill="#c49a5e" />)}<circle r="6" fill="#c49a5e" /></svg>)}</Abs>
      <Abs y={560}><div style={{filter: v ? `blur(${3 * Math.abs(Math.sin(u * 30))}px)` : undefined}}><Calendario arriba="REBOBINANDO ◀◀" grande={String(a)} hoja={v ? (u * 7) % 1 : 0} viejo={q > 0.5 ? 1 : 0} giro={-3 + 2 * Math.sin(t * 9) * v} w={720} tam={330} /></div></Abs></>); },
  },
  r1971: {
    fondo: F.sepia, retro: true, detras: (u) => <Rayos g={u * 10} c="#fff0c8" op={0.2} />,
    a3d: (u) => (<><Cam p={[0, 0.1, 9]} m={[0, 0, 0]} /><Luces a="#ffe7bd" b="#ffcf8a" /><Casco eq="KC" p={[mix(-3, -0.8, gs(u, 0, 0.4)), 2.1, 0]} rot={[0.05, 0.7 + u * 0.1, 0]} s={0.66} /><Casco eq="SF" p={[mix(3, 0.8, gs(u, 0, 0.4)), 2.1, 0]} rot={[0.05, -0.7 - u * 0.1, 0]} s={0.66} /></>),
    dom: (u, _d, t) => { const k = gs(t, G.n26 - 0.45, 0.5, 'power2.out'); return <Marcador u={u} y={640} sup="FINAL" der={<Matriz t="6 DIC 1971" tam={60} paso={5} color="#ffd9a0" />} a={[KC, String(Math.round(26 * k)).padStart(2, '0'), ROJO]} b={[SF, String(Math.round(17 * k)).padStart(2, '0'), ORO]} brillo={k >= 1 ? 1 : 0} />; },
  },
  cuatro: {
    fondo: F.oro, retro: true, detras: (_u, _d, t) => <Focos t={t} op={0.2} />,
    dom: (u) => (<><Titular u={u} t="4 AL HILO" tam={165} color={AMARILLO} y={235} /><Abs y={520} style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 34, width: 860, left: 110}}>{['1975', '1982', '1985', '1991'].map((a, i) => { const k = gs(u, 0.1 + i * 0.22, 0.32, 'back.out(1.9)'); return (
      <div key={a} style={{transform: `scale(${mix(0.2, 1, k)}) rotate(${[-4, 3, 3, -4][i]}deg)`, opacity: k > 0.02 ? 1 : 0, background: 'linear-gradient(160deg, #f4e7c4, #d3b578)', borderRadius: 16, padding: '24px 0 20px', textAlign: 'center', boxShadow: '0 26px 50px rgba(0,0,0,.55)', border: '6px solid #7c1420'}}><div style={{fontFamily: BC, fontWeight: 800, fontSize: 46, color: '#7c1420', letterSpacing: 4}}>GANA SF</div><div style={{fontFamily: ANTON, fontSize: 158, lineHeight: 1.15, color: TINTA}}>{a}</div></div>); })}</Abs></>),
  },
  normal: {
    fondo: 'linear-gradient(180deg, #ffb25a 0%, #e8743a 46%, #6d2417 47%, #1d0906 100%)',
    detras: (u) => <div style={{position: 'absolute', left: 240, top: 330 + u * 12, width: 600, height: 600, borderRadius: 300, background: 'linear-gradient(180deg, #ffe9a8, #ff8f4a)', boxShadow: '0 0 160px #ffca7a'}} />,
    a3d: (_u, _d, t) => (<><Cam p={[0, 0.5, 8.2]} m={[0, -0.2, 0]} /><Luces a="#ffe1b0" b="#ffb25a" /><Sombra p={[0, -1.05, 0]} s={3.6} /><Casco eq="SF" p={[0, 0.05 + 0.05 * Math.sin(t * 2.2), 0]} rot={[-0.06, 0.55 + 0.12 * Math.sin(t * 1.2), 0.05 * Math.sin(t * 2.2)]} s={1.05} />
      {[1, -1].map((k) => <mesh key={k} position={[0.18 + 0.3 * k, 0.02 + 0.05 * Math.sin(t * 2.2), 1.34 - 0.12 * k]} rotation={[0, 0.55, 0]}><boxGeometry args={[0.46, 0.27, 0.06]} /><meshPhysicalMaterial color="#07080b" roughness={0.08} clearcoat={1} /></mesh>)}</>),
    dom: (u) => <Titular u={u} t="TODO TRANQUILO" tam={138} />,
  },
  mandaron: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#ffcf8f" op={0.22} />,
    a3d: (u, d, t) => { const q = G.leyendas - ini.mandaron, c = gs(u, q - 0.1, 0.35, 'power2.in'), v = gs(u, d - 0.42, 0.4, 'power3.in'), go = 0.12 * tiembla(u, q + 0.25, 0.4, 30); return (<><Cam p={[mix(-1.2, 0.8, u / d), 0.9, 8.4]} m={[0, -0.25, 0]} giro={go * 0.2} /><Luces /><Piso y={-1.12} color="#ffcf8f" op={0.4} /><Sombra p={[0, -1.1, 0]} s={4} />
      <Caja p={[v * 7, -0.18 + go, 0]} rot={[0, mix(-0.45, -0.1, u / d) , -v * 0.25]} s={0.98} abre={1 - c} />
      {c < 1 ? <Casco eq="SF" p={[0, mix(1.55, -0.2, c), 0]} rot={[0.05, 0.4 + 0.08 * Math.sin(t * 3), 0]} s={mix(0.85, 0.6, c)} /> : null}</>); },
    dom: (u) => <Titular u={u} t="¡PAQUETE LISTO!" tam={132} color={AMARILLO} />,
  },
  /* ═══ ESCENA 3 · MONTANA ═══ */
  camiseta: {
    fondo: F.oro, detras: (_u, _d, t) => <Focos t={t} op={0.4} />,
    dom: (u, _d) => (<><Abs y={235}><Pop u={u} desde={1.5}><Rotulo t="1993" tam={190} color={AMARILLO} /></Pop></Abs><Abs y={500} style={{perspective: 1500}}><div style={{transform: `rotateY(${mix(-65, 14, gs(u, 0, 1.6))}deg) scale(${mix(0.85, 1, gs(u, 0, 0.6))})`}}><Camiseta num="16" nombre="MONTANA" w={740} {...SFJ} /></div></Abs></>),
  },
  cambio: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 20} />,
    dom: (u) => { const k = gs(u, 0.5, 0.75, 'power2.inOut') * 180, kc = k > 90; return (<><Titular u={u} t="INTERCAMBIO" tam={150} color={AMARILLO} /><Abs y={440} style={{perspective: 1700}}><div style={{width: 700, height: 860, borderRadius: 40, padding: 16, background: 'linear-gradient(135deg, #f6e7a8, #b8892b 25%, #fff3c4 48%, #a87820 72%, #f3dc92)', boxShadow: '0 50px 110px rgba(0,0,0,.7)', transform: `rotateY(${kc ? k - 180 : k}deg) rotateZ(${mix(-6, 3, gs(u, 0, 1))}deg)`}}>
      <div style={{height: '100%', borderRadius: 28, overflow: 'hidden', position: 'relative', background: kc ? 'radial-gradient(circle at 50% 38%, #ffcf52, #b26b0a 80%)' : 'radial-gradient(circle at 50% 38%, #e9c67a, #76521a 80%)', display: 'flex', justifyContent: 'center', paddingTop: 34}}><Camiseta num={kc ? '19' : '16'} nombre="MONTANA" w={540} {...(kc ? KCJ : SFJ)} />
        <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, background: TINTA, color: '#fff', fontFamily: ANTON, fontSize: 92, textAlign: 'center', lineHeight: 1.45, borderTop: `9px solid ${kc ? ROJO : ORO}`}}>{kc ? KC : SF}</div></div></div></Abs></>); },
  },
  trofeos: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} op={0.3} />,
    a3d: (u, d) => (<><Cam p={[mix(-1.6, 0.8, u / d), 0.8, 9.2]} m={[0, -0.15, 0]} /><Luces b="#ffc978" /><Piso y={-0.95} color="#ffb84d" op={0.4} s={11} />{[0, 1, 2, 3].map((i) => <Trofeo key={i} p={[(i - 1.5) * 0.84, -0.95, 0.1 * Math.abs(i - 1.5)]} s={0.78 * gs(u, 0.05 + i * 0.2, 0.35, 'back.out(2)')} giro={u + i} />)}{[0, 1, 2, 3].map((i) => <Destello key={i} p={[(i - 1.5) * 0.84, 0.7, 0.8]} s={2} color="#fff0c4" op={u > 0.12 + i * 0.2 ? 0.9 * (1 - r(u, 0.12 + i * 0.2, 0.5)) : 0} />)}</>),
    dom: (u) => (<><Titular u={u} t="4 SUPER BOWLS" tam={148} color={AMARILLO} /><Abs y={1165} style={{gap: 26}}>{['XVI', 'XIX', 'XXIII', 'XXIV'].map((s, i) => <Pop key={s} u={u} a={0.15 + i * 0.2}><Etiqueta t={s} tam={56} fondo="#fff" style={{minWidth: 150, textAlign: 'center'}} /></Pop>)}</Abs></>),
  },
  pregunta: {
    fondo: F.rojo, detras: (_u, _d, t) => <Focos t={t} c="#ffb0a0" op={0.25} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.3, 8.8]} m={[0, -0.3, 0]} /><Luces b="#ff8a7a" /><Casco eq="KC" p={[mix(-3, -0.78, gs(u, 0, 0.4)), 0.4, 0]} rot={[0.05, 0.95, 0]} s={0.85} /><Casco eq="SF" p={[mix(3, 0.95, gs(u, 0.1, 0.4)), -0.25, -0.4]} rot={[0.05, -0.95, 0.03 * Math.sin(t * 9)]} s={0.66} /></>),
    dom: (u) => (<><Titular u={u} t="LA REVANCHA" tam={155} color={AMARILLO} /><Abs y={1050}><Pop u={u} a={0.45}><Etiqueta t="11 DE SEPTIEMBRE DE 1994" tam={66} fondo="#fff" /></Pop></Abs></>),
  },
  gano24: {
    env: 0.55,
    a3d: (u, d) => (<><Cam p={[mix(9, 4, u / d), 5, 46]} m={[0, 5, 0]} fov={46} /><Luces i={0.8} /><Estadio /></>),
    dom: (u, _d, t) => { const k = gs(t, G.n24 - 0.12, 0.55, 'power2.out'); return (<><Marcador u={u} y={330} sup="FINAL · 1994" a={['MONTANA + KC', String(Math.round(24 * k)).padStart(2, '0'), ROJO]} b={['49ERS', String(Math.round(17 * k)).padStart(2, '0'), ORO]} brillo={k >= 1 ? 1 : 0} /><Abs y={960}>{t > G.fin3c - 0.1 ? <Sello t="¡TOMA!" u={t - G.fin3c + 0.1} tam={190} color={AMARILLO} /> : null}</Abs></>); },
  },
  valorar: {
    fondo: F.lluvia, detras: (_u, _d, t) => <Lluvia t={t} />,
    a3d: (u, d, t) => (<><Cam p={[0, 0.5, mix(8.4, 7.6, u / d)]} m={[0, -0.2, 0]} /><Luces a="#b9cce0" b="#7e9cc0" i={0.8} /><Sombra p={[0, -1.05, 0]} s={3.4} /><Nube p={[-0.6, 1.95, 0.6]} s={2.4} g={0.2} /><Nube p={[0.6, 2.05, 0.4]} s={2.6} g={1.4} /><Nube p={[0, 2.15, 0.8]} s={2.5} g={2.6} />
      <Casco eq="SF" p={[0, -0.25, 0]} rot={[0.42, 0.22 * Math.sin(t * 0.9), 0.05]} s={1.0} /></>),
    dom: (_u, _d, t) => <Abs y={1060}>{t > G.valorar ? <Sello t="LECCIÓN APRENDIDA" u={t - G.valorar} tam={108} color="#ffd60a" giro={-4} /> : null}</Abs>,
  },
  /* ═══ ESCENA 4 · LA ÚLTIMA VICTORIA ═══ */
  calendario: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} op={0.28} />,
    dom: (u, _d, t) => { const q = cl((t - G.lee + 0.35) / 0.35); return (<><Titular u={u} t="ANOTEN" tam={170} color={AMARILLO} /><Abs y={530}><Calendario arriba="OCTUBRE 2014" grande={q >= 1 ? '5' : String(1 + Math.floor(q * 4))} hoja={q > 0 && q < 1 ? (q * 4) % 1 : 0} w={720} tam={480} circulo={gs(t, G.lee + 0.15, 0.6, 'power2.inOut')} giro={mix(-9, -3, gs(u, 0, 0.6))} /></Abs></>); },
  },
  ultima: {
    env: 0.55,
    a3d: (u, d) => (<><Cam p={[mix(-8, -3, u / d), 5, 46]} m={[0, 5, 0]} fov={46} /><Luces i={0.8} /><Estadio zona="SAN FRANCISCO" color="#8d1220" /></>),
    dom: (u) => (<><Titular u={u} t="LA ÚLTIMA VEZ" tam={150} color={AMARILLO} /><Marcador u={u} y={450} sup="FINAL" der={<Matriz t="5 OCT 2014" tam={60} paso={5} color="#ffd9a0" />} a={['49ERS', '22', ORO]} b={['CHIEFS', '17', ROJO]} brillo={1} /></>),
  },
  ninos: {
    fondo: 'linear-gradient(180deg, #6b4a2a, #2b1a0c)',
    dom: (u, _d) => (<Abs y={235}><div style={{width: 940, height: 1010, borderRadius: 18, border: '26px solid #8a5a2b', background: 'radial-gradient(circle at 40% 30%, #25573f, #12301f 75%)', boxShadow: 'inset 0 0 90px rgba(0,0,0,.6), 0 40px 80px rgba(0,0,0,.6)', color: '#f1f3ea', fontFamily: BC, fontWeight: 700, padding: '44px 54px', transform: `perspective(1800px) rotateY(${mix(9, -4, u / 3)}deg) scale(${mix(0.94, 1.02, u / 3)})`}}>
      <div style={{fontSize: 74, lineHeight: 1.1, letterSpacing: 2}}>1.º DE SECUNDARIA</div><div style={{height: 6, background: 'rgba(241,243,234,.6)', margin: '14px 0 34px', width: `${100 * gs(u, 0.1, 0.5)}%`}} />
      <div style={{fontSize: 62, lineHeight: 1.25}}>Examen de historia</div>
      <div style={{fontSize: 80, lineHeight: 1.15, marginTop: 22, color: '#ffe27a', clipPath: `inset(0 ${100 - 100 * gs(u, 0.35, 0.8, 'none')}% 0 0)`}}>¿Cuándo le ganó SF<br />a los Chiefs?</div>
      {['a) Antes de que nacieras', 'b) Pregúntale a tu papá', 'c) Todas las anteriores'].map((s, i) => <div key={s} style={{fontSize: 68, lineHeight: 1.15, marginTop: i ? 20 : 44, opacity: cl((u - 0.75 - i * 0.22) * 9)}}>{s}</div>)}
      <svg style={{position: 'absolute', left: 24, bottom: 48, overflow: 'visible'}} width="880" height="104"><path d="M20 60 C10 -14 800 -18 830 46 C850 118 60 128 14 66" fill="none" stroke="#ff5a5a" strokeWidth="9" strokeLinecap="round" pathLength={1} strokeDasharray={`${gs(u, 1.45, 0.4)} 1`} /></svg></div></Abs>),
  },
  contador: {
    fondo: F.noche,
    a3d: (u, d) => { const n = 12 * gs(u, 0.05, d - 0.45, 'power1.inOut'); return (<><Cam p={[0, 0.2, 8.5]} m={[0, -0.25, 0]} giro={0.05 * Math.sin(u)} /><Luces b="#ff6a5a" />{Array.from({length: 13}, (_, i) => { const q = i - n, z = -q * 5.5; return z > 7 || z < -26 ? null : <Texto3D key={i} s={String(2014 + i)} e={1.02} p={[i === 12 ? 0 : 0.55 * Math.sin(i * 2.1), i === 12 ? 0.3 : 0.3 + 0.35 * Math.cos(i * 1.7), z]} rot={[0, 0.12 * Math.sin(i), 0]} color={i === 12 ? '#ffd60a' : i % 2 ? '#e31837' : '#f2f2f2'} metal={0.5} />; })}</>); },
    dom: (u, d) => <Abs y={1010}><Tablero w={800}><div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34}}><Num t={String(Math.floor(12 * gs(u, 0.05, d - 0.45, 'power1.inOut') + 0.02)).padStart(2, '0')} h={170} color={LED} /><Matriz t="AÑOS SIN GANAR" tam={68} paso={5} /></div></Tablero></Abs>,
  },
  /* ═══ ESCENA 5 · SUPER BOWL 54 ═══ */
  feb2020: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#9fc4ff" op={0.3} />,
    a3d: (u) => (<><Cam p={[mix(-1.5, 0, gs(u, 0, 1.8)), mix(-0.6, 0.3, gs(u, 0, 1.8)), 7.6]} m={[0, 0.15, 0]} /><Luces b="#8fb8ff" /><Piso y={-1.55} op={0.5} /><Trofeo p={[0, -1.55, 0]} s={1.25} giro={u * 0.9} /></>),
    dom: (u) => (<><Titular u={u} t="SUPER BOWL 54" tam={150} /><Abs y={1110}><Pop u={u} a={0.3}><Etiqueta t="2 DE FEBRERO DE 2020" tam={72} /></Pop></Abs></>),
  },
  m2010: {
    env: 0.5,
    a3d: (u, d) => (<><Cam p={[mix(-7, 5, u / d), mix(9, 5, u / d), mix(52, 40, u / d)]} m={[0, 5, 0]} fov={46} /><Luces i={0.7} /><Estadio zona="SUPER BOWL" color="#17202e" /></>),
    dom: (u) => <Marcador u={u} y={340} sup="4.º CUARTO" der={<Num t="15:00" />} a={[SF, '20', ORO]} b={[KC, '10', ROJO]} brillo={1} pie="+10 SAN FRANCISCO" />,
  },
  tienda: {
    fondo: 'radial-gradient(circle at 50% 40%, #e9c67a 0%, #8a5c14 60%, #2b1b05 100%)',
    dom: (u, _d, t) => { const q = t - G.tapa, fin = t - G.silencio - 0.12; return (<Abs y={225}><Celular style={{transform: `translateY(${mix(500, 0, gs(u, 0, 0.45))}px) rotate(${mix(6, -2, gs(u, 0, 0.6))}deg)`}}>
      <div style={{background: '#a5101f', color: '#fff', padding: '76px 34px 18px', fontWeight: 800, fontSize: 48, letterSpacing: 1}}>TIENDA DEL AFICIONADO</div>
      <div style={{display: 'flex', justifyContent: 'center', marginTop: 30}}><Camiseta num="54" nombre="CAMPEONES" w={400} {...SFJ} /></div>
      <div style={{padding: '16px 36px'}}><div style={{fontWeight: 800, fontSize: 52, lineHeight: 1.05}}>Camiseta de campeones</div><div style={{fontWeight: 600, fontSize: 40, color: '#5a616b'}}>Preventa (muy confiada)</div>
        <div style={{marginTop: 24, borderRadius: 24, background: q > 0.3 ? '#1d8a45' : '#a5101f', color: '#fff', textAlign: 'center', fontWeight: 800, fontSize: 56, padding: '20px 0', transform: `scale(${q > 0.18 && q < 0.3 ? 0.93 : 1})`}}>{q > 0.3 ? 'EN EL CARRITO' : 'COMPRAR'}</div></div>
      {fin > 0 ? <div style={{position: 'absolute', inset: 0, background: 'rgba(8,10,14,.82)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Sello t="CANCELADO" u={fin} tam={118} /></div> : null}
    </Celular>{fin > 0 ? null : <svg width="120" height="140" viewBox="0 0 60 70" style={{position: 'absolute', left: mix(900, 560, gs(t, G.tapa - 0.5, 0.65)), top: mix(1100, 935, gs(t, G.tapa - 0.5, 0.65)), transform: `scale(${q > 0.18 && q < 0.3 ? 0.85 : 1})`}}><path d="M22 4 C28 4 30 8 30 12 L30 30 L50 35 C56 37 57 41 56 46 L52 66 L24 66 L6 42 C3 37 9 33 13 37 L16 40 L16 12 C16 8 18 4 22 4Z" fill="#fff" stroke="#111" strokeWidth="3" /></svg>}</Abs>); },
  },
  mahomes: {
    fondo: 'radial-gradient(circle at 50% 40%, #4d0813 0%, #150307 45%, #000 100%)',
    a3d: (u, d, t) => (<><Cam p={[mix(1.6, 0, gs(u, 0, 1.4)), mix(-0.7, 0, gs(u, 0, 1.4)), mix(6.6, 5.4, u / d)]} m={[0, -0.15, 0]} giro={0.03 * tiembla(u, 0, 0.5)} /><Luces a="#ff9a8a" b="#ff2a3c" i={gs(u, 0, 0.7) * 1.1} /><Humo t={t} n={20} colores={['#d3122b', '#ff7a2a', '#3a0410']} op={0.5} radio={2.1} y={-1.5} />
      <Casco eq="KC" p={[0, 0.1, 0]} rot={[mix(0.5, 0.08, gs(u, 0.05, 0.9)), 0.06 * Math.sin(t * 1.5), 0]} s={1.08} ojos="#ffb21a" ojosI={1 + gs(u, 0.6, 0.3)} /></>),
    dom: (u) => <Titular u={u} a={0.35} t="NÚMERO 15" tam={170} color={AMARILLO} />,
  },
  remonta: {
    env: 0.5,
    a3d: (u, d) => (<><Cam p={[mix(5, -5, u / d), mix(4, 7, u / d), 44]} m={[0, 5, 0]} fov={46} giro={0.02 * Math.sin(u * 2)} /><Luces i={0.7} b="#ff4a5a" /><Estadio zona="SUPER BOWL" color="#a80f20" /></>),
    dom: (u, d) => { const n = Math.min(3, Math.floor(u / (d / 3.4))), q = u - n * (d / 3.4), p = n ? PASOS[n - 1] : {kc: 10, reloj: '6:14'}; return (<><Marcador u={u} y={330} sup="4.º CUARTO" der={<Num t={p.reloj} />} a={[KC, String(p.kc), ROJO]} b={[SF, '20', ORO]} brillo={n ? 1 : 0} />
      <Abs y={960} style={{gap: 30}}>{PASOS.map((s, i) => <div key={i} style={{width: 270, textAlign: 'center', opacity: n > i ? 1 : 0.16, transform: `scale(${n === i + 1 ? mix(1.6, 1, gs(q, 0, 0.3)) : 1})`}}><Rotulo t="TD" tam={150} color={AMARILLO} /><Etiqueta t={s.reloj} tam={50} fondo="#fff" /></div>)}</Abs>
      {n ? <div style={{position: 'absolute', inset: 0, background: '#ff2a3c', opacity: 0.35 * (1 - r(q, 0, 0.25))}} /> : null}</>); },
  },
  final54: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 24} op={0.22} c="#ffd98a" />,
    a3d: (u) => (<><Cam p={[0, 0.2, 9]} m={[0, 0, 0]} /><Luces /><Casco eq="KC" p={[0, 1.65, 0]} rot={[0.05, -0.5 + u * 0.5, 0]} s={0.92 * gs(u, 0, 0.4, 'back.out(2)')} /><Confeti q={u + 0.4} c={['#e31837', '#ffb81c', '#ffffff']} /></>),
    dom: (u) => <Marcador u={u} y={745} sup="FINAL · SB 54" a={['CHIEFS', '31', ROJO]} b={['49ERS', '20', ORO]} brillo={1} />,
  },
  revancha: {
    fondo: F.lluvia, detras: (_u, _d, t) => <Lluvia t={t} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.3, 8.2]} m={[0, -0.25, 0]} /><Luces a="#d6e0ea" b="#ffd98a" i={0.9} /><Sombra p={[0, -1.35, 0]} s={3.4} /><Casco eq="SF" p={[0, -0.35, 0]} rot={[mix(0.45, -0.12, gs(u, 0.3, 1.2, 'power2.inOut')), 0.35 * Math.sin(t * 0.8), 0]} s={0.98} /><Destello p={[0.9, 1.5, 0.4]} s={2.4 * gs(u, 0.7, 0.5)} color="#ffe28a" op={0.7} /></>),
    dom: (u) => <Titular u={u} t="PRÓXIMAMENTE" tam={145} color={AMARILLO} />,
  },
  verdad: {
    fondo: F.negro,
    a3d: (u, d) => (<><Cam p={[0, 0.05, mix(4.9, 4.4, u / d)]} m={[0, -0.12, 0]} /><Luces i={0.8} /><Casco eq="SF" rot={[0.02, 0.32 * Math.sin(cl((u - 0.25) / 0.9) * 6.283), 0.05]} s={0.98} /></>),
    dom: (u) => <Titular u={u} t="¿VERDAD?" tam={190} giro={-3} />,
  },
  /* ═══ ESCENA 6 · SUPER BOWL 58 ═══ */
  feb2024: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} op={0.3} />,
    dom: (u, d) => { const q = gs(u, 0.05, d * 0.62, 'power1.inOut'), a = Math.min(2024, 2020 + Math.floor(q * 4.02)); return (<><Titular u={u} t="SUPER BOWL 58" tam={150} /><Abs y={530}><Calendario arriba={q >= 1 ? '11 DE FEBRERO' : 'FEBRERO'} grande={String(a)} hoja={q > 0 && q < 1 ? (q * 8) % 1 : 0} w={760} tam={330} circulo={gs(u, d * 0.66, 0.4)} /></Abs><Abs y={1130}><Pop u={u} a={d * 0.45}><Etiqueta t="MISMOS EQUIPOS, MISMO TROFEO" tam={64} /></Pop></Abs></>); },
  },
  extra: {
    env: 0.55,
    a3d: (u, d) => { const k = r(u, 0.35, 1.1); return (<><Cam p={[mix(-3, 2, u / d), 3.2, mix(34, 27, u / d)]} m={[0, 5.2, 0]} fov={46} /><Luces i={0.8} /><Estadio zona="SUPER BOWL" color="#17202e" />{k > 0 && k < 1 ? <Balon p={[mix(-3, 0.6, k), 1 + 11 * Math.sin(k * 2.2), mix(24, -3, k)]} rot={[-u * 16, 0, 0.2]} s={0.62} /> : null}<Destello p={[0.6, 9, 0.5]} s={9} color="#ffe9a0" op={u > 1.35 ? 0.9 * (1 - r(u, 1.35, 0.5)) : 0} /></>); },
    dom: (u) => <Marcador u={u} y={225} w={860} sup="TIEMPO EXTRA" der={<Num t="7:22" h={84} />} a={['49ERS', u > 1.4 ? '22' : '19', ORO]} b={['CHIEFS', '19', ROJO]} brillo={u > 1.4 ? 1 : 0} />,
  },
  tactica: {
    fondo: '#020509',
    a3d: (u) => { const s = tactica(u), b = balonEn(s.n); return (<><Cam p={[s.cx, s.cy, s.cz]} m={[s.mx, 2.4, 0]} fov={58} /><CanchaTactica /><Serie n={s.n} /><Balon p={b.p} rot={[0, 0, Math.PI / 2 + 0.3]} s={1.25} /><Destello p={b.p} s={6} color="#ffe07a" op={0.7} /></>); },
    dom: (u) => { const n = Math.min(12, Math.floor(tactica(u).n)); return (<><Titular u={u} t="LA SERIE FINAL" tam={138} color={AMARILLO} y={225} /><Abs y={400}><Etiqueta t={`JUGADA ${n + 1} DE 13`} tam={62} fondo="#fff" /></Abs><Abs y={1170} style={{gap: 24}}><Etiqueta t="PASE" tam={50} /><Etiqueta t="CARRERA" tam={50} fondo="#ff4a5e" color="#fff" /><Etiqueta t="75 YARDAS" tam={50} fondo="#fff" /></Abs></>); },
  },
  td: {
    fondo: '#020509',
    a3d: (u, _d, t) => { const q = G.tdown - ini.td, k = gs(u, 0.02, q + 0.1, 'power1.in'), b = balonEn(12 + k * 0.999), on = u > q; return (<><Cam p={[mix(-16, 14, gs(u, 0, 1.4)), 8, 27]} m={[0, 1.2, 9]} fov={52} giro={0.03 * tiembla(u, q, 0.5)} /><CanchaTactica /><Serie n={12 + k} /><Balon p={b.p} rot={[t * 14, 0, Math.PI / 2]} s={1.7} />{on ? <Destello p={[4, 2, 13]} s={26 * gs(u, q, 0.4)} color="#ffd24a" op={0.9 * (1 - r(u, q, 0.9))} /> : null}</>); },
    dom: (_u, _d, t) => <Abs y={300}>{t > G.tdown ? <Pop u={t - G.tdown} desde={2.4}><Rotulo t="¡TOUCHDOWN!" tam={186} color={AMARILLO} giro={-4} /></Pop> : null}</Abs>,
  },
  final58: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 24} op={0.22} c="#ffd98a" />,
    a3d: (u) => (<><Cam p={[0, 0.2, 9]} m={[0, 0, 0]} /><Luces /><Casco eq="KC" p={[-0.62, 1.65, 0]} rot={[0.05, 0.4 + u * 0.3, 0]} s={0.8 * gs(u, 0, 0.35, 'back.out(2)')} /><Trofeo p={[0.95, 0.75, 0]} s={0.8 * gs(u, 0.1, 0.35, 'back.out(2)')} giro={u} /><Confeti q={u + 0.5} c={['#e31837', '#ffb81c', '#ffffff']} /></>),
    dom: (u) => <Marcador u={u} y={745} sup="FINAL · SB 58" a={['CHIEFS', '25', ROJO]} b={['49ERS', '22', ORO]} brillo={1} />,
  },
  dos: {
    fondo: F.negro,
    a3d: (u, d) => { const k2 = 1.0; return (<><Cam p={[0, 0.4, mix(8.8, 8.2, u / d)]} m={[0, -0.25, 0]} /><Luces b="#ff6a6a" /><Piso y={-1.1} color="#ff5a5a" op={0.35} />{[0, 1].map((i) => <Trofeo key={i} p={[(i - 0.5) * 1.75, -1.1, 0]} s={1.02 * gs(u, 0.02 + i * k2 * 0.25, 0.35, 'back.out(1.8)')} giro={u * 0.6 + i} />)}</>); },
    dom: (u, d) => (<>{[0, 1].map((i) => <Abs key={i} x={i ? 560 : 80} w={440} y={720}>{u > d * 0.5 + i * 0.2 ? <Sello t="PERDIDO" u={u - d * 0.5 - i * 0.2} tam={96} giro={i ? 8 : -10} /> : null}</Abs>)}<Abs y={235} style={{gap: 190}}>{['SB 54', 'SB 58'].map((s, i) => <Pop key={s} u={u} a={0.1 + i * 0.25}><Rotulo t={s} tam={130} /></Pop>)}</Abs></>),
  },
  responsable: {
    fondo: 'linear-gradient(180deg, #5b3d20, #24160a)',
    detras: () => <div style={{position: 'absolute', left: 130, top: 215, width: 820, height: 1080, background: 'radial-gradient(circle, #f0dcae, #c69f5f)', transform: 'rotate(-2deg)', boxShadow: '0 40px 90px rgba(0,0,0,.7)', border: '8px solid #7a5426'}} />,
    a3d: (u) => (<><Cam p={[0, 0.1, 8.2]} m={[0, -0.25, 0]} /><Luces a="#ffe9c4" b="#ffcf8a" /><Casco eq="KC" p={[0, 0.0, 0]} rot={[0.04, u < 0.55 ? 0 : 1.25 * gs(u, 0.55, 0.2), 0]} s={0.98} /></>),
    dom: (u) => (<><Abs y={262}><Rotulo t="SE BUSCA" tam={190} color="#4a1008" borde={0} giro={-2} /></Abs><Abs y={1100}><Rotulo t="EL MISMO DE SIEMPRE" tam={92} color="#4a1008" borde={0} giro={-2} /></Abs>{[0.02, 0.55].map((a) => <div key={a} style={{position: 'absolute', inset: 0, background: '#fff', opacity: u > a ? 0.85 * (1 - r(u, a, 0.16)) : 0}} />)}</>),
  },
  bloquear: {
    fondo: F.noche,
    dom: (u, _d, t) => { const q = t - G.bloq; return (<Abs y={225}><Celular fondo="#fff" style={{transform: `translateY(${mix(600, 0, gs(u, 0, 0.45))}px) rotate(${mix(-6, 2, gs(u, 0, 0.6))}deg)`}}>
      <div style={{height: 300, background: 'linear-gradient(135deg, #e31837, #7a0a1a)'}} /><div style={{position: 'absolute', left: 190, top: 190, width: 200, height: 200, borderRadius: 100, background: q > 0 ? '#9aa0a8' : '#e31837', border: '10px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: 100, color: '#fff'}}>KC</div>
      <div style={{textAlign: 'center', marginTop: 118, fontWeight: 800, fontSize: 64, lineHeight: 1.1}}>Kansas City</div><div style={{textAlign: 'center', fontWeight: 600, fontSize: 40, color: '#69707a'}}>Relación: es complicado</div>
      <div style={{margin: '30px 40px 0', borderRadius: 24, border: '4px solid #d5d9df', textAlign: 'center', fontWeight: 800, fontSize: 50, padding: '14px 0'}}>MENSAJE</div>
      <div style={{margin: '22px 40px 0', borderRadius: 24, background: q > 0 ? '#14161a' : '#e31837', color: '#fff', textAlign: 'center', fontWeight: 800, fontSize: 56, padding: '20px 0', transform: `scale(${q > -0.1 && q < 0.06 ? 0.92 : 1})`}}>{q > 0 ? 'BLOQUEADO' : 'BLOQUEAR'}</div>
      {q > 0.05 ? <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center'}}><Sello t="ADIÓS" u={q - 0.05} tam={170} /></div> : null}
    </Celular>{q > 0.15 ? null : <svg width="120" height="140" viewBox="0 0 60 70" style={{position: 'absolute', left: mix(930, 560, gs(t, G.bloq - 0.8, 0.65)), top: mix(1150, 875, gs(t, G.bloq - 0.8, 0.65))}}><path d="M22 4 C28 4 30 8 30 12 L30 30 L50 35 C56 37 57 41 56 46 L52 66 L24 66 L6 42 C3 37 9 33 13 37 L16 40 L16 12 C16 8 18 4 22 4Z" fill="#fff" stroke="#111" strokeWidth="3" /></svg>}</Abs>); },
  },
  redes: {
    fondo: F.noche,
    dom: (u) => (<><Titular u={u} t="DE TODAS" tam={185} color={AMARILLO} /><Abs y={530} style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 44, width: 800, left: 140}}>{['M8 40 L30 8 L52 40 Z', 'M10 12 H50 V38 H28 L16 50 V38 H10 Z', 'M30 50 C4 32 10 10 24 12 Q30 14 30 20 Q30 14 36 12 C50 10 56 32 30 50Z', 'M20 12 L48 30 L20 48 Z', 'M12 18 H22 L26 12 H36 L40 18 H50 V46 H12 Z', 'M22 46 A7 7 0 1 1 22 34 V12 L46 8 V40 A7 7 0 1 1 40 34 V18 L28 20 V42'].map((p, i) => { const a = 0.15 + i * 0.12; return (
      <div key={i} style={{position: 'relative', width: 236, height: 236, borderRadius: 56, background: ['#2d7ff9', '#1fb868', '#e8365f', '#ff4b2b', '#8a48e8', '#12b5c9'][i], filter: u > a ? 'grayscale(.85) brightness(.6)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><svg width="150" height="150" viewBox="0 0 60 60"><path d={p} fill="#fff" /></svg></div>); })}</Abs>
      <Abs y={530} style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 44, width: 800, left: 140}}>{[0, 1, 2, 3, 4, 5].map((i) => <svg key={i} width="236" height="236" viewBox="0 0 60 60" style={{transform: `scale(${u > 0.15 + i * 0.12 ? mix(2.2, 1, gs(u, 0.15 + i * 0.12, 0.14)) : 0})`}}><path d="M12 12 L48 48 M48 12 L12 48" stroke="#ff2338" strokeWidth="9" strokeLinecap="round" /></svg>)}</Abs></>),
  },
  /* ═══ ESCENA 7 · HOY ═══ */
  arrow: {
    env: 0.75,
    a3d: (u, d) => (<><Cam p={[mix(-9, -2, u / d), mix(14, 4.5, gs(u, 0, 1.6)), mix(56, 38, gs(u, 0, 1.6))]} m={[0, 4.6, 0]} fov={46} /><Luces /><Estadio postes={false} /><Casco eq="SF" p={[-4.4, 6.2, 14]} rot={[0.05, 1.05, 0]} s={3.7} /><Casco eq="KC" p={[4.4, 6.2, 14]} rot={[0.05, -1.05, 0]} s={3.7} /></>),
    dom: (u) => (<><Titular u={u} t="HOY" tam={230} color={AMARILLO} y={225} /><Abs y={1120}><Pop u={u} a={0.35}><Etiqueta t="ARROWHEAD STADIUM" tam={72} fondo="#fff" /></Pop></Abs></>),
  },
  cinco: {
    fondo: F.negro, detras: (u) => <Rayos g={u * 12} op={0.08} c={ROJO} />,
    dom: (u) => (<><Titular u={u} t="5 SEGUIDAS" tam={160} color={AMARILLO} y={225} /><Abs y={450}><Tablero w={930}><div style={{display: 'flex', justifyContent: 'space-between', padding: '0 86px 12px 330px'}}><Matriz t="KC" tam={54} paso={5} color="#ff5566" /><Matriz t="SF" tam={54} paso={5} color="#ffcf6a" /></div>{[['2018', '38', '27'], ['SB 54', '31', '20'], ['2022', '44', '23'], ['SB 58', '25', '22'], ['2024', '28', '18']].map(([a, k, s], i) => { const x = 0.1 + i * 0.17; return (
      <div key={a} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 132, padding: '0 14px', borderTop: '2px solid rgba(255,255,255,.12)', opacity: u > x ? 1 : 0.1, transform: `translateX(${mix(160, 0, gs(u, x, 0.25))}px)`}}><div style={{width: 270}}><Matriz t={a} tam={82} paso={5} color="#d8e4f0" /></div><Digitos t={k} h={92} color="#ff4455" /><Digitos t={s} h={92} color="#ffb84a" /><svg width="66" height="66" viewBox="0 0 70 70"><path d="M12 12 L58 58 M58 12 L12 58" stroke="#ff2338" strokeWidth="13" strokeLinecap="round" /></svg></div>); })}</Tablero></Abs></>),
  },
  regresa: {
    env: 0.75,
    a3d: (u, d) => (<><Cam p={[mix(5, 1, u / d), 4, 40]} m={[0, 4, 0]} fov={46} /><Luces /><Estadio postes={false} /><Casco eq="SF" p={[-4.2, 10.4, 12]} rot={[0.05, 0.9, 0]} s={2.9} /><Casco eq="KC" p={[4.2, 10.4, 12]} rot={[0.05, -0.9, 0]} s={2.9} /></>),
    dom: (u) => <Marcador u={u} y={690} sup="TEMPORADA 2026" a={['49ERS', '13-1', ORO]} b={['CHIEFS', '9-5', ROJO]} brillo={1} />,
  },
  siete: {
    fondo: F.oro, detras: (_u, _d, t) => <Focos t={t} op={0.3} />,
    a3d: (u) => (<><Cam p={[mix(-1.4, 0.4, gs(u, 0, 2)), 0.7, 9.2]} m={[0, -0.1, 0]} /><Luces b="#ffc978" />{Array.from({length: 7}, (_, i) => { const k = gs(u, 0.03 + i * 0.13, 0.32, 'back.out(1.8)'); return <Texto3D key={i} s="G" e={0.62 * k} p={[i < 3 ? (i - 1) * 1.0 : (i - 4.5) * 0.82, i < 3 ? 1.35 : 0.3, mix(3, 0, k)]} rot={[0, 0.25 * Math.sin(u * 3 + i), 0]} color="#37d67a" />; })}<Casco eq="SF" p={[0, -1.1, 0.4]} rot={[0.05, -0.5 + u * 0.4, 0]} s={0.62} /></>),
    dom: (u) => <Titular u={u} t="7 AL HILO" tam={170} color={AMARILLO} />,
  },
  quito: {
    fondo: F.rojo, detras: (_u, _d, t) => <Focos t={t} c="#ff9a8a" op={0.3} />,
    a3d: (u, d, t) => (<><Cam p={[mix(-1.5, 0.6, u / d), 0.4, mix(9.2, 8.2, u / d)]} m={[0, -0.25, 0]} /><Luces b="#ff6a5a" /><Piso y={-1.15} color="#ff7a5a" op={0.4} /><Casco eq="KC" p={[0, 0.5, -0.6]} rot={[0.05, 0.15 * Math.sin(t), 0]} s={1.08} ojos="#ffb21a" />{[-1, 1].map((k) => <Trofeo key={k} p={[k * mix(3.4, 1.02, gs(u, 0.5, 0.5)), -1.15, 1.0]} s={0.82} giro={t} />)}</>),
    dom: (u) => <Titular u={u} t="EL VILLANO" tam={165} color={AMARILLO} />,
  },
  decada: {
    fondo: F.noche,
    a3d: (u, d, t) => (<><Cam p={[0, 0.3, mix(8.6, 7.8, u / d)]} m={[0, -0.2, 0]} /><Luces b="#8fb8ff" /><Sombra p={[0, -1.25, 0]} s={3.4} /><Casco eq="SF" p={[0.03 * Math.sin(t * 31), -0.3, 0]} rot={[0.1, 0.25 * Math.sin(t * 5), 0]} s={0.9} ojos="#ffffff" />{Array.from({length: 7}, (_, i) => { const a = (i / 7) * 6.283 + t * 0.9; return <Texto3D key={i} s="Z" e={0.26} p={[Math.cos(a) * 1.35, 1.35 + 0.2 * Math.sin(a * 2), Math.sin(a) * 0.9]} rot={[0, 0, 0.3 * Math.sin(t * 3 + i)]} color="#8fd0ff" />; })}</>),
    dom: (u, d) => (<><Titular u={u} t="SIN DORMIR" tam={165} color={AMARILLO} /><Abs y={1120}><Etiqueta t={`DESDE ${2014} · ${Math.round(mix(1, 12, gs(u, 0.1, d * 0.7, 'none')))} AÑOS`} tam={70} fondo="#fff" /></Abs></>),
  },
  /* ═══ ESCENA 8 · FINAL ═══ */
  cerca: {
    fondo: F.negro,
    detras: () => <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(200,140,40,.55), transparent 45%, transparent 55%, rgba(200,15,38,.6))'}} />,
    a3d: (u, d, t) => { const k = gs(u, 0, d, 'power1.inOut'); return (<><Cam p={[0, 0.15, mix(9, 6.4, k)]} m={[0, -0.2, 0]} /><Luces a="#fff" b="#ffb0a0" /><Humo t={t} n={14} colores={['#c98a3a', '#c0132a']} op={0.28} radio={2.6} y={-1.6} /><Casco eq="SF" p={[mix(-2.1, -1.02, k), 0.05, 0]} rot={[0.05, 1.35, 0]} s={0.72} /><Casco eq="KC" p={[mix(2.1, 1.02, k), 0.05, 0]} rot={[0.05, -1.35, 0]} s={0.72} ojos="#ff5a2a" /></>); },
  },
  dolor: {
    fondo: F.rojo,
    detras: (_u, _d, t) => <>{[0, 1, 2].map((i) => { const k = (t * 1.1 + i / 3) % 1; return <div key={i} style={{position: 'absolute', left: 540 - 700 * k, top: 800 - 700 * k, width: 1400 * k, height: 1400 * k, borderRadius: '50%', border: `${22 * (1 - k)}px solid rgba(255,120,110,${0.7 * (1 - k)})`}} />; })}</>,
    a3d: (_u, _d, t) => { const g = Math.abs(Math.sin(t * 4.4)); return (<><Cam p={[0, 0.3, 8]} m={[0, -0.2, 0]} /><Luces b="#ff8a7a" /><Casco eq="SF" p={[0, -0.55 - 0.08 * (1 - g), 0]} rot={[0.12, 0.2 * Math.sin(t * 2), 0.05 * Math.sin(t * 8.8)]} s={0.95} /><Casco eq="KC" p={[0, 0.78 + g * 0.75, 0]} rot={[0.05, 0.4 * Math.sin(t * 2.2), 0.12 * Math.sin(t * 4.4)]} s={0.42} /></>); },
    dom: (_u, _d, t) => <Abs y={1115}>{t > G.dolor ? <Sello t="DIAGNÓSTICO: KC" u={t - G.dolor} tam={112} color="#fff" giro={-4} /> : null}</Abs>,
  },
  maldicion: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} op={0.25} />,
    a3d: (u, _d, t) => { const q = G.mal - ini.maldicion + 0.35, k = gs(u, q, 1.4, 'power2.out'); return (<><Cam p={[0.4, 0.6, 8.4]} m={[0, -0.25, 0]} giro={0.04 * tiembla(u, q, 0.5)} /><Luces b="#ffc978" /><Casco eq="SF" p={[0.03 * Math.sin(t * 40) * (k ? 0 : 1), 0, 0]} rot={[0.05, -0.3 + u * 0.3, 0]} s={0.98} /><Cadena k={k} giro={t * 0.5} y={0.05} R={1.42} /><Cadena k={k} giro={-t * 0.4} y={-0.1} incl={-0.45} R={1.42} /><Destello p={[0, 0, 1.6]} s={7} color="#ffe2a0" op={k > 0 ? 0.8 * (1 - r(u, q, 0.45)) : 0} /></>); },
    dom: (u) => <Titular u={u} t="¿SE TERMINA?" tam={155} color={AMARILLO} />,
  },
  renta: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 16} op={0.12} />,
    dom: (u, d, t) => (<Abs y={225}><div style={{width: 720, clipPath: `inset(${100 - 100 * gs(u, 0, d * 0.45, 'steps(9)')}% -10% -10% -10%)`, transform: `translateY(${mix(-160, 0, gs(u, 0, d * 0.45, 'steps(9)'))}px) rotate(-2deg)`}}><div style={{background: 'linear-gradient(180deg, #fffdf5, #ece6d6)', padding: '46px 52px 60px', fontFamily: BC, color: TINTA, boxShadow: '0 40px 80px rgba(0,0,0,.6)', clipPath: 'polygon(0 0, 100% 0, 100% 97%, 95% 100%, 90% 97%, 85% 100%, 80% 97%, 75% 100%, 70% 97%, 65% 100%, 60% 97%, 55% 100%, 50% 97%, 45% 100%, 40% 97%, 35% 100%, 30% 97%, 25% 100%, 20% 97%, 15% 100%, 10% 97%, 5% 100%, 0 97%)'}}>
      <div style={{fontFamily: ANTON, fontSize: 104, textAlign: 'center', lineHeight: 1.15}}>RECIBO DE RENTA</div><div style={{borderTop: '6px dashed #888', margin: '20px 0'}} />
      {[['Inquilino', 'San Francisco'], ['Casero', 'Kansas City'], ['Desde', 'Octubre 2014'], ['Super Bowls', '2'], ['Derrotas', '5 seguidas']].map(([a, b]) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', fontSize: 62, lineHeight: 1.36}}><span style={{fontWeight: 600, color: '#59606a'}}>{a}</span><span style={{fontWeight: 800}}>{b}</span></div>)}
      <div style={{borderTop: '6px dashed #888', margin: '20px 0'}} /><div style={{fontFamily: ANTON, fontSize: 92, textAlign: 'center', lineHeight: 1.2}}>VENCE: HOY</div></div></div>
      {t > G.renta ? <div style={{position: 'absolute', top: 380}}><Sello t="COBRADO" u={t - G.renta} tam={165} /></div> : null}</Abs>),
  },
  marcador: {
    env: 0.75,
    a3d: (u, _d, t) => { const q = G.choque - ini.marcador, k = gs(u, 0.05, q - 0.05, 'power3.in'), s = 0.5 * tiembla(u, q, 0.6, 50), v = 0.9 * gs(u, q, 0.5); return (<><Cam p={[s, 4 + s, 38]} m={[0, 4, 0]} fov={46} /><Luces /><Estadio postes={false} /><Casco eq="SF" p={[mix(-7.5, -2.75, k) - v, 9.2, 12]} rot={[0.05, 1.3, 0.05 * Math.sin(t * 2)]} s={2.8} /><Casco eq="KC" p={[mix(7.5, 2.75, k) + v, 9.2, 12]} rot={[0.05, -1.3, -0.05 * Math.sin(t * 2)]} s={2.8} /><Destello p={[0, 9.2, 15]} s={16 * gs(u, q, 0.2)} color="#fff0c0" op={u > q ? 1 - r(u, q, 0.5) : 0} />{u > q ? Array.from({length: 26}, (_, i) => { const a = azar(i) * 6.28, w = u - q, z = 5 + azar(i + 3) * 9; return <Destello key={i} p={[Math.cos(a) * z * w, 9.2 + Math.sin(a) * z * w - 5 * w * w, 15]} s={1.1} color="#ffc24a" op={1 - r(w, 0.1, 0.7)} />; }) : null}</>); },
    dom: (u, _d, t) => { const p = Math.sin(t * 9) > -0.2 ? '?' : ' '; return (<><Marcador u={u} y={760} sup="TU MARCADOR" der={<Num t={'??:??'.replace(/\?/g, '-')} h={70} />} a={['49ERS', p + p, ORO]} b={['CHIEFS', p + p, ROJO]} /></>); },
  },
};
