// 1 · Cuenta regresiva de Año Nuevo   2 · Los equipos
import * as THREE from 'three';
import {AMARILLO, CALIDO, G, NARANJA, azar, cl, gs, ini, mano, mix, mix3, r, ruta, suave, tiembla, type V} from '../lib';
import {Confeti, Destello, Lluvia, Mancha, Texto3D, lienzo, uno} from '../motor/base';
import {Casco, Fuegos, Marcador, Metamorfosis, Onda, pintaPartido, txt, type Pinta} from '../motor/Objetos';
import {Hojas} from '../motor/Estadio';
import {BC} from '../lib';
import type {Plano, Toma} from './tipos';

/* ── reloj gigante colgado sobre el estadio ── */
const cuenta = (n: number, k: number): Pinta => (g, w, h) => {
  txt(g, 'AÑO NUEVO 2027', w / 2, h * 0.13, h * 0.15, '#fff6e6', BC); g.fillStyle = '#fb4f14'; g.fillRect(w * 0.06, h * 0.225, w * 0.88 * k, h * 0.022);
  txt(g, '00', w * 0.235, h * 0.62, h * 0.66, '#ff8a4a'); txt(g, ':', w * 0.47, h * 0.57, h * 0.5, '#ff8a4a'); txt(g, String(n).padStart(2, '0'), w * 0.735, h * 0.62, h * 0.66, n <= 3 ? '#ffd60a' : '#fff6e6');
};
const soloNum2 = (c1: string, c2: string, sep: string): Pinta => (g, w, h) => { txt(g, '00', w * 0.235, h * 0.62, h * 0.66, c1); txt(g, sep, w * 0.47, h * 0.57, h * 0.5, c1); txt(g, '00', w * 0.735, h * 0.62, h * 0.66, c2); };
const soloNum = (a: string, c1: string, c2: string, sep: string): Pinta => (g, w, h) => { txt(g, a[0], w * 0.25, h * 0.6, h * 0.6, c1); txt(g, sep, w * 0.5, h * 0.56, h * 0.3, '#fff6e6'); txt(g, a[1], w * 0.75, h * 0.6, h * 0.6, c2); };
export const P_RELOJ: V = [0, 36, -8], S_RELOJ = 2.5;
const inicial = pintaPartido({cin: '0', bal: '0', arriba: 'JUEVES 31 DIC', reloj: '1Q  15:00'});
/** el número cae exactamente a cero en "encontraron"; el video abre en los segundos que faltan */
export const Reloj: React.FC<{t: number}> = ({t}) => {
  const q = G.cero - t, n = Math.max(0, Math.ceil(q)), f = cl(q - Math.floor(q)), late = n === Math.ceil(G.cero) ? 0 : (1 - r(1 - f, 0, 0.3)) ** 2, ya = q <= 0, u = -q, k = cl(u / 1.15), listo = u > 1.1;
  return <Marcador p={P_RELOJ} s={S_RELOJ * (1 + 0.02 * late)} id="reloj" b={listo ? 2.6 + 3 * (1 - r(u, 1.1, 0.4)) : ya ? 0.05 : 2.3 + 2.4 * late + (n <= 3 ? 0.8 : 0)} firma={ya ? (listo ? 'P' : '-') : `n${n}:${Math.floor(f * 20)}`} pinta={ya ? (listo ? inicial : () => undefined) : cuenta(n, f)}>
    {ya && u < 1.5 ? <Metamorfosis id="cero" A={soloNum2('#ffb060', '#ffd60a', ':')} B={soloNum('00', '#fff6e6', '#fff6e6', '-')} w={14} h={8.4} k={k} t={u} fuerza={9} tam={0.24} op={1 - r(u, 1.15, 0.3)} /> : null}
  </Marcador>;
};
const FUEGOS: [number, V, string, number][] = [[0.1, [-62, 72, -40], '#ff6a20', 26], [0.85, [54, 88, -70], '#ffd28a', 30], [1.5, [-20, 100, -110], '#8a5cff', 34], [2.3, [70, 74, -20], '#ff5a18', 26], [3.2, [-70, 90, -60], '#fff0d0', 30]];
/** recorrido de la toma inicial; el cierre del video termina en RUTA0[0] para cerrar el bucle */
export const RUTA0: V[] = [[0, 66, 232], [4, 62, 176], [10, 54, 122], [14, 46, 84]];
export const MIRA0: V[] = [[0, 37, -8], [0, 36, -8], [0, 35, -8], [0, 33, -8]];
export const toma0 = (k: number): Toma => ({p: ruta(RUTA0, k), m: ruta(MIRA0, k), fov: mix(34, 40, k)});

