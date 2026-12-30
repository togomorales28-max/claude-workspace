import type {ReactNode} from 'react';
import * as THREE from 'three';
import {F, ORO, ROJO, azar, cl, di, gs, inicio, lineaGsap, mano, mix, r, sua} from './lib';
import {pantalla} from './pantalla';
import {Cam, Destello, Entorno, Pano, Particulas, type Optica, type V} from './three/cine';
import {Casco} from './three/Casco';
import {Balon, Cuarto, Jugador, Losa, Mapa, Placa, Postes, PT, Sombra, Trazo, TrofeoMVP, TrofeoPlata, pt} from './three/objetos';
import {Cifra, Lugar, M, Recreacion, Sube, Tx} from './ui';

type Trans = 'foco' | 'negro' | 'luz';
type Plano = {tex?: string[]; o?: (u: number, d: number, t: number) => Optica; a3d: (u: number, d: number, t: number) => ReactNode; dom?: (u: number, d: number, t: number) => ReactNode; entra?: Trans; sale?: Trans; dIn?: number; dOut?: number; sinSub?: boolean; sinMarca?: boolean; velo?: number | ((u: number) => number); subY?: number};
const MESA = ['hardwood2_diffuse', 'hardwood2_bump', 'hardwood2_roughness'];
const v3 = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const lejos = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const titular = {fontFamily: F, fontWeight: 800, fontStretch: '70%', lineHeight: 0.94, color: '#fff', textShadow: '0 4px 40px rgba(2,5,14,.55)'} as const;

/* ── tecleo: pulsaciones deterministas (la mezcla de sonido usa la misma lista) ── */
const SEC = 'JOSH ALLEN QB REEDLEY COLLEGE'.split('');
export const PULSOS = SEC.map((c, i) => ({c, t: 0.42 + i * 0.128 + 0.05 * azar(i + 2)}));
const teclas = (u: number) => Object.fromEntries(PULSOS.filter((p) => u > p.t - 0.05 && u < p.t + 0.12).map((p) => [p.c, u < p.t ? r(u, p.t - 0.05, 0.05) : 1 - r(u, p.t, 0.12)]));

/* ── estadio de noche sobre la fotografía ── */
const FOCOS: V[] = [[-34, 22, -78], [-17, 24.5, -82], [0, 25.5, -83], [17, 24.5, -82], [34, 22, -78]];
const Estadio: React.FC<{k?: (i: number) => number; t: number; noche?: number; luz?: number; lluvia?: boolean; nieve?: boolean; c?: V}> = ({k = () => 1, t, noche = 0.85, luz = 1, lluvia, nieve, c = [0, 2, 0]}) => { const m = FOCOS.reduce((s, _, i) => s + k(i), 0) / 5; return (<>
  <Pano n="orlando_stadium" grados={150} alto={1.55} noche={noche} luz={(0.5 + 5.2 * m) * luz} cielo={0.16 + 0.35 * m} sat={0.5} sol={0} niebla={0.55 * m} colorNiebla="#6f93d8" />
  {FOCOS.map((p, i) => <group key={i}><Destello p={p} s={30} color="#9fc0ff" op={0.5 * k(i)} k={1.2} />{[-3, -1, 1, 3].map((x) => <Destello key={x} p={[p[0] + x, p[1], p[2]]} s={3.4} op={k(i)} k={6} />)}</group>)}
  {lluvia ? <Particulas t={t} n={240} caja={[9, 9, 9]} c={c} vel={[0.8, -13, 0]} tam={0.012} estira={34} op={0.34} color="#cfe0ff" /> : null}{nieve ? <Particulas t={t} n={260} caja={[9, 8, 10]} c={c} vel={[0.5, -0.9, 0.3]} tam={0.042} op={0.85} /> : null}</>); };
const LuzEstadio: React.FC<{i?: number}> = ({i = 1}) => <><directionalLight position={[-6, 6, -7]} intensity={5 * i} color="#bcd2ff" /><directionalLight position={[7, 5, -6]} intensity={5 * i} color="#e8f0ff" /><directionalLight position={[2, 4, 8]} intensity={0.55 * i} color="#6f93d8" /></>;

/* ── canje del draft: una sola línea de tiempo de GSAP para las cinco losas ── */
const canje = lineaGsap({a: 0, b: 0, c: 0, x7: 0, x255: 0, giro: 0}, (tl, s) => {
  const e = di('5c', 'tres') - inicio.canje; tl.to(s, {b: 1, duration: 0.9, ease: 'power3.out'}, e - 0.55).to(s, {c: 1, duration: 0.9, ease: 'power3.out'}, e - 0.4).to(s, {a: 1, duration: 0.8, ease: 'power3.out'}, e - 0.6);
});
/* serie real de temporada regular, fuente ESPN: pases de TD, intercepciones y % de pases completos */
const TEMP = [{a: 2018, td: 10, int: 12, pc: 52.8}, {a: 2019, td: 20, int: 9, pc: 58.8}, {a: 2020, td: 37, int: 10, pc: 69.2}];

