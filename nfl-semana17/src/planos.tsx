// Los planos del video. Cada uno recibe u = segundos desde que empieza, d = duración, t = segundo absoluto.
import type {CSSProperties, ReactNode} from 'react';
import {AMARILLO, ANTON, BC, G as GG, LED, PLANOS, ROJO, TINTA, azar, cl, gs, mix, palabras, r, tiembla, type IdPlano} from './lib';
import {EQ, type Eq} from './equipos';
import {Casco} from './three/Casco';
import {Sillon, Balon, Caja, Cam, Corbata, Destello, Estadio, Humo, Lentes, Luces, Nube, Piso, Queso, Sombra, Texto3D, Trofeo} from './three/Mundo';
import {Foto, Motas, Vaho, rebote} from './three/Foto';
import {Abs, Calendario, Celular, Digitos, Etiqueta, Matriz, Pop, Rotulo, Sello, Tablero} from './ui';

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
type Modo = 'choque' | 'empuja' | 'orbita' | 'campo' | 'balon' | 'siesta';
type Op = {arriba?: boolean; ang?: number; lado?: 1 | -1; baja?: string; nota?: string; extra?: Fn};
/** segundo en que se dice una palabra de una línea */
const w = (l: string, p: string) => { const x = palabras.find((q) => q.linea === l && q.w.toLowerCase().replace(/[^\wáéíóúñü]/g, '') === p); if (!x) throw new Error(`${l}: falta "${p}"`); return x.ini; };
/** récords al 31/12/2026 (ESPN / NFL.com) */
const REC: Partial<Record<Eq, string>> = {BUF: '13-2', DEN: '11-4', JAX: '11-4', CIN: '10-5', KC: '10-5', PIT: '8-6-1', NE: '8-7', CLE: '8-7', NYJ: '6-9', LV: '6-9', HOU: '6-9', BAL: '5-9-1', IND: '4-11', LAC: '3-12', TEN: '3-12', MIA: '1-14', SF: '13-2', CHI: '12-3', DET: '12-3', CAR: '9-6', NYG: '8-6-1', MIN: '10-5', SEA: '10-5', LAR: '8-7', GB: '8-7', WSH: '7-7-1', TB: '6-9', NO: '5-10', DAL: '5-10', ATL: '4-11', ARI: '4-11', PHI: '4-11'};
const Tabla: React.FC<{a: Eq; b: Eq; dia: string; hora: string; u: number; o: Op}> = ({a, b, dia, hora, u, o}) => (
  <Abs y={o.arriba ? 215 : 735} style={{flexDirection: 'column', gap: 18}}><Tablero w={930} borde={EQ[a].panel} style={{transform: `perspective(1600px) rotateY(${mix(-26 * (o.lado ?? 1), -3 * (o.lado ?? 1), gs(u, 0, 0.7))}deg) rotateX(4deg) scale(${mix(0.8, 1, gs(u, 0, 0.4, 'back.out(1.6)'))})`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6}}><div style={{fontFamily: BC, fontWeight: 800, fontSize: 68, color: '#dbe6f2', letterSpacing: 2, lineHeight: 1.1}}>{dia}</div><div style={{fontFamily: ANTON, fontSize: 82, color: '#ffd60a', lineHeight: 1.15, textShadow: '0 0 22px rgba(255,214,10,.45)'}}>{hora}</div></div>
    <div style={{textAlign: 'right', fontFamily: BC, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: '#93a4b6', marginTop: -8, marginBottom: 6}}>HORA DE SONORA</div>
    {[a, b].map((e, i) => { const k = gs(u, 0.12 + i * 0.14, 0.32); return <div key={e} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 142, opacity: k, transform: `translateX(${mix(i ? 160 : -160, 0, k)}px)`, borderTop: '2px solid rgba(255,255,255,.1)'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 22}}><div style={{width: 16, height: 104, background: EQ[e].panel, borderRadius: 6, boxShadow: `0 0 26px ${EQ[e].panel}`}} /><div><div style={{fontFamily: BC, fontWeight: 700, fontSize: 32, letterSpacing: 3, color: '#93a4b6', lineHeight: 1}}>{i ? 'LOCAL' : 'VISITA'}</div><Matriz t={EQ[e].n} tam={EQ[e].n.length > 9 ? 74 : 88} paso={5} /></div></div><Digitos t={REC[e]!} h={REC[e]!.length > 4 ? 84 : 98} /></div>; })}
  </Tablero>{o.baja ? <Pop u={u} a={0.55}><Etiqueta t={`BAJA: ${o.baja}`} tam={48} fondo="#e0202f" color="#fff" /></Pop> : o.nota ? <Pop u={u} a={0.55}><Etiqueta t={o.nota} tam={48} fondo="#fff" /></Pop> : null}</Abs>);
const accion = (m: Modo, a: Eq, b: Eq, o: Op): Fn => (u, d, t) => {
  const y = o.arriba ? -0.42 : 1.62, L = o.lado ?? 1, q = 0.42;
  if (m === 'choque') { const k = gs(u, 0, q, 'power3.in'), v = gs(u, q, 0.7), s = 0.06 * tiembla(u, q, 0.45, 50); return (<><Cam p={[s, 0.2 + s, 9]} /><Luces b={EQ[a].panel} />
    <Casco eq={a} p={[L * (mix(-3.8, -0.6, k) - 0.32 * v), y + 0.06 * Math.sin(t * 3), 0.2]} rot={[0.05, L * (1.25 - 0.6 * v), -L * 0.12 * tiembla(u, q, 0.8, 16)]} s={0.76} />
    <Casco eq={b} p={[L * (mix(3.8, 0.6, k) + 0.32 * v), y + 0.06 * Math.sin(t * 3 + 2), 0.2]} rot={[0.05, -L * (1.25 - 0.6 * v), L * 0.12 * tiembla(u, q, 0.8, 16)]} s={0.76} />
    <Destello p={[0, y, 1.2]} s={5 * gs(u, q, 0.15)} color="#fff0c0" op={u > q ? 1 - r(u, q, 0.35) : 0} />{Array.from({length: u > q ? 16 : 0}, (_, i) => { const an = azar(i) * 6.28, w = u - q, z = 1.5 + azar(i + 3) * 3; return <Destello key={i} p={[Math.cos(an) * z * w, y + Math.sin(an) * z * w - 2 * w * w, 1.2]} s={0.35} color="#ffc24a" op={1 - r(w, 0.1, 0.6)} />; })}</>); }
  if (m === 'empuja') { const v = gs(u, 0.9, 0.7, 'power2.inOut'), x = 0.16 * Math.sin(u * 5.2) * (1 - v) + 0.55 * v; return (<><Cam p={[0, 0.2, 9]} giro={0.02 * Math.sin(u * 5)} /><Luces b={EQ[a].panel} />
    <Casco eq={a} p={[L * (mix(-2.6, -0.76, gs(u, 0, 0.3)) + x), y + 0.03 * Math.sin(t * 23), 0]} rot={[0.22, L * 1.3, 0]} s={0.76} /><Casco eq={b} p={[L * (mix(2.6, 0.76, gs(u, 0, 0.3)) + x), y + 0.03 * Math.sin(t * 27), 0]} rot={[0.22 - 0.4 * v, -L * 1.3, 0]} s={0.76} /></>); }
  if (m === 'orbita') { const an = L * mix(-0.9, 0.55, gs(u, 0, 1.6, 'power2.out')); return (<><Cam p={[Math.sin(an) * 9, 0.6, Math.cos(an) * 9]} m={[0, 0, 0]} /><Luces b={EQ[a].panel} /><group rotation={[0, L * 0.55, 0]}><Casco eq={a} p={[-L * 0.42, y - 0.08, 0.6]} rot={[0.04, an - L * 0.2, 0]} s={0.82 * gs(u, 0, 0.35, 'back.out(1.8)')} /><Casco eq={b} p={[L * 1.1, y - 0.1, -0.9]} rot={[0.4, -L * 0.6, L * 0.25]} s={0.58} /></group></>); }
  if (m === 'campo') { const k = gs(u, 0, 0.7); return (<><Cam p={[mix(-7 * L, 2 * L, u / d), mix(9, 4.6, k), mix(46, 37, k)]} m={[0, o.arriba ? 9.5 : 1.2, 0]} fov={46} /><Luces i={0.95} /><Estadio postes={false} zona={EQ[b].n} color={EQ[b].casco} /><Casco eq={a} p={[mix(-14, -4.4, k), o.arriba ? 3.4 : 7.4, 14]} rot={[0.05, 1.0 - u * 0.06, 0]} s={3.5} /><Casco eq={b} p={[mix(14, 4.4, k), o.arriba ? 3.4 : 7.4, 14]} rot={[0.05, -1.0 + u * 0.06, 0]} s={3.5} /></>); }
  if (m === 'balon') { const q = rebote(u, {x: -L * 1.9, y: y + 2.4, vx: L * 1.7, vy: 0.5, piso: y - 0.95, g: 8, sem: a.length + b.charCodeAt(0)}); return (<><Cam p={[0, 0.2, 9]} /><Luces b={EQ[b].panel} /><Piso y={y - 0.95} color={EQ[a].panel} op={0.35} />
    <Casco eq={a} p={[-0.95, y, -0.5]} rot={[0.05, 0.7 - 0.25 * Math.sin(u * 2), 0]} s={0.72 * gs(u, 0, 0.35, 'back.out(1.8)')} /><Casco eq={b} p={[0.95, y, -0.5]} rot={[0.05, -0.7 + 0.25 * Math.sin(u * 2.2), 0]} s={0.72 * gs(u, 0.08, 0.35, 'back.out(1.8)')} /><Balon p={[q.x, q.y, 1.1]} rot={[0.2, 0.4, q.a]} s={0.34} /><Sombra p={[q.x, y - 0.93, 1.1]} s={0.9} /></>); }
  return (<><Cam p={[0, 0.2, mix(9, 8.8, u / d)]} /><Luces b="#5f7fb0" i={0.7} />{([[a, -1], [b, 1]] as [Eq, number][]).map(([e, k]) => <group key={e}><Casco eq={e} p={[k * 0.88, y - 0.2 + 0.03 * Math.sin(t * 2 + k), 0]} rot={[0.4 + 0.05 * Math.sin(t * 2 + k), -k * 0.35, k * 0.32]} s={0.72} />{[0, 1, 2].map((i) => { const w = (u * 0.45 + i / 3 + (k > 0 ? 0.15 : 0)) % 1; return <Texto3D key={i} s="Z" e={(0.12 + 0.2 * w) * Math.sin(Math.min(1, w * 4) * 1.57)} p={[k * 0.5 + 0.25 * Math.sin(w * 5), y + 0.45 + w * 0.8, 0.8]} color="#9fc4ff" />; })}</group>)}</>);
};
const previa = (m: Modo, a: Eq, b: Eq, dia: string, hora: string, o: Op = {}): Plano => ({
  env: m === 'campo' ? 0.7 : 0.85, fondo: m === 'campo' ? undefined : `linear-gradient(${o.ang ?? 160}deg, color-mix(in srgb, ${EQ[a].panel} 62%, #000) 0%, #0a0d13 49%, #0a0d13 51%, color-mix(in srgb, ${EQ[b].panel} 52%, #000) 100%)`,
  detras: (_u, _d, t) => <Focos t={t} c={EQ[a].panel} op={0.3} />, a3d: accion(m, a, b, o), dom: (u, d, t) => <><Tabla a={a} b={b} dia={dia} hora={hora} u={u} o={o} />{o.extra?.(u, d, t)}</>,
});
/** tabla de posiciones que entra fila por fila */
type FilaPos = {e: Eq; tag?: string; c?: string; on?: boolean; apaga?: boolean};
const Posiciones: React.FC<{t: string; f: FilaPos[]; u: number; y?: number; h?: number; n0?: number; corte?: number}> = ({t, f, u, y = 215, h = 142, n0 = 1, corte}) => <Abs y={y}><Tablero w={940} style={{transform: `perspective(1700px) rotateX(${mix(24, 3, gs(u, 0, 0.6))}deg) scale(${mix(0.88, 1, gs(u, 0, 0.4))})`}}>
  <div style={{display: 'flex', justifyContent: 'center', paddingBottom: 12}}><Matriz t={t} tam={84} paso={5} color="#ffd60a" /></div>
  {f.map((x, i) => { const k = gs(u, 0.1 + i * 0.09, 0.3); return <div key={x.e} style={{position: 'relative', height: h, display: 'flex', alignItems: 'center', gap: 20, padding: '0 12px', borderTop: corte === i ? '6px dashed #ff3a4a' : '2px solid rgba(255,255,255,.12)', opacity: k * (x.apaga ? 0.42 : 1), transform: `translateX(${mix(220, 0, k)}px)`, background: x.on ? `rgba(255,214,10,${0.13 + 0.07 * Math.sin(u * 7)})` : undefined}}>
    <div style={{fontFamily: ANTON, fontSize: h * 0.5, width: h * 0.4, color: '#7f90a3', textAlign: 'center'}}>{n0 + i}</div><div style={{width: 14, height: h * 0.68, borderRadius: 6, background: EQ[x.e].panel, boxShadow: `0 0 22px ${EQ[x.e].panel}`}} />
    <div style={{flex: 1}}><div style={{fontFamily: BC, fontWeight: 800, fontSize: h * (EQ[x.e].n.length > 9 ? 0.47 : 0.54), lineHeight: 1, letterSpacing: 2, color: '#fff'}}>{EQ[x.e].n}</div>{x.tag ? <div style={{fontFamily: BC, fontWeight: 800, fontSize: Math.max(38, h * 0.29), lineHeight: 1.05, letterSpacing: 1, color: x.c ?? '#7dff9a'}}>{x.tag}</div> : null}</div><Digitos t={REC[x.e]!} h={h * 0.56} color={x.on ? '#ffd60a' : LED} /></div>; })}