const Gorrito: React.FC<{p?: V; rot?: V; s?: number}> = ({p = [0, 1.02, -0.05], rot = [-0.12, 0, 0.16], s = 1}) => { const m = uno('gorro', () => lienzo(256, 256, (g) => { for (let i = -8; i < 16; i++) { g.fillStyle = i % 2 ? '#ffd60a' : '#e5172f'; g.beginPath(); g.moveTo(i * 32, 256); g.lineTo(i * 32 + 32, 256); g.lineTo(i * 32 + 130, 0); g.lineTo(i * 32 + 98, 0); g.fill(); } }, true)); const c = uno('gorroG', () => new THREE.ConeGeometry(0.44, 1.05, 32, 1, true));
  return <group position={p} rotation={rot} scale={s}><mesh geometry={c} position={[0, 0.5, 0]} castShadow><meshStandardMaterial map={m} roughness={0.5} side={THREE.DoubleSide} /></mesh><mesh position={[0, 1.05, 0]}><icosahedronGeometry args={[0.13, 2]} /><meshStandardMaterial color="#fff6e6" roughness={0.9} /></mesh><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.44, 0.035, 8, 32]} /><meshStandardMaterial color="#fff6e6" roughness={0.9} /></mesh></group>; };
/* ── copa de champán con doce uvas ── */
const vidrio = () => uno('vidrio', () => new THREE.LatheGeometry([[0, 0], [0.78, 0], [0.8, 0.05], [0.3, 0.12], [0.09, 0.3], [0.08, 1.15], [0.3, 1.34], [0.82, 1.75], [1.02, 2.3], [0.96, 3], [0.92, 3], [0.97, 2.3], [0.76, 1.8], [0.2, 1.42], [0, 1.4]].map(([x, y]) => new THREE.Vector2(x, y)), 56));
const SITIO: V[] = [[0, 1.75, 0.1], [0.42, 1.98, 0.22], [-0.42, 2, 0.16], [0.05, 2.1, 0.52], [0, 2.12, -0.42], [0.5, 2.4, -0.1], [-0.52, 2.44, -0.05], [0.24, 2.5, 0.48], [-0.28, 2.52, 0.46], [0.06, 2.86, 0.12], [0.44, 2.9, 0.3], [-0.42, 2.94, 0.2]];
const Uvas: React.FC<{u: number; d: number}> = ({u, d}) => { const giro = mix(0, 0.42, gs(u, 0.05, 0.5, 'back.out(1.6)')); return <group>
  <group rotation={[giro, 0, 0.03 * Math.sin(u * 19)]}><mesh geometry={vidrio()} renderOrder={3}><meshPhysicalMaterial color="#fff2dc" roughness={0.04} metalness={0.1} transparent opacity={0.3} envMapIntensity={2.6} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh><mesh position={[0, 2.99, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.94, 0.025, 10, 60]} /><meshStandardMaterial color="#ffd98a" metalness={1} roughness={0.15} /></mesh></group>
  {SITIO.map(([x, y, z], i) => { const sale = 0.22 + (11 - i) * ((d - 0.3) / 12), q = Math.max(0, u - sale) / 0.42; if (q > 1.15) return null; const c = Math.cos(giro), s = Math.sin(giro), a: V = [x, y * c - z * s, y * s + z * c], k = q * q * (1.6 - 0.6 * q), b: V = [(azar(i) - 0.5) * 1.5, 2.1 + (azar(i + 3) - 0.5) * 1.1, 6.2];
    return <group key={i} position={[mix(a[0], b[0], k), mix(a[1], b[1], k) + 0.7 * Math.sin(Math.PI * Math.min(1, q)), mix(a[2], b[2], k)]} rotation={[u * 9 * Math.min(1, q * 3) + i, i * 2, i]}><mesh scale={[0.3, 0.35, 0.3]} castShadow><sphereGeometry args={[1, 28, 20]} /><meshPhysicalMaterial color={i % 3 === 1 ? '#7a2b78' : '#9dc433'} roughness={0.22} clearcoat={1} clearcoatRoughness={0.1} emissive={i % 3 === 1 ? '#3a0f3c' : '#3f5a0c'} emissiveIntensity={0.55} /></mesh><mesh position={[0, 0.37, 0]}><cylinderGeometry args={[0.022, 0.03, 0.12, 8]} /><meshStandardMaterial color="#6a4a24" /></mesh></group>; })}
</group>; };
/** chispas del golpe: salen del punto de contacto y caen con gravedad */
export const Chispas: React.FC<{p: V; u: number; n?: number; color?: string; v?: number; e?: number; g?: number}> = ({p, u, n = 90, color = '#ffb060', v = 9, e = 0.05, g = 9}) => u <= 0 || u > 1.3 ? null : <Lluvia n={n} t={u} luz i={4 * (1 - u / 1.3)} geo="caja" fn={(i, q, o) => { const a = azar(i) * 6.283, h = azar(i + 0.4) * 1.3 - 0.25, s = v * (0.3 + azar(i + 0.7)), d = (1 - Math.exp(-3 * q)) / 3; const y = p[1] + h * s * d - g * q * q * 0.5; if (y < 0.02) return null; o.position.set(p[0] + Math.cos(a) * s * d, y, p[2] + Math.sin(a) * s * d); o.lookAt(p[0], p[1], p[2]); o.scale.set(e * 0.5, e * 0.5, e * (2 + 6 * (1 - q))); return color; }} />;
const campo = (c: V, t: number) => <Hojas c={c} r={7} n={16000} t={t} />;
const Y = 0.98; // casco apoyado en el pasto
/* el choque, con velocidad variable: normal → cámara lenta → normal */
const tc = (t: number) => { const a = G.impacto; return t < a ? t - a : t < a + 0.75 ? (t - a) * 0.16 : 0.12 + (t - a - 0.75); };