const bola = (k: number): V => [mix(-4.2, 0.1, k ** 1.1), -0.3 + Math.sin(Math.min(1, k * 0.95) * Math.PI * 0.86) * 3.6, mix(-13, -0.9, k ** 1.1)];
export const P: Record<string, Plano> = {
  /* ═══ 1 · EL CORREO ═══ */
  teclas: {
    tex: MESA, sinMarca: true, sinSub: false, entra: 'negro', dIn: 1.5,
    o: (u, d) => ({foco: mix(0.62, 0.5, sua(u / d)), ap: 3.2, expo: 1.35, bloom: 0.5}),
    a3d: (u, d, t) => { const k = sua(u / d), p: V = [mix(-0.5, 0.12, k), mix(0.42, 0.34, k), mix(1.02, 0.86, k)]; return <><Cam p={p} m={[mix(-0.22, 0.2, k), 0.07, 0.4]} fov={38} giro={-0.12} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'nuevo', n: 1, asunto: cl(u / 4), anio: '2014'})} teclas={teclas(u)} luna={0.55} /></>; },
  },
  destinatarios: {
    velo: 1, tex: MESA, o: (u) => ({foco: mix(1.62, 1.4, sua(u / 4)), ap: 0.7, expo: 1.05, bloom: 0.35}),
    a3d: (u, d, t) => { const q = gs(u, 0.15, d * 0.8, 'power2.in'); return <><Cam p={[mix(0.34, 0.12, sua(u / d)), 1.0, mix(1.32, 1.02, sua(u / d))]} m={[-0.02, 1.13, -0.35]} fov={58} giro={0.03} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'nuevo', n: Math.max(1, Math.round(1 + 1023 * q)), asunto: 1, anio: '2014'})} teclas={teclas(u % 2)} luna={0.7} /></>; },
    dom: (u, d) => { const q = gs(u, 0.15, d * 0.8, 'power2.in'), n = Math.max(1, Math.round(1 + 1023 * q)); return <><Tx y={330} tam={300} peso={800} ancho={66} esp={-6}>{n > 1000 ? '+1,000' : n}</Tx><Tx y={638} tam={46} peso={700}>{n === 1 ? 'destinatario' : 'destinatarios'}</Tx><Recreacion /></>; },
  },
  borrador: {
    tex: MESA, o: (u, d) => ({foco: mix(3.05, 2.65, sua(u / d)), ap: 0.7, expo: 1.35, bloom: 0.45}), dom: () => <Recreacion />,
    a3d: (u, d, t) => { const k = sua(u / d); return <><Cam p={[mix(1.0, 0.72, k) + mano(t, 1, 0.008), mix(1.02, 0.98, k), mix(2.75, 2.35, k)]} m={[mix(0.02, 0, k), 0.95, -0.4]} fov={50} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'nuevo', n: 1024, asunto: 1, caret: Math.floor(t * 2) % 2 === 0, anio: '2014'})} /><Particulas t={t} n={60} caja={[3, 2, 2.4]} c={[0, 1.1, 0.8]} tam={0.011} op={0.5} color="#bcd0ff" /></>; },
  },
  pista: {
    sale: 'negro', dOut: 0.45, o: (u, d) => ({foco: mix(2.1, 2.35, u / d), ap: 1.5, expo: mix(0.35, 1.25, gs(u, 0.4, 2.6, 'power2.inOut')), bloom: 0.8}),
    a3d: (u, d, t) => { const k = u / d, a = mix(-0.4, 1.1, sua(k)); return <><Cam p={[Math.sin(0.62) * 3.1, 0.28, Math.cos(0.62) * 3.1]} m={[0.12, -0.02, 0.15]} fov={38} /><Entorno tono="oro" i={0.75} /><group rotation={[0, a * 0.55, 0]}><Casco /></group><directionalLight position={[mix(-7, 6, k), 4, -4]} intensity={7} color="#ffce8a" /><Particulas t={t} n={70} caja={[5, 4, 4]} c={[0, 0, 1]} tam={0.018} op={0.5} color="#ffd9a0" /></>; },
    dom: (u) => { const q = gs(u, 0.15, 1.9, 'power3.inOut'); return <Tx y={330} tam={300} peso={800} ancho={66} esp={-6}>{Math.round(mix(2014, 2024, q))}</Tx>; },
  },
  titulo: {
    tex: ['spruit_sunrise'], entra: 'negro', dIn: 1.0, sale: 'luz', dOut: 0.5,
    o: (u, d) => ({foco: 60, ap: 0.012, expo: mix(0.55, 1.15, sua(u / d)), bloom: 0.75, tinte: '#dfe3ff', umbral: 1.1}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[mix(-0.3, 0.2, k), mix(0.1, 0.5, k), mix(0.6, -1.2, k)]} m={[mix(1.5, 4, k), 2.4, -30]} fov={50} /><Pano n="spruit_sunrise" grados={150} alto={1.5} luz={0.3} cielo={0.4} niebla={0.25} colorNiebla="#e8b98c" sat={0.85} sol={0.25} /></>; },
    dom: (u) => <div style={{position: 'absolute', left: M, top: 400, width: 940}}>{['El correo', 'de un futuro', 'MVP'].map((s, i) => <Sube key={s} u={u} a={0.25 + i * 0.2} d={1.2}><div style={{...titular, fontSize: i === 2 ? 330 : 158, lineHeight: i === 2 ? 0.86 : 1.0, letterSpacing: i === 2 ? -4 : -1}}>{s}</div></Sube>)}</div>,
  },
  /* ═══ 2 · FIREBAUGH ═══ */
  maizal: {
    tex: ['mealie_road'], entra: 'luz', dIn: 0.7, o: (u, d) => ({foco: 40, ap: 0.012, expo: 1.05, bloom: 0.7, umbral: 1.2, tinte: '#fff0dd'}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[-0.3, mix(-0.5, 0.35, sua(k)), mix(3.0, -5.5, k)]} m={[mix(4, 1.5, k), 2.2, -60]} fov={52} /><Pano n="mealie_road" grados={150} alto={1.6} luz={0.5} cielo={0.5} niebla={0.22} colorNiebla="#f0bd84" /><Particulas t={t} n={50} caja={[7, 4, 8]} c={[0, 1, mix(3, -5.5, k) - 5]} tam={0.03} op={0.5} color="#ffe2b0" /></>; },
    dom: (u, d) => <Lugar u={u} a={0.7} uno="Firebaugh" dos="California" y={330} tam={150} />,
  },
  surcos: {
    tex: ['farm_field'], o: () => ({foco: 7, ap: 0.35, expo: 1.75, bloom: 0.55, tinte: '#ffe6cc', umbral: 1.2, contraste: 0.45}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[mix(0.5, -0.4, k), -0.95 + 0.25 * k, mix(1, -1.6, k)]} m={[0, -0.2, -30]} fov={56} /><Pano n="farm_field" grados={120} alto={1.55} luz={0.5} cielo={0.42} niebla={0.25} colorNiebla="#e2ab7c" /><Destello p={[-7, 5, -60]} s={60} color="#ffb870" op={0.45} /></>; },
  },
  balon: {
    tex: ['spruit_sunrise'], o: (u, d) => ({foco: mix(9, 1.42, gs(u, 0.1, 1.7, 'power2.inOut')), ap: 1.9, expo: 1.05, bloom: 0.75, umbral: 1.1, tinte: '#fff2e2'}),
    a3d: (u, d, t) => { const k = u / d, c: V = [mix(0.62, 0.3, k), -1.18, mix(-0.6, -0.85, k)]; return <><Cam p={c} m={[0.22, -1.2, -2.2]} fov={44} /><Pano n="spruit_sunrise" grados={150} alto={1.5} luz={0.5} cielo={0.5} niebla={0.2} colorNiebla="#f2c48f" /><Entorno tono="alba" i={0.8} /><Sombra p={[0.12, -1.485, -2.05]} s={[1.0, 0.62]} op={0.85} rot={0.3} /><Balon p={[0.12, -1.36, -2.15]} rot={[0.35, 0.35, 1.25]} s={0.19} /><Hierba /><directionalLight position={[3, 2.2, -7]} intensity={5} color="#ffc483" /><directionalLight position={[-3, 3, 4]} intensity={0.7} color="#9fb8f0" /><Particulas t={t} n={60} caja={[2.4, 1.4, 2.4]} c={[0.2, -1, -2]} tam={0.012} op={0.7} color="#ffe6bd" /></>; },
  },
  vacio: {
    tex: ['suburban_football_field'], sale: 'foco', o: (u, d) => ({foco: 30, ap: 0.012, expo: 0.95, bloom: 0.5, tinte: '#e6ecff', umbral: 1.1, sat: 0.8, contraste: 0.4}),
    a3d: (u, d, t) => { const k = sua(u / d); return <><Cam p={[mix(-1.4, -0.4, k), mix(-1.0, 0.4, k), mix(0.5, -2.5, k)]} m={[0, 3.4, -26]} fov={50} /><Pano n="suburban_football_field" grados={140} alto={1.6} luz={0.5} cielo={0.45} niebla={1.5} colorNiebla="#a9b8d6" /><Postes p={[1.9, -1.6, -24]} color="#cdb46a" /><directionalLight position={[4, 5, 3]} intensity={1.6} /><ambientLight intensity={0.6} /></>; },
    dom: (u) => { const a = di('2c', 'sin') - inicio.vacio; return <><Cifra u={u} a={a} y={300} hasta={0} rot="ofertas de beca de primera división" tam={420} /></>; },
  },
  reedley: {
    tex: ['rural_evening_road'], entra: 'foco', sale: 'negro', dOut: 0.4, o: () => ({foco: 40, ap: 0.012, expo: 1.35, bloom: 0.6, umbral: 0.9}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[0, mix(0.1, -0.3, k), mix(2.5, -5.5, k)]} m={[0, 1.6, -60]} fov={52} /><Pano n="rural_evening_road" grados={120} alto={1.6} luz={1.05} cielo={1.05} niebla={0.3} colorNiebla="#37508c" /></>; },
    dom: (u, d) => <Lugar u={u} a={0.35} uno="Reedley College" dos="Reedley, California" y={330} tam={118} />,
  },
  /* ═══ 3 · LA DECISIÓN ═══ */
  cuarto: {
    tex: MESA, entra: 'negro', dIn: 0.5, o: (u, d) => ({foco: mix(3.6, 3.0, u / d), ap: 0.8, expo: 1.45, bloom: 0.55}),
    a3d: (u, d, t) => { const k = sua(u / d), e = gs(u, 0.55, 0.9, 'power2.out'); return <><Cam p={[mix(-1.5, -0.95, k), mix(1.75, 1.35, k), mix(3.3, 2.75, k)]} m={[0.02, 0.82, -0.3]} fov={48} /><Entorno i={0.25} /><Cuarto t={t} e={e} img={pantalla({modo: 'nuevo', n: 1, asunto: 0, caret: Math.floor(t * 2) % 2 === 0, anio: '2014'})} /><Particulas t={t} n={70} caja={[4, 2.4, 3]} c={[-0.4, 1.3, 1]} tam={0.012} op={0.55} color="#a9c2ff" /></>; },
  },
  tarjetas: {
    o: (u, d) => { const k = gs(u, d * 0.42, 1.2, 'power2.inOut'); return {foco: mix(5.9, 3.65, k), ap: 1.5, expo: 1.15, bloom: 0.5}; },
    a3d: (u, d, t) => { const k = gs(u, d * 0.42, 1.2, 'power2.inOut'); return <><Cam p={[mix(0.5, -0.1, sua(u / d)), 0.35, mix(4.3, 3.7, sua(u / d))]} m={[0, 0.12, 0]} fov={46} /><Entorno i={0.7} />
      {[-2.1, -0.7, 0.75, 2.2].map((x, i) => <Losa key={i} n="?" color="#1a2233" sub="RECLUTA" pie="BECA OFRECIDA" p={[x + 0.2 * (azar(i) - 0.5), 1.0 * (i % 2 ? 1 : -0.35) + 0.25, -1.9 - 0.5 * azar(i + 4)]} rot={[0.02, 0.28 - i * 0.18 + mano(t, i, 0.03), 0.04 * (azar(i + 1) - 0.5)]} s={0.95} luz={0.55 * (1 - 0.6 * k)} />)}
      <Losa n="QB" color="#0a2f86" sub="JOSH ALLEN" pie="SIN OFERTAS" p={[mix(2.6, 0, gs(u, d * 0.34, 1.5, 'power3.out')), 0.26, 0.1]} rot={[0, mix(-1.2, -0.13, gs(u, d * 0.34, 1.8, 'power3.out')) + mano(t, 2, 0.03), 0]} s={0.74} luz={1.0} /><Particulas t={t} n={70} caja={[6, 4, 4]} c={[0, 0, 1]} tam={0.016} op={0.4} color="#a9c2ff" /></>; },
  },
  mapa: {
    entra: 'foco', o: (u, d) => ({foco: mix(6, 9, sua(u / d)), ap: 1.3, expo: 1.3, bloom: 0.85, umbral: 0.7}),
    a3d: (u, d, t) => { const k = sua(u / d), R = pt(PT.Reedley), c = v3([R[0] - 0.6, 2.4, R[2] + 5], [-3.2, 9.5, 10.5], k); return <><Cam p={c} m={v3([R[0] + 0.5, 0.2, R[2] - 0.4], [0.2, 0, -0.2], k)} fov={46} /><Entorno i={0.6} /><directionalLight position={[-4, 8, -6]} intensity={2.4} color="#8fb0ff" /><Mapa t={t} envio={0.02 + 0.55 * gs(u, 0.5, d, 'power1.inOut')} /></>; },
    dom: (u) => <><Tx y={330} x={M} tam={84} peso={800} ancho={78} op={sua(r(u, 0.4, 0.5))}>Reedley, California</Tx><Tx y={430} x={M} tam={42} peso={500} op={0.84 * sua(r(u, 0.6, 0.5))}>2014 · mapa ilustrativo de los envíos</Tx></>,
  },
  envio: {
    o: (u, d) => ({foco: 7.5, ap: 1.5, expo: 1.3, bloom: 0.9, umbral: 0.7}),
    a3d: (u, d, t) => { const k = sua(u / d), p: V = v3([7.8, 1.6, 6.2], [5.6, 2.5, 7.4], k); return <><Cam p={p} m={v3([-0.5, 0.5, -0.6], [-1.4, 0.3, -0.4], k)} fov={44} giro={0.04} /><Entorno i={0.6} /><directionalLight position={[-4, 8, -6]} intensity={2.4} color="#8fb0ff" /><Mapa t={t} envio={mix(0.57, 1, gs(u, 0, d * 0.75, 'power1.out'))} apaga={0.75 * gs(u, d - 0.9, 0.9, 'power2.inOut')} /></>; },
  },
  /* ═══ 4 · WYOMING ═══ */
  wyoming: {
    sale: 'luz', dOut: 0.45, o: (u, d) => ({foco: mix(10, 7.9, gs(u, 0, d, 'power2.inOut')), ap: 1.4, expo: 1.25, bloom: 0.85, umbral: 0.7}),
    a3d: (u, d, t) => { const k = gs(u, 0, d, 'power2.inOut'), W = pt(PT.Laramie); return <><Cam p={v3([-1, 6.4, 8.2], [W[0] - 0.3, 5.6, W[2] + 6.2], k)} m={v3([-1.4, 0, -0.6], [W[0] - 0.75, 0.85, W[2] + 0.1], k)} fov={44} /><Entorno i={0.6} /><directionalLight position={[-4, 8, -6]} intensity={2.6} color="#a9c4ff" /><Mapa t={t} envio={1} apaga={mix(0.75, 1, k)} wyo={gs(u, di('4a', 'wyoming') - inicio.wyoming - 0.1, 1.3, 'power3.out')} /></>; },
    dom: (u) => <Lugar u={u} a={di('4a', 'wyoming') - inicio.wyoming} uno="Wyoming" dos="Laramie, 2015" y={330} tam={150} />,
  },
  nieve: {
    tex: ['stierberg_sunrise'], entra: 'luz', dIn: 0.6, o: () => ({foco: 30, ap: 0.012, expo: 0.85, bloom: 0.5, umbral: 1.1}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[-0.2, mix(0.5, 0.1, sua(k)), mix(2, -2.5, k)]} m={[-2, 1.4, -40]} fov={52} /><Pano n="stierberg_sunrise" grados={150} alto={1.6} luz={0.42} cielo={0.55} niebla={0.15} colorNiebla="#d9b7a0" /><Particulas t={t} n={150} caja={[8, 6, 8]} c={[0, 1, mix(2, -2.5, k) - 4]} vel={[0.9, -0.5, 0.2]} tam={0.035} op={0.8} /></>; },
    dom: (u) => <><Cifra u={u} a={0.35} y={300} hasta={3203} rot="yardas por pase en 2016" tam={250} /><Cifra u={u} a={0.75} y={640} hasta={28} rot="pases de touchdown" tam={250} /></>,
  },
  espiral: {
    tex: ['stierberg_sunrise'], o: (u, d) => ({foco: lejos(bola(u / d), [0.2, -0.2, 2.2]), ap: 1.0, expo: 1.0, bloom: 0.6, umbral: 1.1}),
    a3d: (u, d, t) => { const k = u / d, b = bola(k), ant = (q: number) => bola(Math.max(0, k - q)); return <><Cam p={[0.2, -0.2, 2.2]} m={[b[0] * 0.55 - 0.3, b[1] * 0.55 + 1.0, b[2] - 2]} fov={52} /><Pano n="stierberg_sunrise" grados={150} alto={1.6} luz={0.42} cielo={0.55} niebla={0.15} colorNiebla="#d9b7a0" /><Entorno tono="alba" i={0.9} /><directionalLight position={[-3, 2, -7]} intensity={5} color="#ffcf9c" /><directionalLight position={[2, 3, 5]} intensity={1.2} color="#bcd0ff" />
      <group position={b} rotation={[Math.PI / 2 - 0.5 + 1.0 * k, 0, -0.45]}><Balon rot={[0, -u * 19, 0]} s={0.5} /></group>{Array.from({length: 16}, (_, i) => <Destello key={i} p={ant(0.012 + i * 0.011)} s={0.34 * (1 - i / 20)} op={0.13 * (1 - i / 16)} color="#dfe9ff" />)}<Particulas t={t} n={150} caja={[8, 6, 8]} c={[0, 0.6, -2]} vel={[0.9, -0.5, 0.2]} tam={0.035} op={0.8} /></>; },
  },
  improvisa: {
    entra: 'foco', dIn: 0.25, tex: ['stierberg_sunrise'], o: () => ({foco: 12, ap: 0.22, expo: 0.85, bloom: 0.7, umbral: 0.8, sat: 0.6}),
    a3d: (u, d, t) => { const k = sua(u / d), corre = di('4c', 'improvisar') - inicio.improvisa, y = -1.5; const linea: V[] = [[-1.4, y, -7], [-0.7, y, -7], [0, y, -7], [0.7, y, -7], [1.4, y, -7]], def: V[] = [[-1.7, y, -8], [-0.55, y, -8.1], [0.6, y, -8.1], [1.7, y, -8], [-3.4, y, -11.5], [3.2, y, -12]];
      const O: React.FC<{p: V; s?: number; c?: string}> = ({p, s = 0.24, c = '#fff'}) => <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[s * 0.72, s, 40]} /><meshBasicMaterial color={new THREE.Color(c).multiplyScalar(1.7)} toneMapped={false} /></mesh>;
      return <><Cam p={[mix(-1.2, 0.6, k), mix(5.6, 6.6, k), mix(1.6, 0.6, k)]} m={[0.1, -1.5, -7.2]} fov={62} giro={mix(-0.05, 0.03, k)} /><Pano n="stierberg_sunrise" grados={150} alto={1.6} luz={0.2} cielo={0.35} niebla={0.3} colorNiebla="#8fa0c8" />
        {linea.map((p, i) => <O key={i} p={p} />)}{def.map((p, i) => <group key={i} position={p}>{[0.78, -0.78].map((q) => <mesh key={q} rotation={[-Math.PI / 2, 0, q]}><planeGeometry args={[0.5, 0.075]} /><meshBasicMaterial color={new THREE.Color(ROJO).multiplyScalar(2.2)} toneMapped={false} /></mesh>)}</group>)}
        <Trazo pts={[[0, y, -5.8], [-0.7, y, -5.2], [-1.7, y, -5.4], [-1.2, y, -4.7], [0.4, y, -4.5], [2.1, y, -5.1], [2.9, y, -6.2]]} k={gs(u, corre - 0.6, 1.5, 'power1.inOut')} R={0.035} color="#ffffff" brillo={2} /><O p={[0, y, -5.8]} s={0.27} c="#7fa8ff" />
        <Trazo pts={[[-3.6, y, -7], [-3.4, y, -10], [-1.0, y, -13], [2.4, y, -15.5]]} k={gs(u, 0.1, 1.2, 'power2.out')} R={0.025} color="#7fa8ff" brillo={1.3} />
        <Trazo pts={[[2.9, y, -6.2], [2.9, 0.6, -9], [2.7, 1.2, -12], [2.4, y, -15.5]]} k={gs(u, corre + 0.95, 0.8, 'power1.in')} R={0.03} color="#ffffff" brillo={2.4} /><Particulas t={t} n={120} caja={[8, 6, 8]} c={[0, 1.2, -5]} vel={[0.9, -0.5, 0.2]} tam={0.035} op={0.6} /></>; },
  },
  precision: {
    sale: 'negro', dOut: 0.45, o: () => ({foco: 3.6, ap: 1.0, expo: 1.05, bloom: 0.6}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[mix(0.5, -0.2, k), 0.05, 3.9]} m={[0.35, -0.1, 0]} fov={44} /><Entorno i={0.32} /><group rotation={[0.12, mix(2.4, 2.05, k), 0]} position={[0.55, -0.35, 0]}><Casco /></group><directionalLight position={[-5, 3, -3]} intensity={3.2} color="#d5202e" /><directionalLight position={[5, 3, -4]} intensity={2.4} color="#5b8cff" /><Particulas t={t} n={60} caja={[5, 4, 3]} c={[0, 0, 1]} tam={0.014} op={0.35} color="#a9c2ff" /></>; },
    dom: (u) => { const a = di('4d', 'precisión') - inicio.precision - 0.2; return <><Cifra u={u} a={a} y={300} hasta={56.0} dec={1} suf="%" rot="de pases completos en 2016" tam={250} /><Cifra u={u} a={a + 0.5} y={640} hasta={56.3} dec={1} suf="%" rot="de pases completos en 2017" tam={250} /></>; },
  },
  /* ═══ 5 · EL DRAFT ═══ */
  luces: {
    tex: ['orlando_stadium'], entra: 'negro', dIn: 0.3, o: () => ({foco: 40, ap: 0.012, expo: 1.0, bloom: 0.9, umbral: 0.9}),
    a3d: (u, d, t) => { const on = (i: number) => { const a = 0.35 + [2, 1, 0, 1, 2][i] * 0.42; return u < a ? 0 : 0.75 + 0.25 * gs(u, a, 0.5) - 0.4 * Math.exp(-(u - a) * 16); }; return <><Cam p={[mix(-0.6, 0.4, u / d), -0.6, mix(1.5, -1.5, u / d)]} m={[0, 6.4, -50]} fov={56} /><Estadio t={t} k={on} c={[0, 1, -4]} /></>; },
    dom: (u) => { const a = di('5a', 'veintiséis') - inicio.luces; return <div style={{position: 'absolute', left: M, top: 320}}><Sube u={u} a={a}><div style={{...titular, fontSize: 210}}>26 de abril</div></Sube><Sube u={u} a={a + 0.9}><div style={{...titular, fontSize: 210}}>2018</div></Sube></div>; },
  },
  doce: {
    tex: ['orlando_stadium'], o: () => ({foco: 4.4, ap: 1.3, expo: 1.0, bloom: 0.7, umbral: 0.95}),
    a3d: (u, d, t) => { const k = gs(u, 0.05, 1.5, 'power3.out'); return <><Cam p={[mix(0.9, 0.5, u / d), -0.35, 1.6]} m={[0, 0.25, -3]} fov={50} /><Estadio t={t} luz={0.55} c={[0, 1, -2]} /><Entorno tono="estadio" i={0.8} /><LuzEstadio /><Losa n="12" sub="SELECCIÓN" pie="BUFFALO" p={[0.05, mix(-3.6, 0.42, k), -2.6]} rot={[0, mix(1.4, 0.1, k) + mano(t, 1, 0.02), 0]} s={0.9} /></>; },
  },
  canje: {
    tex: ['orlando_stadium'], o: () => ({foco: 5.4, ap: 1.1, expo: 1.0, bloom: 0.7, umbral: 0.95}),
    a3d: (u, d, t) => { const s = canje(u); const sale = (i: number) => gs(u, d - 0.75 + i * 0.09, 0.75, 'power2.in'); const L = (n: string, x: number, z: number, k: number, i: number, r0: number) => <Losa key={n} n={n} sub="SELECCIÓN" pie="BUFFALO" p={[x - 9 * sale(i), mix(-3.8, 0.1, k), z - 2 * sale(i)]} rot={[0, r0 + (1 - k) * 1.2 + 0.7 * sale(i), 0]} s={0.7} />; return <><Cam p={[mix(0.4, -0.2, u / d), 0.05, 2.3]} m={[0, 0.15, -3]} fov={56} /><Estadio t={t} luz={0.5} c={[0, 1, -2]} /><Entorno tono="estadio" i={0.8} /><LuzEstadio />{L('12', -1.04, -3.0, 1, 0, 0.25)}{L('53', 0.03, -2.85, s.b, 1, 0)}{L('56', 1.1, -3.0, s.c, 2, -0.25)}</>; },
    dom: (u, d) => <Lugar u={u} a={di('5c', 'tres') - inicio.canje} uno="Buffalo entrega tres" dos="selecciones 12, 53 y 56, a Tampa Bay" y={330} tam={96} fuera={d - 0.4} />,
  },
  siete: {
    tex: ['orlando_stadium'], sale: 'negro', dOut: 0.5, o: (u, d) => ({foco: mix(4.2, 2.9, gs(u, di('5c', 'josh') - inicio.siete - 0.25, 1.1, 'power3.inOut')), ap: 1.1, expo: 1.02, bloom: 0.75, umbral: 0.95}),
    a3d: (u, d, t) => { const k = gs(u, 0, 1.0, 'power3.out'), j = gs(u, di('5c', 'josh') - inicio.siete - 0.25, 1.1, 'power3.inOut'); return <><Cam p={[mix(-0.5, 0.35, sua(u / d)), -0.15, mix(1.9, 1.5, u / d)]} m={[mix(0, 0.1, j), 0.3, -3]} fov={52} /><Estadio t={t} luz={0.6} c={[0, 1, -2]} /><Entorno tono="estadio" i={0.95} /><LuzEstadio i={1.2} /><Losa n="7" color="#b3141f" sub="SELECCIÓN" pie="BUFFALO" p={[mix(9, 0, k) - 1.05 * j, 0.35, -2.6 - 1.2 * j]} rot={[0, mix(-1.1, 0, k) + 0.35 * j, 0]} s={0.82} luz={1.1} /><Losa n="255" sub="SELECCIÓN" pie="BUFFALO" p={[mix(12, 1.35, gs(u, 0.15, 1.1, 'power3.out')) + 6 * j, 0.1, -4.3]} rot={[0, -0.35, 0]} s={0.7} luz={0.7} /><group position={[mix(4.2, 0.28, j), 0.08, -1.6]} rotation={[0.02, mix(1.6, -0.55, j) + 0.12 * (u / d), 0]} scale={0.66}><Casco /></group></>; },
    dom: (u, d) => { const a = di('5c', 'josh') - inicio.siete; return <><Lugar u={u} a={0.15} uno="Recibe la 7 y la 255" dos="Draft 2018, primera ronda" y={330} tam={96} fuera={a - 0.35} /><Lugar u={u} a={a} uno="Josh Allen" dos="Selección 7 global, Buffalo" y={300} tam={170} /></>; },
  },
  piensalo: {
    entra: 'negro', dIn: 0.8, sale: 'negro', dOut: 0.35, o: () => ({foco: 4, ap: 0.8, expo: 1.0, bloom: 0.7}),
    a3d: (u, d, t) => <><Cam p={[0.1, 0.1, mix(4.0, 3.7, u / d)]} m={[0, 0.05, 0]} fov={36} /><Entorno i={0.05} /><Jugador rot={[0, 0.22, 0]} p={[0, 0, 0]} cabeza={[0.32, Math.PI, 0]} /><directionalLight position={[4, 3.5, -4]} intensity={4.2} color="#a9c4ff" /><directionalLight position={[-5, 2, -4]} intensity={1.6} color="#5b8cff" /><Particulas t={t} n={70} caja={[4, 3, 3]} c={[0, 0, 1]} tam={0.014} op={0.45} color="#a9c2ff" /></>,
  },
  antes: {
    tex: MESA, entra: 'negro', dIn: 0.35, o: (u, d) => ({foco: 2.7, ap: 1.1, expo: 1.3, bloom: 0.55}),
    a3d: (u, d, t) => { const k = sua(u / d); return <><Cam p={[mix(1.9, 1.5, k), mix(0.75, 0.62, k), mix(2.0, 1.75, k)]} m={[0.2, 1.02, -0.2]} fov={48} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'nuevo', n: 1024, asunto: 1, anio: '2014'})} /><Particulas t={t} n={60} caja={[3, 2, 2.4]} c={[0.7, 1.0, 0.8]} tam={0.011} op={0.5} color="#bcd0ff" /></>; },
    dom: (u) => <Tx y={330} tam={300} peso={800} ancho={66} esp={-6} op={sua(r(u, 0.15, 0.5))}>2014</Tx>,
  },
  ahora: {
    tex: ['orlando_stadium'], sale: 'foco', o: () => ({foco: 5.2, ap: 1.2, expo: 1.05, bloom: 0.75, umbral: 0.95}),
    a3d: (u, d, t) => { const k = sua(u / d), g = di('5f', 'sacrificar') - inicio.ahora; const cae = (i: number) => gs(u, g + i * 0.22, 1.1, 'power2.in'); return <><Cam p={[mix(-1.9, -1.2, k), mix(-0.6, 0.55, k), mix(2.1, 1.8, k)]} m={[0.1, mix(0.35, 0.1, k), -3]} fov={52} giro={-0.02} /><Estadio t={t} luz={0.55} c={[0, 1, -2]} /><Entorno tono="estadio" i={0.85} /><LuzEstadio />{['12', '53', '56'].map((n, i) => <Losa key={n} n={n} sub="SELECCIÓN" pie="ENTREGADA" p={[-1.45 + i * 1.45, mix(-0.55, -1.47, cae(i)), -2.6 - i * 0.55 - 0.8 * cae(i)]} rot={[-1.571 * cae(i), 0.15 - i * 0.08, 0]} s={0.92} luz={1 - 0.75 * cae(i)} />)}</>; },
    dom: (u) => <Tx y={330} tam={300} peso={800} ancho={66} esp={-6} op={sua(r(u, 0.15, 0.5))}>2018</Tx>,
  },
  /* ═══ 6 · LOS PRIMEROS AÑOS ═══ */
  errores: {
    tex: ['orlando_stadium'], entra: 'foco', o: () => ({foco: 7.6, ap: 0.9, expo: 0.85, bloom: 0.7, umbral: 0.95, sat: 0.85}),
    a3d: (u, d, t) => { const a = di('6a', 'errores') - inicio.errores; return <><Cam p={[mix(-0.12, 0.12, u / d), 0.0, mix(2.8, 2.5, u / d)]} m={[0, 0.7, -5]} fov={52} /><Estadio t={t} luz={0.35} lluvia c={[0, 1.5, -1.5]} /><Entorno tono="estadio" i={0.6} /><LuzEstadio i={0.8} /><Columna x={-1.05} alto={(10 / 12) * 3.1} k={gs(u, a, 1.2, 'power3.out')} color="#2f63d8" /><Columna x={1.05} alto={3.1} k={gs(u, di('6a', 'intercepciones') - inicio.errores - 0.35, 1.3, 'power3.out')} color={ROJO} /></>; },
    dom: (u) => { const a = di('6a', 'errores') - inicio.errores, b = di('6a', 'intercepciones') - inicio.errores - 0.35; return <><Lugar u={u} a={0.15} uno="2018" dos="primera temporada" y={280} tam={150} />{([[a, 10, 'touchdowns', 90], [b, 12, 'intercepciones', 650]] as [number, number, string, number][]).map(([q, n, s, x]) => <div key={n} style={{position: 'absolute', left: x, width: 340, top: 980, textAlign: 'center'}}><Sube u={u} a={q + 0.2}><div style={{...titular, fontSize: 210}}>{n}</div><div style={{fontFamily: F, fontWeight: 600, fontSize: 38, color: '#fff'}}>{s}</div></Sube></div>)}</>; },
  },
  trabajo: {
    tex: ['orlando_stadium'], sale: 'negro', dOut: 0.5, o: (u, d) => ({foco: 7.4, ap: 0.8, expo: 1.0, bloom: 0.8, umbral: 0.95}),
    a3d: (u, d, t) => { const y = (p: number) => ((p - 50) / 20) * 2.6 - 1.0, X = [-1.18, 0, 1.13], k = gs(u, 0.15, d * 0.62, 'power2.inOut'); const pts = TEMP.map((q, i) => [X[i], y(q.pc), -4.6] as V); return <><Cam p={[mix(-0.1, 0.06, sua(u / d)), 0.15, mix(2.7, 2.45, u / d)]} m={[0, 0.75, -5]} fov={52} /><Estadio t={t} luz={0.5} c={[0, 1.5, -1.5]} /><Entorno tono="estadio" i={0.7} /><LuzEstadio /><Trazo pts={pts} k={k} R={0.018} color="#ffffff" brillo={2} />{pts.map((p, i) => { const q = sua(r(k, i / 2 - 0.06, 0.12)); return <group key={i}><Destello p={p} s={0.9 * q} op={q} k={2.4} color="#cfe0ff" /><mesh position={[p[0], (p[1] - 1.55) / 2, p[2]]} scale={[1, Math.max(0.001, q), 1]}><boxGeometry args={[0.012, p[1] + 1.55, 0.012]} /><meshBasicMaterial color="#7fa4ff" transparent opacity={0.55 * q} /></mesh></group>; })}</>; },
    dom: (u, d) => { const T = 0.15, D = d * 0.62; return <><Tx y={300} tam={74} peso={800} ancho={78} op={sua(r(u, 0.1, 0.4))}>Pases completos</Tx>{TEMP.map((q, i) => <div key={q.a} style={{position: 'absolute', left: 92 + i * 320, top: 420}}><Sube u={u} a={T + (i / 2) * D * 0.85}><div style={{...titular, fontSize: 142, lineHeight: 1}}>{q.pc}<span style={{fontSize: 70}}>%</span></div></Sube><Sube u={u} a={T + (i / 2) * D * 0.85 + 0.1}><div style={{fontFamily: F, fontWeight: 600, fontSize: 42, color: 'rgba(255,255,255,.85)'}}>{q.a}</div></Sube></div>)}</>; },
  },
  /* ═══ 7 · EL MVP ═══ */
  tunel: {
    tex: ['orlando_stadium'], entra: 'negro', dIn: 0.6, o: (u, d) => ({foco: mix(3.0, 3.5, u / d), ap: 0.9, expo: 1.05, bloom: 0.95, umbral: 0.9}),
    a3d: (u, d, t) => <Salida u={u} d={d} t={t} a={0} />,
    dom: (u) => <Tx y={330} tam={300} peso={800} ancho={66} esp={-6} op={sua(r(u, di('7a', 'dos') - inicio.tunel, 0.5))}>2024</Tx>,
  },
  cifras: {
    tex: ['orlando_stadium'], sale: 'negro', dOut: 0.6, o: () => ({foco: 3.6, ap: 0.9, expo: 0.95, bloom: 0.95, umbral: 0.9}),
    a3d: (u, d, t) => <Salida u={u} d={d} t={t} a={1} />,
    dom: (u, d) => { const p = (d - 0.5) / 4.1; return <><Cifra u={u} a={0.1} y={270} hasta={3731} rot="yardas por pase" tam={250} d={p} /><Cifra u={u} a={0.1 + p} y={585} hasta={28} rot="touchdowns por pase" tam={180} d={0.8} /><Cifra u={u} a={0.1 + p * 2} y={835} hasta={12} rot="touchdowns terrestres" tam={180} d={0.7} /><Cifra u={u} a={0.1 + p * 3} y={1085} hasta={1} rot="touchdown por recepción" tam={180} d={0.4} /></>; },
    subY: 1390,
  },
  silencio: {
    sinMarca: true, o: () => ({foco: 5, ap: 0.6, expo: 1, bloom: 0.8}), a3d: (u, d, t) => <><Cam p={[0, 1.8, 6]} m={[0, 1.8, 0]} fov={40} /><Particulas t={t} n={80} caja={[5, 6, 5]} c={[0, 1.8, 2.5]} tam={0.02} vel={[0.03, 0.12, 0]} op={0.7 * sua(u / d)} color="#ffcf8a" /></>,
  },
  mvp: {
    sale: 'negro', dOut: 0.7, o: (u, d) => ({foco: mix(4.6, 8.0, sua(u / d)), ap: 1.0, expo: 1.12, bloom: 0.85, tinte: '#fff4e2', frio: 0.2, umbral: 1.0}),
    a3d: (u, d, t) => { const k = sua(u / d), l = gs(u, 0.1, 2.6, 'power2.inOut'); return <><Cam p={[mix(-1.3, 0.35, k), mix(3.2, 1.75, k), mix(4.9, 8.4, k)]} m={[0, mix(2.9, 2.55, k), 0]} fov={46} /><Entorno tono="trofeo" i={0.03 + 1.0 * l} /><spotLight position={[1.5, 9, 3]} angle={0.4} penumbra={0.9} intensity={300 * l} color="#ffd694" /><directionalLight position={[mix(-9, 5, l), 4, -3]} intensity={5 * l} color="#ffb45a" /><directionalLight position={[-4, 2, 5]} intensity={0.9 * l} color="#7f9fff" /><TrofeoMVP giro={0.4 + u * 0.22} /><Placa p={[0, 0.2, 0.83]} w={0.95} /><mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 40]} /><meshPhysicalMaterial color="#050403" roughness={0.22} metalness={0.6} clearcoat={0.6} /></mesh><Destello p={[0, 2.6, -3]} s={11} color="#ff9d3c" op={0.42 * l} /><Particulas t={t} n={120} caja={[6, 6, 6]} c={[0, 2.4, 2]} vel={[0.03, 0.12, 0]} tam={0.024} op={0.75} color="#ffcf8a" /></>; },
    dom: (u) => { const a = di('7b', 'jugador') - inicio.mvp; return <div style={{position: 'absolute', left: 0, width: 1080, top: 265, display: 'flex', flexDirection: 'column', alignItems: 'center'}}><Sube u={u} a={a} d={1.4} ><div style={{...titular, fontSize: 270, lineHeight: 0.9, color: '#ffe3b0', letterSpacing: -4}}>MVP</div></Sube><Sube u={u} a={a + 0.5} d={1.2} ><div style={{fontFamily: F, fontWeight: 600, fontSize: 46, color: 'rgba(255,240,214,.92)'}}>Temporada 2024</div></Sube></div>; },
  },
  amenaza: {
    tex: ['orlando_stadium'], entra: 'negro', dIn: 0.4, o: (u, d) => ({foco: mix(3.4, 2.9, u / d), ap: 1.1, expo: 1.05, bloom: 0.8, umbral: 0.95}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[mix(-1.15, 0.3, sua(k)), mix(-0.35, -0.1, k), mix(1.9, 1.5, k)]} m={[0, 0.12, -2.2]} fov={48} /><Estadio t={t} luz={0.6} nieve c={[0, 0.5, -1.6]} /><Entorno tono="estadio" i={1} /><LuzEstadio i={1.2} /><group position={[0, -0.05, -2.2]} rotation={[0.03, mix(-1.05, 0.15, sua(k)), 0]}><Casco /></group></>; },
  },
  ciudad: {
    tex: ['orlando_stadium'], sale: 'negro', dOut: 0.6, o: (u, d) => ({foco: mix(1.6, 6.1, gs(u, di('7d', 'sueña') - inicio.ciudad - 0.3, 1.6, 'power2.inOut')), ap: 1.7, expo: 1.0, bloom: 0.9, umbral: 0.95}),
    a3d: (u, d, t) => { const k = u / d; return <><Cam p={[mix(0.7, 0, sua(k)), -0.1, mix(2.0, 1.4, k)]} m={[0.05, 1.0, -4.5]} fov={54} /><Estadio t={t} luz={0.6} nieve c={[0, 0.5, -1]} /><Entorno tono="estadio" i={1} /><LuzEstadio /><group><mesh position={[0, -1.25, -4.5]}><boxGeometry args={[1.25, 0.7, 1.25]} /><meshPhysicalMaterial color="#04060c" roughness={0.2} clearcoat={1} /></mesh><TrofeoPlata p={[0, -0.9, -4.5]} giro={0.5 + u * 0.18} s={0.98} /></group></>; },
    dom: (u) => { const a = di('7d', 'primer') - inicio.ciudad; return <Lugar u={u} a={a} uno="El que falta" dos="trofeo recreado con diseño propio" y={320} tam={130} />; },
  },
  /* ═══ 8 · EL CORREO, OTRA VEZ ═══ */
  regreso: {
    tex: MESA, entra: 'negro', dIn: 0.8, o: (u, d) => ({foco: mix(4.0, 2.9, sua(u / d)), ap: 0.9, expo: 1.4, bloom: 0.55}),
    a3d: (u, d, t) => { const k = sua(u / d); return <><Cam p={[mix(0.9, 0.3, k), mix(1.5, 1.15, k), mix(3.6, 2.5, k)]} m={[0, 0.85, -0.35]} fov={48} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'bandeja', sube: 0, anio: '2026'})} e={gs(u, 0.1, 0.8, 'power2.out')} /><Particulas t={t} n={70} caja={[4, 2.4, 3]} c={[0.2, 1.3, 1]} tam={0.012} op={0.55} color="#a9c2ff" /></>; },
  },
  bandeja: {
    velo: 1, tex: MESA, o: (u, d) => ({foco: mix(1.55, 1.12, sua(u / d)), ap: 0.7, expo: 1.05, bloom: 0.35}),
    a3d: (u, d, t) => { const k = sua(u / d), a = di('8b', 'correo') - inicio.bandeja - 0.5; const sb = 520 * gs(u, 0.2, a + 0.2, 'power2.inOut'); return <><Cam p={[mix(-0.42, -0.1, k), mix(1.0, 0.95, k), mix(1.35, 0.78, k)]} m={[mix(-0.05, -0.08, k), 0.87, -0.35]} fov={52} giro={-0.03} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'bandeja', sube: Math.round(sb), sel: gs(u, a, 0.5), anio: '2026'})} luna={0.7} /></>; },
  },
  abre: {
    velo: 1, tex: MESA, o: () => ({foco: 1.2, ap: 0.7, expo: 1.05, bloom: 0.35}),
    a3d: (u, d, t) => { const k = sua(u / d); return <><Cam p={[mix(0.3, 0.08, k), 0.97, mix(1.0, 0.86, k)]} m={[0, 0.85, -0.35]} fov={54} giro={0.02} /><Entorno i={0.25} /><Cuarto t={t} img={pantalla({modo: 'leer', cursor: [mix(980, 720, gs(u, 0.4, 1.8, 'power2.inOut')), mix(300, 640, gs(u, 0.4, 1.8, 'power2.inOut'))], anio: '2026'})} luna={0.7} /></>; },
  },
  visto: {
    velo: (u) => 1 - sua(r(u, di('8d', 'dejaste') - inicio.visto + 1.0, 0.3)), tex: MESA,
    o: (u, d) => { const e = di('8d', 'dejaste') - inicio.visto + 1.3; return {foco: mix(1.1, 0.86, sua(u / d)), ap: 0.7, expo: 1.05, bloom: 0.35, desenfoque: Math.max(0, 1 - Math.abs(u - e) / 0.28) * 0.8}; },
    a3d: (u, d, t) => { const a = di('8d', 'dejaste') - inicio.visto, e = a + 1.3, off = u - (d - 0.42), env = u > e, k = sua(u / e), q = gs(u, e - 0.25, 1.1, 'power3.inOut'), z = sua((u - e) / (d - e)), cur = gs(u, e + 0.3, 0.75, 'power2.inOut');
      return <><Cam p={[mix(mix(0.1, 0.17, k), -0.24, q), mix(mix(0.95, 0.82, k), 0.72, q), mix(mix(0.86, 0.58, k), 0.5, q) - 0.06 * z]} m={[mix(mix(0.06, 0.2, k), -0.3, q), mix(mix(0.83, 0.62, k), 0.52, q), -0.35]} fov={54} /><Entorno i={0.25} /><Cuarto t={t} e={off > 0 ? Math.max(0, 1 - off / 0.38) : 1} img={env ? pantalla({modo: 'nuevo', n: 1024, asunto: 1, cursor: [mix(560, 290, cur), mix(690, 846, cur)], pulsa: off > -0.14 ? 1 : 0, anio: '2014'}) : pantalla({modo: 'leer', visto: Math.round(20 * gs(u, a, 0.35)) / 20, cursor: [720, 640], anio: '2026'})} luna={0.6 * (1 - cl(off / 0.38))} /></>; },
  },
  nombre: {
    sinMarca: true, sinSub: true, o: () => ({foco: 3, ap: 0.5, expo: 1, bloom: 0.6}), a3d: (u, d, t) => <><Cam p={[0, 0, 4]} fov={40} /><Particulas t={t} n={60} caja={[5, 6, 4]} c={[0, 0, 1.5]} tam={0.014} op={0.35 * sua(u)} color="#a9c2ff" /></>,
    dom: (u) => <Cierre u={u} n={0} />,
  },
  numero: {
    sinMarca: true, sinSub: true, o: (u) => ({foco: 3.7, ap: 0.9, expo: 1.05, bloom: 0.8}), a3d: (u, d, t) => <Final u={u} t={t} />, dom: (u) => <Cierre u={u + 9} n={0} />,
  },
  orgullo: {
    sinMarca: true, sinSub: true, o: (u) => ({foco: 3.7, ap: 0.9, expo: 1.05 * (1 - sua(r(u, 1.6, 0.6))), bloom: 0.8}), a3d: (u, d, t) => <Final u={u + inicio.orgullo - inicio.numero} t={t} />,
    dom: (u) => { const f = 1 - sua(r(u, 1.65, 0.45)); return <><div style={{opacity: f}}><Cierre u={u + 9} n={0} /></div><div style={{position: 'absolute', left: 0, width: 1080, top: 1335, display: 'flex', justifyContent: 'center', opacity: f}}><Sube u={u} a={0.1} d={1.1} ><div style={{...titular, fontSize: 92, fontWeight: 700, fontStretch: '80%'}}>El orgullo de Buffalo</div></Sube></div>
      <div style={{position: 'absolute', left: 0, width: 1080, top: 470, display: 'flex', flexDirection: 'column', alignItems: 'center'}}><Sube u={u} a={2.1} d={1.1}><div style={{...titular, fontSize: 560, lineHeight: 0.86, letterSpacing: -14}}>17</div></Sube><Sube u={u} a={2.35} d={1} style={{marginTop: 50}}><div style={{...titular, fontSize: 118}}>Curiosidades</div></Sube><Sube u={u} a={2.45} d={1} ><div style={{...titular, fontSize: 118}}>NFL</div></Sube><div style={{width: 240 * gs(u, 2.65, 0.8, 'power3.inOut'), height: 7, background: ROJO, marginTop: 34}} /></div></>; },
  },
};