</Tablero></Abs>;
/** operación: condición + condición = premio */
const Cuentas: React.FC<{t: number; c: [string, string, number][]; fin: [string, number]; y?: number}> = ({t, c, fin, y = 260}) => <Abs y={y} style={{flexDirection: 'column', gap: 22}}>{c.map(([a, col, g], i) => t > g ? <div key={a} style={{display: 'contents'}}>{i ? <Pop u={t - g} desde={2}><Rotulo t="+" tam={130} color={AMARILLO} /></Pop> : null}<Pop u={t - g} desde={1.7}><div style={{width: 900, display: 'flex', alignItems: 'center', gap: 34, padding: '26px 38px', borderRadius: 30, background: `linear-gradient(120deg, ${col}, #0c1119)`, boxShadow: '0 30px 60px rgba(0,0,0,.55), inset 0 2px 1px rgba(255,255,255,.3)'}}><svg width="104" height="104" viewBox="0 0 60 60" style={{flexShrink: 0}}><circle cx="30" cy="30" r="28" fill="#1fb868" /><path d="M16 31 L26 41 L45 20" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${gs(t, g + 0.12, 0.25)} 1`} /></svg><div style={{fontFamily: ANTON, fontSize: a.length > 17 ? 74 : 92, color: '#fff', lineHeight: 1.15}}>{a}</div></div></Pop></div> : null)}{t > fin[1] ? <Sello t={fin[0]} u={t - fin[1]} tam={fin[0].length > 12 ? 104 : 140} color="#ffd60a" giro={-4} /> : null}</Abs>;
/** boleto impreso */
const Boleto: React.FC<{a: string; b: string; c: string; col: string; style?: CSSProperties}> = ({a, b, c, col, style}) => <div style={{width: 900, height: 400, display: 'flex', background: 'linear-gradient(160deg, #fffaf0, #e6dcc5)', borderRadius: 26, overflow: 'hidden', boxShadow: '0 50px 90px rgba(0,0,0,.6)', color: TINTA, ...style}}><div style={{width: 130, background: col, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><div style={{transform: 'rotate(-90deg)', fontFamily: ANTON, fontSize: 62, whiteSpace: 'nowrap'}}>ADMITE UNO</div></div><div style={{flex: 1, padding: '30px 40px', borderRight: '8px dotted #a89a7c'}}><div style={{fontFamily: BC, fontWeight: 800, fontSize: 46, letterSpacing: 4, color: '#6b6250'}}>{a}</div><div style={{fontFamily: ANTON, fontSize: b.length > 9 ? 104 : 132, lineHeight: 1.2}}>{b}</div><div style={{fontFamily: BC, fontWeight: 800, fontSize: 52}}>{c}</div></div><div style={{width: 130, background: `repeating-linear-gradient(180deg, ${TINTA} 0 7px, transparent 7px 13px, ${TINTA} 13px 26px, transparent 26px 32px)`, margin: '36px 24px', opacity: 0.85}} /></div>;
const Papel: React.FC<{w: number; children: ReactNode; style?: CSSProperties}> = ({w, children, style}) => <div style={{width: w, background: 'linear-gradient(170deg, #fffdf6, #e8e2d2)', color: TINTA, fontFamily: BC, fontWeight: 700, padding: '36px 44px', boxShadow: '0 40px 80px rgba(0,0,0,.6)', ...style}}>{children}</div>;
const Burbuja: React.FC<{u: number; a: number; yo?: boolean; children: ReactNode}> = ({u, a, yo, children}) => u < a ? null : <div style={{alignSelf: yo ? 'flex-end' : 'flex-start', maxWidth: 450, background: yo ? '#1f9be8' : '#e7e9ee', color: yo ? '#fff' : '#14161a', borderRadius: 40, padding: '16px 32px', fontWeight: 700, fontSize: 52, lineHeight: 1.12, transformOrigin: yo ? '100% 100%' : '0 100%', transform: `scale(${mix(0.3, 1, gs(u, a, 0.25, 'back.out(1.8)'))})`}}>{children}</div>;

/** ajustes por imagen: máscara de los ojos (x, y, radio, fuerza) y posición del hocico en la escena */
const OJOS = {leon: [0.487, 0.67, 0.24, 1] as [number, number, number, number]};
const HOCICO: Record<string, V> = {leon: [0, -0.15, 0.7], oso: [0, 0.4, 0.7], duelo: [0, 0.55, 0.8], rugido: [0, -0.3, 0.6]};
const CabChat: React.FC<{e: Eq; n: string; s: string}> = ({e, n, s}) => <div style={{background: '#203731', color: '#fff', padding: '78px 36px 22px', display: 'flex', gap: 24, alignItems: 'center'}}><div style={{width: 96, height: 96, borderRadius: 48, background: EQ[e].casco, color: EQ[e].letras, fontFamily: ANTON, fontSize: 46, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{e}</div><div><div style={{fontWeight: 800, fontSize: 54, lineHeight: 1}}>{n}</div><div style={{fontWeight: 600, fontSize: 36, color: '#ffd98a'}}>{s}</div></div></div>;
/** encabezado sobre foto con degradado para que siempre se lea */
const Velo: React.FC<{op?: number}> = ({op = 0.75}) => <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(2,4,8,${op}) 0%, transparent 27%, transparent 62%, rgba(2,4,8,${op}) 82%)`}} />;
const Haz: React.FC<{t: number; c?: string; op?: number}> = ({t, c = '#cfe4ff', op = 0.22}) => <div style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}><Focos t={t} c={c} op={op} /></div>;
const Ecg: React.FC<{u: number; d: number; y: number; c?: string; loco?: number}> = ({u, d, y, c = '#7dff9a', loco = 1}) => <svg width="1080" height="300" viewBox="0 0 1080 300" style={{position: 'absolute', top: y, left: 0}}><path d={`M0 150 ${Array.from({length: 7}, (_, i) => `H${i * 156 + 40} l16 ${-30 * loco} l14 ${30 * loco} h8 l14 ${-(70 + 60 * azar(i + 3)) * loco} l20 ${(120 + 70 * azar(i)) * loco} l14 ${-(50 + 10 * azar(i) + 60 * azar(i + 3)) * loco}`).join(' ')} H1080`} fill="none" stroke={c} strokeWidth="9" strokeLinejoin="round" pathLength={1} strokeDasharray={`${gs(u, 0, d, 'none')} 1`} style={{filter: `drop-shadow(0 0 14px ${c})`}} /></svg>;
const Luto: React.FC<{u: number; a?: number}> = ({u, a = 0.2}) => <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 1 - gs(u, 0, a)}} />;
/** el conjunto de la foto con cámara que avanza y se mueve de lado: el relieve hace el resto */
const camFoto = (u: number, d: number, o: {x?: [number, number]; y?: [number, number]; z?: [number, number]; giro?: number; dy?: number} = {}) => { const k = gs(u, 0, d + 0.3, 'sine.out'), dy = o.dy ?? 0, {x = [-0.28, 0.28], y = [0.08, -0.05], z = [8.3, 7.4]} = o; return <Cam p={[mix(x[0], x[1], k), mix(y[0], y[1], k) + dy, mix(z[0], z[1], k)]} m={[mix(x[0], x[1], k) * 0.25, mix(y[0], y[1], k) * 0.3 + dy, 0]} giro={o.giro ?? 0} />; };

/** dos casas vecinas: una con fiesta, otra a oscuras; al final las dos quedan sin luz */
const Casas: React.FC<{t: number; u: number; apaga: number; z: number}> = ({t, u, apaga, z}) => { const f = apaga ? 0 : 0.75 + 0.25 * Math.sin(t * 12), hue = ['#ff4a6a', '#ffd60a', '#4adf8a', '#4ab0ff'][Math.floor(t * 4) % 4]; const casa = (x: number, luz: string, techo: string, pared: string) => <g transform={`translate(${x} 0)`}><path d="M20 420 L230 250 L440 420 Z" fill={techo} /><rect x="50" y="418" width="360" height="330" fill={pared} /><rect x="90" y="480" width="110" height="110" fill={luz} stroke="#0c0f18" strokeWidth="10" /><rect x="260" y="480" width="110" height="110" fill={luz} stroke="#0c0f18" strokeWidth="10" /><rect x="185" y="630" width="92" height="118" fill="#2a1a12" /></g>;
  return <Abs y={330}><svg width="1080" height="900" viewBox="0 0 1000 830" style={{overflow: 'visible', transform: `scale(${z})`}}>
    {casa(20, '#141824', '#2a2f40', '#3a4156')}{casa(520, apaga ? '#141824' : hue, apaga ? '#2a2f40' : '#8a3a10', apaga ? '#3a4156' : '#c8703a')}
    {apaga ? null : <g opacity={f}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={560 + i * 62} cy={400 + 22 * Math.sin((i / 6) * 3.14)} r="13" fill={['#ff4a6a', '#ffd60a', '#4adf8a', '#4ab0ff'][(i + Math.floor(t * 5)) % 4]} />)}{[0, 1, 2, 3].map((i) => <text key={i} x={610 + i * 85} y={210 - (((t * 60 + i * 47) % 150))} fontSize="80" fill="#ffd60a" fontFamily="Anton" opacity={1 - ((t * 60 + i * 47) % 150) / 150}>♪</text>)}</g>}
    <g fill="#5a3f28">{Array.from({length: 17}, (_, i) => <path key={i} d={`M${i * 60} 830 V700 L${i * 60 + 24} 672 L${i * 60 + 48} 700 V830 Z`} />)}</g>
    <g transform={`translate(230 ${650 + 4 * Math.sin(t * 3)})`}><ellipse cx="0" cy="40" rx="62" ry="74" fill="#0b0910" /><circle cx="0" cy="-32" r="44" fill="#0b0910" /><path d="M36 -40 L88 -24 L36 -14 Z" fill="#c79a2a" /><circle cx="16" cy="-40" r="12" fill="#fff" /><circle cx={apaga ? 18 : 21} cy="-40" r="6" fill="#111" /><path d={apaga ? 'M2 -58 L32 -58' : 'M0 -62 L32 -50'} stroke="#fff" strokeWidth="7" /></g>
    {u > 0.4 ? <g fontFamily="Barlow Condensed" fontWeight="800" fontSize="52" textAnchor="middle"><g transform={`translate(250 200) scale(${gs(u, 0.4, 0.25, 'back.out(2)')})`}><rect x="-150" y="-50" width="300" height="70" fill="#7f5cff" /><text y="4" fill="#fff">BALTIMORE</text></g><g transform={`translate(750 200) scale(${gs(u, 0.6, 0.25, 'back.out(2)')})`}><rect x="-160" y="-50" width="320" height="70" fill="#fb4f14" /><text y="4" fill="#fff">CINCINNATI</text></g></g> : null}
  </svg></Abs>; };