export const APERTURA: Record<string, Plano> = {
  exterior: {cam: (u, d) => toma0(gs(u, 0, d * 1.06, 'sine.inOut') * 0.86), luz: () => ({luz: 1, flash: 1, haces: 1.3, exterior: true}), look: () => ({bloom: 1.15}), a3d: (u, d, t) => <><Reloj t={t} /><Fuegos t={t} L={FUEGOS} /></>, entra: 'corte'},
  // la copa con las doce uvas: se inclina y las avienta una por una a la cámara
  uvas: {cam: (u, d) => { const k = gs(u, 0, d, 'sine.inOut'); return {p: [mix(1.5, 0.1, k) + 0.05 * mano(u * 5), mix(1.5, 2.25, k) + 0.04 * tiembla(u % 0.16, 0, 0.16, 60), mix(6.6, 5.3, k)], m: [mix(0.3, 0, k), mix(1.95, 2.15, k), 0], fov: mix(44, 50, k), giro: mix(-0.08, 0.05, k)}; }, look: (u, d) => ({dof: 0.75, foco: 5.6, rango: 1.5, bloom: 1.15, rad: 0.05 * r(u, d * 0.7, d * 0.3)}), sol: () => ({m: [0, 1, 0], radio: 8, dir: [-0.5, 0.9, 0.8]}), env: 1.3,
    a3d: (u, d, t) => <><Reloj t={t} /><Fuegos t={t} L={FUEGOS} />{campo([0, 0, 2], t)}<Uvas u={u} d={d} /><Mancha p={[0, 0.03, 0]} s={3.4} sombra op={0.8} /><pointLight position={[-3, 3, -2]} intensity={60} color="#ff7a30" /><pointLight position={[3, 2.5, 2.5]} intensity={22} color="#fff0d8" /></>, entra: 'zoom'},
  // Baltimore busca algo entre el pasto, con el reloj al fondo
  buscando: {cam: (u, d) => ({p: [mix(-2.6, 1.5, gs(u, 0, d, 'sine.inOut')), mix(0.5, 0.8, u / d), 6.9], m: [0, 1.75, 0], fov: 46}), look: (u, d) => ({dof: 0.85, foco: 6.4, rango: 1.3}), sol: () => ({m: [0, 0, 0], radio: 8, dir: [-0.6, 0.9, 0.7]}),
    a3d: (u, d, t) => { const b = Math.sin(u * 2.6), paso = Math.abs(Math.sin(u * 5.2)); return <><Reloj t={t} />{campo([0, 0, 2], t)}<Casco eq="BAL" p={[0.35 * b, Y + 0.05 * paso, 0]} rot={[0.42 + 0.1 * Math.sin(u * 5.2), 0.75 * b, 0.1 * Math.cos(u * 2.6)]} /><Mancha p={[0.35 * b, 0.03, 0]} s={4} sombra op={0.8} /><pointLight position={[-4, 2, -2]} intensity={60} color="#7a4bff" /></>; }, entra: 'latigo'},
  cuenta: {cam: (u, d, t) => ({p: [mix(-9, 5, gs(u, 0, d, 'power2.in')), mix(18, 31, gs(u, 0, d, 'power2.inOut')), mix(72, 44, gs(u, 0, d, 'power2.in'))], m: [mix(0, 7.5, gs(u, 0, d, 'power2.in')), 35.5, -8], fov: 42, giro: mix(0.14, 0, u / d) + 0.012 * tiembla(G.cero - t > 0 ? 1 - ((G.cero - t) % 1) : 1, 0, 0.3, 50)}), look: () => ({bloom: 1.2, ca: 0.004}), a3d: (u, d, t) => <Reloj t={t} />, entra: 'corte'},
  cero: {cam: (u, d) => ({p: [0, mix(32, 30, gs(u, 0, 1.2)), mix(44, 72, gs(u, 0, 1.3, 'expo.out'))], m: [0.5 * tiembla(u, 0, 0.6), 35.4 + 0.5 * tiembla(u, 0, 0.6, 41), -8], fov: 42}), look: (u) => ({bloom: 1.5, flash: [1, 0.8, 0.5, 0.75 * (1 - r(u, 0, 0.22))], ca: 0.01 * (1 - r(u, 0, 0.5)), rad: 0.07 * (1 - r(u, 0, 0.3))}), a3d: (u, d, t) => <><Reloj t={t} /><Fuegos t={u} L={[[0.05, [-34, 62, -50], '#ff6a20', 26], [0.2, [34, 66, -54], '#ffd28a', 26], [0.5, [0, 78, -70], '#8a5cff', 30]]} /></>, entra: 'corte'},

  casco_cin: {cam: (u, d) => { const k = gs(u, 0, d * 1.1, 'power2.out'), a = mix(-0.5, 0.42, k); return {p: [Math.sin(a) * 5.4, mix(0.55, 1.35, k), Math.cos(a) * 5.4], m: [0, 1.15, 0], fov: 43}; }, look: () => ({dof: 0.9, foco: 4.9, rango: 1}), sol: () => ({radio: 8, dir: [0.7, 0.9, 0.5]}),
    a3d: (u, d, t) => { const k = gs(u, 0, 0.95, 'expo.out'); return <>{campo([0, 0, 1.5], t)}<Casco eq="CIN" p={[mix(13, 0, k), Y + 0.9 * Math.sin(Math.PI * k) * (1 - k), 0]} rot={[0, mix(7.4, 0.5, gs(u, 0, 1.5, 'power3.out')) + 0.22 * u / d, mix(-0.5, 0, k)]} /><Mancha p={[mix(13, 0, k), 0.03, 0]} s={4.2} sombra op={0.8} /><Chispas p={[0, 0.1, 0]} u={u - 0.25} n={60} color="#9fd06a" v={5} e={0.045} /><pointLight position={[3.5, 2.4, -2.6]} intensity={80} color="#ff7a30" /></>; }, entra: 'latigo'},
  afcnorte: {cam: (u, d) => ({p: [mix(1.6, -0.5, gs(u, 0, d, 'sine.out')), mix(0.5, 0.75, u / d), mix(7.2, 8.4, gs(u, 0, d))], m: [0, 2.35, 0], fov: 44}), look: () => ({dof: 0.5, foco: 7.6, rango: 2.6, bloom: 1.1}), sol: () => ({radio: 9, dir: [0.4, 1, 0.7]}),
    a3d: (u, d, t) => <>{campo([0, 0, 3], t)}<Casco eq="CIN" p={[0, Y + 0.25 * Math.abs(Math.sin(u * 7)) * Math.exp(-u * 2), 0]} rot={[-0.1, 0.25 + 0.15 * Math.sin(u * 4), 0.08 * Math.sin(u * 7)]}><Gorrito s={gs(u, 0.05, 0.45, 'back.out(3)')} /></Casco><Mancha p={[0, 0.03, 0]} s={4} sombra op={0.8} />
      <Texto3D s="AFC NORTE" p={[0, mix(7, 4.55, gs(u, 0.12, 0.6, 'bounce.out')), -1.4]} e={0.84} color={NARANJA} lado="#3a1608" brillo={0.35} /><Texto3D s="¿CAMPEÓN?" p={[0, 3.62, -1.1]} e={0.52 * gs(u, 0.5, 0.4, 'back.out(2)')} color={AMARILLO} brillo={0.5} /><Confeti t={u + 0.4} c={[0, 0, 0]} ancho={9} alto={6} n={170} e={0.13} /></>, entra: 'corte'},
  casco_bal: {cam: (u, d) => { const k = gs(u, 0, d, 'sine.inOut'); return {p: ruta([[3.1, 0.7, 2.6], [1.9, 0.75, 3.2], [-0.5, 1.1, 3.9], [-2.3, 1.3, 4.4]], k), m: [mix(0.25, 0, k), mix(0.72, 1.1, k), mix(0.7, 0, k)], fov: mix(34, 44, k), giro: mix(0.1, 0, k)}; }, look: (u, d) => ({dof: 1, foco: mix(2.5, 4.2, u / d), rango: 0.5}), sol: () => ({radio: 7, dir: [-0.5, 0.9, 0.8]}),
    a3d: (u, d, t) => { const k = gs(u, 0, 0.8, 'expo.out'); return <>{campo([0, 0, 1], t)}<Casco eq="BAL" p={[mix(-9, 0, k), Y, 0]} rot={[0.04, mix(-5.4, 0.1, gs(u, 0, 1.3, 'power3.out')), mix(0.5, 0, k)]} ojos="#8a5cff" ojosI={4 * gs(u, 0.9, 0.5)} /><Mancha p={[0, 0.03, 0]} s={4} sombra op={0.8} /><pointLight position={[-3, 2.6, -2.4]} intensity={90} color="#7a4bff" /><pointLight position={[3, 1, 3]} intensity={14} color="#ffb48a" /></>; }, entra: 'latigo'},
  // rack focus: del festejo de Cincinnati a la envidia de Baltimore
  frente: {cam: (u, d) => ({p: [mix(-2.3, -1.9, u / d), 1.5, mix(5.2, 4.8, u / d)], m: [0.35, 1.25, 0], fov: 46}), look: (u, d) => ({dof: 1.1, foco: mix(8.4, 3.4, gs(u, d * 0.3, d * 0.35, 'power2.inOut')), rango: 0.7}), sol: () => ({radio: 9}),
    a3d: (u, d, t) => <>{campo([0, 0, 0], t)}<Casco eq="BAL" p={[-1.25, Y, 2]} rot={[0.05, 1.5 + 0.06 * mano(u * 3), 0]} ojos="#8a5cff" ojosI={4} /><Casco eq="CIN" p={[1.9, Y + 0.28 * Math.abs(Math.sin(u * 6.5)), -2.6]} rot={[0, -0.7 + 0.5 * Math.sin(u * 6.5), 0.15 * Math.sin(u * 6.5)]}><Gorrito /></Casco><Mancha p={[1.9, 0.03, -2.6]} s={4} sombra op={0.7} /><Mancha p={[-1.25, 0.03, 2]} s={4} sombra op={0.7} /><Confeti t={u + 1.4} c={[2, 0, -4]} ancho={7} alto={6} n={110} e={0.13} /></>, entra: 'corte'},
  choque: {cam: (u, d, t) => { const q = tc(t), h = t - G.impacto, k = gs(h, 0, 0.75, 'power1.inOut'); return h < 0 ? {p: [mix(0.6, 0, r(u, 0, 1)), 1.1, mix(9.6, 7.2, gs(u, 0, G.impacto - ini('choque'), 'power2.in'))], m: [0, 1.35, 0], fov: 50} : {p: [Math.sin(k * 0.75) * 7.6 + 0.16 * tiembla(h, 0, 0.5), mix(1.1, 1.9, k) + 0.16 * tiembla(h, 0, 0.5, 43), Math.cos(k * 0.75) * 7.6], m: [0, mix(1.35, 1.9, gs(q, 0.05, 0.6)), 0], fov: 50}; },
    look: (u, d, t) => { const h = t - G.impacto; return {dof: 0.5, foco: 7, rango: 2.4, bloom: 1.2, flash: [1, 0.95, 0.9, h > 0 ? 0.85 * (1 - r(h, 0, 0.16)) : 0], ca: h > 0 ? 0.016 * (1 - r(h, 0, 0.6)) : 0.002, rad: h < 0 ? 0.07 * r(h, -0.5, 0.5) : 0.1 * (1 - r(h, 0, 0.18))}; }, sol: () => ({radio: 10}),
    a3d: (u, d, t) => { const q = tc(t), a = G.impacto - ini('choque'), k = u < a ? gs(u, a * 0.45, a * 0.55, 'power3.in') : 1, atras = u < a ? -0.45 * Math.sin(Math.PI * cl((u - a * 0.15) / (a * 0.55))) : 0, reb = Math.max(0, q), x = mix(2.35, 1.12, k) + 0.9 * (1 - Math.exp(-reb * 4)) - atras, gv = Math.max(0, q);
      return <>{campo([0, 0, 1], t)}
        <Casco eq="BAL" p={[-x, Y + 0.25 * Math.sin(k * 9) * (1 - k), 0]} rot={[0, 1.57, -0.5 * k * (q < 0 ? 1 : 0.3) + 1.1 * (1 - Math.exp(-reb * 3))]} aplasta={q > 0 && q < 0.12 ? 1 - 0.13 * Math.sin((q / 0.12) * Math.PI) : 1} ojos="#8a5cff" ojosI={5} />
        <Casco eq="CIN" p={[x, Y + 0.5 * gv * (q > 0 ? 1 : 0) * Math.exp(-gv), 0]} rot={[0, -1.57, 0.25 * k - 1.3 * (1 - Math.exp(-reb * 3))]} aplasta={q > 0 && q < 0.12 ? 1 - 0.13 * Math.sin((q / 0.12) * Math.PI) : 1}>{q <= 0 ? <Gorrito /> : null}</Casco>
        {q > 0 ? <Gorrito p={[x + 1.2 * gv, 2.1 + 7.4 * gv - 7 * gv * gv, 0.5 * gv]} rot={[gv * 7, gv * 4, 0.3 - gv * 9]} /> : null}
        <Mancha p={[-x, 0.03, 0]} s={4} sombra op={0.75} /><Mancha p={[x, 0.03, 0]} s={4} sombra op={0.75} />
        <Onda p={[0, 1.2, 0]} u={q > 0 ? q * 1.3 + 0.02 : 0} R={8} vertical color="#ffd9a8" d={1.1} /><Onda p={[0, 0.09, 0]} u={q > 0 ? q + 0.02 : 0} R={12} color="#ff8a4a" d={1} /><Chispas p={[0, 1.25, 0]} u={q * 1.6} n={150} v={11} /><Destello p={[0, 1.25, 0.2]} s={9 * (1 - r(q, 0, 0.3))} color="#ffd9a8" op={q > 0 ? 1 - r(q, 0, 0.3) : 0} i={3} />
        <pointLight position={[-4, 3, -2]} intensity={70} color="#7a4bff" /><pointLight position={[4, 3, -2]} intensity={70} color="#ff7a30" /></>; }, entra: 'corte'},
};
export {Gorrito};