const Cierre: React.FC<{u: number; n: number}> = ({u}) => <div style={{position: 'absolute', left: 0, width: 1080, top: 430, display: 'flex', justifyContent: 'center'}}><Sube u={u} a={0.12} d={1.2} ><div style={{...titular, fontSize: 200}}>Josh Allen</div></Sube></div>;
const Final: React.FC<{u: number; t: number}> = ({u, t}) => { const l = gs(u, 0.05, 1.4, 'power2.out'); return <><Cam p={[0, -0.42, mix(3.15, 3.5, sua(u / 6))]} m={[0, -0.42, 0]} fov={42} /><Entorno i={0.1 * l} /><Jugador p={[0, 0, 0]} cabeza={[0.05, Math.PI, 0]} /><directionalLight position={[3.5, 3, 4.5]} intensity={2.6 * l} color="#e8f0ff" /><directionalLight position={[-5, 2.5, -3]} intensity={5 * l} color="#d5202e" /><directionalLight position={[5, 2.5, -3]} intensity={5 * l} color="#5b8cff" /><Particulas t={t} n={80} caja={[5, 6, 4]} c={[0, 0, 1.2]} tam={0.014} op={0.45} color="#a9c2ff" /></>; };
/** el 17 camina hacia las luces */
const Salida: React.FC<{u: number; d: number; t: number; a: number}> = ({u, d, t, a}) => { const q = a ? u + inicio.cifras - inicio.tunel : u, z = -1.2 - q * 0.28, paso = q * 4.4, esc = 0.78; return <>
  <Cam p={a ? [mix(-0.55, -0.35, u / d), -0.1, z + 3.4] : [mix(0.35, 0.0, u / d), mix(-0.55, -0.2, u / d), z + 3.0]} m={a ? [-0.62, 0.0, z] : [0, 0.32, z]} fov={48} /><Estadio t={t} luz={a ? 0.55 : 0.75} nieve c={[0, 0.8, z + 0.6]} /><Entorno tono="estadio" i={0.3} />
  <group position={[0.03 * Math.sin(paso), 0.02 * Math.abs(Math.cos(paso)), z]}><Jugador s={esc} rot={[0.03, 0.05 * Math.sin(paso), 0.02 * Math.sin(paso)]} p={[0, 0.02, 0]} cabeza={[0.03, Math.PI, 0]} /></group>
  <directionalLight position={[-5, 5, -7]} intensity={5} color="#bcd2ff" /><directionalLight position={[6, 5, -7]} intensity={5} color="#e8f0ff" /><directionalLight position={[2.5, 3, 6]} intensity={0.6} color="#9db8f5" /></>; };