export const P: Record<IdPlano, Plano> = {
  /* ═══ 1. GANCHO ═══ */
  playoffs: {
    fondo: F.oro, detras: (u) => <Rayos g={u * 24} c="#ffe07a" op={0.24} />,
    a3d: (u, _d, t) => { const e: Eq[] = ['BUF', 'SF', 'KC', 'DET', 'CHI', 'SEA', 'CIN', 'DEN']; return (<><Cam p={[0, mix(3.2, 1.2, gs(u, 0, 0.8)), mix(6, 9.2, gs(u, 0, 0.8))]} m={[0, 0.1, 0]} giro={0.03 * Math.sin(t * 2)} /><Luces b="#ffd98a" /><Trofeo p={[0, -1.15, 0]} s={1.0 * gs(u, 0, 0.35, 'back.out(1.8)')} giro={t * 1.2} />{e.map((q, i) => { const a = (i / 8) * 6.283 + t * 1.3; return <Casco key={q} eq={q} p={[Math.cos(a) * 1.45, -0.1 + 0.3 * Math.sin(a * 2 + t * 3), Math.sin(a) * 1.45]} rot={[0.1, -a - 1.57, 0]} s={0.42} />; })}<Confeti q={u} c={['#ffd60a', '#fff', '#1f9be8']} n={50} /></>); },
    dom: (u) => <><Abs y={215}><Rotulo t="SEMANA 17" tam={190} color={AMARILLO} esc={mix(1.25, 1, gs(u, 0, 0.3))} /></Abs><Abs y={1165}><Pop u={u} a={0.35}><Etiqueta t="SE VA A SALIR DE CONTROL" tam={70} fondo="#fff" /></Pop></Abs></>,
  },
  draft: {
    fondo: 'linear-gradient(180deg, #20242c, #0a0c10)',
    a3d: (u, _d, t) => { const e: Eq[] = ['MIA', 'TEN', 'LAC', 'ARI', 'ATL']; return (<><Cam p={[0, 0.4, 9.2]} m={[0, 0, 0]} /><Luces b="#ffd98a" />{e.map((q, i) => { const f = rebote(u - i * 0.1, {x: (i - 2) * 0.55, y: 3.6, vx: (i - 2) * 0.14, piso: -1.1 + (i % 2) * 0.2, g: 13, e: 0.45, sem: i * 3 + 2}); return <Casco key={q} eq={q} p={[(i - 2) * 0.72, f.y + 0.15, i % 2 ? -0.7 : 0.4]} rot={[0.35, f.a * 0.25 + 0.4 * Math.sin(i), 0.18 * Math.sin(t * 5 + i)]} s={0.55} />; })}<Destello p={[0, -1.5, 0.5]} s={7} color="#ffb84a" op={0.35} /></>); },
    dom: (u) => <><Titular u={u} t="PICK N.º 1" tam={190} y={225} color={AMARILLO} giro={-3} /><Abs y={1165}><Pop u={u} a={0.4}><Etiqueta t="PERDER TAMBIÉN ES UN DEPORTE" tam={58} fondo="#fff" /></Pop></Abs></>,
  },
  terapia: {
    a3d: (u, d, t) => <>{camFoto(u, d)}<Foto n="terapia" t={t} amp={0.8} resp={0.012 * Math.sin(t * 2.4)} centro={[0.5, 0.5]} viento={0.5} /></>,
    dom: (u, _d, t) => <><Velo /><Titular u={u} t="YO, ESTA SEMANA" tam={138} y={225} /><Abs y={1150}>{t > w('a2', 'emocional') - 0.05 ? <Sello t="ESTABILIDAD: 3 %" u={t - w('a2', 'emocional') + 0.05} tam={108} color="#ff3a4a" giro={-4} /> : null}</Abs></>,
  },
  choca: {
    fondo: 'linear-gradient(100deg, #06395c 0 49.6%, #fff 49.6% 50.4%, #7a2f0a 50.4%)',
    a3d: (u, _d, t) => { const k = gs(u, 0, 0.4, 'power3.in'), v = gs(u, 0.4, 0.6), s = 0.07 * tiembla(u, 0.4, 0.5, 50); return (<><Cam p={[s, 0.1 + s, mix(9, 7.6, gs(u, 0.4, 2.2))]} m={[0, 0, 0]} /><Luces a="#dff0ff" b="#ffb27a" /><Casco eq="DET" p={[mix(-4, -0.62, k) - 0.24 * v, 0.55, 0]} rot={[0.06, 1.05 - 0.35 * v, 0.03 * Math.sin(t * 9)]} s={0.98} ojos="#8fe0ff" ojosI={1.6} /><Casco eq="CHI" p={[mix(4, 0.62, k) + 0.24 * v, -0.35, 0]} rot={[0.06, -1.05 + 0.35 * v, 0.03 * Math.sin(t * 8)]} s={0.98} ojos="#ff9a4a" ojosI={1.6} /><Destello p={[0, 0.1, 1.5]} s={9} color="#fff3c8" op={u > 0.4 ? 1 - r(u, 0.4, 0.45) : 0} /></>); },
    dom: (u, _d, t) => <><Titular u={u} a={0.15} t="DETROIT" tam={200} y={215} />{t > w('a3', 'chicago') - 0.12 ? <Abs y={1090}><Pop u={t - w('a3', 'chicago') + 0.12} desde={2}><Rotulo t="CHICAGO" tam={200} /></Pop></Abs> : null}</>,
  },
  titulo: {
    fondo: F.negro, detras: (u) => <Rayos g={u * 30} c={AMARILLO} op={0.2} />,
    a3d: (u, _d, t) => { const e: Eq[] = ['KC', 'BUF', 'GB', 'DET', 'SF', 'NYG', 'CHI', 'CIN']; return (<><Cam p={[0, 0.9, 9.6]} m={[0, 0, 0]} giro={0.05 * Math.sin(t * 2)} /><Luces b="#ffd98a" />{e.map((q, i) => { const a = (i / 8) * 6.283 + t * 1.6; return <Casco key={q} eq={q} p={[Math.cos(a) * 1.35, 1.5 + 0.25 * Math.sin(a * 2 + t * 3), Math.sin(a) * 1.35]} rot={[t * 1.7 + i, a * 2, t + i]} s={0.4 * gs(u, i * 0.02, 0.3, 'back.out(1.6)')} />; })}</>); },
    dom: (u) => (<><Abs y={760}><Pop u={u} a={0.02} desde={1.8}><Rotulo t="LA NFL SE VA A SALIR" tam={112} /></Pop></Abs><Abs y={900}><Pop u={u} a={0.18} desde={2.2}><Rotulo t="DE CONTROL" tam={208} color={AMARILLO} giro={-3} /></Pop></Abs></>),
  },
  n17: {
    fondo: F.azul, detras: (_u, _d, t) => <Focos t={t} c="#bfe4ff" op={0.4} />,
    a3d: (u, _d, t) => { const q = w('a4', 'diecisiete') - ini.n17, k = gs(u, Math.max(0, q - 0.05), 0.22, 'power3.in'), f = rebote(u, {x: 1.5, y: 3.4, vx: -0.7, piso: -1.1, sem: 4}); return (<><Cam p={[mix(-1.6, 0.8, gs(u, 0, 1.8)), 0.3, 8.8]} m={[0, 0.1, 0]} giro={0.04 * tiembla(u, q + 0.15, 0.5)} /><Luces b="#8fd0ff" /><Piso y={-1.1} color="#4db4ff" op={0.5} /><Texto3D s="17" e={1.75} p={[0, 0.45, mix(8, 0, k)]} rot={[0, 0.16 * Math.sin(t * 1.4), 0]} metal={0.75} brillo={0.22} /><Balon p={[f.x, f.y, 1.2]} rot={[0.2, 0.4, f.a]} s={0.34} /></>); },
    dom: (u) => <><Titular u={u} t="SEMANA" tam={210} y={225} /><Abs y={1150}><Pop u={u} a={0.5}><Etiqueta t="16 PARTIDOS · 31 DIC AL 4 ENE" tam={62} /></Pop></Abs></>,
  },
  medidor: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 14} c="#ffb0a0" op={0.12} />,
    dom: (u, _d, t) => { const g = mix(-88, 104, gs(u, 0.15, 1.1, 'power2.out')) + 7 * Math.sin(t * 31) * r(u, 1, 0.3), roto = u > 1.25; return <><Titular u={u} t="NIVEL DE CAOS" tam={156} y={225} color={AMARILLO} /><Abs y={500}><svg width="900" height="600" viewBox="0 0 900 600" style={{overflow: 'visible'}}>{[['#1fb868', 180, 216], ['#9fd13a', 216, 252], ['#ffd60a', 252, 288], ['#ff8a1f', 288, 324], ['#ff2338', 324, 360]].map(([c, a, b]) => { const f = (x: number, q: number) => `${450 + q * Math.cos((x * Math.PI) / 180)} ${480 + q * Math.sin((x * Math.PI) / 180)}`; return <path key={c} d={`M${f(+a + 1, 400)} A400 400 0 0 1 ${f(+b - 1, 400)} L${f(+b - 1, 270)} A270 270 0 0 0 ${f(+a + 1, 270)} Z`} fill={c as string} />; })}<g transform={`rotate(${g} 450 480)`}><path d="M436 480 L450 90 L464 480 Z" fill="#fff" stroke="#111" strokeWidth="6" /></g><circle cx="450" cy="480" r="44" fill="#111" stroke="#fff" strokeWidth="12" /></svg></Abs><Abs y={1140}>{roto ? <Sello t="SE ROMPIÓ" u={u - 1.25} tam={132} /> : null}</Abs></>; },
  },
  /* ═══ 2. JUEVES ═══ */
  pBAL: previa('orbita', 'BAL', 'CIN', 'JUE 31 DIC', '6:15 PM', {baja: 'LAMAR JACKSON (QB)'}),
  cin10: {
    fondo: F.naranja, detras: (_u, _d, t) => <Focos t={t} c="#ffb27a" op={0.32} />,
    a3d: (u, d) => (<><Cam p={[mix(-1.8, 0.4, u / d), 0.3, mix(8.6, 7.8, u / d)]} m={[0, 0, 0]} /><Luces b="#ff9a4a" /><Piso y={-1.15} color="#ff8a3a" op={0.45} /><Casco eq="CIN" rot={[0.05, -0.6 + u * 0.55, 0]} s={1.05 * gs(u, 0, 0.35, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => <><Titular u={u} t="BENGALS" tam={210} y={215} />{t > w('b2', 'diez') - 0.08 ? <Abs y={1080}><Pop u={t - w('b2', 'diez') + 0.08} desde={2}><Rotulo t="10 VICTORIAS" tam={160} color={AMARILLO} /></Pop></Abs> : null}</>,
  },
  afcn: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#ff9a4a" op={0.25} />,
    dom: (u, _d, t) => <><Posiciones u={u} t="AFC NORTE" f={[{e: 'CIN', tag: 'GANA Y ES CAMPEÓN', on: true, c: AMARILLO}, {e: 'PIT'}, {e: 'CLE'}, {e: 'BAL', tag: 'ELIMINADO', c: '#ff6a78', apaga: true}]} />{t > w('b2', 'norte') ? <Abs y={1040}><Sello t="CON GANAR BASTA" u={t - w('b2', 'norte')} tam={106} color="#ffd60a" giro={-4} /></Abs> : null}</>,
  },
  rival: {
    fondo: 'radial-gradient(circle at 50% 40%, #35206b 0%, #120a26 48%, #040208 100%)',
    a3d: (u, d, t) => (<><Cam p={[mix(1.4, 0, gs(u, 0, d)), -0.3, mix(8, 6.6, u / d)]} m={[0, 0, 0]} /><Luces a="#d6c8ff" b="#8a5cff" i={0.9} /><Humo t={t} n={16} colores={['#5a3fb0', '#1a1030']} op={0.5} radio={2.1} y={-1.5} /><Casco eq="BAL" p={[0, 0.05, 0]} rot={[mix(0.5, 0.14, gs(u, 0, 0.8)), 0.45 - u * 0.2, 0]} s={1.05} ojos="#c9a6ff" ojosI={1.6} /></>),
    dom: (u) => <><Titular u={u} t="BALTIMORE" tam={200} y={215} /><Abs y={1150}><Pop u={u} a={0.4}><Etiqueta t="YA ELIMINADO · CON MUCHO TIEMPO LIBRE" tam={50} fondo="#fff" /></Pop></Abs></>,
  },
  cuervo: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0.3, -0.3], z: [8.1, 7], dy: -0.35})}<Foto n="cuervo" t={t} amp={1.0} resp={0.006 * Math.sin(t * 5)} centro={[0.4, 0.4]} /><Motas t={t} n={34} c={['#ffcf7a']} op={0.6} sube={0.12} tam={0.09} /></>,
    dom: (_u, _d, t) => <><Velo />{t > w('b3', 'fiesta') - 0.35 ? <Abs y={215}><Pop u={t - w('b3', 'fiesta') + 0.35} desde={1.8}><Rotulo t="¿INVITADO? NO." tam={160} color={AMARILLO} giro={-3} /></Pop></Abs> : null}</>,
  },
  barda: {
    fondo: 'linear-gradient(180deg, #0b1638 0%, #2a2350 60%, #14251a 60.2%, #0a140d 100%)',
    dom: (u, d, t) => <Casas t={t} u={u} apaga={0} z={mix(1, 1.06, u / d)} />,
  },
  vecino: {
    fondo: 'linear-gradient(180deg, #0b1638 0%, #2a2350 60%, #14251a 60.2%, #0a140d 100%)',
    dom: (u, d, t) => { const q = w('b4', 'tampoco'); return <><Casas t={t} u={9} apaga={t > q ? 1 : 0} z={mix(1.06, 1.16, u / d)} />{t > q + 0.1 ? <Abs y={225}><Pop u={t - q - 0.1} desde={1.7}><Rotulo t="EMPATE MORAL" tam={156} color={AMARILLO} giro={-3} /></Pop></Abs> : null}</>; },
  },
  /* ═══ 3. SÁBADO ═══ */
  pWSH: previa('campo', 'WSH', 'JAX', 'SÁB 2 ENE', '2:30 PM', {arriba: true}),
  jax: {
    fondo: rad('#0b6f80', '#052830'), detras: (u) => <Rayos g={u * 16} c="#ffe0a0" op={0.18} />,
    a3d: (u, d) => (<><Cam p={[mix(-1.4, 0.8, u / d), 0.2, 8.2]} m={[0, 0, 0]} /><Luces b="#5fe0f0" /><Piso y={-1.15} color="#1fb8c8" op={0.45} /><Casco eq="JAX" rot={[0.03, 0.7 - u * 0.5, 0]} s={1.05 * gs(u, 0, 0.35, 'back.out(1.8)')} /><Confeti q={u} c={['#d7a22a', '#006778', '#fff']} n={50} /></>),
    dom: (u, _d, t) => <><Titular u={u} t="JAGUARS" tam={210} y={215} />{t > w('c2', 'división') - 0.2 ? <Abs y={1090}><Sello t="CAMPEÓN AFC SUR" u={t - w('c2', 'división') + 0.2} tam={112} color="#ffd60a" giro={-4} /></Abs> : null}</>,
  },
  jaxmeta: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} op={0.22} />,
    dom: (u) => <><Posiciones u={u} t="CIMA DE LA AFC" h={156} f={[{e: 'BUF', tag: 'N.º 1 POR AHORA'}, {e: 'DEN'}, {e: 'JAX', tag: 'TODAVÍA PUEDE SER 1', on: true, c: AMARILLO}]} /><Abs y={935}>{u > 0.8 ? <svg width="200" height="180" viewBox="0 0 100 90" style={{transform: `translateY(${-24 * Math.abs(Math.sin(u * 5))}px)`}}><path d="M50 4 L92 48 H66 V86 H34 V48 H8 Z" fill={AMARILLO} stroke="#111" strokeWidth="4" /></svg> : null}</Abs></>,
  },
  nfce: {
    fondo: 'radial-gradient(circle at 50% 40%, #5a1a1a 0%, #1d0808 50%, #050202 100%)',
    dom: (u, d) => <><Posiciones u={u} t="NFC ESTE" f={[{e: 'NYG', tag: 'PUEDE CORONARSE', c: '#9fc0ff'}, {e: 'WSH', tag: 'CON VIDA', on: true, c: AMARILLO}, {e: 'DAL', apaga: true, tag: 'ELIMINADO', c: '#ff6a78'}, {e: 'PHI', apaga: true, tag: 'ELIMINADO', c: '#ff6a78'}]} /><Ecg u={u} d={d} y={990} c="#ffd60a" /></>,
  },
  pKC: previa('choque', 'KC', 'LAC', 'SÁB 2 ENE', '6:00 PM'),
  kcsf: {
    fondo: F.rojo, detras: (_u, _d, t) => <Focos t={t} c="#ff8a94" op={0.3} />,
    a3d: (u, _d, t) => { const k = gs(u, 0.25, 0.4, 'power3.in'), v = gs(u, 0.65, 0.6, 'elastic.out(1,0.4)'), s = 0.06 * tiembla(u, 0.65, 0.45, 50); return (<><Cam p={[s, 0.2 + s, 9]} /><Luces b="#ff5566" /><Casco eq="SF" p={[0, 1.0 - 0.16 * v, 0]} rot={[0.1, 0.45, 0]} s={0.6} aplasta={mix(1, 0.62, v)} /><Casco eq="KC" p={[0, mix(5, 1.86, k), 0]} rot={[0.05, -0.5 + 0.1 * Math.sin(t * 2), 0]} s={0.72} /></>); },
    dom: (u, _d, t) => { const q = w('d2', 'mejor'); return <Abs y={735} style={{flexDirection: 'column', gap: 20}}><Tablero w={920} borde="#e31837"><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t="SEMANA 16 · FINAL" tam={66} paso={4} color="#c4d4e4" /></div>{([['CHIEFS', '20', '#e31837'], ['49ERS', '09', '#e2b04a']] as const).map(([a, b, c], i) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 160, opacity: gs(u, 0.2 + i * 0.15, 0.2)}}><div style={{display: 'flex', gap: 24, alignItems: 'center'}}><div style={{width: 16, height: 110, background: c}} /><Matriz t={a} tam={104} /></div><Digitos t={b} h={124} /></div>)}</Tablero>{t > q ? <Pop u={t - q}><Etiqueta t="SAN FRANCISCO LLEGÓ 13-1" tam={66} /></Pop> : null}</Abs>; },
  },
  lac3: {
    fondo: rad('#0a6fa8', '#04263c'),
    dom: (u, _d, t) => { const s = [...'LLLLLLLLWLLLWLW'], q = w('d3', 'tres'); return <><Titular u={u} t="LOS CHARGERS" tam={160} y={210} /><Abs y={430}><Tablero w={930}><div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14}}>{s.map((x, i) => { const k = gs(u, 0.1 + i * 0.06, 0.2, 'back.out(1.8)'), g = x === 'W', on = g && t > q; return <div key={i} style={{height: 168, borderRadius: 18, background: g ? '#1fa85a' : '#8f1626', color: '#fff', textAlign: 'center', transform: `scale(${k * (on ? 1.08 + 0.04 * Math.sin(t * 14) : 1)})`, opacity: t > q && !g ? 0.35 : 1, boxShadow: on ? '0 0 50px #5dff9a' : undefined}}><div style={{fontFamily: BC, fontWeight: 700, fontSize: 34, paddingTop: 10, opacity: 0.8}}>JUEGO {i + 1}</div><div style={{fontFamily: ANTON, fontSize: 88, lineHeight: 1.15}}>{g ? 'G' : 'P'}</div></div>; })}</div></Tablero></Abs></>; },
  },
  logica: {
    fondo: 'linear-gradient(180deg, #14382c, #0a1f18)',
    dom: (u, _d, t) => <Abs y={215}><div style={{width: 940, height: 940, background: 'radial-gradient(circle at 40% 30%, #2c5a48, #1a3d30)', border: '26px solid #8a5a30', borderRadius: 18, boxShadow: '0 40px 90px rgba(0,0,0,.6)', position: 'relative', fontFamily: BC, fontWeight: 800, color: '#f2f5ea', padding: '36px 46px', fontSize: 74, lineHeight: 1.25}}><div style={{textAlign: 'center', fontFamily: ANTON, fontSize: 88, color: '#ffe27a'}}>LÓGICA NFL</div>{['10-5  vs  3-12', '= DÍA DE CAMPO', '= ¿FÁCIL?', '= YA VALIÓ'].map((a, i) => <div key={a} style={{marginTop: 24, clipPath: `inset(-10% ${100 - 104 * gs(u, 0.1 + i * 0.42, 0.35, 'none')}% -10% 0)`, color: i === 3 ? '#ff8a8a' : undefined, fontSize: i === 3 ? 120 : 84}}>{a}</div>)}<div style={{position: 'absolute', right: 40, bottom: 26, opacity: 0.5, fontSize: 40}}>{t ? 'prof. de la vida' : ''}</div></div></Abs>,
  },
  reves: {
    fondo: F.rojo,
    a3d: (u, _d, t) => { const k = gs(u, w('d4', 'revés') - ini.reves - 0.55, 0.6, 'power3.inOut'); return (<><Cam p={[0, 0.2, 9]} giro={3.1416 * k + 0.03 * Math.sin(t * 3)} /><Luces b="#ff8a94" /><Casco eq="KC" p={[-0.5, 0.9 + 0.05 * Math.sin(t * 3), 0]} rot={[0.1, 0.5, 0]} s={0.9} /><Casco eq="LAC" p={[0.55, -0.85, 0.5]} rot={[0.1, -0.6, 0]} s={0.62} /></>); },
    dom: (u, _d, t) => { const q = w('d4', 'revés') - 0.5; return <><Abs y={215}><Pop u={u}><Rotulo t="AL REVÉS" tam={210} color={AMARILLO} giro={mix(0, 180, gs(t, q, 0.6, 'power3.inOut'))} /></Pop></Abs></>; },
  },
  boleto: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#ff8a94" op={0.3} />,
    a3d: (u) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#ff5566" /><Casco eq="KC" p={[0, 1.35, 0]} rot={[0.05, -0.7 + u * 0.4, 0]} s={0.85 * gs(u, 0, 0.35, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => <Abs y={760}><div style={{transform: `translateY(${mix(-260, 0, gs(u, 0.15, 0.9, 'power1.out'))}px) rotate(${mix(6, -3, gs(u, 0.15, 0.9))}deg)`, opacity: gs(u, 0.15, 0.2)}}><Boleto a="ENERO 2027 · AFC" b="PLAYOFFS" c="KANSAS CITY · SI GANA" col="#c50d22" /></div>{t > w('d5', 'boleto') ? <div style={{position: 'absolute', top: 210, right: 20}}><Sello t="CASI" u={t - w('d5', 'boleto')} tam={120} color="#1d8a45" giro={-12} /></div> : null}</Abs>,
  },
  /* ═══ 4. DOMINGO POR LA MAÑANA ═══ */
  pLAR: previa('balon', 'LAR', 'TB', 'DOM 3 ENE', '11:00 AM', {ang: 200}),
  margen: {
    fondo: F.azul,
    dom: (u, _d, t) => { const q = w('e1', 'cero'); return <><Titular u={u} t="MARGEN DE ERROR" tam={136} y={225} /><Abs y={450}><Tablero w={840}><div style={{display: 'flex', justifyContent: 'center', padding: '20px 0 30px'}}><Digitos t={t > q ? '0' : String(9 - (Math.floor(u * 14) % 9))} h={430} color={t > q ? '#ff3a4a' : LED} /></div><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t="RAMS: 8-7" tam={84} paso={5} color="#ffd60a" /></div></Tablero></Abs></>; },
  },
  regalo: {
    fondo: 'linear-gradient(160deg, #1b4fb0, #071b44)', detras: (u) => <Rayos g={u * 18} c="#ffd100" op={0.16} />,
    a3d: (u, _d, t) => (<><Cam p={[mix(-0.8, 0.4, gs(u, 0, 1.6)), 1.4, 8.4]} m={[0, 0, 0]} /><Luces b="#8fb8ff" /><Sombra p={[0, -1.1, 0]} s={4} /><Caja p={[0, -0.18 + 0.05 * Math.abs(Math.sin(t * 7)), 0]} rot={[0, -0.25 + 0.1 * Math.sin(t * 3), 0.04 * Math.sin(t * 14)]} s={1.05 * gs(u, 0, 0.3, 'back.out(1.8)')} abre={0} txt={['DE: LOS RAMS', 'CONTIENE', '1 PARTIDO']} /><Casco eq="LAR" p={[0, 1.5, -0.4]} rot={[0.3, 0.3 * Math.sin(t * 2), 0]} s={0.6} /></>),
    dom: (u) => <Abs y={1090}>{u > 0.35 ? <Sello t="NO REGALAR" u={u - 0.35} tam={140} /> : null}</Abs>,
  },
  pNO: previa('siesta', 'NO', 'ATL', 'DOM 3 ENE', '11:00 AM', {arriba: true}),
  discuten: {
    fondo: 'linear-gradient(100deg, #5a4a22 0 49.6%, #fff 49.6% 50.4%, #5a1220 50.4%)',
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} giro={0.03 * Math.sin(t * 6)} /><Luces /><Casco eq="NO" p={[-0.8 + 0.1 * Math.max(0, Math.sin(t * 9)), 0.1, 0]} rot={[0.1 + 0.12 * Math.sin(t * 9), 1.0, 0]} s={0.82 * gs(u, 0, 0.3, 'back.out(1.8)')} /><Casco eq="ATL" p={[0.8 - 0.1 * Math.max(0, -Math.sin(t * 9)), 0.1, 0]} rot={[0.1 - 0.12 * Math.sin(t * 9), -1.0, 0]} s={0.82 * gs(u, 0.05, 0.3, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => <><Titular u={u} t="RIVALIDAD ETERNA" tam={130} y={215} color={AMARILLO} />{([['¡28 A 3!', 90, 460, 0], ['¡YA SUPÉRALO!', 600, 440, 1], ['¡TÚ LLEVAS CUATRO!', 60, 1100, 2], ['¡Y TÚ, CINCO!', 610, 1190, 3]] as const).map(([s, x, y, i]) => u > 0.35 + i * 0.4 ? <div key={i} style={{position: 'absolute', left: x, top: y, background: '#fff', color: TINTA, fontFamily: ANTON, fontSize: 64, padding: '10px 28px', borderRadius: 34, transform: `scale(${gs(u, 0.35 + i * 0.4, 0.25, 'back.out(2)')}) rotate(${3 * Math.sin(t * 8 + i)}deg)`}}>{s}</div> : null)}</>,
  },
  lejos: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} c="#ffd98a" op={0.25} />,
    a3d: (u, d, t) => { const k = gs(u, 0.2, d, 'power1.in'); return (<><Cam p={[0, 0.9, 9]} m={[0, 0.2, 0]} /><Luces b="#ffc978" /><Piso y={-1.2} color="#ffb84d" op={0.4} s={11} /><Trofeo p={[0.25 * Math.sin(t * 6) * k, -0.6 + 1.5 * k, mix(1, -26, k)]} s={0.9} giro={t * 2} /><Casco eq="NO" p={[-0.95, -0.7, 1.2]} rot={[-0.1, 2.75, 0]} s={0.62} /><Casco eq="ATL" p={[0.95, -0.7, 1.2]} rot={[-0.1, -2.75, 0]} s={0.62} /></>); },
    dom: (u) => <Titular u={u} a={0.2} t="ADIÓS, TROFEO" tam={150} y={215} />,
  },
  sofa: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#9fc4ff" op={0.18} />,
    a3d: (u, _d, t) => (<><Cam p={[mix(0.7, -0.4, gs(u, 0, 2.4)), 0.7, 9]} m={[0, 0.1, 0]} /><Luces a={Math.sin(t * 9) > 0 ? '#9fc4ff' : '#c8d8ff'} i={0.75 + 0.15 * Math.sin(t * 13)} /><Sillon p={[0, -0.4, 0]} color="#5a3a24" /><Casco eq="NO" p={[-0.75, 0.3, 0.35]} rot={[0.12, 0.25, 0.1 * Math.sin(t * 1.8)]} s={0.62} /><Casco eq="ATL" p={[0.75, 0.3, 0.35]} rot={[0.12, -0.25, -0.1 * Math.sin(t * 1.8 + 1)]} s={0.62} /></>),
    dom: (u) => <><Titular u={u} t="VERÁN LA FINAL" tam={150} y={215} /><Abs y={1130}><Pop u={u} a={0.45}><Etiqueta t="DESDE SU SILLÓN" tam={80} /></Pop></Abs></>,
  },
  pSEA: previa('empuja', 'SEA', 'CAR', 'DOM 3 ENE', '11:00 AM', {ang: 200}),
  seadentro: {
    fondo: rad('#2f7a1a', '#0b2410'), detras: (u) => <Rayos g={u * 22} c="#b8ff8a" op={0.2} />,
    a3d: (u) => { const k = gs(u, 0.5, 0.5, 'power2.inOut'); return (<><Cam p={[0, 0.2, 9]} /><Luces b="#9fe07a" /><Casco eq="SEA" p={[0, 0.1, mix(-1.5, 1.2, k)]} rot={[0.05, mix(-0.7, 0.2, k), 0]} s={0.9} />{[-1, 1].map((q) => <group key={q} position={[q * 1.95, 0, 0]} rotation={[0, q * mix(0, 1.35, k), 0]}><mesh position={[-q * 0.98, 0, 0]}><boxGeometry args={[1.94, 4.4, 0.12]} /><meshPhysicalMaterial color="#0b2545" metalness={0.7} roughness={0.3} /></mesh><mesh position={[-q * 1.75, 0, 0.14]}><sphereGeometry args={[0.09, 20, 16]} /><meshStandardMaterial color="#ffd60a" metalness={0.9} roughness={0.2} /></mesh></group>)}</>); },
    dom: (u) => <><Titular u={u} t="GANA Y ENTRA" tam={176} y={215} color={AMARILLO} /></>,
  },
  pantera: {
    fondo: '#000',
    a3d: (u, d, t) => { const k = gs(u, 0.4, 1.2); return (<><Cam p={[mix(0.8, 0, u / d), 0, mix(7.4, 6.2, u / d)]} m={[0, 0.25, 0]} /><Luces a="#7fd0ff" b="#0a9bea" i={0.06 + 0.75 * k} /><Humo t={t} n={14} colores={['#0a5f92', '#0a1118']} op={0.45 * k} radio={2} y={-1.4} /><Casco eq="CAR" p={[0, 0.3, 0]} rot={[0.16, 0.25 * Math.sin(t * 0.9), 0]} s={0.95} ojos="#4fd0ff" ojosI={2} /></>); },
    dom: (u) => <><Titular u={u} a={0.5} t="3 AL HILO" tam={180} y={210} color={AMARILLO} /><Abs y={1040} style={{gap: 24}}>{['52-35', '45-20', '16-6'].map((s, i) => <Pop key={s} u={u} a={0.7 + i * 0.3}><Etiqueta t={s} tam={92} fondo="#0a9bea" color="#fff" /></Pop>)}</Abs></>,
  },
  confiado: {
    fondo: F.lluvia,
    a3d: (u, _d, t) => { const k = gs(u, 0, 1.6, 'power1.in'); return (<><Cam p={[0, 0.2, 9]} /><Luces b="#7ec8ff" i={0.8} /><Casco eq="CAR" p={[0, 1.35, -3 + 1.6 * k]} rot={[0.25, 0, 0]} s={1.5} ojos="#4fd0ff" ojosI={2} /><Casco eq="SEA" p={[0, -0.75, 1.2]} rot={[-0.1, 0.4 * Math.sin(t * 1.6), 0]} s={0.5} /></>); },
    dom: (u) => <><Titular u={u} t="ATRÁS DE TI" tam={176} y={200} giro={-3} /></>,
  },
  pIND: previa('orbita', 'IND', 'CLE', 'DOM 3 ENE', '11:00 AM', {arriba: true, lado: -1}),
  enero: {
    fondo: F.naranja, detras: (_u, _d, t) => <Focos t={t} c="#ffb27a" op={0.3} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#ff9a4a" /><Casco eq="CLE" p={[0, -0.85, 1]} rot={[-0.25, 0.4 * Math.sin(t * 1.4), 0]} s={0.7 * gs(u, 0.1, 0.35, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => { const q = w('e7', 'enero') - 0.5, k = r(t, q, 0.4); return <Abs y={215}><Calendario arriba={k >= 0.5 ? 'BROWNS EN' : 'NORMALMENTE'} grande={k >= 0.5 ? 'ENERO' : 'FIN'} hoja={k > 0 && k < 1 ? k : 0} w={800} tam={270} color="#311d00" giro={mix(-5, -2, gs(u, 0, 0.4))} circulo={gs(t, q + 0.45, 0.4)} /></Abs>; },
  },
  oido: {
    fondo: F.negro,
    a3d: (u, d, t) => (<><Cam p={[0, 0, mix(6.4, 4.7, gs(u, 0, d, 'power1.in'))]} m={[0, 0.02, 0]} /><Luces b="#ffb27a" i={0.9} /><Casco eq="CLE" rot={[0.03, 0.12 * Math.sin(t * 1.2), 0]} s={0.98} /></>),
    dom: (_u, _d, t) => { const q = w('e8', 'browns') - 0.1; return t > q ? <Abs y={215}><Pop u={t - q} desde={1.9}><Rotulo t="LOS BROWNS" tam={190} color="#ff8a4a" /></Pop></Abs> : null; },
  },
  ojo: {
    fondo: F.negro, detras: (u) => <Rayos g={u * 40} c={AMARILLO} op={0.22} />,
    dom: (u, _d, t) => { const k = gs(u, 0, 0.3, 'back.out(2)'), x = 60 * Math.sin(t * 6); return <Abs y={420}><svg width="960" height="520" viewBox="0 0 960 520"><g transform={`translate(480 260) scale(${mix(0.6, 1.02, k)} ${k})`}><path d="M-440 0 Q0 -400 440 0 Q0 400 -440 0Z" fill="#fff" stroke="#111" strokeWidth="18" /><circle cx={x} r="160" fill="#1f5bd8" /><circle cx={x} r="78" fill="#05070b" /><circle cx={x - 48} cy="-52" r="32" fill="#fff" /></g></svg></Abs>; },
  },
  pNYG: previa('campo', 'NYG', 'DAL', 'DOM 3 ENE', '11:00 AM', {arriba: true, baja: 'JAXSON DART (QB)', lado: -1}),
  casadal: {
    env: 0.7,
    a3d: (u, d, t) => (<><Cam p={[mix(9, 2, gs(u, 0, d)), mix(16, 6, gs(u, 0, 1.4)), mix(58, 36, gs(u, 0, 1.4))]} m={[0, 5, 0]} fov={46} /><Luces /><Estadio postes={false} zona="CASA DE DALLAS" color="#003594" /><Casco eq="NYG" p={[0, 6.6 + 0.4 * Math.sin(t * 3), 15]} rot={[0, 0.5 + u * 0.4, 0]} s={mix(1, 4.4, gs(u, 0.2, 0.5, 'back.out(1.6)'))} /></>),
    dom: (u) => <><Titular u={u} t="¿CAMPEONES AQUÍ?" tam={134} y={215} color={AMARILLO} /></>,
  },
  cuentas: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} op={0.22} />,
    dom: (_u, _d, t) => <Cuentas t={t} c={[['GANAN LOS GIANTS', '#1d47c0', ini.cuentas + 0.02], ['WASHINGTON NO GANA', '#8a2020', w('f2', 'washington') - 0.1]]} fin={['CAMPEONES', w('f2', 'victoria') - 0.05]} />,
  },
  entrada: {
    fondo: 'linear-gradient(180deg, #0b2a66, #04102a)', detras: (_u, _d, t) => <Focos t={t} c="#bcd3ff" op={0.3} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#8fb8ff" /><Casco eq="DAL" p={[0, 1.45, 0]} rot={[0, 0.4 * Math.sin(t * 1.4), 0]} s={0.8 * gs(u, 0, 0.35, 'back.out(1.8)')} /></>),
    dom: (u, _d, t) => <Abs y={745} style={{flexDirection: 'column', gap: 34}}><div style={{transform: `translateX(${mix(900, 0, gs(u, 0.05, 0.4))}px) rotate(-3deg)`}}><Boleto a="SECCIÓN: DEL SUFRIMIENTO" b="COWBOYS" c="INCLUYE FIESTA AJENA" col="#003594" /></div>{t > w('f3', 'cowboys') - 0.1 ? <Pop u={t - w('f3', 'cowboys') + 0.1}><Etiqueta t="SIN REEMBOLSO" tam={72} fondo="#e0202f" color="#fff" /></Pop> : null}</Abs>,
  },
  vaquero: {
    a3d: (u, d, t) => <>{camFoto(u, d, {z: [8.4, 6.9]})}<Foto n="vaquero" t={t} amp={0.9} resp={0.005 * Math.sin(t * 2)} centro={[0.5, 0.45]} /><Confeti q={u + 0.6} c={['#0b2265', '#a71930', '#ffffff']} n={90} /></>,
    dom: (_u, _d, t) => <><Velo />{t > w('f3', 'tu') - 0.1 && t > w('f3', 'campeonato') ? <Abs y={1080}><Pop u={t - w('f3', 'campeonato')} desde={1.7}><Rotulo t="VALIÓ CADA DÓLAR" tam={132} color={AMARILLO} giro={-3} /></Pop></Abs> : null}</>,
  },
  cine: {
    fondo: 'radial-gradient(circle at 50% 40%, #4a0c14 0%, #1a0306 60%, #000 100%)',
    detras: (_u, _d, t) => <Focos t={t} c="#fff1cf" op={0.5} />,
    dom: (u) => { const k = gs(u, 0, 0.7, 'power2.inOut'); return <>{[0, 1].map((i) => <div key={i} style={{position: 'absolute', top: 0, bottom: 0, [i ? 'right' : 'left']: 0, width: mix(560, 120, k), background: 'repeating-linear-gradient(90deg, #7a0f1c 0 40px, #a8182a 40px 70px, #5a0912 70px 100px)', boxShadow: '0 0 60px #000'}} />)}<Abs y={480}><Pop u={u} a={0.12} desde={1.5}><div style={{textAlign: 'center'}}><Rotulo t="CINE" tam={330} color={AMARILLO} /><Rotulo t="ABSOLUTO" tam={176} /></div></Pop></Abs>{[0, 1].map((i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, [i ? 'bottom' : 'top']: 0, height: 130 * k, background: '#000'}} />)}</>; },
  },
  /* ═══ 5. BUFFALO, MINNESOTA, PITTSBURGH ═══ */
  pBUF: previa('campo', 'BUF', 'MIA', 'DOM 3 ENE', '11:00 AM', {arriba: true, baja: 'MALIK WILLIS (QB)'}),
  trece: {
    fondo: F.azul, detras: (u) => <Rayos g={u * 14} c="#8fb8ff" op={0.18} />,
    a3d: (u, d, t) => (<><Cam p={[mix(1.3, -0.7, gs(u, 0, d)), 0.2, 8.6]} m={[0, 0.1, 0]} /><Luces b="#ff6a7a" /><Humo t={t} n={12} colores={['#0a3aa0', '#7a0f22']} op={0.4} radio={2.4} /><Casco eq="BUF" p={[0, 0.85, 0]} rot={[0.05, mix(-0.9, 0.35, gs(u, 0, 0.9)), 0]} s={0.95} ojos="#8fc4ff" /></>),
    dom: (_u, _d, t) => { const b = w('g1', 'dos') - 0.05; return <Abs y={900} style={{gap: 40, alignItems: 'center'}}><Pop u={t - w('g1', 'trece')} desde={2}><Rotulo t="13" tam={330} color={AMARILLO} /></Pop>{t > b ? <Pop u={t - b} desde={2}><Rotulo t="– 2" tam={330} color="#fff" /></Pop> : null}</Abs>; },
  },
  n14: {
    fondo: F.azul, detras: (u) => <Rayos g={u * 22} c="#8fb8ff" op={0.24} />,
    a3d: (u, _d, t) => { const q = w('g2', 'catorce') - ini.n14, k = gs(u, Math.max(0, q - 0.1), 0.22, 'power3.in'); return (<><Cam p={[mix(-1.4, 0.7, gs(u, 0, 2.4)), 0.3, 8.8]} m={[0, 0.1, 0]} giro={0.04 * tiembla(u, q + 0.1, 0.5)} /><Luces b="#6aa0ff" /><Casco eq="BUF" p={[0, mix(0.2, -1.0, gs(u, q - 0.2, 0.3)), 0.8]} rot={[-0.05, 0.4 * Math.sin(t * 1.6), 0]} s={mix(1.05, 0.62, gs(u, q - 0.2, 0.3))} /><Texto3D s="14" e={1.6} p={[0, 0.95, mix(9, 0, k)]} rot={[0, 0.16 * Math.sin(t * 1.4), 0]} metal={0.75} brillo={0.22} /></>); },
    dom: (u) => <Titular u={u} t="SI GANA BUFFALO" tam={150} y={215} />,
  },
  historia: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} c="#8fb8ff" op={0.25} />,
    dom: (u, _d, t) => { const f = [['1990', 13], ['1991', 13], ['2020', 13], ['2022', 13], ['2024', 13], ['2026', 14]] as [string, number][]; return <><Titular u={u} t="RÉCORD DE LA FRANQUICIA" tam={104} y={225} color={AMARILLO} /><Abs y={390}><Tablero w={930}><div style={{height: 640, display: 'flex', alignItems: 'flex-end', gap: 20}}>{f.map(([a, n], i) => { const x = i === 5, k = x ? gs(t, w('g2', 'historia') - 0.45, 0.5, 'back.out(1.4)') : gs(u, 0.05 + i * 0.07, 0.35), h = x ? mix(434, 540, k) : 434 * k; return <div key={a} style={{flex: 1, textAlign: 'center'}}><div style={{fontFamily: ANTON, fontSize: 76, color: x ? AMARILLO : '#fff', lineHeight: 1.15}}>{x ? (k > 0.5 ? 14 : 13) : Math.round(n * k)}</div><div style={{height: h, borderRadius: '12px 12px 0 0', background: x ? 'linear-gradient(180deg, #ffd60a, #c60c30 40%, #00338d)' : 'linear-gradient(180deg, #4a7fe0, #12306e)', boxShadow: x ? '0 0 50px rgba(255,214,10,.6)' : undefined}} /><div style={{fontFamily: BC, fontWeight: 800, fontSize: 48, color: '#c4d4e4'}}>{a}</div></div>; })}</div></Tablero></Abs><Abs y={1165}><Pop u={u} a={0.4}><Etiqueta t="VICTORIAS POR TEMPORADA" tam={54} fondo="#fff" /></Pop></Abs></>; },
  },
  sembrado: {
    fondo: F.azul,
    dom: (u) => <><Posiciones u={u} t="AFC HOY" h={122} f={[{e: 'BUF', on: true, tag: 'N.º 1 SI GANA O EMPATA', c: AMARILLO}, {e: 'DEN'}, {e: 'JAX'}, {e: 'CIN'}, {e: 'KC'}, {e: 'PIT'}, {e: 'NE'}]} /></>,
  },
  descanso: {
    fondo: 'linear-gradient(180deg, #7fc8e8 0%, #d8f0f4 55%, #e9d9a4 56%, #cfae6a 100%)',
    a3d: (u, _d, t) => (<><Cam p={[0, 0.3, 8.8]} /><Luces a="#fff2d8" b="#bfe6ff" /><group rotation={[0, 0, 0.1 * Math.sin(t * 1.8)]} position={[0, 0.9, 0]}><mesh position={[0, -1.05, 0]} rotation={[0, 0, Math.PI]}><torusGeometry args={[1.35, 0.07, 10, 40, Math.PI]} /><meshStandardMaterial color="#c60c30" /></mesh><group position={[0, -1.55, 0.1]} rotation={[-0.5, 0, 1.25]}><Casco eq="BUF" s={0.85} /></group></group>{[-1, 1].map((q) => <mesh key={q} position={[q * 1.6, -0.6, -0.3]}><cylinderGeometry args={[0.09, 0.12, 3.8, 16]} /><meshStandardMaterial color="#7a4a22" /></mesh>)}{[0, 1, 2].map((i) => { const k = (u * 0.45 + i / 3) % 1; return <Texto3D key={i} s="Z" e={(0.15 + 0.22 * k) * Math.sin(Math.min(1, k * 4) * 1.57)} p={[0.55 + 0.3 * Math.sin(k * 5), -0.1 + k * 1.5, 1]} color="#1d47c0" />; })}</>),
    dom: (u) => <><Titular u={u} t="SEMANA LIBRE" tam={176} y={215} color="#fff" /><Abs y={1165}><Pop u={u} a={0.4}><Etiqueta t="DESCANSA EN COMODINES" tam={64} /></Pop></Abs></>,
  },
  solo: {
    fondo: rad('#0f8f98', '#04343a'),
    a3d: (u, d, t) => (<><Cam p={[0, 0.3, mix(9.2, 8.4, u / d)]} /><Luces b="#7fe0ff" /><Casco eq="BUF" p={[0, 1.05, -0.9]} rot={[0.35, 0.12 * Math.sin(t * 1.5), 0]} s={1.45 * gs(u, 0, 0.4, 'back.out(1.5)')} /><Casco eq="MIA" p={[0.02 * Math.sin(t * 45), -1.05, 1.4]} rot={[-0.35, 0.3 * Math.sin(t * 2), 0]} s={0.42 * gs(u, 0.3, 0.3)} /></>),
    dom: (u, _d, t) => <>{t > w('g4', 'miami') - 0.2 ? <Abs y={1090}><Pop u={t - w('g4', 'miami') + 0.2} desde={1.8}><Rotulo t="1 GANADO, 14 PERDIDOS" tam={104} color={AMARILLO} /></Pop></Abs> : null}<Titular u={u} t="¿QUÉ PODRÍA PASAR?" tam={122} y={200} /></>,
  },
  bisonte: {
    a3d: (u, d, t) => <>{camFoto(u, d, {z: [8.3, 6.6]})}<Foto n="bisonte" t={t} amp={0.95} resp={0.008 * Math.sin(t * 2.2)} centro={[0.5, 0.5]} viento={0.4} /></>,
    dom: (_u, _d, t) => <><Velo op={0.6} />{t > w('g5', 'mejor') ? <Abs y={215}><Pop u={t - w('g5', 'mejor')} desde={1.7}><Rotulo t="MEJOR ME CALLO" tam={150} color={AMARILLO} /></Pop></Abs> : null}</>,
  },
  aleta: {
    fondo: 'linear-gradient(180deg, #0a2430 0%, #0d4a58 52%, #06323e 52.2%, #021419 100%)',
    a3d: (u, _d, t) => (<><Cam p={[0, 0.5, 9]} /><Luces a="#cfe8ff" b="#12bdc8" i={0.7} /><Casco eq="BUF" p={[0.2, 0.02 + 0.09 * Math.sin(t * 2.4), 0]} rot={[0.05, 0.6 + 0.5 * Math.sin(t * 1.3), 0.08 * Math.sin(t * 2)]} s={0.72} />{u < 0 ? null : null}</>),
    dom: (u, d, t) => <><svg width="1080" height="1920" style={{position: 'absolute'}}>{[0, 1, 2, 3].map((i) => <path key={i} d={`M-100 ${1010 + i * 130} ${Array.from({length: 14}, (_, k) => `q45 ${-34 + 8 * Math.sin(t * 2 + k + i)} 90 0`).join(' ')} V1920 H-100 Z`} transform={`translate(${((t * (40 + i * 20)) % 90) - 45} ${6 * Math.sin(t * 2 + i)})`} fill={['#0e6a78', '#0b5562', '#08414c', '#052d36'][i]} opacity={0.93} />)}<g transform={`translate(${mix(-150, 1200, u / d)} ${1085 + 8 * Math.sin(t * 5)})`}><path d="M0 60 C20 -40 80 -110 150 -120 C120 -60 130 10 160 60 Z" fill="#7f929c" stroke="#04181d" strokeWidth="7" /><path d="M-50 62 Q80 30 220 62" stroke="#cfeef4" strokeWidth="9" fill="none" /></g></svg><Titular u={u} a={0.15} t="LUEGO PASAN COSAS" tam={132} y={215} giro={-2} /></>,
  },
  pMIN: previa('choque', 'MIN', 'NYJ', 'DOM 3 ENE', '11:00 AM', {lado: -1}),
  puertas: {
    fondo: rad('#5a2f9a', '#1b0d33'),
    dom: (u, _d, t) => <><Titular u={u} t="VIKINGS A PLAYOFFS" tam={122} y={215} color={AMARILLO} /><Abs y={430} style={{gap: 50}}>{([['GANAR', 'ganar'], ['EMPATAR', 'empatar']] as const).map(([s, p]) => { const k = gs(t, w('h1', p), 0.45, 'power2.inOut'); return <div key={s} style={{width: 420, height: 700, borderRadius: '210px 210px 0 0', background: 'radial-gradient(circle at 50% 60%, #fff6c0, #ffc62f 60%, #a06a00)', overflow: 'hidden', border: '16px solid #2a1550', position: 'relative', perspective: 1200, boxShadow: `0 0 ${80 * k}px #ffc62f`}}><div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: 96, color: '#4f2683'}}>SÍ</div><div style={{position: 'absolute', inset: 0, transformOrigin: 'left', transform: `rotateY(${-105 * k}deg)`, background: 'linear-gradient(90deg, #6a3ab0, #3a1a70)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: ANTON, fontSize: s.length > 5 ? 86 : 104, color: '#fff'}}>{s}<div style={{position: 'absolute', right: 26, top: '55%', width: 40, height: 40, borderRadius: 20, background: '#ffc62f'}} /></div></div>; })}</Abs></>,
  },
  pequeno: {
    fondo: rad('#17805b', '#06271c'), detras: (u) => <Rayos g={u * 16} op={0.12} />,
    a3d: (u, d, t) => { const q = w('h2', 'jets') - ini.pequeno, k = gs(u, q - 0.1, 0.5, 'back.out(1.6)'); return (<><Cam p={[0, 0.1, 8.6]} giro={0.04 * tiembla(u, q + 0.1, 0.6)} /><Luces b="#7dffc4" /><Casco eq="NYJ" p={[0, mix(-0.6, 0.05, k), 0]} rot={[mix(-0.2, 0.12, k), 0.3 - (u / d) * 0.4, 0]} s={mix(0.2, 1.25, k)} ojos={k > 0.6 ? '#ff4a3a' : undefined} ojosI={1.7} /><Destello p={[0, 0, 1.5]} s={8 * k} op={0.5 * (1 - r(u, q, 0.6)) * (k > 0 ? 1 : 0)} />{t ? null : null}</>); },
    dom: (u) => <Titular u={u} t="PEQUEÑO PROBLEMA" tam={132} y={215} color={AMARILLO} />,
  },
  j34: {
    fondo: 'linear-gradient(180deg, #125740, #041a13)', detras: (_u, _d, t) => <Focos t={t} c="#9fffd0" op={0.3} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#7dffc4" /><Casco eq="NYJ" p={[-0.7, 1.55, 0.4]} rot={[0.1, 0.5, 0]} s={0.85} ojos="#ff4a3a" /><Casco eq="NE" p={[1.05, 1.15 + 0.02 * Math.sin(t * 40), 0]} rot={[0.5, -0.5, 0.35 * gs(u, 0.2, 0.4)]} s={0.5} /></>),
    dom: (u, _d, t) => <Abs y={735}><Tablero w={930} borde="#22b07c"><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t="NO ES ERROR DE DEDO" tam={70} paso={4} color="#ffd60a" /></div>{([['JETS', String(Math.round(34 * gs(t, w('h2', 'treinta') - 0.1, 0.6))).padStart(2, '0'), '#22b07c'], ['PATRIOTS', '00', '#ff3a55']] as const).map(([a, b, c], i) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 180, opacity: gs(u, i * 0.12, 0.2)}}><div style={{display: 'flex', gap: 24, alignItems: 'center'}}><div style={{width: 16, height: 120, background: c}} /><Matriz t={a} tam={110} /></div><Digitos t={b} h={140} color={i ? '#ff3a4a' : LED} /></div>)}</Tablero></Abs>,
  },
  procesa: {
    fondo: 'linear-gradient(180deg, #0f5fb8, #0a3a7a)',
    dom: (u, _d, t) => <><Abs y={330}><svg width="300" height="300" viewBox="0 0 100 100">{Array.from({length: 10}, (_, i) => { const a = (i / 10) * 6.283 + Math.floor(t * 10) * 0.628; return <circle key={i} cx={50 + 38 * Math.cos(a)} cy={50 + 38 * Math.sin(a)} r={3 + i * 0.45} fill="#fff" opacity={0.15 + i * 0.085} />; })}</svg></Abs><Abs y={690} style={{flexDirection: 'column', gap: 26}}><Rotulo t="PROCESANDO…" tam={150} borde={0} /><div style={{width: 820, height: 54, borderRadius: 27, background: 'rgba(255,255,255,.22)'}}><div style={{width: `${34 * gs(u, 0.1, 0.8)}%`, height: 54, borderRadius: 27, background: '#fff'}} /></div><div style={{fontFamily: BC, fontWeight: 700, fontSize: 60, color: '#fff'}}>jets_34_patriots_0.zip · {Math.round(34 * gs(u, 0.1, 0.8))} %</div>{u > 1.2 ? <div style={{fontFamily: BC, fontWeight: 700, fontSize: 52, color: '#bcd8ff'}}>Tiempo restante: 3 a 5 temporadas</div> : null}</Abs></>,
  },
  pPIT: previa('balon', 'PIT', 'TEN', 'DOM 3 ENE', '11:00 AM', {arriba: true, baja: 'MASON RUDOLPH (QB)', ang: 200}),
  pitmesa: {
    fondo: F.negro, detras: (_u, _d, t) => <Focos t={t} c="#ffd060" op={0.28} />,
    dom: (u) => <Posiciones u={u} t="ÚLTIMOS LUGARES AFC" h={150} n0={5} corte={3} f={[{e: 'KC'}, {e: 'PIT', on: true, tag: 'GANAR Y ESPERAR AYUDA', c: AMARILLO}, {e: 'NE'}, {e: 'CLE', tag: 'POR AHORA, FUERA', c: '#ff8a94'}]} />,
  },
  seis: {
    fondo: F.oro,
    a3d: (u, _d, t) => { const q = w('i2', 'favor') - ini.seis, k = gs(u, 0.1, 0.25, 'power3.in'); return (<><Cam p={[mix(-1.2, 0.6, gs(u, 0, 2)), 0.2, 8.8]} /><Luces b="#ffc978" /><Texto3D s="6" e={1.7} p={[0, 0.95 - 0.1 * r(u, q, 1), mix(8, -0.3, k)]} rot={[0, 0.2 * Math.sin(t * 1.4), 0.12 * Math.sin(t * 2)]} metal={0.4} color="#c8cdd2" /><Casco eq="PIT" p={[0, -0.95, 1]} rot={[0.4, 0.15 * Math.sin(t * 3), 0]} s={0.62} /></>); },
    dom: (u) => <><Titular u={u} t="PUNTOS ANTE CAROLINA" tam={112} y={215} /></>,
  },
  meta: {
    env: 0.7,
    a3d: (u, d) => { const f = Math.min(1, u / 1.5); return (<><Cam p={[mix(-3, 1, u / d), 3.4, mix(30, 25, u / d)]} m={[0, 5, 0]} fov={46} /><Luces i={0.9} /><Estadio zona="PITTSBURGH" color="#ffb612" /><Balon p={[mix(-1, 4.6, f), mix(1, 11, Math.sin(f * 1.9)), mix(20, -1, f)]} rot={[u * 11, 0.4, 0.3]} s={1.0} /></>); },
    dom: (_u, _d, t) => <Abs y={990}>{t > w('i2', 'seis') - 0.15 ? <Pop u={t - w('i2', 'seis') + 0.15} desde={1.8}><div style={{textAlign: 'center'}}><Rotulo t="META: 7 PUNTOS" tam={150} color={AMARILLO} /></div></Pop> : null}</Abs>,
  },
  /* ═══ 6. DOMINGO POR LA TARDE ═══ */
  pLV: previa('siesta', 'LV', 'ARI', 'DOM 3 ENE', '2:05 PM'),
  perro: {
    a3d: (u, d, t) => <>{camFoto(u, d, {z: [8.4, 7.2]})}<Foto n="perro" t={t} amp={0.9} resp={0.008 * Math.sin(t * 3)} centro={[0.5, 0.5]} /></>,
    dom: (u, _d, t) => <><div style={{position: 'absolute', inset: 0, opacity: 0.55}}><Lluvia t={t} /></div><Velo /><Titular u={u} a={0.2} t="AFICIONADO REAL" tam={150} y={1060} /></>,
  },
  medalla: {
    fondo: rad('#7a5215', '#1d1204'), detras: (u) => <Rayos g={u * 20} c="#ffe07a" op={0.26} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 8.8]} /><Luces b="#ffc978" /><group position={[0, 0.25, 0]} rotation={[0, mix(5, 0, gs(u, 0, 1)) + 0.2 * Math.sin(t * 1.6), 0]} scale={gs(u, 0, 0.4)}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.15, 1.15, 0.16, 64]} /><meshPhysicalMaterial color="#ffcf3a" metalness={1} roughness={0.2} clearcoat={1} /></mesh><mesh position={[0, 0, 0.09]}><torusGeometry args={[0.98, 0.05, 12, 64]} /><meshPhysicalMaterial color="#fff0b0" metalness={1} roughness={0.2} /></mesh><group position={[0, 0, 0.16]} rotation={[0, 0, 0.7]} scale={0.7}><Balon p={[0, 0, 0]} s={0.95} /></group>{[-1, 1].map((q) => <mesh key={q} position={[q * 0.42, 1.75, -0.06]} rotation={[0, 0, -q * 0.32]}><boxGeometry args={[0.42, 1.7, 0.04]} /><meshStandardMaterial color={q > 0 ? '#97233f' : '#1a1a1a'} /></mesh>)}</group></>),
    dom: (_u, _d, t) => <Abs y={1050}>{t > w('j2', 'lealtad') - 0.25 ? <Sello t="LEALTAD EXTREMA" u={t - w('j2', 'lealtad') + 0.25} tam={118} color="#ffd60a" giro={-4} /> : null}</Abs>,
  },
  pPHI: previa('empuja', 'PHI', 'SF', 'DOM 3 ENE', '2:25 PM', {lado: -1}),
  otravez: {
    fondo: F.negro, detras: (u) => <div style={{position: 'absolute', inset: 0, opacity: gs(u, 0, 0.4), background: 'radial-gradient(circle at 50% 28%, rgba(230,20,45,.95) 0%, rgba(110,5,20,.55) 32%, transparent 62%)'}} />,
    a3d: (u, d, t) => { const k = gs(u, 0, 0.5), s = 0.03 * Math.sin(t * 47); return (<><Cam p={[0, 0.1, mix(8.4, 7.9, u / d)]} m={[0, 0.25, 0]} /><Luces b="#ff2238" i={0.95} /><Casco eq="KC" p={[0, mix(-1.5, 1.35, k), -2.2]} rot={[0.22, 0.1 * Math.sin(t * 1.3), 0]} s={1.9} ojos="#ff2a2a" ojosI={1.8} /><Corbata p={[0, -0.45, -1.2]} s={0.7 * k} /><Casco eq="SF" p={[s, -0.95, 1.4]} rot={[0.12, 0.25 + s * 3, s]} s={0.5} /></>); },
    dom: (u) => <Titular u={u} a={0.2} t="OTRA VEZ" tam={200} y={205} />,
  },
  nfctop: {
    fondo: F.oro,
    dom: (u) => <Posiciones u={u} t="NFC HOY" h={122} f={[{e: 'SF', on: true, tag: 'BUSCA AMARRAR EL N.º 1', c: AMARILLO}, {e: 'CHI'}, {e: 'CAR'}, {e: 'NYG'}, {e: 'DET'}, {e: 'MIN'}, {e: 'SEA'}]} />,
  },
  cuentas2: {
    fondo: F.noche, detras: (_u, _d, t) => <Focos t={t} c="#ffc978" op={0.22} />,
    dom: (_u, _d, t) => <Cuentas t={t} c={[['GANA SAN FRANCISCO', '#a5101f', w('k3', 'necesitan') - 0.05], ['EMPATE LIONS-BEARS', '#0f6aa5', w('k3', 'detroit') - 0.05]]} fin={['N.º 1 DE LA NFC', w('k3', 'empaten') + 9]} />,
  },
  marcador: {
    fondo: 'linear-gradient(100deg, #0a5f92 0 49.7%, #fff 49.7% 50.3%, #8a2a06 50.3%)',
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces /><Casco eq="DET" p={[-1.0, -0.75, 0]} rot={[0.05, 0.75 + 0.08 * Math.sin(t * 3), 0]} s={0.78 * gs(u, 0, 0.3, 'back.out(1.7)')} ojos="#8fe0ff" /><Casco eq="CHI" p={[1.0, -0.75, 0]} rot={[0.05, -0.75 - 0.08 * Math.sin(t * 3 + 1), 0]} s={0.78 * gs(u, 0.06, 0.3, 'back.out(1.7)')} ojos="#ff9a4a" /></>),
    dom: (u, _d, t) => { const q = w('k3', 'empaten') - 0.1, n = t > q ? '20' : String(17 + (Math.floor(u * 6) % 4)); return <><Abs y={225}><Tablero w={900}><div style={{display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '14px 0 22px'}}><Digitos t={n} h={230} color="#6ac8ff" /><Rotulo t="–" tam={150} /><Digitos t={t > q ? '20' : String(17 + (Math.floor(u * 6 + 1) % 4))} h={230} color="#ff8a4a" /></div></Tablero></Abs>{t > q ? <Abs y={600}><Sello t="EMPATE" u={t - q} tam={190} color="#ffd60a" /></Abs> : <Abs y={620}><Etiqueta t="EL FAVOR QUE PIDE SAN FRANCISCO" tam={58} /></Abs>}</>; },
  },
  velas: {
    a3d: (u, d, t) => <>{camFoto(u, d)}<Foto n="velas" t={t} amp={0.8} luz={1 + 0.05 * Math.sin(t * 11) + 0.03 * Math.sin(t * 23)} viento={0.3} /><Motas t={t} n={40} c={['#ffb84a', '#ffe0a0']} op={0.8} sube={0.5} tam={0.07} /></>,
    dom: (u) => <><Velo /><Titular u={u} t="SAN FRANCISCO, HOY" tam={122} y={215} /></>,
  },
  porra: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 26} c="#ffd98a" op={0.2} />,
    a3d: (_u, _d, t) => (<><Cam p={[0, 0.3, 9]} /><Luces b="#ffc978" />{[-1, 0, 1].map((i) => <Casco key={i} eq="SF" p={[i * 1.1, -0.75 + 0.35 * Math.abs(Math.sin(t * 7 + i)), i ? -0.6 : 0.4]} rot={[-0.2, -i * 0.35, 0.08 * Math.sin(t * 7 + i)]} s={0.66} />)}</>),
    dom: (_u, _d, t) => { const q = Math.floor(t * 3.4) % 4; return <Abs y={330}><Rotulo t={['¡EM!', '¡PA!', '¡TE!', '¡EMPATE!'][q]} tam={q === 3 ? 230 : 320} color={AMARILLO} esc={1 + 0.12 * (1 - ((t * 3.4) % 1))} giro={q % 2 ? 4 : -4} /></Abs>; },
  },
  /* ═══ 7. LIONS VS BEARS ═══ */
  silencio: {fondo: '#000', dom: (u) => <div style={{position: 'absolute', left: 0, right: 0, top: 940, height: 4, background: '#fff', opacity: 0.8 * (1 - r(u, 0.1, 0.5)), transform: `scaleX(${1 - gs(u, 0, 0.35)})`}} />},
  ojos: {
    fondo: '#000',
    a3d: (u, d, t) => (<>{camFoto(u, d, {x: [-0.06, 0.06], dy: 1.05, y: [0, 0], z: [5.2, 4.6]})}<Foto n="leon" t={t} amp={0.8} viento={0.6} luz={0.95 * gs(u, 0.05, 0.7)} ojo={OJOS.leon} /></>),
  },
  estadio: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0, 0], y: [-0.35, 0.25], z: [6.6, 8.2]})}<Foto n="estadio" t={t} amp={1.4} luz={[0.12, 0.4, 0.7, 1.05][Math.min(3, Math.floor(u * 4.2))]} /><Motas t={t} n={80} c={['#9fd4ff', '#ffb27a']} op={0.8} sube={-0.35} /></>,
    dom: (u, d, t) => <><Haz t={t} op={0.2 * r(u, 0.6, 0.5)} /><div style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(0,118,182,${0.45 * r(u, 0.5, 0.6)}), transparent 45% 55%, rgba(226,81,15,${0.45 * r(u, 0.5, 0.6)}))`, mixBlendMode: 'screen'}} /><Abs y={250}><Pop u={u} a={0.7} desde={1.25}><Rotulo t="CHICAGO · 3 DE ENERO" tam={104} /></Pop></Abs></>,
  },
  leon: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [-0.35, 0.1], z: [8.1, 7.1], dy: -0.35})}<Foto n="leon" t={t} amp={1.05} viento={1} resp={0.012 * Math.sin(t * 2.6)} centro={[0.5, 0.3]} luz={1.05} /><Vaho t={t + 1.9} p={HOCICO.leon} color="#bfe2ff" op={0.5} /><Motas t={t} n={60} c={['#5cc0ff', '#cfe9ff']} /></>,
    dom: (u, _d, t) => <><Haz t={t} c="#6ac4ff" op={0.26} /><Velo op={0.6} /><Abs y={935}><Pop u={u} desde={1.6}><Rotulo t="DETROIT" tam={270} color="#fff" style={{textShadow: '0 0 90px #1f9be8'}} /></Pop></Abs><Abs y={1215}><Pop u={u} a={0.3}><Etiqueta t="LIONS · 12-3" tam={84} fondo="#0076b6" color="#fff" /></Pop></Abs></>,
  },
  oso: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0.35, -0.1], z: [8.1, 6.8], dy: 0.1})}<Foto n="oso" t={t} amp={1.05} viento={0.5} resp={0.014 * Math.sin(t * 2.2)} centro={[0.5, 0.3]} luz={1.05} /><Vaho t={t + 1.8} p={HOCICO.oso} color="#ffe2c8" op={0.5} /><Motas t={t} n={60} c={['#ff8a3a', '#ffd9b0']} /></>,
    dom: (u, _d, t) => <><Haz t={t} c="#ff9a4a" op={0.26} /><Velo op={0.6} /><Abs y={935}><Pop u={u} desde={1.6}><Rotulo t="CHICAGO" tam={270} color="#fff" style={{textShadow: '0 0 90px #ff6a1f'}} /></Pop></Abs><Abs y={1215}><Pop u={u} a={0.25}><Etiqueta t="BEARS · 12-3" tam={84} fondo="#c83803" color="#fff" /></Pop></Abs></>,
  },
  duelo: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [-0.4, 0.4], z: [8.4, 7.7], dy: 0.25})}<Foto n="duelo" t={t} amp={0.85} viento={0.7} resp={0.008 * Math.sin(t * 2.4)} centro={[0.5, 0.5]} /><Vaho t={t} p={[-0.25, HOCICO.duelo[1], 0.8]} dir={[0.1, 0.14]} op={0.42} color="#bfe2ff" /><Vaho t={t + 1.1} p={[0.25, HOCICO.duelo[1], 0.8]} dir={[-0.1, 0.14]} op={0.42} color="#ffe2c8" /><Motas t={t} n={70} c={['#5cc0ff', '#ff8a3a', '#fff']} /></>,
    dom: (_u, _d, t) => { const a = w('l4', 'doce') - 0.05, b = w('l4', 'tres') - 0.1; return <><Haz t={t} op={0.16} /><Velo op={0.7} /><Abs y={205} style={{gap: 60}}>{t > a ? <Pop u={t - a} desde={2}><Rotulo t={t > b ? '12-3' : '12'} tam={230} color="#6ac8ff" /></Pop> : null}{t > a ? <Pop u={t - a} a={0.12} desde={2}><Rotulo t={t > b ? '12-3' : '12'} tam={230} color="#ff8a4a" /></Pop> : null}</Abs></>; },
  },
  tension: {
    fondo: '#000',
    a3d: (u, d, t) => { const p = ini.campeon - ini.tension; return <>{camFoto(u, p, {x: [0, 0], z: [8.4, 7.7], dy: 0.25, giro: 0.012 * Math.sin(t * 40) * r(u, 0.5, p)})}<Foto n="duelo" t={t} amp={0.85} viento={0.7} sat={0.35} luz={0.62 + 0.3 * Math.max(0, Math.sin(u * 7.5)) ** 6} contraste={1.2} /><Motas t={t * 0.5} n={50} c={['#fff']} /></>; },
    dom: (u, _d, t) => <><Velo op={0.85} />{t > w('l5', 'ganador') - 0.15 ? <Abs y={260}><Pop u={t - w('l5', 'ganador') + 0.15} desde={1.2}><Rotulo t="EL GANADOR…" tam={176} /></Pop></Abs> : null}<div style={{display: 'none'}}>{u}</div></>,
  },
  campeon: {
    fondo: F.oro, detras: (u, _d, t) => <><Rayos g={u * 26} c="#fff0a0" op={0.32} /><Focos t={t} op={0.35} /></>,
    a3d: (u, d, t) => (<><Cam p={[mix(-0.8, 0.5, u / d), 0.4, mix(7.2, 9, gs(u, 0, 0.7))]} m={[0, 0, 0]} giro={0.05 * tiembla(u, 0, 0.7)} /><Luces b="#ffc978" i={1.15} /><Piso y={-1.15} color="#ffb84d" op={0.6} s={11} /><Trofeo p={[0, -1.15, 0.4]} s={1.12 * gs(u, 0, 0.35, 'back.out(1.7)')} giro={t * 1.5} /><Casco eq="DET" p={[-1.2, 0.05, -0.4]} rot={[0.05, 0.9, 0]} s={0.72} ojos="#8fe0ff" /><Casco eq="CHI" p={[1.2, 0.05, -0.4]} rot={[0.05, -0.9, 0]} s={0.72} ojos="#ff9a4a" /><Destello p={[0, 0.4, 2]} s={12} color="#fff3c8" op={1 - r(u, 0, 0.5)} /><Confeti q={u} c={['#ffd60a', '#0076b6', '#c83803', '#fff']} n={120} /></>),
    dom: (u, _d, t) => <><Abs y={205}><Pop u={u} desde={2.2}><Rotulo t="CAMPEÓN" tam={270} color={AMARILLO} /></Pop></Abs>{t > w('l5', 'norte') - 0.5 ? <Abs y={1110}><Sello t="NFC NORTE" u={t - w('l5', 'norte') + 0.5} tam={150} color="#ffd60a" giro={-3} /></Abs> : null}</>,
  },
  calcu: {
    fondo: F.noche,
    dom: (u, _d, t) => { const q = w('l6', 'calculadoras') + 0.25, k = r(t, q, 0.9), v = gs(t, q, 0.9, 'power1.in'); return <Abs y={300}><div style={{width: 640, height: 860, borderRadius: 60, padding: 46, background: 'linear-gradient(150deg, #5a6472, #1c222b)', boxShadow: '0 60px 120px rgba(0,0,0,.7)', transform: `translate(${k * 60}px, ${v * 1500 - 220 * Math.sin(k * 3.14)}px) rotate(${mix(-6, 3, gs(u, 0, 0.4)) + 210 * v}deg)`}}><div style={{height: 190, borderRadius: 24, background: '#a9c49a', color: '#1b2a16', fontFamily: BC, fontWeight: 800, fontSize: 76, textAlign: 'right', padding: '46px 30px'}}>{t > q - 0.3 ? 'NO HACE FALTA' : 'SI PIERDE X Y…'.slice(0, Math.floor(u * 18))}</div><div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 22, marginTop: 40}}>{[...'789÷456×123−0.=+'].map((c, i) => <div key={i} style={{height: 118, borderRadius: 26, background: i % 4 === 3 ? '#ff8a1f' : '#e6eaf0', color: '#111', fontFamily: ANTON, fontSize: 68, textAlign: 'center', lineHeight: '112px', transform: Math.floor(t * 9) % 16 === i ? 'scale(.9)' : undefined}}>{c}</div>)}</div></div></Abs>; },
  },
  dios: {
    fondo: 'linear-gradient(180deg, #2f5a4c, #10241e)',
    a3d: (u, _d, t) => { const q = w('l7', 'gracias') - ini.dios - 0.1, k = gs(u, q, 0.8, 'power2.in'); return (<><Cam p={[0, 0.2, 9]} /><Luces b="#ffe08a" /><group position={[mix(0, 5, k), -0.15 + 1.6 * k, 0]} rotation={[0.03, 0.4 * Math.sin(t * 1.4) + k * 8, -k * 3]}><Casco eq="GB" s={0.95} /><Queso p={[0, 1.1, -0.1]} rot={[0.75, 0.2, 0]} s={0.72} /></group>{k > 0.4 ? <Casco eq="DET" p={[0, mix(-4, 0, gs(u, q + 0.4, 0.5, 'back.out(1.4)')), 0]} rot={[-0.35, 0.1 * Math.sin(t * 2), 0]} s={0.95} /> : null}</>); },
    dom: (u, _d, t) => <><Titular u={u} t="NUNCA MÁS" tam={210} y={215} />{t > w('l7', 'dios') - 0.15 ? <Abs y={1110}><Pop u={t - w('l7', 'dios') + 0.15}><Etiqueta t="GRACIAS A DIOS" tam={90} /></Pop></Abs> : null}</>,
  },
  casachi: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [-0.2, 0.25], y: [0.2, 0.3], z: [6.6, 5.9], dy: 0.1})}<Foto n="oso" t={t} amp={1.1} viento={0.6} resp={0.014 * Math.sin(t * 2.2)} centro={[0.5, 0.3]} /><Vaho t={t + 0.3} p={HOCICO.oso} color="#ffe2c8" op={0.55} /></>,
    dom: (u, _d, t) => <><Haz t={t} c="#ff9a4a" op={0.24} /><Velo op={0.7} /><Titular u={u} t="SU CASA" tam={210} y={960} /><Abs y={1230}><Pop u={u} a={0.5}><Etiqueta t="EN LA SEMANA 12: CHI 39, DET 35" tam={62} fondo="#c83803" color="#fff" /></Pop></Abs></>,
  },
  racha: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0.2, -0.2], z: [7.9, 6.9], dy: 0.5, giro: 0.025 * tiembla(u, 0, 1.2, 46)})}<Foto n="rugido" t={t} amp={1.1} viento={1.4} resp={0.03 * tiembla(u, 0, 1.6, 30)} centro={[0.5, 0.45]} /><Vaho t={t} p={HOCICO.rugido} ciclo={0.9} e={1.3} color="#bfe2ff" op={0.4} /><Motas t={t} n={80} c={['#5cc0ff', '#fff']} sube={0.7} /></>,
    dom: (u) => <><Velo op={0.7} /><Titular u={u} t="4 AL HILO" tam={220} y={200} color={AMARILLO} /><Abs y={1130} style={{gap: 12}}>{['ATL 20-12', 'TEN 31-24', 'MIN 27-24', 'NYG 17-10'].map((s, i) => <Pop key={s} u={u} a={0.35 + i * 0.22}><Etiqueta t={s} tam={44} fondo="#0076b6" color="#fff" /></Pop>)}</Abs></>,
  },
  nervioso: {
    a3d: (u, d, t) => <>{camFoto(u, d, {z: [8.4, 7.2]})}<Foto n="nervioso" t={t} amp={0.85} resp={0.01 * Math.sin(t * 9)} centro={[0.5, 0.5]} luz={0.95 + 0.1 * azar(Math.floor(t * 9))} /></>,
    dom: (u) => <><Velo /><Titular u={u} a={0.1} t="¿NERVIOSO?" tam={200} y={1050} /></>,
  },
  no: {
    fondo: '#0076b6',
    a3d: (u) => (<><Cam p={[0, 0, 6.4]} m={[0, 0.02, 0]} /><Luces b="#bfe4ff" /><group rotation={[0, 0, 0]}><Casco eq="DET" s={1.0} /><group position={[0, mix(1.6, 0, gs(u, 0.1, 0.35, 'bounce.out')), 0]}><Lentes /></group></group></>),
    dom: () => <Abs y={215}><Rotulo t="NO." tam={260} /></Abs>,
  },
  bueno: {
    fondo: 'linear-gradient(180deg, #0a5a8c, #04263c)',
    a3d: (u, _d, t) => { const k = gs(u, 0.25, 0.5, 'power2.in'); return (<><Cam p={[0, 0, 6.4]} m={[0, 0.02, 0]} /><Luces b="#bfe4ff" /><group rotation={[0.1 * k, 0.05 * Math.sin(t * 30) * k, 0]}><Casco eq="DET" s={1.0} /></group><group position={[0, -2.6 * k, 0.6 * k]} rotation={[k, 0, 0.7 * k]}><Lentes /></group>{[0, 1, 2].map((i) => { const q = (t * 0.8 + i * 0.33) % 1; return <mesh key={i} position={[(i - 1) * 0.75 + (i === 1 ? 0.35 : 0), 1.0 - q * 1.7, 1.15]} scale={[0.07, 0.11, 0.07]}><sphereGeometry args={[1, 16, 12]} /><meshPhysicalMaterial color="#8fdcff" roughness={0.1} transparent opacity={0.85} /></mesh>; })}</>); },
    dom: (_u, _d, t) => t > w('m3', 'sí') - 0.05 ? <Abs y={215}><Pop u={t - w('m3', 'sí') + 0.05} desde={1.6}><Rotulo t="SÍ." tam={260} color={AMARILLO} /></Pop></Abs> : null,
  },
  muchisimo: {
    fondo: F.rojo, detras: (u) => <Rayos g={u * 60} op={0.16} />,
    a3d: (_u, _d, t) => (<><Cam p={[0.05 * Math.sin(t * 61), 0.05 * Math.sin(t * 53), 7]} giro={0.03 * Math.sin(t * 47)} /><Luces b="#ff8a94" /><Casco eq="DET" p={[0.07 * Math.sin(t * 71), 0.06 * Math.sin(t * 83), 0]} rot={[0.1, 0.15 * Math.sin(t * 37), 0.08 * Math.sin(t * 59)]} s={0.95} /></>),
    dom: (u, d, t) => <><Ecg u={u} d={d} y={1010} c="#fff" loco={1.5} /><Abs y={205}><Rotulo t="MUCHÍSIMO" tam={220} color={AMARILLO} esc={1 + 0.03 * Math.sin(t * 40)} /></Abs></>,
  },
  confio: {
    fondo: 'radial-gradient(circle at 50% 42%, #cfeaff 0%, #1f9be8 14%, #06395c 42%, #010a12 100%)', detras: (_u, _d, t) => <Focos t={t} c="#bfe4ff" op={0.35} />,
    a3d: (u, d, t) => (<><Cam p={[0, 0.1, mix(9.4, 8.2, u / d)]} m={[0, 0, 0]} /><Luces a="#7fb8e0" b="#8fd8ff" i={0.75} /><Humo t={t} n={18} colores={['#bfe4ff', '#1f9be8']} op={0.4} radio={2.3} y={-2} />{([[0, 0.1, 1.2, 0.8], [-1.15, 0, 0, 0.72], [1.15, 0, 0, 0.72], [-0.6, 0.55, -1.8, 0.7], [0.6, 0.55, -1.8, 0.7]] as const).map(([x, y, z, s], i) => <Casco key={i} eq="DET" p={[x, y + 0.05 * Math.abs(Math.sin(t * 5 + i * 1.3)), z + u * 0.35]} rot={[0.12, -x * 0.25, 0]} s={s} ojos="#8fe0ff" ojosI={1.7} />)}</>),
    dom: (u) => <Titular u={u} a={0.15} t="MIS MUCHACHOS" tam={160} y={215} />,
  },
  domingo: {
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0.3, -0.3], z: [8.4, 7.7], dy: 0.25, giro: 0.02 * tiembla(u, 0, 0.7, 46)})}<Foto n="duelo" t={t} amp={0.85} viento={0.8} contraste={1.15} sat={1.2} /><Vaho t={t} p={HOCICO.duelo} dir={[0, 0.16]} op={0.4} /><Motas t={t} n={90} c={['#5cc0ff', '#ff8a3a', '#fff']} sube={0.4} /></>,
    dom: (u, _d, t) => <><Haz t={t} op={0.2} /><Velo op={0.85} /><Titular u={u} t="LIONS VS. BEARS" tam={170} y={205} /><Abs y={1090} style={{flexDirection: 'column', gap: 16}}><Pop u={u} a={0.35}><Etiqueta t="DOMINGO 3 ENE · 2:25 PM" tam={78} /></Pop><Pop u={u} a={0.5}><Etiqueta t="HORA DE SONORA · SOLDIER FIELD" tam={50} fondo="#fff" /></Pop></Abs></>,
  },
  /* ═══ 8. DOMINGO POR LA NOCHE ═══ */
  pDEN: previa('campo', 'DEN', 'NE', 'DOM 3 ENE', '6:20 PM', {arriba: true, baja: 'DRAKE MAYE (QB)'}),
  afco: {
    fondo: F.naranja, detras: (_u, _d, t) => <Focos t={t} c="#ffb27a" op={0.25} />,
    dom: (u) => <Posiciones u={u} t="AFC OESTE" f={[{e: 'DEN', on: true, tag: 'YA EN PLAYOFFS, QUIERE EL TÍTULO', c: AMARILLO}, {e: 'KC', tag: 'A UN JUEGO', c: '#ff9aa4'}, {e: 'LV', apaga: true}, {e: 'LAC', apaga: true}]} />,
  },
  marca34: {
    fondo: 'linear-gradient(180deg, #0a2a5a, #03122a)', detras: (_u, _d, t) => <Focos t={t} c="#ff8a94" op={0.25} />,
    a3d: (u, d, t) => (<><Cam p={[mix(0.6, -0.6, u / d), 0.2, 8.6]} /><Luces b="#ff8a9a" i={0.9} /><Casco eq="NE" p={[0, 0.55, 0]} rot={[0.4 + 0.06 * Math.sin(t * 2), 0.3 * Math.sin(t * 1.5), 0.1]} s={1.05} /></>),
    dom: (u) => <><Titular u={u} t="SE BUSCA DIGNIDAD" tam={132} y={215} /><Abs y={1030}><Pop u={u} a={0.35} desde={1.8}><Etiqueta t="VISTA POR ÚLTIMA VEZ: SEMANA 15" tam={62} /></Pop></Abs></>,
  },
  bolsa: {
    fondo: 'linear-gradient(180deg, #0a2a5a, #03122a)', detras: (_u, _d, t) => <Focos t={t} c="#bcd3ff" op={0.3} />,
    a3d: (u, _d, t) => { const q = w('n3', 'vergüenza') - ini.bolsa - 0.25, k = gs(u, q, 0.35, 'bounce.out'); return (<><Cam p={[mix(-0.8, 0.5, gs(u, 0, 3)), 0.2, 8]} /><Luces b="#8fb8ff" /><Casco eq="NE" p={[0, -0.1, 0]} rot={[0.3, 0.25 * Math.sin(t * 1.4), 0]} s={0.95} /><group position={[0, mix(5, 0.05, k), 0]} rotation={[0.05, 0.25 * Math.sin(t * 1.4), 0.03]}><mesh><boxGeometry args={[2.3, 2.6, 2.7]} /><meshStandardMaterial color="#b98a55" roughness={1} /></mesh>{[-1, 1].map((s) => <group key={s}><mesh position={[s * 0.45, 0.15, 1.36]}><circleGeometry args={[0.27, 32]} /><meshBasicMaterial color="#0a0704" /></mesh><mesh position={[s * 0.45 + 0.07 * Math.sin(t * 2.5), 0.15, 1.37]}><circleGeometry args={[0.1, 24]} /><meshBasicMaterial color="#fff" /></mesh></group>)}<mesh position={[0, -0.6, 1.36]} rotation={[0, 0, Math.PI * 0.0]}><torusGeometry args={[0.35, 0.05, 8, 30, Math.PI]} /><meshBasicMaterial color="#0a0704" /></mesh></group></>); },
    dom: (_u, _d, t) => t > w('n3', 'jets') - 0.2 ? <Abs y={205}><Pop u={t - w('n3', 'jets') + 0.2} desde={1.7}><Rotulo t="NO SOY YO" tam={200} color={AMARILLO} giro={-3} /></Pop></Abs> : null,
  },
  lista: {
    fondo: 'linear-gradient(180deg, #4a3522, #1c130b)',
    dom: (u, _d, t) => { const q = w('n4', 'mínimo') - 0.75; return <Abs y={225}><Papel w={860} style={{height: 940, transform: `rotate(${mix(6, -2, gs(u, 0, 0.4))}deg)`}}><div style={{fontFamily: ANTON, fontSize: 104, lineHeight: 1.2}}>PASE DE LISTA</div><div style={{fontSize: 48, color: '#7a6f58'}}>Patriots · Semana 16</div>{[['Ofensiva', 'FALTA'], ['Defensiva', 'FALTA'], ['Puntos', '0'], ['Vergüenza', 'PRESENTE'], ['Semana 17', '¿VIENEN?']].map(([a, b], i) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', fontSize: 74, fontWeight: 800, borderBottom: '4px solid #cfc6b0', padding: '12px 0', opacity: gs(u, 0.3 + i * 0.42, 0.2)}}><span>{a}</span><span style={{color: b === 'PRESENTE' ? '#1d8a45' : i === 4 ? '#1d47c0' : '#d0162a'}}>{b}</span></div>)}</Papel>{t > q ? <div style={{position: 'absolute', top: 700}}><Sello t="CON QUE LLEGUEN" u={t - q} tam={96} /></div> : null}</Abs>; },
  },
  vestidor: {
    env: 0.7,
    a3d: (u, d, t) => (<><Cam p={[mix(5, -3, gs(u, 0, d + 0.6, 'none')), 7, 34]} m={[0, 4.5, 0]} fov={44} /><Luces /><Estadio zona="PATRIOTS" color="#0a2a5a" /><Casco eq="NE" p={[mix(-9, 0, gs(u, 0.25, 0.8, 'back.out(1.3)')), 5 + 0.3 * Math.sin(t * 5), 10]} rot={[0.1, 0.25 * Math.sin(t * 2), 0]} s={4.6} /></>),
    dom: (u, _d, t) => { const q = w('n4', 'jugar') - 0.05; return <><Titular u={u} t="¿YA EMPEZÓ?" tam={170} y={215} />{t > q ? <Abs y={470}><Sello t="AL MENOS LLEGÓ" u={t - q} tam={104} color="#ffd60a" giro={-4} /></Abs> : null}</>; },
  },
  /* ═══ 9. LUNES ═══ */
  pHOU: previa('choque', 'HOU', 'GB', 'LUN 4 ENE', '6:15 PM', {ang: 200}),
  bateria: {
    fondo: 'linear-gradient(180deg, #203731, #0a1411)',
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} /><Luces b="#ffe08a" i={0.85} /><Casco eq="GB" p={[0, 1.35, 0]} rot={[0.35 + 0.05 * Math.sin(t * 3), 0.25 * Math.sin(t * 1.2), 0.08]} s={0.85 * gs(u, 0, 0.35, 'back.out(1.7)')} /></>),
    dom: (u, _d, t) => <Abs y={800} style={{flexDirection: 'column', gap: 34}}><div style={{display: 'flex', alignItems: 'center'}}><div style={{width: 700, height: 280, border: '18px solid #fff', borderRadius: 50, padding: 18}}><div style={{width: `${mix(100, 9, gs(u, 0.2, 1.2))}%`, height: '100%', borderRadius: 22, background: u > 1 ? '#ff2338' : '#ffc132', opacity: u > 1.2 && Math.sin(t * 9) < -0.2 ? 0.25 : 1}} /></div><div style={{width: 32, height: 120, background: '#fff', borderRadius: '0 18px 18px 0'}} /></div>{u > 1.1 ? <Pop u={u - 1.1}><Etiqueta t="CON VIDA, PERO CONÉCTENLOS" tam={62} /></Pop> : null}</Abs>,
  },
  pelea: {
    fondo: 'radial-gradient(circle at 50% 40%, #1f4a3a 0%, #0c1f18 50%, #040806 100%)',
    dom: (u) => <Posiciones u={u} t="COMODINES NFC" n0={6} corte={2} h={165} f={[{e: 'MIN', tag: 'ADENTRO POR AHORA', c: '#7dff9a'}, {e: 'SEA', tag: 'ADENTRO POR AHORA', c: '#7dff9a'}, {e: 'LAR', tag: 'POR AHORA, FUERA', c: '#ff9aa4'}, {e: 'GB', on: true, tag: 'NECESITA AYUDA', c: AMARILLO}]} />,
  },
  chat: {
    fondo: F.noche,
    dom: (u, d, t) => <Abs y={215}><Celular fondo="#fff" style={{transform: `translateY(${mix(600, 0, gs(u, 0, 0.35))}px) rotate(${mix(5, -1.5, gs(u, 0, 0.6))}deg)`}}><CabChat e="GB" n="Green Bay" s="en línea" /><div style={{display: 'flex', flexDirection: 'column', gap: 24, padding: '34px 28px'}}><Burbuja u={u} a={0.25} yo>Los apoyé un partido</Burbuja><Burbuja u={u} a={d * 0.32} yo>UNO.</Burbuja><Burbuja u={t} a={w('o3', 'perdieran') - 0.05}>Perdimos 21-19 jeje</Burbuja><Burbuja u={u} a={d * 0.86} yo>🙂</Burbuja></div></Celular></Abs>,
  },
  favor: {
    fondo: F.queso, detras: (u) => <Rayos g={u * 20} c="#ffb612" op={0.16} />,
    a3d: (u, _d, t) => { const f = rebote(u, {x: -0.5, y: 3.4, vx: 0.5, piso: -0.9, sem: 4}); return (<><Cam p={[0, 0.2, 9]} /><Luces b="#ffe08a" /><Piso y={-0.95} color="#ffb612" op={0.35} /><Casco eq="GB" p={[0.35, 0, -0.4]} rot={[0.3, 0.5 * Math.sin(t * 1.6), mix(0, -0.35, gs(u, 0.2, 0.5))]} s={0.95} /><Balon p={[f.x - 0.6, f.y, 1.4]} rot={[0.2, 0.4, f.a]} s={0.42} /></>); },
    dom: (u) => <><Titular u={u} t="FAVOR CUMPLIDO" tam={150} y={215} color={AMARILLO} />{u > 0.55 ? <Abs y={1040}><Sello t="GB 19 – 21 CHI" u={u - 0.55} tam={104} color="#7dff9a" giro={-4} /></Abs> : null}</>,
  },
  amistad: {
    fondo: F.noche,
    dom: (u, _d, t) => { const q = w('o4', 'terminó'); return <Abs y={215}><Celular fondo="#fff" style={{transform: 'rotate(-1.5deg)'}}><CabChat e="GB" n="Green Bay" s={t > q ? 'bloqueado' : 'escribiendo…'} /><div style={{display: 'flex', flexDirection: 'column', gap: 24, padding: '34px 28px'}}><Burbuja u={9} a={0}>Perdimos 21-19 jeje</Burbuja><Burbuja u={u} a={0.3} yo>COMUNICADO OFICIAL</Burbuja>{t > q ? <div style={{textAlign: 'center', fontWeight: 700, fontSize: 40, color: '#69707a', padding: 14}}>Bloqueaste a este contacto</div> : null}</div>{t > q ? <div style={{position: 'absolute', left: 0, right: 0, top: 620, display: 'flex', justifyContent: 'center'}}><Sello t="AMISTAD TERMINADA" u={t - q} tam={66} /></div> : null}</Celular><Mano x={mix(980, 700, gs(t, q - 0.5, 0.4))} y={mix(1000, 720, gs(t, q - 0.5, 0.4))} e={t > q - 0.05 && t < q + 0.08 ? 0.8 : 1} /></Abs>; },
  },
  vamos: {
    fondo: rad('#8a1428', '#03202f'), detras: (u) => <Rayos g={u * 30} op={0.2} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.1, 7.8]} giro={0.03 * tiembla(u, 0, 0.6)} /><Luces b="#ff8a9a" i={1.1} /><Casco eq="HOU" p={[0, 0.18 * Math.abs(Math.sin(t * 6)), 0]} rot={[0.05, 0.3 * Math.sin(t * 3), 0]} s={1.05 * gs(u, 0, 0.3, 'back.out(2)')} ojos="#ffd98a" /><Confeti q={u} c={['#a71930', '#fff', '#1f9be8']} n={90} /></>),
    dom: (u) => <><Titular u={u} t="¡VAMOS, HOUSTON!" tam={146} y={215} color={AMARILLO} /><Abs y={1165}><Pop u={u} a={0.35}><Etiqueta t="AFICIONADO DESDE HACE 3 SEGUNDOS" tam={52} fondo="#fff" /></Pop></Abs></>,
  },
  /* ═══ 10. DESPEDIDA ═══ */
  dos: {
    fondo: F.azul, detras: (_u, _d, t) => <Focos t={t} op={0.25} />,
    dom: (u) => { const q = gs(u, 0.5, 0.7, 'power1.inOut'); return <Abs y={250}><Calendario arriba="SEMANA" grande={q >= 0.5 ? '18' : '17'} hoja={q > 0 && q < 1 ? q : 0} w={760} tam={480} circulo={gs(u, 1.3, 0.4)} /></Abs>; },
  },
  cuadro: {
    fondo: F.noche,
    dom: (u) => <><Titular u={u} t="SI ACABARA HOY" tam={150} y={210} color={AMARILLO} /><Abs y={395} style={{gap: 26, alignItems: 'flex-start'}}>{([['AFC', ['BUF', 'DEN', 'JAX', 'CIN', 'KC', 'PIT', 'NE'], 'CLE'], ['NFC', ['SF', 'CHI', 'CAR', 'NYG', 'DET', 'MIN', 'SEA'], 'LAR · GB · WSH']] as [string, Eq[], string][]).map(([c, e, f], k) => <Tablero key={c} w={470}><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t={c} tam={76} paso={5} color="#ffd60a" /></div>{e.map((q, i) => <div key={q} style={{display: 'flex', alignItems: 'center', gap: 14, height: 80, borderTop: '2px solid rgba(255,255,255,.12)', opacity: gs(u, 0.1 + i * 0.08 + k * 0.05, 0.2), transform: `translateX(${mix(k ? 90 : -90, 0, gs(u, 0.1 + i * 0.08 + k * 0.05, 0.25))}px)`}}><div style={{fontFamily: ANTON, fontSize: 40, width: 30, color: '#7f90a3'}}>{i + 1}</div><div style={{width: 10, height: 52, background: EQ[q].panel}} /><div style={{fontFamily: BC, fontWeight: 800, fontSize: 50, color: '#fff', letterSpacing: 1}}>{EQ[q].n}</div></div>)}<div style={{borderTop: '5px dashed #ff3a4a', textAlign: 'center', fontFamily: BC, fontWeight: 800, fontSize: 40, color: '#ff9aa4', paddingTop: 10, opacity: gs(u, 1, 0.2)}}>FUERA: {f}</div></Tablero>)}</Abs></>,
  },
  tres: {
    fondo: F.oro, detras: (u) => <Rayos g={u * 22} c="#ffe07a" op={0.2} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.3, 8.8]} /><Luces b="#ffc978" /><Piso y={-1.1} color="#ffb84d" op={0.5} /><Texto3D s="3" e={1.6} p={[0, 0.55, mix(7, -0.3, gs(u, 0, 0.25, 'power3.in'))]} rot={[0, 0.25 * Math.sin(t * 1.5), 0]} metal={0.75} brillo={0.2} />{[0, 1, 2].map((i) => { const f = rebote(u - 0.15 * i, {x: (i - 1) * 1.2, y: 3.6, vx: (1 - i) * 0.35, piso: -1.1, sem: i * 7 + 3}); return <Balon key={i} p={[f.x, f.y, 1.1]} rot={[0.2, 0.4, f.a]} s={0.34} />; })}</>),
    dom: (u) => <Titular u={u} t="TRES PREGUNTAS" tam={150} y={215} />,
  },
  sorpresa: {
    fondo: rad('#7a2fb0', '#2a0f45'), detras: (u) => <Rayos g={u * 22} op={0.16} />,
    a3d: (u, _d, t) => { const q = w('p3', 'sorpresa') - ini.sorpresa - 0.1, k = gs(u, q, 0.45, 'back.out(2)'), e = (['CAR', 'NYJ', 'CLE'] as Eq[])[Math.floor(u * 9) % 3]; return (<><Cam p={[0, 1.2, 8.8]} m={[0, 0.2, 0]} /><Luces b="#d9a0ff" /><Sombra p={[0, -1.35, 0]} s={4} />{k > 0 ? <Casco eq={u > q + 0.7 ? 'CLE' : e} p={[0, mix(-0.7, 1.55, k) + 0.08 * Math.sin(t * 8), 0]} rot={[0, u * 2, 0]} s={0.72 * k} /> : null}<Caja p={[0.03 * Math.sin(t * 40) * (k > 0 ? 0 : 1), -0.6, 0]} rot={[0, -0.2, 0]} s={0.85} abre={k} txt={['SEMANA 17', 'CONTIENE', 'SORPRESA']} /></>); },
    dom: (u) => <><Abs y={215}><Pop u={u}><Rotulo t="1. ¿SORPRESA?" tam={170} color={AMARILLO} /></Pop></Abs></>,
  },
  fuera: {
    fondo: F.rojo,
    a3d: (u, _d, t) => { const e: Eq[] = ['NE', 'PIT', 'CLE', 'LAR', 'GB']; return (<><Cam p={[0, 0.2, 9]} /><Luces b="#ff8a94" /><mesh position={[0, -0.5, 0]} rotation={[0, 0, 0.05 * Math.sin(t * 3)]}><boxGeometry args={[3.5, 0.09, 0.5]} /><meshStandardMaterial color="#ffd60a" metalness={0.8} roughness={0.3} /></mesh>{e.map((q, i) => { const c = 0.8 + ((i * 3) % 5) * 0.42, f = Math.max(0, u - c), v = i % 2 ? 1 : -1; return <Casco key={q} eq={q} p={[(i - 2) * 0.68 + v * f * 0.6, -0.08 + 0.05 * Math.sin(t * 7 + i) + (i === 1 ? 0 : f * 1.6 - 6 * f * f), 0.1]} rot={[0.1, 0.3 * Math.sin(t * 3 + i), 0.12 * Math.sin(t * 8 + i) + (i === 1 ? 0 : v * f * 5)]} s={0.4} />; })}</>); },
    dom: (u) => <Abs y={215}><Pop u={u}><Rotulo t="2. ¿QUIÉN SE CAE?" tam={148} color={AMARILLO} /></Pop></Abs>,
  },
  importante: {
    fondo: '#000',
    a3d: (u, d, t) => <>{camFoto(u, d, {x: [0, 0], z: [8.4, 7.7], dy: 0.25})}<Foto n="duelo" t={t} amp={0.85} luz={0.3 + 0.25 * gs(u, 0, d)} sat={0.4} viento={0.6} /><Motas t={t} n={40} /></>,
    dom: (u) => <><Velo op={0.85} /><Abs y={215}><Pop u={u}><Rotulo t="3. LA BUENA…" tam={176} color={AMARILLO} /></Pop></Abs></>,
  },
  voto: {
    fondo: '#05070b',
    a3d: (u, _d, t) => { const a = gs(u, 0, 0.3), b = gs(t, w('p6', 'chicago') - 0.1, 0.3); return (<><Cam p={[0, 0, 8.6]} /><group position={[0, 0, 0]}><Foto n="duelo" t={t} amp={0.85} viento={0.8} sat={1.15} s={1 + 0.02 * Math.sin(t * 6)} /></group><Motas t={t} n={80} c={['#5cc0ff', '#ff8a3a']} sube={0.5} /><Destello p={[-1.4, 0.6, 1.5]} s={5} color="#1f9be8" op={0.35 * a} /><Destello p={[1.4, 0.6, 1.5]} s={5} color="#ff6a1f" op={0.35 * b} /></>); },
    dom: (u, _d, t) => <><Velo op={0.75} /><Abs y={205} style={{justifyContent: 'space-between', padding: '0 50px', boxSizing: 'border-box'}}><Pop u={u} desde={2}><Rotulo t="DETROIT" tam={150} color="#6ac8ff" /></Pop>{t > w('p6', 'chicago') - 0.1 ? <Pop u={t - w('p6', 'chicago') + 0.1} desde={2}><Rotulo t="CHICAGO" tam={150} color="#ff8a4a" /></Pop> : null}</Abs><Abs y={1130} style={{justifyContent: 'space-around'}}><Pop u={u} a={0.15}><Etiqueta t="🦁 LIONS" tam={84} fondo="#0076b6" color="#fff" /></Pop>{t > w('p6', 'chicago') ? <Pop u={t - w('p6', 'chicago')}><Etiqueta t="BEARS 🐻" tam={84} fondo="#c83803" color="#fff" /></Pop> : null}</Abs></>,
  },
  fin: {
    fondo: F.azul, detras: (u, _d, t) => <><Rayos g={u * 18} c="#bfe4ff" op={0.16} /><Focos t={t} op={0.3} /></>,
    a3d: (u, _d, t) => { const f = rebote(u, {x: -1.6, y: 3.6, vx: 0.8, piso: -0.4, sem: 5}); return (<><Cam p={[0, 0.2, 9]} /><Luces b="#8fd0ff" /><Casco eq="DET" p={[0, 1.3 + 0.05 * Math.sin(t * 2), 0]} rot={[0.05, 0.5 * Math.sin(t * 1.2), 0]} s={0.95 * gs(u, 0, 0.35, 'back.out(1.7)')} /><Balon p={[f.x, f.y, 1.3]} rot={[0.2, 0.4, f.a]} s={0.32} /></>); },
    dom: (u, _d, t) => <><Abs y={215}><Rotulo t="VOTA EN COMENTARIOS" tam={108} color={AMARILLO} esc={1 + 0.025 * Math.sin(t * 8)} /></Abs><Abs y={960} style={{flexDirection: 'column', gap: 18}}><Pop u={u} a={0.25} desde={1.5}><Rotulo t="CURIOSIDADES NFL" tam={128} /></Pop><Pop u={u} a={0.6}><Etiqueta t="SÍGUEME PARA LA SEMANA 18" tam={66} /></Pop></Abs></>,
  },
};
