// Los planos del video. Cada uno recibe u = segundos desde que empieza, d = duración, t = segundo absoluto.
import type {CSSProperties, ReactNode} from 'react';
import {AMARILLO, ANTON, BC, G as GG, LED, ORO, PLANOS, ROJO, TINTA, azar, cl, gs, mix, r, tiembla, type IdPlano} from './lib';
import {EQ, type Eq} from './equipos';
import {Casco} from './three/Casco';
import {Balon, Cadena, Caja, Cam, Corbata, Destello, Estadio, Humo, Lentes, Luces, Nube, Piso, Queso, Sillon, Sombra, Texto3D, Trofeo} from './three/Mundo';
import {Abs, Calendario, Celular, Digitos, Etiqueta, Fila, Matriz, Pop, Rotulo, Sello, Tablero} from './ui';

const G = GG as Record<string, number>;
type V = [number, number, number];
type Fn = (u: number, d: number, t: number) => ReactNode;
export type Plano = {fondo?: string; env?: number; retro?: boolean; a3d?: Fn; dom?: Fn; detras?: Fn};
const rad = (a: string, b: string, c = '#040506') => `radial-gradient(circle at 50% 40%, ${a} 0%, ${b} 48%, ${c} 100%)`;
const F = {oro: rad('#7a5215', '#2b1a06'), rojo: rad('#9c1024', '#36060f'), negro: rad('#2b2f38', '#0e1015'), noche: rad('#1a2436', '#090d16'), azul: rad('#0f5f97', '#062338'), queso: rad('#2f5a4c', '#10241e'), naranja: rad('#b34a12', '#3d1504'), lluvia: 'linear-gradient(180deg, #2a3440 0%, #131a22 55%, #05080b 100%)'};
const ini = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini])) as Record<IdPlano, number>;

/* ---- piezas ---- */
const masc = 'radial-gradient(circle, #000 5%, transparent 58%)';
const Rayos: React.FC<{g: number; op?: number; c?: string}> = ({g, op = 0.14, c = '#fff'}) => <div style={{position: 'absolute', left: -700, top: -450, width: 2480, height: 2480, opacity: op, background: `repeating-conic-gradient(from ${g}deg, ${c} 0 7deg, transparent 7deg 24deg)`, maskImage: masc, WebkitMaskImage: masc}} />;
const Focos: React.FC<{t: number; c?: string; op?: number}> = ({t, c = '#ffe2ae', op = 0.34}) => <>{[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', left: 540 + (i - 1.5) * 330 - 230, top: -260, width: 460, height: 1900, opacity: op, transformOrigin: '50% 0', transform: `rotate(${(1.5 - i) * 9 + 9 * Math.sin(t * 0.9 + i * 1.7)}deg)`, filter: 'blur(26px)'}}><div style={{width: '100%', height: '100%', background: `linear-gradient(180deg, ${c}, transparent 82%)`, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)'}} /></div>)}</>;
const Lluvia: React.FC<{t: number}> = ({t}) => <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: 90}, (_, i) => { const y = ((azar(i) + t * (1.5 + azar(i + 4))) % 1) * 2100 - 100, x = azar(i + 9) * 1200 - 60; return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 70} stroke="#bcd3e6" strokeWidth={2 + azar(i) * 2} opacity={0.2 + azar(i + 2) * 0.35} />; })}</svg>;
const Confeti: React.FC<{q: number; c: string[]; n?: number}> = ({q, c, n = 80}) => q <= 0 ? null : <>{Array.from({length: n}, (_, i) => <mesh key={i} position={[(azar(i) - 0.5) * 7, 4.6 - q * (1.8 + azar(i + 3) * 2) + azar(i + 20) * 4, -1.5 + azar(i + 8) * 4]} rotation={[q * 7 * azar(i), q * 6, i]}><planeGeometry args={[0.1, 0.17]} /><meshBasicMaterial color={c[i % c.length]} side={2} /></mesh>)}</>;
const Titular: React.FC<{u: number; a?: number; y?: number; t: string; tam?: number; color?: string; giro?: number}> = ({u, a = 0.05, y = 240, t, tam = 130, color = '#fff', giro}) => <Abs y={y}><Pop u={u} a={a} desde={1.5}><Rotulo t={t} tam={tam} color={color} giro={giro} /></Pop></Abs>;
/** velocidad: líneas horizontales */
const Veloz: React.FC<{t: number; c?: string}> = ({t, c = '#fff'}) => <svg width="1080" height="1920" style={{position: 'absolute'}}>{Array.from({length: 40}, (_, i) => { const w = 200 + azar(i) * 500, x = 1300 - ((azar(i + 3) + t * (2 + azar(i + 7) * 2)) % 1) * 2300; return <rect key={i} x={x} y={azar(i + 11) * 1920} width={w} height={2 + azar(i + 5) * 7} fill={c} opacity={0.12 + azar(i) * 0.25} />; })}</svg>;
const Num: React.FC<{t: string; h?: number; color?: string}> = ({t, h = 92, color = '#ff4455'}) => <Digitos t={t} h={h} color={color} />;
const Mano: React.FC<{x: number; y: number; e?: number}> = ({x, y, e = 1}) => <svg width="120" height="140" viewBox="0 0 60 70" style={{position: 'absolute', left: x, top: y, transform: `scale(${e})`}}><path d="M22 4 C28 4 30 8 30 12 L30 30 L50 35 C56 37 57 41 56 46 L52 66 L24 66 L6 42 C3 37 9 33 13 37 L16 40 L16 12 C16 8 18 4 22 4Z" fill="#fff" stroke="#111" strokeWidth="3" /></svg>;