const Columna: React.FC<{x: number; alto: number; k: number; color: string}> = ({x, alto, k, color}) => k < 0.004 ? null : <group position={[x, -1.55, -5]}><mesh position={[0, (alto * k) / 2, 0]}><boxGeometry args={[0.95, alto * k, 0.95]} /><meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.2} clearcoat={1} metalness={0.2} /></mesh><Destello p={[0, 0.05, 0.6]} s={3.2} color={color} op={0.5 * k} /></group>;
/** briznas en primer plano, fuera de foco, para asentar el balón en el pasto */
const BR = Array.from({length: 150}, (_, i) => ({x: -0.65 + azar(i) * 1.5, z: -2.75 + azar(i + 0.4) * 1.6, h: 0.07 + 0.12 * azar(i + 0.7), g: azar(i + 0.9) - 0.5, c: azar(i + 0.2)}));
const GB = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.035, 0, 0, 0.035, 0, 0, 0.03, 0.5, 0.03, -0.035, 0, 0, 0.03, 0.5, 0.03, -0.01, 0.5, 0.03, -0.01, 0.5, 0.03, 0.03, 0.5, 0.03, 0.09, 1, 0.12], 3)); g.computeVertexNormals(); return g; })();
const Hierba: React.FC = () => <>{BR.filter((b) => Math.hypot((b.x - 0.12) / 0.2, (b.z + 2.15) / 0.13) > 1).map((b, i) => <mesh key={i} geometry={GB} position={[b.x, -1.5, b.z]} rotation={[0, b.g * 4, b.g * 0.7]} scale={[0.17, b.h, b.h]}><meshStandardMaterial color={b.c > 0.6 ? '#8a8a3a' : '#4c6a22'} side={THREE.DoubleSide} roughness={0.8} /></mesh>)}</>;
export const _usados = {ORO, lejos};