/* ---- marcador de cada partido: la acción de los cascos cuenta el resultado ---- */
type Modo = 'choque' | 'aplasta' | 'patea' | 'empuja' | 'orbita' | 'fuego' | 'lluvia' | 'siesta';
type Op = {sup?: string; pie?: string; arriba?: boolean; ang?: number; lado?: 1 | -1; extra?: Fn};
const Tabla: React.FC<{id: string; a: Eq; na: number; b: Eq; nb: number; u: number; t: number; o: Op}> = ({id, a, na, b, nb, u, t, o}) => {
  const k1 = gs(t, G[id] - 0.3, 0.42, 'power2.out'), k2 = gs(t, G[id + '2'] - 0.25, 0.36, 'power2.out'), s = (n: number, k: number) => String(Math.round(n * k)).padStart(2, '0'), listo = t > G[id + '2'] + 0.1;
  return <Abs y={o.arriba ? 225 : 745}><Tablero w={920} borde={EQ[a].panel} style={{transform: `perspective(1600px) rotateY(${mix(-26 * (o.lado ?? 1), -3 * (o.lado ?? 1), gs(u, 0, 0.7))}deg) rotateX(4deg) scale(${mix(0.8, 1, gs(u, 0, 0.4, 'back.out(1.6)')) + 0.03 * Math.max(0, tiembla(t, G[id + '2'] + 0.1, 0.4, 30))})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}><Matriz t="FINAL" tam={64} paso={4} color="#ffd9a0" /><Matriz t={o.sup ?? 'DOMINGO'} tam={64} paso={4} color="#c4d4e4" /></div>
    <Fila eq={EQ[a].n} n={s(na, k1)} color={EQ[a].panel} h={168} brillo={listo ? 0.1 + 0.05 * Math.sin(u * 14) : 0} /><Fila eq={EQ[b].n} n={s(nb, k2)} color={EQ[b].panel} h={168} />
    {o.pie ? <div style={{display: 'flex', justifyContent: 'center', marginTop: 10}}><Matriz t={o.pie} tam={60} paso={4} color="#ffe9b0" /></div> : null}
  </Tablero></Abs>;
};
const accion = (m: Modo, a: Eq, b: Eq, o: Op): Fn => (u, d, t) => {
  const y = o.arriba ? -0.42 : 1.62, L = o.lado ?? 1, q = 0.42;
  if (m === 'choque') { const k = gs(u, 0, q, 'power3.in'), v = gs(u, q, 0.7), s = 0.06 * tiembla(u, q, 0.45, 50); return (<><Cam p={[s, 0.2 + s, 9]} /><Luces b={EQ[a].panel} />
    <Casco eq={a} p={[L * (mix(-3.6, -0.55, k) + 0.25 * v), y, 0.5]} rot={[0.05, L * (1.25 - 0.55 * v), 0]} s={0.78} />
    <Casco eq={b} p={[L * (0.85 + 0.45 * v), y + 0.5 * Math.sin(v * 3.14) - 0.1 * v, -1.2 * v]} rot={[0.05, L * (-1.2 - v * 6.6), -L * v * 1.5]} s={0.7} />
    <Destello p={[L * 0.25, y, 1.2]} s={5 * gs(u, q, 0.15)} color="#fff0c0" op={u > q ? 1 - r(u, q, 0.35) : 0} />{Array.from({length: u > q ? 16 : 0}, (_, i) => { const an = azar(i) * 6.28, w = u - q, z = 1.5 + azar(i + 3) * 3; return <Destello key={i} p={[L * 0.25 + Math.cos(an) * z * w, y + Math.sin(an) * z * w - 2 * w * w, 1.2]} s={0.35} color="#ffc24a" op={1 - r(w, 0.1, 0.6)} />; })}</>); }
  if (m === 'aplasta') { const k = gs(u, 0.1, 0.4, 'power3.in'), v = gs(u, 0.5, 0.6, 'elastic.out(1,0.4)'), yb = y - 0.52, s = 0.06 * tiembla(u, 0.5, 0.45, 50); return (<><Cam p={[s, 0.2 + s, 9]} /><Luces b={EQ[a].panel} />
    <Casco eq={b} p={[0, yb - 0.18 * v, 0]} rot={[0.1, L * 0.45, 0]} s={0.62} aplasta={mix(1, 0.62, v)} />
    <Casco eq={a} p={[0, mix(4.4, yb + 0.86, k) + 0.1 * Math.sin(v * 3.14), 0]} rot={[0.05, L * (-0.5 + u * 0.25), 0]} s={0.7} /></>); }
  if (m === 'patea') { const k = r(u, 0.25, 1.0); return (<><Cam p={[mix(-3 * L, 2 * L, u / d), 3.2, mix(34, 28, u / d)]} m={[0, o.arriba ? 7.6 : 4.4, 0]} fov={46} /><Luces i={0.85} /><Estadio zona={EQ[a].n} color={EQ[a].casco} />
    {k < 1 ? <Casco eq={b} p={[mix(-3 * L, 0.6, k), 1 + 11 * Math.sin(k * 2.2), mix(22, -3, k)]} rot={[-u * 13, u * 4, 0.2]} s={mix(1.9, 1.2, k)} /> : null}<Casco eq={a} p={[-3.1 * L, mix(0.4, 2.4, gs(u, 0, 0.3)), 17]} rot={[-0.1, L * 0.7, 0]} s={1.9} /><Destello p={[0.6, 9, 0.5]} s={12} color="#ffe9a0" op={u > 1.2 ? 0.9 * (1 - r(u, 1.2, 0.5)) : 0} /></>); }
  if (m === 'empuja') { const v = gs(u, 0.9, 0.7, 'power2.inOut'), x = 0.16 * Math.sin(u * 5.2) * (1 - v) + 0.55 * v; return (<><Cam p={[0, 0.2, 9]} giro={0.02 * Math.sin(u * 5)} /><Luces b={EQ[a].panel} />
    <Casco eq={a} p={[L * (mix(-2.6, -0.76, gs(u, 0, 0.3)) + x), y + 0.03 * Math.sin(t * 23), 0]} rot={[0.22, L * 1.3, 0]} s={0.76} /><Casco eq={b} p={[L * (mix(2.6, 0.76, gs(u, 0, 0.3)) + x), y + 0.03 * Math.sin(t * 27), 0]} rot={[0.22 - 0.4 * v, -L * 1.3, 0]} s={0.76} /></>); }
  if (m === 'orbita') { const an = L * mix(-0.9, 0.55, gs(u, 0, 1.6, 'power2.out')); return (<><Cam p={[Math.sin(an) * 9, 0.6, Math.cos(an) * 9]} m={[0, 0, 0]} /><Luces b={EQ[a].panel} /><group rotation={[0, L * 0.55, 0]}><Casco eq={a} p={[-L * 0.42, y - 0.08, 0.6]} rot={[0.04, an - L * 0.2, 0]} s={0.82 * gs(u, 0, 0.35, 'back.out(1.8)')} /><Casco eq={b} p={[L * 1.1, y - 0.1, -0.9]} rot={[0.4, -L * 0.6, L * 0.25]} s={0.58} /></group></>); }
  if (m === 'fuego') return (<><Cam p={[mix(-0.8 * L, 0.4 * L, u / d), 0.2, mix(9.4, 8.7, u / d)]} giro={0.02 * tiembla(u, 0.1, 0.5)} /><Luces b={EQ[a].panel} i={1.1} /><group position={[0, y + 1.0, 0]}><Humo t={t} n={16} colores={[EQ[a].panel, EQ[a].casco, '#ffb04a']} op={0.5} radio={1.5} y={-1.6} alto={1.9} e={1.7} /></group>
    <Casco eq={a} p={[-L * 0.42, y + 0.1, 0]} rot={[0.12, L * 0.35, 0]} s={0.92 * gs(u, 0, 0.35, 'back.out(1.8)')} ojos="#ffb21a" ojosI={1.5} /><Casco eq={b} p={[L * 1.12 + 0.025 * Math.sin(t * 50), y - 0.42, 1.1]} rot={[0.1, -L * 0.9, 0]} s={0.42} /></>);
  if (m === 'lluvia') return (<><Cam p={[0, 0.2, 9]} giro={0.02 * Math.sin(u * 9)} /><Luces b={EQ[a].panel} /><Casco eq={b} p={[0.03 * Math.sin(t * 40), y - 0.02, 0]} rot={[0.35, 0.3 * Math.sin(t * 6), 0.1 * Math.sin(t * 9)]} s={0.68} />
    {Array.from({length: 16}, (_, i) => { const w = u * 1.25 - i * 0.2, h = y + 3 - w * 4.5; return w < 0 || h < y - 1.4 ? null : <Texto3D key={i} s="41" e={0.42} p={[(azar(i + 2) - 0.5) * 2.3, h < y + 0.4 ? y + 0.4 - (y + 0.4 - h) * 0.6 : h, 0.7 + azar(i) * 0.4]} rot={[0.2 * Math.sin(u * 5 + i), 0.5 * Math.sin(u * 4 + i * 2), 0.6 * Math.sin(u * 3 + i)]} color="#e9d49a" metal={0.6} />; })}</>);
  return (<><Cam p={[0, 0.2, mix(9, 8.8, u / d)]} /><Luces b="#5f7fb0" i={0.7} />{([[a, -1], [b, 1]] as [Eq, number][]).map(([e, k]) => <group key={e}><Casco eq={e} p={[k * 0.88, y - 0.2 + 0.03 * Math.sin(t * 2 + k), 0]} rot={[0.4 + 0.05 * Math.sin(t * 2 + k), -k * 0.35, k * 0.32]} s={0.72} />{[0, 1, 2].map((i) => { const w = (u * 0.45 + i / 3 + (k > 0 ? 0.15 : 0)) % 1; return <Texto3D key={i} s="Z" e={(0.12 + 0.2 * w) * Math.sin(Math.min(1, w * 4) * 1.57)} p={[k * 0.5 + 0.25 * Math.sin(w * 5), y + 0.45 + w * 0.8, 0.8]} color="#9fc4ff" />; })}</group>)}</>);
};
const partido = (id: string, m: Modo, a: Eq, na: number, b: Eq, nb: number, o: Op = {}): Plano => ({
  env: m === 'patea' ? 0.6 : 0.85, fondo: `linear-gradient(${o.ang ?? 160}deg, color-mix(in srgb, ${EQ[a].panel} 62%, #000) 0%, #0a0d13 49%, #0a0d13 51%, color-mix(in srgb, ${EQ[b].panel} 38%, #000) 100%)`,
  detras: (_u, _d, t) => <Focos t={t} c={EQ[a].panel} op={0.3} />, a3d: accion(m, a, b, o), dom: (u, d, t) => <><Tabla id={id} a={a} na={na} b={b} nb={nb} u={u} t={t} o={o} />{o.extra?.(u, d, t)}</>,
});
const Papel: React.FC<{w: number; children: ReactNode; style?: CSSProperties}> = ({w, children, style}) => <div style={{width: w, background: 'linear-gradient(170deg, #fffdf6, #e8e2d2)', color: TINTA, fontFamily: BC, fontWeight: 700, padding: '36px 44px', boxShadow: '0 40px 80px rgba(0,0,0,.6)', ...style}}>{children}</div>;
const Burbuja: React.FC<{u: number; a: number; yo?: boolean; children: ReactNode}> = ({u, a, yo, children}) => u < a ? null : <div style={{alignSelf: yo ? 'flex-end' : 'flex-start', maxWidth: 450, background: yo ? '#1f9be8' : '#e7e9ee', color: yo ? '#fff' : '#14161a', borderRadius: 40, padding: '16px 32px', fontWeight: 700, fontSize: 52, lineHeight: 1.12, transformOrigin: yo ? '100% 100%' : '0 100%', transform: `scale(${mix(0.3, 1, gs(u, a, 0.25, 'back.out(1.8)'))})`}}>{children}</div>;

export const P: Record<IdPlano, Plano> = {
  /* ═══ GANCHO ═══ */
  jets: {
    fondo: 'linear-gradient(180deg, #1a7fb8 0%, #7fc4e6 55%, #e9f4f8 100%)', detras: (_u, _d, t) => <Veloz t={t} />,
    a3d: (u) => { const k = gs(u, 0, 0.75, 'power2.in'), v = gs(u, 0.75, 1.0), s = 0.12 * tiembla(u, 0.75, 0.6, 50); return (<><Cam p={[s, 0.1 + s, 8.4]} m={[0, -0.1, 0]} /><Luces b="#bfe6ff" /><Nube p={[-1.4, 2.2, -2]} s={3} g={0.4} /><Nube p={[1.7, -1.7, -2]} s={3.4} g={2} />
      <Casco eq="NE" p={[mix(0.85, 1.9, v), mix(-0.25, 1.4, v), -2.4 * v]} rot={[0.05 + v * 9, -0.9, v * 3]} s={0.9} />
      <group position={[mix(-1.7, -0.45, k) + 0.4 * v, mix(0.75, 0.05, k), mix(3.4, 0.7, k)]} rotation={[0, 0.95 - 0.5 * v, mix(0.35, 0, k)]}><Casco eq="NYJ" s={0.98} />{[1, -1].map((q) => <mesh key={q} position={[q * 1.5, -0.1, -0.25]} rotation={[0, q * 0.45, 0]}><boxGeometry args={[1.3, 0.06, 0.6]} /><meshPhysicalMaterial color="#0f6a4c" clearcoat={1} roughness={0.25} /></mesh>)}<Destello p={[0, 0, -1.4]} s={2.6} color="#ffb04a" /></group>
      <Destello p={[0.5, 0, 1.6]} s={8} color="#fff3c8" op={u > 0.75 ? 1 - r(u, 0.75, 0.4) : 0} /></>); },
    dom: (u) => (<><Abs y={215}><Pop u={u} a={0.02} desde={1.6}><Rotulo t="SEMANA 16" tam={150} /></Pop></Abs>{u > 0.78 ? <Abs y={1040}><Pop u={u} a={0.78} desde={2.4}><Rotulo t="34 - 0" tam={290} color={AMARILLO} giro={-5} /></Pop></Abs> : null}</>),
  },
  papa: {
    fondo: 'linear-gradient(180deg, #7d2130 0%, #3a0b14 62%, #1a0508 63%, #0a0204 100%)',
    a3d: (u, d, t) => (<><Cam p={[0, 0.2, mix(9.2, 8.3, u / d)]} m={[0, -0.05, 0]} /><Luces a="#ffe2bd" b="#ffb06a" /><Sombra p={[0, -1.32, 0.6]} s={4} />
      <Casco eq="KC" p={[-0.35, 0.95, -0.4]} rot={[0.3, 0.35 + 0.05 * Math.sin(t * 2), 0]} s={1.35 * gs(u, 0, 0.4, 'back.out(1.5)')} /><Corbata p={[-0.32, -0.32, 0.75]} s={0.72 * gs(u, 0.15, 0.3)} rot={[0, 0.25, 0.04 * Math.sin(t * 3)]} />
      <Casco eq="SF" p={[1.05, -0.98 + 0.05 * Math.abs(Math.sin(t * 6)), 1.0]} rot={[-0.35, -0.75, 0]} s={0.4} /></>),
    dom: (_u, _d, t) => <Abs y={210}>{t > G.papa - 0.05 ? <Pop u={t - G.papa + 0.05} desde={2}><Rotulo t="¿PAPÁ?" tam={210} color={AMARILLO} giro={-4} /></Pop> : null}</Abs>,
  },
  error: {
    fondo: 'linear-gradient(180deg, #0f7f86, #0a5a63)',
    dom: (u, d, t) => { const q = t - G.error, n = q > 0.12 ? Math.min(9, 1 + Math.floor((q - 0.12) * 14)) : 0; return (<>{Array.from({length: n + 1}, (_, i) => (
      <div key={i} style={{position: 'absolute', left: 130 + i * 17, top: 400 + i * 46, width: 760, background: '#c9cdd2', border: '5px solid #fff', borderRightColor: '#4b5058', borderBottomColor: '#4b5058', boxShadow: '10px 12px 0 rgba(0,0,0,.35)', fontFamily: BC, color: '#111', transform: i ? undefined : `scale(${mix(0.7, 1, gs(u, 0, 0.2))})`}}>
        <div style={{background: 'linear-gradient(90deg, #0b2a8a, #3f7bff)', color: '#fff', fontWeight: 800, fontSize: 48, padding: '8px 22px', display: 'flex', justifyContent: 'space-between'}}><span>decisiones.exe</span><span>×</span></div>
        <div style={{display: 'flex', gap: 28, alignItems: 'center', padding: '34px 30px 20px'}}><svg width="130" height="130" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#d9152b" /><path d="M19 19 L41 41 M41 19 L19 41" stroke="#fff" strokeWidth="7" strokeLinecap="round" /></svg><div style={{fontWeight: 700, fontSize: 60, lineHeight: 1.1}}>{i || q > 0.1 ? <>Error terrible:<br />confiar en Green Bay</> : <>¿Quieres confiar<br />en Green Bay?</>}</div></div>
        <div style={{display: 'flex', gap: 24, justifyContent: 'center', paddingBottom: 30}}>{['SÍ', 'TAMBIÉN SÍ'].map((s) => <div key={s} style={{border: '4px solid #fff', borderRightColor: '#4b5058', borderBottomColor: '#4b5058', padding: '6px 44px', fontWeight: 800, fontSize: 52}}>{s}</div>)}</div></div>))}
      <Mano x={mix(900, 300, gs(t, G.error - 0.55, 0.5))} y={mix(1200, 740, gs(t, G.error - 0.55, 0.5))} e={q > 0 && q < 0.12 ? 0.8 : 1} /></>); },
  },
  green: {
    fondo: F.lluvia, detras: (_u, _d, t) => <Lluvia t={t} />,
    a3d: (u, d, t) => (<><Cam p={[mix(-0.8, 0.5, u / d), 0.4, mix(8.6, 7.7, u / d)]} m={[0, -0.05, 0]} /><Luces a="#b9cce0" b="#7e9cc0" i={0.85} /><Sombra p={[0, -1.1, 0]} s={3.6} /><Nube p={[-0.6, 2.35, 0.6]} s={2.4} g={0.2} /><Nube p={[0.6, 2.45, 0.4]} s={2.6} g={1.4} />
      <group position={[0, -0.05, 0]} rotation={[0.38, 0.3 * Math.sin(t * 0.9), 0.06]}><Casco eq="GB" s={1.0} /><Queso p={[0, 1.18, -0.1]} rot={[0.75, 0.25, 0.1]} s={0.72} /></group></>),
    dom: (_u, _d, t) => <Abs y={1090}>{t > G.bay ? <Sello t="PÉSIMA IDEA" u={t - G.bay} tam={150} giro={-6} /> : null}</Abs>,
  },
  titulo: {
    fondo: F.negro, detras: (u) => <Rayos g={u * 30} c={AMARILLO} op={0.2} />,
    a3d: (u, d, t) => { const e: Eq[] = ['KC', 'BUF', 'GB', 'DET', 'SF', 'NYJ', 'CHI', 'DAL']; return (<><Cam p={[0, 0.9, 9.6]} m={[0, 0, 0]} giro={0.05 * Math.sin(t * 2)} /><Luces b="#ffd98a" />{e.map((q, i) => { const a = (i / 8) * 6.283 + t * 1.5; return <Casco key={q} eq={q} p={[Math.cos(a) * 1.35, 1.55 + 0.25 * Math.sin(a * 2 + t * 3), Math.sin(a) * 1.35]} rot={[t * 1.7 + i, a * 2, t + i]} s={0.4 * gs(u, i * 0.03, 0.35, 'back.out(1.6)')} />; })}</>); },
    dom: (u) => (<><Abs y={770}><Pop u={u} a={0.05} desde={1.8}><Rotulo t="LA NFL PERDIÓ" tam={158} /></Pop></Abs><Abs y={950}><Pop u={u} a={0.22} desde={2.2}><Rotulo t="LA CABEZA" tam={236} color={AMARILLO} giro={-3} /></Pop></Abs></>),
  },
  semana: {
    fondo: F.azul, detras: (_u, _d, t) => <Focos t={t} c="#bfe4ff" op={0.4} />,
    a3d: (u, _d, t) => { const q = G.dieciseis - ini.semana, k = gs(u, Math.max(0, q - 0.1), 0.22, 'power3.in'); return (<><Cam p={[mix(-1.6, 0.8, gs(u, 0, 1.8)), 0.3, 8.8]} m={[0, 0.1, 0]} giro={0.04 * tiembla(u, q + 0.1, 0.5)} /><Luces b="#8fd0ff" /><Piso y={-1.1} color="#4db4ff" op={0.5} /><Texto3D s="16" e={1.75} p={[0, 0.35, mix(8, 0, k)]} rot={[0, 0.16 * Math.sin(t * 1.4), 0]} metal={0.75} brillo={0.22} /><Balon p={[1.25, 1.9, 0.6]} rot={[0, t, 0.6]} s={0.36 * gs(u, 0.1, 0.4, 'back.out(2)')} /></>); },
    dom: (u) => <><Titular u={u} t="SEMANA" tam={210} y={225} /><Abs y={1150}><Pop u={u} a={0.6}><Etiqueta t="16 PARTIDOS · CERO CORDURA" tam={64} /></Pop></Abs></>,
  },
  /* ═══ JUEVES ═══ */
  jueves: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} c="#ff9aa8" op={0.25} />,
    a3d: (u, d, t) => (<><Cam p={[mix(1.2, 0, u / d), 0.5, mix(8.8, 7.6, u / d)]} m={[0, -0.05, 0]} /><Luces b="#ff6a7a" /><Piso y={-1.2} color="#ff5a6e" op={0.35} /><Casco eq="HOU" p={[0.025 * Math.sin(t * 40) * r(u, d * 0.5, d * 0.5), 0.1, 0]} rot={[0.12, 0.35 + 0.1 * Math.sin(t), 0]} s={1.02} /><Cadena k={0} giro={t * 0.5} y={0.15} R={1.45} /><Cadena k={0} giro={-t * 0.4} incl={-0.45} R={1.45} /></>),
    dom: (u) => <><Titular u={u} t="JUEVES" tam={190} y={220} color={AMARILLO} /><Abs y={1165}><Pop u={u} a={0.5}><Etiqueta t="HOUSTON VS. LA MALDICIÓN" tam={66} fondo="#fff" /></Pop></Abs></>,
  },
  acabo: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 26} c="#ffd98a" op={0.24} />,
    a3d: (u, _d, t) => { const k = gs(u, 0.05, 1.3, 'power2.out'); return (<><Cam p={[0, 0.4, mix(7.6, 8.6, k)]} m={[0, -0.05, 0]} giro={0.05 * tiembla(u, 0.05, 0.5)} /><Luces b="#ffc978" /><Casco eq="HOU" p={[0, 0.1 + 0.18 * Math.abs(Math.sin(t * 5)), 0]} rot={[-0.12, 0.35 + u * 0.8, 0]} s={1.02} ojos="#ffd98a" /><Cadena k={k} giro={t * 0.5} y={0.15} R={1.45} /><Cadena k={k} giro={-t * 0.4} incl={-0.45} R={1.45} /><Destello p={[0, 0, 1.6]} s={8} color="#ffe2a0" op={0.9 * (1 - r(u, 0.05, 0.45))} /><Confeti q={u} c={['#a71930', '#ffffff', '#ffd60a']} /></>); },
    dom: (u) => <Titular u={u} t="¡SE ACABÓ!" tam={200} color={AMARILLO} giro={-3} y={215} />,
  },
  texans: {
    fondo: 'linear-gradient(115deg, #7d1426 0 49.6%, #fff 49.6% 50.4%, #04444c 50.4%)',
    a3d: (u) => { const k = gs(u, 0, 0.35), s = 0.08 * tiembla(u, 0.3, 0.5, 50); return (<><Cam p={[s, 0.1 + s, 8.6]} m={[0, 0, 0]} /><Luces /><Casco eq="HOU" p={[mix(-4, -0.72, k), 0.75, 0]} rot={[0.05, 0.75, 0]} s={0.92} /><Casco eq="PHI" p={[mix(4, 0.78, k), -0.35, 0]} rot={[0.05, -0.75, 0]} s={0.92} /></>); },
    dom: (u) => (<><Abs y={225}><Pop u={u} a={0.1} desde={2}><Rotulo t="HOUSTON" tam={190} /></Pop></Abs><Abs y={1130}><Pop u={u} a={0.4} desde={2}><Rotulo t="PHILADELPHIA" tam={150} /></Pop></Abs></>),
  },
  serie: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} op={0.2} />,
    dom: (u) => (<><Titular u={u} t="SERIE HISTÓRICA" tam={134} color={AMARILLO} y={225} /><Abs y={430}><Tablero w={920}>{['2002', '2006', '2010', '2014', '2018', '2022', '2026'].map((a, i) => { const x = 0.08 + i * 0.1, h = i === 6; return <div key={a} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 106, padding: '0 20px', borderTop: i ? '2px solid rgba(255,255,255,.12)' : undefined, opacity: u > x ? 1 : 0.08, transform: `translateX(${mix(140, 0, gs(u, x, 0.22))}px)`, background: h ? 'rgba(255,214,10,.16)' : undefined}}><Matriz t={a} tam={72} paso={5} color="#d8e4f0" /><Matriz t={h ? 'GANA HOUSTON' : 'GANA PHILADELPHIA'} tam={h ? 70 : 54} paso={5} color={h ? '#ffd60a' : '#37b7ad'} /></div>; })}</Tablero></Abs></>),
  },
  mHOU: partido('HOU', 'choque', 'HOU', 17, 'PHI', 13, {sup: 'JUEVES', pie: '1-6 DE POR VIDA'}),
  anos: {
    fondo: F.noche,
    a3d: (u, d) => { const n = 24 * gs(u, 0.02, d - 0.6, 'power1.inOut'); return (<><Cam p={[0, 0.2, 8.5]} m={[0, 0, 0]} giro={0.05 * Math.sin(u)} /><Luces b="#ff6a7a" />{Array.from({length: 25}, (_, i) => { const z = (i - n) * -5.5, f = i === 24; return z > 7 || z < -26 ? null : <Texto3D key={i} s={String(2002 + i)} e={1.02} p={[f ? 0 : 0.55 * Math.sin(i * 2.1), f ? 0.5 : 0.4 + 0.35 * Math.cos(i * 1.7), z]} rot={[0, 0.12 * Math.sin(i), 0]} color={f ? '#ffd60a' : i % 2 ? '#a71930' : '#f2f2f2'} metal={0.5} />; })}</>); },
    dom: (u, d) => <Abs y={1010}><Tablero w={840}><div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34}}><Num t={String(Math.floor(24 * gs(u, 0.02, d - 0.6, 'power1.inOut') + 0.02)).padStart(2, '0')} h={170} color={LED} /><Matriz t="AÑOS. SOLAMENTE." tam={66} paso={5} /></div></Tablero></Abs>,
  },
  /* ═══ VIERNES: GREEN BAY ═══ */
  viernes: {
    fondo: F.queso,
    dom: (u, _d, t) => (<><Titular u={u} t="VIERNES" tam={190} y={215} color={AMARILLO} /><Abs y={510}><div style={{width: 860, height: 660, position: 'relative', transform: `rotate(${mix(8, -3, gs(u, 0, 0.5))}deg)`, background: 'linear-gradient(135deg, #ffc93c, #e79a0c)', borderRadius: 34, boxShadow: '0 40px 90px rgba(0,0,0,.6)', color: '#17332b', fontFamily: BC, overflow: 'hidden'}}>
      <div style={{background: '#17332b', color: '#ffc93c', fontFamily: ANTON, fontSize: 72, textAlign: 'center', lineHeight: 1.6}}>AFICIONADO TEMPORAL</div><div style={{padding: '30px 46px', fontSize: 62, fontWeight: 800, lineHeight: 1.32}}>EQUIPO: GREEN BAY<br />VIGENCIA: 1 PARTIDO<br />MOTIVO: QUE PIERDA CHICAGO<br />EQUIPO REAL: DETROIT</div>
      <svg width="500" height="110" viewBox="0 0 500 110" style={{position: 'absolute', left: 46, bottom: 24}}><path d="M10 80 C60 -20 90 130 130 50 S200 20 230 70 S330 90 470 40" fill="none" stroke="#0b1f8a" strokeWidth="8" strokeLinecap="round" pathLength={1} strokeDasharray={`${gs(u, 0.5, 0.9, 'none')} 1`} /></svg></div></Abs>{u > 1.5 ? <Abs y={1000} x={420} w={560}><Sello t="APROBADO" u={u - 1.5} tam={104} color="#1d8a45" /></Abs> : null}<div style={{display: 'none'}}>{t}</div></>),
  },
  queso: {
    fondo: F.queso, detras: (u) => <Rayos g={u * 12} c="#ffc132" op={0.2} />,
    a3d: (u, d, t) => { const k = gs(u, 0.15, 0.55, 'bounce.out'); return (<><Cam p={[mix(-1.4, 1, u / d), 0.3, 8.6]} m={[0, 0.1, 0]} /><Luces b="#ffe08a" /><Piso y={-1.2} color="#ffc132" op={0.4} /><group rotation={[0.03, 0.45 * Math.sin(t * 1.3), 0.03 * Math.sin(t * 5)]}><Casco eq="GB" p={[0, -0.12, 0]} s={1.0} /><Queso p={[0, mix(3.6, 1.12, k), -0.1]} rot={[0.75, 0.25 * Math.sin(u * 2), 0]} s={0.78} /></group></>); },
    dom: (u) => <Titular u={u} a={0.55} t="¡VAMOS, PACKERS!" tam={138} color={AMARILLO} />,
  },
  busca: {
    fondo: F.noche,
    dom: (u, _d, t) => { const q = '¿por qué no le voy a Green Bay?', n = Math.floor(q.length * gs(u, 0.05, 0.75, 'none')); return (<Abs y={215}><Celular fondo="#fff" style={{transform: `translateY(${mix(500, 0, gs(u, 0, 0.35))}px) rotate(${mix(-6, 1.5, gs(u, 0, 0.6))}deg)`}}>
      <div style={{padding: '110px 34px 0'}}><div style={{border: '5px solid #d5d9df', borderRadius: 46, padding: '16px 30px', fontWeight: 700, fontSize: 46, lineHeight: 1.1, minHeight: 100}}>{q.slice(0, n)}<span style={{opacity: Math.sin(t * 14) > 0 ? 1 : 0}}>|</span></div>
      {[['Por lo que acaba de pasar', 'Actualizado hace 1 minuto'], ['Porque ya sabías cómo iba a acabar', 'Tu memoria · hace años'], ['Quizás quisiste decir: Detroit', 'Sugerencia automática']].map(([a, b], i) => { const x = 0.9 + i * 0.28; return <div key={a} style={{marginTop: 34, opacity: cl((u - x) * 8), transform: `translateY(${mix(40, 0, gs(u, x, 0.25))}px)`}}><div style={{color: '#1a49c8', fontWeight: 800, fontSize: 54, lineHeight: 1.05}}>{a}</div><div style={{color: '#5a616b', fontWeight: 600, fontSize: 38}}>{b}</div></div>; })}</div></Celular></Abs>); },
  },
  mCHI: partido('CHI', 'patea', 'CHI', 21, 'GB', 19, {sup: 'VIERNES', arriba: true}),
  nada: {
    fondo: F.queso,
    a3d: (u, _d, t) => { const q = G.nada - ini.nada, k = gs(u, 0.35, 0.6); return (<><Cam p={[mix(-1.4, 0.3, gs(u, 0, 1.6)), mix(1.2, 2.2, k), 8.2]} m={[0, 0, 0]} /><Luces /><Piso y={-1.12} color="#ffcf5a" op={0.4} /><Sombra p={[0, -1.1, 0]} s={4} /><Caja p={[0, -0.18, 0]} rot={[0, -0.25 + 0.03 * Math.sin(t * 3), 0]} s={1.1} abre={k} />{u > q ? <Destello p={[0.9 * Math.sin(t * 3), 1.3 + 0.4 * Math.sin(t * 5), 0.8]} s={0.25} color="#cfcfcf" /> : null}</>); },
    dom: (_u, _d, t) => <Abs y={235}>{t > G.nada - 0.05 ? <Pop u={t - G.nada + 0.05} desde={1.8}><Rotulo t="GRACIAS." tam={220} color={AMARILLO} /></Pop> : null}</Abs>,
  },
  /* ═══ BUFFALO ═══ */
  allen: {
    fondo: F.azul, detras: (u) => <Rayos g={-u * 16} c="#8fb8ff" op={0.22} />,
    a3d: (u, d, t) => (<><Cam p={[mix(1.8, 0, gs(u, 0, 1.2)), mix(-0.9, 0.1, gs(u, 0, 1.2)), mix(7, 6.2, u / d)]} m={[0, 0, 0]} /><Luces b="#6aa0ff" i={1.2} /><Humo t={t} n={16} colores={['#2f6cff', '#ff3a4a']} op={0.42} radio={2.1} y={-1.5} /><Casco eq="BUF" p={[0, 0.1, 0]} rot={[mix(0.5, 0.06, gs(u, 0, 0.8)), 0.4 - u * 0.25, 0]} s={1.05} ojos="#7fb0ff" ojosI={1.6} /></>),
    dom: (u) => <Titular u={u} a={0.15} t="JOSH ALLEN" tam={185} y={215} color={AMARILLO} />,
  },
  noventa: {
    env: 0.5,
    a3d: (u, d) => (<><Cam p={[mix(-6, 4, u / d), mix(8, 4.5, u / d), mix(50, 40, u / d)]} m={[0, 5, 0]} fov={46} /><Luces i={0.7} /><Estadio zona="DENVER" color="#0a2343" /></>),
    dom: (u, d) => { const s = Math.max(70, 90 - Math.floor(20 * gs(u, 0.45, Math.max(0.5, d - 0.6), 'none'))); return (<><Abs y={270}><Tablero w={920}><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t="LE QUEDAN" tam={88} paso={6} color="#ffd9a0" /></div><div style={{display: 'flex', justifyContent: 'center', margin: '26px 0'}}><Num t={`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`} h={330} color={LED} /></div><div style={{display: 'flex', justifyContent: 'space-between'}}><Matriz t="DENVER 20" tam={74} paso={5} color="#ff8a4a" /><Matriz t="BUFFALO 17" tam={74} paso={5} color="#7fb0ff" /></div></Tablero></Abs></>); },
  },
  tarde: {
    env: 0.75, fondo: 'linear-gradient(180deg, #ffb25a 0%, #e8743a 50%, #1d0906 100%)',
    a3d: (u, _d, t) => { const q = Math.max(0.35, G.denver - ini.tarde), k = r(u, 0.02, q - 0.02), v = gs(u, q, 0.8), g = tiembla(u, q, 0.5, 46); return (<><Cam p={[0.1 * g, 0.4, 8.4]} m={[0, 0, 0]} /><Luces a="#ffe1b0" b="#ffb25a" /><Sombra p={[0, -1.15, 0]} s={3.6} />
      <group position={[0, 0.05, 0]} rotation={[-0.06 - v * 0.75, 0.35 * (1 - v), v * 0.5]}><Casco eq="DEN" s={1.02} />{v < 0.1 ? <Lentes /> : null}</group>{v >= 0.1 ? <group position={[1.1 * v, 1.2 * v, 1]} rotation={[v * 6, v * 4, 0]}><Lentes /></group> : null}
      {k < 1 ? <Balon p={[mix(-2.6, 0, k), mix(2.4, 0.1, k) + 0.7 * Math.sin(k * 3.14), mix(3.6, 1.4, k)]} rot={[0, t * 18, 1]} s={0.42} /> : <Balon p={[-1.6 * v, 0.1 + 1.6 * v - 2.4 * v * v, 1.6]} rot={[t * 9, 0, 1]} s={0.42} />}<Destello p={[0, 0, 1.8]} s={6} op={u > q ? 0.9 * (1 - r(u, q, 0.3)) : 0} color="#fff3c8" /></>); },
    dom: (u) => <><Titular u={u} t="TOUCHDOWN" tam={176} color={AMARILLO} /><Abs y={1165}><Pop u={u} a={0.3}><Etiqueta t="46 YARDAS · QUEDABAN 1:10" tam={66} fondo="#fff" /></Pop></Abs></>,
  },
  mBUF: partido('BUF', 'fuego', 'BUF', 24, 'DEN', 20, {sup: 'VIERNES', pie: 'USÓ 20 DE LOS 90 SEGUNDOS', arriba: true}),
  /* ═══ SEATTLE ═══ */
  mSEA: partido('SEA', 'empuja', 'SEA', 20, 'LAR', 13, {sup: 'VIERNES', ang: 200}),
  revancha: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} c="#9fe07a" op={0.3} />,
    a3d: (u) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#9fe07a" /><Casco eq="SEA" p={[mix(-3, -0.95, gs(u, 0, 0.4)), -0.95, 0.4]} rot={[0.05, 0.9, 0]} s={0.6} /><Casco eq="LAR" p={[mix(3, 0.95, gs(u, 0, 0.4)), -0.95, 0.4]} rot={[0.05, -0.9, 0]} s={0.6} /></>),
    dom: (u, d) => { const q = gs(u, 0.1, d * 0.5, 'power1.inOut'); return (<Abs y={270}><Calendario arriba={q >= 1 ? 'REVANCHA' : 'SEMANA'} grande={String(16 + Math.min(2, Math.floor(q * 2.02)))} hoja={q > 0 && q < 1 ? (q * 4) % 1 : 0} w={760} tam={430} circulo={gs(u, d * 0.55, 0.45)} /></Abs>); },
  },
  /* ═══ SÁBADO ═══ */
  sabado: {
    fondo: F.naranja, detras: (_u, _d, t) => <Focos t={t} c="#ffb27a" op={0.3} />,
    a3d: (u, d) => (<><Cam p={[mix(-1.6, 0.4, u / d), 0.3, 8.4]} m={[0, 0, 0]} /><Luces b="#ff9a4a" /><Piso y={-1.15} color="#ff8a3a" op={0.45} /><Casco eq="CIN" rot={[0.05, -0.5 + u * 0.7, 0]} s={1.05 * gs(u, 0, 0.35, 'back.out(1.8)')} /></>),
    dom: (u) => <><Titular u={u} t="SÁBADO" tam={200} y={215} color={AMARILLO} /></>,
  },
  p45: {
    fondo: F.lluvia,
    a3d: (u, _d, t) => { const q = Math.max(0.25, G.p45 - ini.p45), k = gs(u, q - 0.25, 0.25, 'power3.in'), v = gs(u, q, 0.6, 'elastic.out(1,0.4)'); return (<><Cam p={[0, 0.3, 8.8]} m={[0, 0, 0]} giro={0.04 * tiembla(u, q, 0.5)} /><Luces b="#7ec8ff" i={0.9} /><Sombra p={[0, -1.35, 0]} s={3.6} /><Casco eq="CIN" p={[0, -0.6 - 0.2 * v, 0]} rot={[0.3, 0.3 * Math.sin(t * 2), 0.12 * v]} s={0.86} aplasta={mix(1, 0.72, v)} /><Texto3D s="45" e={1.35} p={[0, mix(5, 0.95, k), 0.3]} rot={[0, 0.1, 0.06 * v]} color="#0a9bea" metal={0.5} /></>); },
    dom: (_u, _d, t) => <Abs y={225}>{t > G.p45 ? <Pop u={t - G.p45}><Etiqueta t="SEMANA 15 · CAROLINA SIN PIEDAD" tam={58} fondo="#fff" /></Pop> : null}</Abs>,
  },
  venganza: {
    fondo: 'radial-gradient(circle at 50% 40%, #6b1404 0%, #1c0502 48%, #000 100%)',
    a3d: (u, d, t) => (<><Cam p={[0.05 * Math.sin(t * 31) * r(u, 0.4, 0.4), -0.2, mix(6.6, 4.9, gs(u, 0, d, 'power2.in'))]} m={[0, 0, 0]} /><Luces a="#ff9a6a" b="#ff3a1a" i={1.2} /><Humo t={t} n={18} colores={['#ff4a12', '#ff9a2a', '#3a0a02']} op={0.5} radio={2} y={-1.5} /><Casco eq="CIN" p={[0, 0.05, 0]} rot={[mix(0.45, 0.06, gs(u, 0.05, 0.6)), 0, 0]} s={1.05} ojos="#ffe04a" ojosI={1 + 1.2 * gs(u, 0.4, 0.2)} /></>),
    dom: (u) => <Titular u={u} a={0.25} t="MODO VENGANZA" tam={150} color={AMARILLO} y={225} />,
  },
  mCIN: partido('CIN', 'choque', 'CIN', 41, 'IND', 23, {sup: 'SÁBADO', pie: 'ALGUIEN TENÍA QUE PAGAR', lado: -1, ang: 20}),
  mWSH: partido('WSH', 'aplasta', 'WSH', 17, 'MIN', 10, {sup: 'SÁBADO', arriba: true}),
  tutorial: {
    fondo: F.queso,
    dom: (u, _d, t) => (<Abs y={260}><div style={{width: 960, borderRadius: 34, overflow: 'hidden', background: '#101216', boxShadow: '0 50px 100px rgba(0,0,0,.7)', fontFamily: BC, color: '#fff', transform: `perspective(1600px) rotateX(6deg) scale(${mix(0.7, 1, gs(u, 0, 0.35, 'back.out(1.6)'))})`}}>
      <div style={{height: 560, position: 'relative', background: 'linear-gradient(140deg, #5a1414, #1c0606)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}><Rotulo t="CÓMO GANARLE" tam={118} color="#ffb612" /><Rotulo t="A UN RIVAL DEL NORTE" tam={92} /><Etiqueta t="PASO 1: ANOTAR MÁS QUE ELLOS" tam={48} style={{marginTop: 26}} />
        <div style={{position: 'absolute', left: 30, right: 30, bottom: 26, height: 12, borderRadius: 6, background: 'rgba(255,255,255,.3)'}}><div style={{height: 12, borderRadius: 6, width: `${10 + 38 * u}%`, background: '#ff2338'}} /></div></div>
      <div style={{padding: '26px 36px 36px'}}><div style={{fontWeight: 800, fontSize: 60, lineHeight: 1.08}}>Tutorial para Green Bay (fácil, 2026)</div><div style={{fontWeight: 600, fontSize: 44, color: '#a9b1bc'}}>Canal: Washington · 1 alumno reprobado</div>
        <div style={{marginTop: 22, display: 'flex', gap: 22}}><div style={{background: u > 0.8 ? '#5b626d' : '#ff2338', borderRadius: 40, padding: '10px 40px', fontWeight: 800, fontSize: 50}}>{u > 0.8 ? 'SUSCRITO' : 'SUSCRIBIRSE'}</div><div style={{background: '#2a2f38', borderRadius: 40, padding: '10px 40px', fontWeight: 800, fontSize: 50}}>COMPARTIR A GB</div></div></div></div><Mano x={mix(980, 300, gs(t, ini.tutorial + 0.25, 0.5))} y={mix(1100, 800, gs(t, ini.tutorial + 0.25, 0.5))} e={u > 0.75 && u < 0.9 ? 0.8 : 1} /></Abs>),
  },
  /* ═══ DOMINGO ═══ */
  domingo: {
    env: 0.7,
    a3d: (u) => (<><Cam p={[0, mix(26, 7, gs(u, 0, 1.0)), mix(66, 42, gs(u, 0, 1.0))]} m={[0, 5, 0]} fov={46} /><Luces /><Estadio zona="DOMINGO" color="#7a5a00" /></>),
    dom: (u) => <Abs y={330}><Pop u={u} a={0.05} desde={2}><Rotulo t="DOMINGO" tam={250} color={AMARILLO} /></Pop></Abs>,
  },
  mTB: partido('TB', 'orbita', 'TB', 26, 'ATL', 9, {pie: 'CAÑONAZO TRAS CAÑONAZO'}),
  mCAR: partido('CAR', 'choque', 'CAR', 16, 'PIT', 6, {arriba: true, ang: 25}),
  mBAL: partido('BAL', 'empuja', 'BAL', 23, 'CLE', 20, {lado: -1, extra: (u, d) => <svg width="1080" height="150" viewBox="0 0 1080 150" style={{position: 'absolute', top: 205, left: 0}}><path d={`M0 90 ${[0, 1, 2, 3].map((i) => `H${i * 270 + 90} l22 -26 l20 26 h14 l18 -74 l26 118 l18 -44 h62`).join(' ')} H1080`} fill="none" stroke="#7dff9a" strokeWidth="8" strokeLinejoin="round" pathLength={1} strokeDasharray={`${gs(u, 0, d, 'none')} 1`} style={{filter: 'drop-shadow(0 0 12px #35ff6a)'}} /></svg>}),
  mLAC: partido('LAC', 'aplasta', 'LAC', 22, 'MIA', 20, {arriba: true, lado: -1, ang: 200}),
  sotano: {
    fondo: 'linear-gradient(180deg, #20242c, #0a0c10)',
    detras: (u, d) => { const y = gs(u, 0.1, d * 0.75, 'power1.inOut') * 2600; return <>{['PB', '-1', '-2', '-3', '-4', 'SÓTANO'].map((s, i) => <div key={s} style={{position: 'absolute', left: 0, right: 0, top: 230 + i * 520 - y, height: 500, borderTop: '20px solid #3a4150', background: i === 5 ? 'linear-gradient(180deg, #7a5a00, #1a1300)' : 'repeating-linear-gradient(90deg, #171b22 0 88px, #1d222b 88px 92px)'}}><div style={{fontFamily: ANTON, fontSize: 190, color: 'rgba(255,255,255,.3)', padding: '205px 0 0', textAlign: 'center', lineHeight: 1}}>{s}</div></div>)}</>; },
    a3d: (u, d, t) => { const f = gs(u, d * 0.75, 0.3); return (<><Cam p={[0, 0.2, 9]} giro={0.02 * tiembla(u, d * 0.75, 0.5)} /><Luces b="#ffd98a" /><Casco eq="MIA" p={[-0.88, -0.1 - 0.12 * Math.sin(t * 6), 0]} rot={[0.4, 0.35, 0.12 * Math.sin(t * 9)]} s={0.76} /><Casco eq="LAC" p={[0.92, 0.35 + 0.12 * Math.sin(t * 6), 0]} rot={[0.4, -0.35, 0.12 * Math.sin(t * 8)]} s={0.76} /><Destello p={[0, -0.6, 1]} s={6 * f} color="#ffd24a" op={0.6 * f} /></>); },
    dom: (_u, _d, t) => <><Abs y={225}>{t > G.empeorar - 0.1 ? <Pop u={t - G.empeorar + 0.1} desde={1.7}><Rotulo t="CARRERA AL SÓTANO" tam={118} color={AMARILLO} /></Pop> : null}</Abs><Abs y={1150}>{t > G.draft - 0.05 ? <Sello t="PICK N.º 1, VEN A MÍ" u={t - G.draft + 0.05} tam={92} color="#ffd60a" giro={-3} /> : null}</Abs></>,
  },
  mNO: partido('NO', 'lluvia', 'NO', 41, 'ARI', 16, {pie: 'SIN PREGUNTAR'}),
  /* ═══ JETS 34, PATRIOTS 0 ═══ */
  pizarra: {
    fondo: 'radial-gradient(circle at 50% 35%, #8a5a30, #3a2210 75%)',
    dom: (u, d, t) => { const N: [number, number, string, string, number][] = [[90, 250, 'JETS', '#125740', -5], [650, 235, '34', '#111', 4], [380, 560, '¿¿??', '#b3121f', -2], [80, 860, 'NE', '#002244', 5], [660, 850, '0', '#111', -4]], z = mix(1, 1.2, gs(u, 0, d, 'power1.in')); return <div style={{position: 'absolute', inset: 0, transform: `scale(${z}) rotate(${mix(-1.5, 1.5, u / d)}deg)`}}>
      {N.map(([x, y, s, c, g], i) => u > i * 0.14 ? <div key={i} style={{position: 'absolute', left: x, top: y, width: 320, height: 270, background: '#fdf8ea', border: '12px solid #fff', boxShadow: '0 22px 34px rgba(0,0,0,.5)', transform: `rotate(${g}deg) scale(${mix(1.6, 1, gs(u, i * 0.14, 0.18))})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: s.length > 3 ? 130 : 190, color: c}}>{s}</div> : null)}
      <svg width="1080" height="1300" style={{position: 'absolute'}}>{[[250, 270, 810, 255], [810, 255, 540, 580], [250, 270, 540, 580], [540, 580, 240, 880], [540, 580, 820, 870], [240, 880, 820, 870]].map(([a, b, c2, e], i) => { const k = gs(u, 0.45 + i * 0.12, 0.2); return k > 0 ? <g key={i}><line x1={a} y1={b} x2={mix(a, c2, k)} y2={mix(b, e, k)} stroke="#e01127" strokeWidth="7" /><circle cx={a} cy={b} r="15" fill="#e01127" /></g> : null; })}</svg>
      {t > G.esto ? <Abs y={1185}><Pop u={t - G.esto}><Rotulo t="NO CUADRA" tam={150} color={AMARILLO} giro={-3} /></Pop></Abs> : null}</div>; },
  },
  jets2: {
    fondo: rad('#17805b', '#06271c'), detras: (u) => <Rayos g={u * 20} op={0.14} />,
    a3d: (u, d) => (<><Cam p={[0, 0, mix(6.4, 5, gs(u, 0, d))]} m={[0, 0.05, 0]} /><Luces b="#7dffc4" /><Casco eq="NYJ" rot={[0.03, mix(-1.2, 0.2, gs(u, 0, 0.45)), 0.06]} s={1.05} /></>),
    dom: (u) => <Titular u={u} a={0.08} t="¿LOS JETS?" tam={190} giro={-3} y={220} />,
  },
  p34: {
    fondo: F.oro, detras: (u) => <Rayos g={-u * 26} c="#ffe07a" op={0.26} />,
    a3d: (u, _d, t) => (<><Cam p={[mix(-1.8, 0.8, gs(u, 0, 1.4)), 0.3, 8.6]} m={[0, 0, 0]} giro={0.03 * tiembla(u, 0.15, 0.5)} /><Luces b="#ffb066" /><Texto3D s="34" e={1.9} p={[0, 0.25, mix(8, 0, gs(u, 0, 0.16, 'power3.in'))]} rot={[0.05, 0.2 * Math.sin(t * 1.6), 0]} metal={0.8} brillo={0.25} /><Confeti q={u} c={['#125740', '#ffffff', '#ffd60a']} n={60} /></>),
    dom: (u) => <><Titular u={u} a={0.2} t="¿¿34??" tam={190} y={215} /><Abs y={1130}><Pop u={u} a={0.5}><Etiqueta t="EN UN SOLO PARTIDO" tam={76} fondo="#fff" /></Pop></Abs></>,
  },
  cero: {
    fondo: 'radial-gradient(circle at 50% 42%, #2b3038 0%, #0c0e12 45%, #000 100%)',
    a3d: (u, d, t) => { const q = G.cero - ini.cero, k = gs(u, q - 0.15, 0.2, 'power3.in'), v = gs(u, q + 0.05, 2.0, 'none'); return (<><Cam p={[0, 0.3, mix(8.6, 7.2, gs(u, q, d - q, 'none'))]} m={[0, 0, 0]} giro={0.03 * tiembla(u, q + 0.05, 0.45)} /><Luces a="#cfd8e6" b="#7f93b0" i={0.8} /><Sombra p={[0, -1.35, 0]} s={3.6} /><Casco eq="NE" p={[0, -0.6, 0.3]} rot={[mix(0.02, 0.42, gs(u, q, 0.8)), 0.22 * Math.sin(t * 0.9), 0]} s={0.78} /><Texto3D s="0" e={1.35} p={[0, mix(5, 1.15, k), -0.2]} rot={[0, v * 0.6, 0]} color="#ff3a55" metal={0.4} /></>); },
    dom: (u, _d, t) => { const w = t - G.fin_j2 - 0.35; return <>{w > 0 ? <div style={{position: 'absolute', left: mix(1150, -420, r(w, 0, 1.0)), top: 1150 - 60 * Math.abs(Math.sin(u * 7))}}><svg width="190" height="190" viewBox="0 0 100 100" style={{transform: `rotate(${-u * 420}deg)`}}>{Array.from({length: 12}, (_, i) => <path key={i} d={`M50 50 Q${50 + 46 * Math.cos(i)} ${50 + 46 * Math.sin(i)} ${50 + 40 * Math.cos(i + 1.2)} ${50 + 40 * Math.sin(i + 1.2)} T${50 + 34 * Math.cos(i + 2.6)} ${50 + 34 * Math.sin(i + 2.6)}`} fill="none" stroke={i % 2 ? '#b98a4e' : '#8a6230'} strokeWidth="3" />)}</svg></div> : null}</>; },
  },
  empate: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} op={0.22} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#8fb8ff" /><Casco eq="NE" p={[-0.9, 1.62, 0]} rot={[0.35, 0.5, -0.08]} s={0.72} /><Casco eq="DET" p={[0.9, 1.62 + 0.04 * Math.sin(t * 5), 0]} rot={[-0.05, -0.45, 0.05]} s={0.72 * gs(u, 0.1, 0.35, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => <><Abs y={745}><Tablero w={920} style={{transform: `perspective(1600px) rotateY(${mix(20, 3, gs(u, 0, 0.7))}deg)`}}><Fila eq="PATRIOTS" n="0" color={EQ.NE.panel} h={168} /><Fila eq="YO" n="0" color={AMARILLO} h={168} brillo={t > G.cero2 ? 0.14 : 0} /><div style={{display: 'flex', justifyContent: 'center', marginTop: 10}}><Matriz t="SEMANA 16" tam={52} paso={5} color="#9fb4c8" /></div></Tablero></Abs><Abs y={1190}>{t > G.cero2 + 0.25 ? <Sello t="EMPATE TÉCNICO" u={t - G.cero2 - 0.25} tam={116} color="#ffd60a" /> : null}</Abs></>,
  },
  sillon: {
    fondo: 'linear-gradient(180deg, #3b4a63 0%, #26324a 68%, #1a120c 69%, #0d0806 100%)',
    detras: () => <><div style={{position: 'absolute', left: 110, top: 330, width: 250, height: 300, background: 'linear-gradient(160deg, #11254a, #27508a)', border: '16px solid #d9c7a4'}} /><div style={{position: 'absolute', right: 110, top: 360, width: 230, height: 170, background: '#0076b6', border: '14px solid #2a1a10', color: '#fff', fontFamily: ANTON, fontSize: 62, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>LIONS</div></>,
    a3d: (u, d, t) => { const tv = 0.7 + 0.3 * azar(Math.floor(t * 9)); return (<><Cam p={[mix(1.2, -0.3, u / d), 0.7, mix(9.6, 8.4, u / d)]} m={[0, 0, 0]} /><Luces a="#dfe9ff" b="#ffb066" i={0.7} /><pointLight position={[0, 0.5, 4]} intensity={26 * tv} color="#8fc0ff" /><Sillon p={[0, -0.6, 0]} /><Casco eq="DET" p={[-0.25, 0.2, 0.35]} rot={[-0.18, 0.12 + 0.04 * Math.sin(t * 2), 0.1]} s={0.72} />
      <group position={[1.0, -0.35, 0.55]}><mesh><cylinderGeometry args={[0.3, 0.22, 0.55, 24]} /><meshStandardMaterial color="#e0263c" /></mesh>{Array.from({length: 16}, (_, i) => <mesh key={i} position={[(azar(i) - 0.5) * 0.48, 0.3 + azar(i + 3) * 0.16, (azar(i + 8) - 0.5) * 0.48]}><sphereGeometry args={[0.085, 10, 8]} /><meshStandardMaterial color="#fff2c4" /></mesh>)}</group></>); },
    dom: (_u, _d, t) => <Abs y={1160}>{t > G.casa - 0.1 ? <Pop u={t - G.casa + 0.1}><Etiqueta t="YARDAS TOTALES: AL REFRI Y DE VUELTA" tam={54} /></Pop> : null}</Abs>,
  },
  /* ═══ LAS VEGAS ═══ */
  mLV: partido('LV', 'siesta', 'LV', 16, 'TEN', 10, {}),
  creditos: {
    fondo: '#000',
    dom: (u, d) => <><div style={{position: 'absolute', left: 0, right: 0, top: 1320 - gs(u, 0, d, 'none') * 1180, textAlign: 'center', fontFamily: BC, color: '#fff'}}>{[['ANÁLISIS COMPLETO', ''], ['Uno', 'GANÓ'], ['El otro', 'PERDIÓ'], ['Emoción', 'NO DISPONIBLE'], ['Jugada de la semana', 'EL SILBATAZO FINAL'], ['Se permite', 'SEGUIR DURMIENDO'], ['FIN', '']].map(([a, b], i) => b ? <div key={i} style={{marginBottom: 44}}><div style={{fontSize: 52, fontWeight: 600, color: '#9aa4b2'}}>{a}</div><div style={{fontSize: 88, fontWeight: 800, lineHeight: 1.05, letterSpacing: 3}}>{b}</div></div> : <div key={i} style={{fontFamily: ANTON, fontSize: 128, color: AMARILLO, marginBottom: 56, lineHeight: 1.15}}>{a}</div>)}</div><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #000 11%, transparent 20%, transparent 58%, #000 69%)'}} /></>,
  },
  /* ═══ SAN FRANCISCO Y SU PAPÁ ═══ */
  sf13: {
    fondo: F.oro, detras: (_u, _d, t) => <Focos t={t} />,
    a3d: (u, d, t) => { const k = gs(u, 0, d, 'power2.out'); return (<><Cam p={[mix(-2.6, 0.5, k), mix(1.5, 0.75, k), mix(11, 8.6, k)]} m={[0, -0.1, 0]} /><Luces b="#ffc978" /><Piso y={-1.1} color="#ffb84d" op={0.55} s={11} /><Casco eq="SF" p={[0, 0.2 + 0.05 * Math.sin(t * 2), 0]} rot={[-0.06, -0.8 + u * 0.4, 0]} s={1.0} />{[-1, 1].map((q) => <Trofeo key={q} p={[q * 1.3, -1.1, 0.4]} s={0.62 * gs(u, 0.15, 0.4, 'back.out(1.8)')} giro={t} />)}</>); },
    dom: (_u, _d, t) => <Abs y={205}>{t > G.trece ? <Pop u={t - G.trece + 0.04} desde={1.8}><div style={{display: 'flex', alignItems: 'center', gap: 30}}><Rotulo t="13" tam={270} color={AMARILLO} /><Rotulo t="GANADOS" tam={120} /></div></Pop> : null}</Abs>,
  },
  sfuna: {
    fondo: F.oro, detras: (u) => <Rayos g={u * 14} c={ORO} op={0.22} />,
    a3d: (u, d) => (<><Cam p={[mix(2.4, 1.2, u / d), -0.9, mix(5.6, 5, u / d)]} m={[0, -0.02, 0]} giro={-0.08} /><Luces b="#ffc978" i={1.2} /><Casco eq="SF" p={[0, 0.12, 0]} rot={[-0.08, 0.35 + u * 0.18, 0]} /><Destello p={[-0.6 + u * 0.8, 0.95, 0.75]} s={1.3} op={0.8 * Math.sin(cl(u / d) * 3.14)} color="#fff3d0" /></>),
    dom: (u) => <><Titular u={u} t="13-1" tam={280} color={AMARILLO} y={200} /></>,
  },
  quepaso: {
    fondo: F.negro,
    a3d: (u, d) => (<><Cam p={[0, 0.05, mix(6, 4.4, gs(u, 0.3, d - 0.3, 'none'))]} m={[0, 0, 0]} /><Luces i={0.8} /><Casco eq="SF" rot={[0.02, 0.32 * Math.sin(cl((u - 0.7) / 1.0) * 6.283), 0.05]} s={0.98} /></>),
    dom: (u) => <Titular u={u} t="¿Y QUÉ PASÓ?" tam={170} giro={-3} y={215} />,
  },
  siempre: {
    fondo: F.negro, detras: (u) => <div style={{position: 'absolute', inset: 0, opacity: gs(u, 0, 0.4), background: 'radial-gradient(circle at 50% 28%, rgba(230,20,45,.95) 0%, rgba(110,5,20,.55) 32%, transparent 62%)'}} />,
    a3d: (u, d, t) => { const k = gs(u, 0, 0.55), s = 0.03 * Math.sin(t * 47); return (<><Cam p={[0, 0.1, mix(8.4, 7.9, u / d)]} m={[0, 0.25, 0]} /><Luces b="#ff2238" i={0.95} /><Casco eq="KC" p={[0, mix(-1.5, 1.35, k), -2.2]} rot={[0.22, 0.1 * Math.sin(t * 1.3), 0]} s={1.9} ojos="#ff2a2a" ojosI={1.8} /><Humo t={t} n={14} colores={['#d3122b', '#4a0510']} op={0.45 * k} radio={2.4} y={-0.9} alto={2.4} e={2.2} /><Casco eq="SF" p={[s, -0.75, 1.4]} rot={[0.12, 0.25 + s * 3, s]} s={0.5} /></>); },
  },
  mKC: partido('KC', 'aplasta', 'KC', 20, 'SF', 9, {pie: 'LO DE SIEMPRE'}),
  seis: {
    fondo: F.negro, detras: (u) => <Rayos g={u * 12} op={0.1} c={ROJO} />,
    dom: (u) => (<><Titular u={u} t="6 SEGUIDAS" tam={170} color={AMARILLO} y={210} /><Abs y={430}><Tablero w={930}><div style={{display: 'flex', justifyContent: 'space-between', padding: '0 92px 6px 330px'}}><Matriz t="KC" tam={50} paso={5} color="#ff5566" /><Matriz t="SF" tam={50} paso={5} color="#ffcf6a" /></div>{[['2018', '38', '27'], ['SB 54', '31', '20'], ['2022', '44', '23'], ['SB 58', '25', '22'], ['2024', '28', '18'], ['2026', '20', '09']].map(([a, k, s], i) => { const x = 0.12 + i * 0.13; return (
      <div key={a} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 118, padding: '0 14px', borderTop: '2px solid rgba(255,255,255,.12)', background: i === 5 ? 'rgba(255,214,10,.16)' : undefined, opacity: u > x ? 1 : 0.1, transform: `translateX(${mix(160, 0, gs(u, x, 0.25))}px)`}}><div style={{width: 270}}><Matriz t={a} tam={76} paso={5} color="#d8e4f0" /></div><Digitos t={k} h={84} color="#ff4455" /><Digitos t={s} h={84} color="#ffb84a" /><svg width="60" height="60" viewBox="0 0 70 70"><path d="M12 12 L58 58 M58 12 L12 58" stroke="#ff2338" strokeWidth="13" strokeLinecap="round" /></svg></div>); })}</Tablero></Abs></>),
  },
  suscripcion: {
    fondo: F.rojo,
    dom: (u, _d, t) => { const q = t - G.auto; return (<Abs y={215}><Celular fondo="#fff" style={{transform: `translateY(${mix(600, 0, gs(u, 0, 0.4))}px) rotate(${mix(-6, 2, gs(u, 0, 0.6))}deg)`}}>
      <div style={{background: 'linear-gradient(135deg, #e31837, #7a0a1a)', color: '#fff', padding: '84px 36px 28px'}}><div style={{fontFamily: ANTON, fontSize: 82, lineHeight: 1.1}}>KANSAS CITY<br />PREMIUM</div><div style={{fontWeight: 700, fontSize: 44, opacity: 0.9}}>Plan: Derrota Garantizada</div></div>
      <div style={{padding: '24px 36px'}}>{[['Cliente', 'San Francisco'], ['Desde', '2018'], ['Pagos hechos', '6 de 6'], ['Super Bowls', '2 incluidos']].map(([a, b]) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', fontSize: 48, lineHeight: 1.5}}><span style={{fontWeight: 600, color: '#69707a'}}>{a}</span><span style={{fontWeight: 800}}>{b}</span></div>)}
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, fontWeight: 800, fontSize: 50}}>Renovación automática<div style={{width: 120, height: 66, borderRadius: 33, background: q > 0 ? '#1fb868' : '#c3c8d0', position: 'relative', flexShrink: 0}}><div style={{position: 'absolute', top: 7, left: mix(7, 61, gs(q, 0, 0.18)), width: 52, height: 52, borderRadius: 26, background: '#fff'}} /></div></div>
        <div style={{marginTop: 34, borderRadius: 24, background: '#e4e7ec', color: '#a2a9b4', textAlign: 'center', fontWeight: 800, fontSize: 48, padding: '18px 0'}}>CANCELAR (NO DISPONIBLE)</div></div>
      {q > 0.35 ? <div style={{position: 'absolute', left: 0, right: 0, top: 480, display: 'flex', justifyContent: 'center'}}><Sello t="RENOVADA" u={q - 0.35} tam={128} /></div> : null}</Celular></Abs>); },
  },
  /* ═══ DALLAS ═══ */
  mJAX: partido('JAX', 'choque', 'JAX', 30, 'DAL', 24, {arriba: true, lado: -1, ang: 200}),
  tranquilos: {
    fondo: 'linear-gradient(180deg, #7fb8d8 0%, #cfe6ee 50%, #e9d9b4 51%, #c9a86a 100%)',
    detras: () => <div style={{position: 'absolute', right: 120, top: 330, width: 210, height: 210, borderRadius: 105, background: '#fff3b8', boxShadow: '0 0 120px #fff3b8'}} />,
    a3d: (u, d, t) => (<><Cam p={[mix(-1, 0.6, u / d), 0.5, 8.6]} m={[0, 0, 0]} /><Luces a="#fff2d8" b="#bfe6ff" /><Sombra p={[0, -1.0, 0]} s={3.6} /><group position={[0, 0.1 + 0.04 * Math.sin(t * 1.6), 0]} rotation={[-0.1, 0.3 * Math.sin(t * 0.9), 0]}><Casco eq="DAL" s={0.95} /></group>
      <group position={[0.98, -0.5, 1.2]}><mesh><cylinderGeometry args={[0.26, 0.2, 0.36, 28]} /><meshPhysicalMaterial color="#fff" clearcoat={1} /></mesh><mesh position={[0.3, 0, 0]}><torusGeometry args={[0.12, 0.035, 10, 24]} /><meshPhysicalMaterial color="#fff" /></mesh><group scale={0.35} position={[0, 0.2, 0]}>{[0, 1, 2].map((i) => { const k = (t * 0.5 + i / 3) % 1; return <Nube key={i} p={[0.2 * Math.sin(k * 5 + i), k * 2.4, 0]} s={0.6 + k} g={i} />; })}</group></group></>),
    dom: (u) => <><Titular u={u} t="TRANQUILOS" tam={170} y={215} /><Abs y={1235}><Pop u={u} a={0.45}><Etiqueta t="TECITO PARA LA AFICIÓN DE DALLAS" tam={56} fondo="#fff" /></Pop></Abs></>,
  },
  proximo: {
    fondo: 'linear-gradient(180deg, #0b2a66, #04102a)', detras: (_u, _d, t) => <Focos t={t} c="#bcd3ff" op={0.3} />,
    dom: (u, d, t) => { const q = t - G.bueno, n = q < 0.25 ? 0 : Math.min(34, Math.floor((q - 0.25) * 22)), a = 2027 + n; return (<><Titular u={u} t="EL BUENO:" tam={180} y={215} color={AMARILLO} /><Abs y={530}><Calendario arriba={n ? 'NO, ESTE SÍ' : 'EL PRÓXIMO AÑO'} grande={String(a)} hoja={q > 0.25 && n < 34 ? (q * 11) % 1 : 0} w={760} tam={340} color="#003594" giro={mix(-6, -2, gs(u, 0, 0.5))} /></Abs><div style={{display: 'none'}}>{d}</div></>); },
  },
  /* ═══ DETROIT ═══ */
  lions: {
    fondo: 'radial-gradient(circle at 50% 40%, #083a5c 0%, #03121e 48%, #000 100%)',
    a3d: (u, d, t) => (<><Cam p={[mix(2.2, 0.8, gs(u, 0, d)), mix(-0.8, -0.3, u / d), mix(6.6, 5.6, u / d)]} m={[0, 0, 0]} /><Luces a="#9fd4ff" b="#1f9be8" i={0.25 + gs(u, 0.2, 0.9)} /><Humo t={t} n={18} colores={['#1f9be8', '#bfe4ff', '#04263c']} op={0.45} radio={2.1} y={-1.5} /><Casco eq="DET" p={[0, 0.05, 0]} rot={[mix(0.55, 0.12, gs(u, 0.1, 1)), 0.5, 0]} s={1.05} /></>),
    dom: (u) => <Titular u={u} a={0.4} t="MIS PODEROSÍSIMOS" tam={128} y={230} />,
  },
  rugido: {
    fondo: F.azul, detras: (u) => <Rayos g={u * 24} c="#bfe4ff" op={0.28} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.1, mix(7.2, 6.4, gs(u, 0, 0.5))]} m={[0, -0.05, 0]} giro={0.04 * tiembla(u, 0.02, 0.6)} /><Luces b="#5cc0ff" i={1.2} /><Humo t={t} n={16} colores={['#1f9be8', '#ffffff', '#0076b6']} op={0.5} radio={2} y={-1.5} /><Casco eq="DET" p={[0, 0, 0]} rot={[0.06 - 0.12 * Math.abs(Math.sin(t * 6)), 0.08 * Math.sin(t * 3), 0]} s={mix(0.7, 1.08, gs(u, 0, 0.3, 'back.out(2)'))} ojos="#8fe0ff" ojosI={2} /><Confeti q={u} c={['#0076b6', '#b0b7bc', '#ffffff']} /></>),
    dom: (u) => <><Titular u={u} t="DETROIT LIONS" tam={168} color={AMARILLO} y={210} /></>,
  },
  mDET: partido('DET', 'fuego', 'DET', 17, 'NYG', 10, {sup: 'LUNES', pie: '¡GANAMOS!', lado: -1}),
  balanza: {
    fondo: 'linear-gradient(90deg, #0a4a74 0 49.7%, #fff 49.7% 50.3%, #7a2f0a 50.3%)',
    a3d: (u, _d, t) => { const w = 0.24 * Math.exp(-u * 1.6) * Math.cos(u * 7); return (<><Cam p={[0, 0.2, 9]} /><Luces /><mesh position={[0, 0.55, -0.4]} rotation={[0, 0, w]}><boxGeometry args={[3.2, 0.09, 0.12]} /><meshStandardMaterial color="#e9d49a" metalness={0.9} roughness={0.25} /></mesh><mesh position={[0, -0.3, -0.5]}><cylinderGeometry args={[0.06, 0.16, 1.8, 20]} /><meshStandardMaterial color="#e9d49a" metalness={0.9} roughness={0.25} /></mesh>
      <Casco eq="DET" p={[-1.0, 1.28 - w * 1.0, 0]} rot={[0.05, 0.4 + 0.05 * Math.sin(t * 2), w]} s={0.68} /><Casco eq="CHI" p={[1.0, 1.28 + w * 1.0, 0]} rot={[0.05, -0.4, w]} s={0.68} /></>); },
    dom: (u, _d, t) => <><Titular u={u} t="EMPATADOS" tam={160} y={215} color={AMARILLO} /><Abs y={1010} style={{gap: 70}}>{['LIONS', 'BEARS'].map((s, i) => t > G.record - 0.1 ? <Pop key={s} u={t - G.record + 0.1} a={i * 0.12} desde={1.8}><div style={{textAlign: 'center', width: 440}}><Rotulo t="12-3" tam={210} /><Etiqueta t={s} tam={56} fondo="#fff" /></div></Pop> : null)}</Abs></>,
  },
  doce: {
    fondo: F.azul, detras: (u) => <Rayos g={-u * 18} op={0.16} />,
    a3d: (u, _d, t) => { const b = G.tres - ini.doce; return (<><Cam p={[mix(-1.6, 0.7, gs(u, 0, 1.6)), 0.4, 8.6]} m={[0, 0, 0]} giro={0.03 * tiembla(u, 0.16, 0.4) + 0.03 * tiembla(u, b + 0.1, 0.4)} /><Luces b="#8fd0ff" /><Texto3D s="12" e={1.25} p={[-0.55, 1.2, mix(7, 0, gs(u, 0, 0.16, 'power3.in'))]} rot={[0.05, 0.18 * Math.sin(t * 1.5), 0]} metal={0.8} brillo={0.25} />{u > b - 0.1 ? <Texto3D s="3" e={0.95} p={[0.8, -0.3, mix(7, 0, gs(u, b - 0.08, 0.16, 'power3.in'))]} rot={[0.05, 0.18 * Math.sin(t * 1.5 + 1), 0]} color="#e9eef4" metal={0.6} /> : null}</>); },
    dom: (u, _d, t) => <><Abs y={225}><Pop u={u} a={0.2}><Etiqueta t="VICTORIAS" tam={92} /></Pop></Abs><Abs y={1225}>{t > G.tres ? <Pop u={t - G.tres}><Etiqueta t="DERROTAS (NO HABLEMOS DE ESO)" tam={58} fondo="#fff" /></Pop> : null}</Abs></>,
  },
  frente: {
    env: 0.8,
    a3d: (u, d) => (<><Cam p={[mix(-9, -1.5, gs(u, 0, d)), mix(14, 4.5, gs(u, 0, 1.4)), mix(56, 38, gs(u, 0, 1.4))]} m={[0, 5.2, 0]} fov={46} /><Luces /><Estadio postes={false} zona="CHICAGO" color="#0b162a" /><Casco eq="DET" p={[-4.3, 6.4, 14]} rot={[0.05, 1.05, 0]} s={3.6} /><Casco eq="CHI" p={[4.3, 6.4, 14]} rot={[0.05, -1.05, 0]} s={3.6} /></>),
    dom: (u) => <><Titular u={u} t="FRENTE A FRENTE" tam={142} color={AMARILLO} y={225} /><Abs y={1130}><Pop u={u} a={0.4}><Etiqueta t="DOMINGO 3 DE ENERO · EN CHICAGO" tam={60} fondo="#fff" /></Pop></Abs></>,
  },
  norte: {
    fondo: F.oro, detras: (u, _d, t) => <><Rayos g={u * 16} c="#ffe07a" op={0.18} /><Focos t={t} op={0.25} /></>,
    a3d: (u, d, t) => (<><Cam p={[mix(-1, 0.5, u / d), 0.5, mix(9.4, 8.8, u / d)]} m={[0, 0, 0]} /><Luces b="#ffc978" /><Piso y={-1.15} color="#ffb84d" op={0.5} s={11} /><Trofeo p={[0, -1.15, 0.4]} s={0.95 * gs(u, 0, 0.4, 'back.out(1.7)')} giro={t} /><Casco eq="DET" p={[-1.15, 0.05, -0.4]} rot={[0.05, 0.9, 0]} s={0.72} ojos="#8fe0ff" /><Casco eq="CHI" p={[1.15, 0.05, -0.4]} rot={[0.05, -0.9, 0]} s={0.72} ojos="#ff9a4a" /></>),
    dom: (u, _d, t) => <><Titular u={u} t="POR EL TÍTULO" tam={160} y={215} /><Abs y={1130}>{t > G.norte - 0.3 ? <Sello t="NFC NORTE" u={t - G.norte + 0.3} tam={140} color="#ffd60a" giro={-3} /> : null}</Abs></>,
  },
  chat: {
    fondo: F.noche,
    dom: (u, d, t) => { const q = t - ini.chat; return (<Abs y={215}><Celular fondo="#fff" style={{transform: `translateY(${mix(600, 0, gs(u, 0, 0.35))}px) rotate(${mix(5, -1.5, gs(u, 0, 0.6))}deg)`}}><div style={{background: '#0b162a', color: '#fff', padding: '78px 36px 22px', display: 'flex', gap: 24, alignItems: 'center'}}><div style={{width: 96, height: 96, borderRadius: 48, background: '#e2510f', fontFamily: ANTON, fontSize: 42, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>CHI</div><div><div style={{fontWeight: 800, fontSize: 54, lineHeight: 1}}>Chicago</div><div style={{fontWeight: 600, fontSize: 36, color: '#8fe0a6'}}>{q > d * 0.6 ? 'escribiendo…' : 'en línea'}</div></div></div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 24, padding: '34px 28px'}}><Burbuja u={u} a={0.3} yo>Chicago…</Burbuja><Burbuja u={t} a={G.pendiente - 0.45} yo>tenemos una conversación pendiente</Burbuja>{u > d * 0.6 ? <div style={{alignSelf: 'flex-end', fontWeight: 700, fontSize: 36, color: '#1f9be8'}}>✓✓ Visto</div> : null}<Burbuja u={u} a={d * 0.72}>¿El domingo?</Burbuja></div></Celular></Abs>); },
  },
  /* ═══ CIERRE ═══ */
  ridiculo: {
    fondo: rad('#7a2fb0', '#2a0f45'), detras: (u) => <Rayos g={u * 22} op={0.16} />,
    a3d: (u, _d, t) => { const e: Eq[] = ['DAL', 'SF', 'NE', 'GB', 'MIA']; return (<><Cam p={[0, 0.4, 9]} m={[0, 0, 0]} giro={0.03 * Math.sin(t * 3)} /><Luces b="#d9a0ff" />{e.map((q, i) => { const a = (i / 5) * 6.283 + t * 1.2; return <Casco key={q} eq={q} p={[Math.cos(a) * 1.25, 0.15 + 0.12 * Math.abs(Math.sin(t * 6 + i)), Math.sin(a) * 1.25]} rot={[0.1, -a + 1.57, 0.1 * Math.sin(t * 8 + i)]} s={0.56 * gs(u, i * 0.05, 0.35, 'back.out(1.8)')} nariz={1} />; })}</>); },
    dom: (u, _d, t) => <><Titular u={u} t="¿QUIÉN HIZO MÁS" tam={134} y={225} /><Abs y={390}>{t > G.ridiculo - 0.1 ? <Pop u={t - G.ridiculo + 0.1} desde={1.9}><Rotulo t="EL RIDÍCULO?" tam={176} color={AMARILLO} giro={-3} /></Pop> : null}</Abs></>,
  },
  voto: {
    fondo: 'linear-gradient(100deg, #0a2a5a 0 49.6%, #fff 49.6% 50.4%, #1f4a3c 50.4%)',
    a3d: (_u, _d, t) => { const a = t - G.votoA + 0.1, b = t - G.votoB + 0.1; return (<><Cam p={[0, 0.2, 9]} /><Luces /><Casco eq="NE" p={[-0.94, 0.85, 0]} rot={[0.1, 0.35 + 0.1 * Math.sin(t * 2), 0.05 * Math.sin(t * 5)]} s={0.8 * gs(a, 0, 0.35, 'back.out(1.8)')} nariz={1} /><group position={[0.94, 0.85, 0]} rotation={[0.1, -0.35 + 0.1 * Math.sin(t * 2.3), -0.05 * Math.sin(t * 5)]} scale={gs(b, 0, 0.35, 'back.out(1.8)')}><Casco eq="DET" s={0.8} nariz={1} /><Queso p={[0, 0.92, -0.05]} rot={[0.75, 0.2, 0]} s={0.6} /></group></>); },
    dom: (_u, _d, t) => { const f = t - G.fin_q2 - 0.5; return <><Abs y={215}><Rotulo t="VOTA EN COMENTARIOS" tam={104} color={AMARILLO} esc={1 + 0.03 * Math.sin(t * 8)} /></Abs>{([['A', 'PATRIOTS', G.votoA, 60], ['B', 'YO', G.votoB, 550]] as [string, string, number, number][]).map(([l, n, g, x]) => t > g ? <Abs key={l} x={x} w={470} y={960} style={{flexDirection: 'column', gap: 14}}><Pop u={t - g} desde={1.8}><Rotulo t={l} tam={210} color={AMARILLO} /></Pop><Etiqueta t={n} tam={74} fondo="#fff" /></Abs> : null)}{f > 0 ? <Abs y={1395} x={60} w={900}><Pop u={f}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}><Rotulo t="CURIOSIDADES NFL" tam={112} /><Etiqueta t="SÍGUEME PARA LA SEMANA 17" tam={56} /></div></Pop></Abs> : null}</>; },
  },
};
