import {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import tipo from 'three/examples/fonts/helvetiker_bold.typeface.json';
import {azar} from '../lib';
import {ruido3} from './sdf';

type V = [number, number, number];
export const Cam: React.FC<{p: V; m?: V; fov?: number; giro?: number}> = ({p, m = [0, 0, 0], fov = 40, giro = 0}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  c.position.set(...p); c.up.set(Math.sin(giro), Math.cos(giro), 0); c.lookAt(...m); c.fov = fov; c.near = 0.1; c.far = 200; c.updateProjectionMatrix();
  return null;
};

/** Estudio fotográfico: softboxes sobre negro, para reflejos de producto en la pintura */
let ENV: THREE.Texture | null = null;
export const Entorno: React.FC<{i?: number}> = ({i = 1}) => {
  const {gl, scene} = useThree();
  if (!ENV) {
    const e = new THREE.Scene(); e.background = new THREE.Color('#0b0f16');
    const caja = (p: V, w: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
    caja([0, 9, 2], 9, 4, '#ffffff', 9); caja([-8, 3, 4], 2, 9, '#dfeaff', 8); caja([8, 2, 3], 1.6, 9, '#ffffff', 7); caja([0, 1, -9], 12, 2, '#9fc4ff', 4); caja([3, 4, 9], 5, 1.2, '#fff2dd', 4); caja([0, -8, 0], 14, 14, '#1a2230', 1);
    const pm = new THREE.PMREMGenerator(gl); ENV = pm.fromScene(e, 0.02).texture; pm.dispose();
  }
  scene.environment = ENV; scene.environmentIntensity = i;
  return null;
};
export const Luces: React.FC<{a?: string; b?: string; i?: number}> = ({a = '#ffffff', b = '#6aa8ff', i = 1}) => (
  <><directionalLight position={[-3, 6, 6]} intensity={1.6 * i} color={a} /><directionalLight position={[5, 2, -5]} intensity={3.2 * i} color={b} /><directionalLight position={[-6, 0, -3]} intensity={1.8 * i} color={b} /></>
);

const FUENTE = new FontLoader().parse(tipo as never);
const TX = new Map<string, THREE.BufferGeometry>();
const texto = (s: string) => {
  if (!TX.has(s)) { const g = new TextGeometry(s, {font: FUENTE, size: 1, depth: 0.28, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4}); g.center(); TX.set(s, g); }
  return TX.get(s)!;
};
export const Texto3D: React.FC<{s: string; p?: V; rot?: V; e?: number; color?: string; brillo?: number; metal?: number}> = ({s, p = [0, 0, 0], rot = [0, 0, 0], e = 1, color = '#ffd60a', brillo = 0.15, metal = 0.25}) =>
  e < 0.002 ? null : <mesh geometry={texto(s)} position={p} rotation={rot} scale={e}><meshPhysicalMaterial color={color} metalness={metal} roughness={0.25} clearcoat={1} emissive={color} emissiveIntensity={brillo} /></mesh>;

/** Balón */
let BALON: THREE.BufferGeometry | null = null;
export const Balon: React.FC<{p: V; rot?: V; s?: number}> = ({p, rot = [0, 0, 0], s = 1}) => {
  BALON ??= new THREE.LatheGeometry(Array.from({length: 41}, (_, i) => { const y = -1 + i / 20; return new THREE.Vector2(0.6 * Math.max(0, 1 - y * y) ** 0.72 + 0.0001, y); }), 40);
  return (
    <group position={p} rotation={rot} scale={s}>
      <mesh geometry={BALON}><meshStandardMaterial color="#7a3b1a" roughness={0.6} side={THREE.DoubleSide} /></mesh>
      {[0.62, -0.62].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.425, 0.035, 8, 40]} /><meshStandardMaterial color="#fff" /></mesh>)}
      <mesh position={[0, 0, 0.6]}><boxGeometry args={[0.05, 0.7, 0.05]} /><meshStandardMaterial color="#fff" /></mesh>
      {[-0.27, -0.13, 0, 0.13, 0.27].map((y) => <mesh key={y} position={[0, y, 0.6]}><boxGeometry args={[0.22, 0.045, 0.06]} /><meshStandardMaterial color="#fff" /></mesh>)}
    </group>
  );
};

const lienzo = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let HUMO: THREE.Texture | null = null, BRILLO: THREE.Texture | null = null, PUBLICO: THREE.Texture | null = null;
const CAMPOS: Record<string, THREE.Texture> = {};
const texHumo = () => (HUMO ??= lienzo(256, 256, (g) => {
  // volutas: ruido fractal deformado con borde suave
  const fbm = (x: number, y: number) => ruido3(x, y, 1.7) * 0.55 + ruido3(x * 2.1, y * 2.1, 5.2) * 0.28 + ruido3(x * 4.3, y * 4.3, 9.1) * 0.17;
  const im = g.createImageData(256, 256); const v = new Float32Array(65536); let lo = 9, hi = -9;
  for (let i = 0; i < 65536; i++) { const x = (i % 256) / 256, y = Math.floor(i / 256) / 256, q = fbm(x * 3 + 7, y * 3 + 3); v[i] = fbm(x * 4.5 + q * 1.8, y * 4.5 - q * 1.8); lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); }
  for (let i = 0; i < 65536; i++) { const x = (i % 256) / 127.5 - 1, y = Math.floor(i / 256) / 127.5 - 1, d = Math.max(0, 1 - Math.hypot(x, y)), n = (v[i] - lo) / (hi - lo); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255 * Math.min(1, d * 2.2) ** 1.4 * Math.max(0, Math.min(1, (n - 0.28) * 2)); }
  g.putImageData(im, 0, 0);
}));
const texBrillo = () => (BRILLO ??= lienzo(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.18, 'rgba(255,255,255,.65)'); q.addColorStop(0.5, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

export const Humo: React.FC<{t: number; n?: number; colores?: string[]; op?: number; radio?: number; y?: number; alto?: number; e?: number}> = ({t, n = 26, colores = ['#46ff7e', '#a45cff'], op = 0.62, radio = 2.2, y = -1.4, alto = 3, e = 2.4}) => (
  <>{Array.from({length: n}, (_, i) => {
    const v = 0.16 + azar(i + 7) * 0.16, k = (t * v + azar(i)) % 1, a = azar(i + 31) * 6.283 + t * (0.25 + azar(i) * 0.3), R = radio * (0.55 + 0.6 * azar(i + 3)) * (0.8 + k * 0.5);
    return <sprite key={i} position={[Math.cos(a) * R, y + k * alto, Math.sin(a) > 0 ? Math.max(1.5, Math.sin(a) * R) : Math.min(-1.5, Math.sin(a) * R)]} scale={e * (0.7 + k * 0.9)}><spriteMaterial map={texHumo()} color={colores[i % colores.length]} transparent opacity={op * Math.sin(Math.PI * k)} depthWrite={false} rotation={azar(i) * 6 + t * (azar(i + 9) - 0.5)} /></sprite>;
  })}</>
);
export const Destello: React.FC<{p: V; s: number; color?: string; op?: number}> = ({p, s, color = '#fff', op = 1}) => op <= 0.003 ? null :
  <sprite position={p} scale={s}><spriteMaterial map={texBrillo()} color={color} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;

/** Piso oscuro con charco de luz */
export const Piso: React.FC<{y?: number; color?: string; op?: number; s?: number}> = ({y = -1.12, color = '#5b8cff', op = 0.5, s = 9}) => (
  <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s, s]} /><meshBasicMaterial map={texBrillo()} color={color} transparent opacity={op} depthWrite={false} /></mesh>
);
export const Sombra: React.FC<{p: V; s?: number; op?: number}> = ({p, s = 2.8, op = 0.75}) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s, s]} /><meshBasicMaterial map={texBrillo()} color="#000" transparent opacity={op} depthWrite={false} /></mesh>
);

/** Estadio de noche. 1 unidad = 1 yarda; postes en z = 0, el campo va hacia +z */
export const Estadio: React.FC<{postes?: boolean; zona?: string; color?: string}> = ({postes = true, zona = 'KANSAS CITY', color = '#a80f20'}) => {
  const campoTex = (CAMPOS[zona + color] ??= lienzo(1024, 2048, (g) => {
    for (let y = 0; y < 14; y++) { g.fillStyle = y % 2 ? '#1d6b2f' : '#237a37'; g.fillRect(0, (y * 2048) / 14, 1024, 2048 / 14 + 1); }
    g.fillStyle = color; g.fillRect(0, 0, 1024, 292); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 288, 1024, 10);
    for (let i = 1; i < 13; i++) { const y = 293 + i * 146; g.fillRect(0, y, 1024, 5); g.font = '88px Anton'; g.textAlign = 'center'; if (i % 2 === 0) { g.fillText(String(i * 5), 200, y - 12); g.fillText(String(i * 5), 824, y - 12); } }
    for (let i = 1; i < 60; i++) for (const x of [400, 610]) g.fillRect(x, 293 + i * 29.2, 16, 3);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '190px Anton'; g.textAlign = 'center'; g.fillText(zona, 512, 232, 900);
  }));
  PUBLICO ??= lienzo(1024, 256, (g) => { g.fillStyle = '#070b12'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 9000; i++) { const q = azar(i * 3.3); g.fillStyle = `rgba(${150 + q * 105},${q > 0.72 ? 190 : 22 + q * 40},${q > 0.72 ? 170 : 30 + q * 30},${0.2 + azar(i) * 0.5})`; g.fillRect(azar(i + 0.5) * 1024, azar(i + 0.7) * 256, 3, 4); } });
  const tubos = useMemo(() => [[[0, -0.1, -0.6], [0, 1.6, -0.6], 0.16], [[0, 1.6, -0.6], [0, 3.33, 0], 0.16], [[-3.08, 3.33, 0], [3.08, 3.33, 0], 0.13], [[-3.08, 3.33, 0], [-3.08, 13, 0], 0.11], [[3.08, 3.33, 0], [3.08, 13, 0], 0.11]] as [V, V, number][], []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 25]}><planeGeometry args={[53, 70]} /><meshStandardMaterial map={campoTex} roughness={0.95} envMapIntensity={0.25} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 20]}><planeGeometry args={[160, 160]} /><meshStandardMaterial color="#0c2a15" roughness={1} envMapIntensity={0.1} /></mesh>
      <mesh position={[0, 13, -30]} rotation={[-0.35, 0, 0]}><planeGeometry args={[150, 26]} /><meshBasicMaterial map={PUBLICO} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 52, 13, 15]} rotation={[0, -s * 1.35, 0]}><planeGeometry args={[110, 26]} /><meshBasicMaterial map={PUBLICO} /></mesh>)}
      {[-34, -17, 17, 34].map((x) => <group key={x}><Destello p={[x, 32, -29]} s={26} color="#cfe2ff" op={0.75} /><Destello p={[x, 32, -28.5]} s={8} /></group>)}
      {postes ? tubos.map(([a, b, R], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return <mesh key={i} position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())}><cylinderGeometry args={[R, R, d.length(), 14]} /><meshStandardMaterial color="#ffd21f" emissive="#7a5c00" roughness={0.4} /></mesh>; }) : null}
    </>
  );
};

/** Eslabones de cadena en anillo alrededor del casco; k = 0 entera, k>0 revienta */
export const Cadena: React.FC<{k: number; giro: number; y?: number; incl?: number; R?: number}> = ({k, giro, y = 0, incl = 0.3, R = 1.62}) => (
  <group rotation={[incl, giro, incl * 0.5]} position={[0, y, 0]}>
    {Array.from({length: 26}, (_, i) => { const a = (i / 26) * Math.PI * 2, q = R + k * (2.5 + azar(i) * 4); return (
      <mesh key={i} position={[Math.cos(a) * q, k * (azar(i + 5) * 4 - 1) - k * k * 3, Math.sin(a) * q]} rotation={[i % 2 ? Math.PI / 2 : 0, -a + Math.PI / 2, k * 9 * (azar(i) - 0.5)]} scale={[1.45, 1, 1]}><torusGeometry args={[0.15, 0.05, 10, 20]} /><meshStandardMaterial color="#aab3bd" metalness={0.95} roughness={0.28} /></mesh>); })}
  </group>
);
export const Nube: React.FC<{p: V; s: number; g: number}> = ({p, s, g}) => <sprite position={p} scale={s}><spriteMaterial map={texHumo()} color="#8d98a6" transparent opacity={0.75} depthWrite={false} rotation={g} /></sprite>;

/** Trofeo original (no réplica del oficial): balón plateado sobre columna estriada */
let COL: THREE.BufferGeometry | null = null;
const PLATA = new THREE.MeshPhysicalMaterial({color: '#dfe5ec', metalness: 1, roughness: 0.16, clearcoat: 0.6});
const PLATA2 = new THREE.MeshPhysicalMaterial({color: '#aab4c0', metalness: 1, roughness: 0.3});
let BAL2: THREE.BufferGeometry | null = null;
export const Trofeo: React.FC<{p?: V; s?: number; giro?: number; incl?: number; apagado?: number}> = ({p = [0, 0, 0], s = 1, giro = 0, incl = 0, apagado = 0}) => {
  COL ??= new THREE.LatheGeometry([[0.62, 0], [0.62, 0.1], [0.5, 0.14], [0.46, 0.2], [0.27, 0.5], [0.17, 1.0], [0.13, 1.45], [0.2, 1.52], [0.2, 1.57], [0.05, 1.62]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  BAL2 ??= new THREE.LatheGeometry(Array.from({length: 41}, (_, i) => { const y = -1 + i / 20; return new THREE.Vector2(0.6 * Math.max(0, 1 - y * y) ** 0.72 + 0.0001, y); }), 40);
  if (s < 0.002) return null;
  const m = apagado > 0.5 ? NEGRO : PLATA, m2 = apagado > 0.5 ? NEGRO : PLATA2;
  return (
    <group position={p} rotation={[0, giro, incl]} scale={s}>
      <mesh geometry={COL} material={m} />
      {Array.from({length: 8}, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.25, 0.78, Math.sin(a) * 0.25]} rotation={[0, -a, 0.17]} material={m2}><boxGeometry args={[0.05, 1.15, 0.03]} /></mesh>; })}
      <group position={[0, 2.02, 0]} rotation={[0, 0, 1.12]} scale={0.72}>
        <mesh geometry={BAL2} material={m} />
        <mesh position={[0, 0, 0.6]} material={m2}><boxGeometry args={[0.05, 0.8, 0.05]} /></mesh>
        {[-0.27, -0.13, 0, 0.13, 0.27].map((y) => <mesh key={y} position={[0, y, 0.61]} material={m2}><boxGeometry args={[0.24, 0.045, 0.06]} /></mesh>)}
      </group>
    </group>
  );
};
const NEGRO = new THREE.MeshStandardMaterial({color: '#14171c', roughness: 0.6, metalness: 0.4});

/** Caja de mudanza */
let CARTON: THREE.Texture | null = null, ETIQ: THREE.Texture | null = null;
export const Caja: React.FC<{p?: V; rot?: V; s?: number; abre?: number; txt?: [string, string, string]}> = ({p = [0, 0, 0], rot = [0, 0, 0], s = 1, abre = 0, txt = ['REGALO DE GREEN BAY', 'CONTENIDO', 'NADA']}) => {
  CARTON ??= lienzo(512, 512, (g) => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${azar(i) > 0.5 ? '255,230,190' : '70,40,15'},.07)`; g.fillRect(azar(i + 0.3) * 512, azar(i + 0.6) * 512, 40 * azar(i + 0.9), 2); } });
  ETIQ ??= lienzo(1024, 720, (g) => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, 1024, 720); g.fillStyle = '#f5f1e6'; g.fillRect(110, 90, 804, 420); g.fillStyle = '#b3121f'; g.fillRect(110, 90, 804, 112); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '86px Anton'; g.fillText(txt[0], 512, 180); g.fillStyle = '#16181c'; g.font = '66px Anton'; g.fillText(txt[1], 512, 300); g.font = '124px Anton'; g.fillText(txt[2], 512, 450); g.strokeStyle = '#3b2610'; g.lineWidth = 9; g.strokeRect(780, 555, 110, 110); g.beginPath(); g.moveTo(835, 650); g.lineTo(835, 575); g.moveTo(805, 605); g.lineTo(835, 572); g.lineTo(865, 605); g.stroke(); });
  const L = (q: V, r2: V, a: [number, number]) => <mesh position={q} rotation={r2}><planeGeometry args={a} /><meshStandardMaterial map={CARTON} roughness={0.95} side={THREE.DoubleSide} envMapIntensity={0.5} /></mesh>;
  return (
    <group position={p} rotation={rot} scale={s}>
      <mesh position={[0, 0, 0.9]}><planeGeometry args={[2.6, 1.83]} /><meshStandardMaterial map={ETIQ} roughness={0.95} envMapIntensity={0.5} side={THREE.DoubleSide} /></mesh>
      {L([0, 0, -0.9], [0, 0, 0], [2.6, 1.83])}{L([-1.3, 0, 0], [0, Math.PI / 2, 0], [1.8, 1.83])}{L([1.3, 0, 0], [0, Math.PI / 2, 0], [1.8, 1.83])}{L([0, -0.915, 0], [Math.PI / 2, 0, 0], [2.6, 1.8])}
      <group position={[0, 0.915, 0.9]} rotation={[abre * 2.2, 0, 0]}>{L([0, 0, -0.45], [Math.PI / 2, 0, 0], [2.6, 0.9])}</group>
      <group position={[0, 0.915, -0.9]} rotation={[-abre * 2.2, 0, 0]}>{L([0, 0, 0.45], [Math.PI / 2, 0, 0], [2.6, 0.9])}</group>
    </group>
  );
};

/** Cancha táctica holográfica. x = yardas para la zona de anotación (0 = línea de gol), z = lateral */
let TACT: THREE.Texture | null = null;
export const CanchaTactica: React.FC = () => {
  TACT ??= lienzo(2048, 1024, (g) => {
    g.fillStyle = '#06131f'; g.fillRect(0, 0, 2048, 1024); const X = (y: number) => 2048 - ((y + 10) / 95) * 2048;
    g.fillStyle = 'rgba(214,20,42,.75)'; g.fillRect(X(0), 0, 2048 - X(0), 1024); g.save(); g.translate((X(0) + 2048) / 2, 512); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.font = '150px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CAMPEONATO', 0, 8); g.restore();
    for (let y = 0; y <= 85; y += 5) { g.fillStyle = y % 10 ? 'rgba(120,200,255,.28)' : 'rgba(170,225,255,.75)'; g.fillRect(X(y) - 2, 0, y % 10 ? 3 : 5, 1024); if (y % 10 === 0 && y) { g.fillStyle = 'rgba(200,235,255,.8)'; g.font = '84px Anton'; g.textAlign = 'center'; for (const v of [150, 940]) g.fillText(String(y > 50 ? 100 - y : y), X(y), v); } }
    g.fillStyle = 'rgba(150,215,255,.5)'; for (let y = 1; y < 85; y++) for (const v of [410, 600]) g.fillRect(X(y), v, 3, 14); g.strokeStyle = '#9fdcff'; g.lineWidth = 10; g.strokeRect(5, 5, 2038, 1014);
  });
  return <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[-37.5, 0, 0]}><planeGeometry args={[95, 47.5]} /><meshBasicMaterial map={TACT} toneMapped={false} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[-37.5, -0.3, 0]}><planeGeometry args={[240, 160]} /><meshBasicMaterial color="#020509" /></mesh></>;
};
export const Arco: React.FC<{a: V; b: V; h: number; k: number; color: string; R?: number}> = ({a, b, h, k, color, R = 0.28}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, h * 2, (a[2] + b[2]) / 2), new THREE.Vector3(...b)), 40, R, 8, false), [a.join(), b.join(), h, R]);
  g.setDrawRange(0, Math.floor(40 * k) * 48); return k <= 0 ? null : <mesh geometry={g}><meshBasicMaterial color={color} toneMapped={false} /></mesh>;
};

/** Cuña de queso para el casco */
let QUESO: THREE.BufferGeometry | null = null;
export const Queso: React.FC<{p?: V; rot?: V; s?: number}> = ({p = [0, 0, 0], rot = [0, 0, 0], s = 1}) => {
  QUESO ??= (() => { const f = new THREE.Shape(); f.moveTo(0, 1.15); f.lineTo(-1.05, -0.75); f.lineTo(1.05, -0.75); f.closePath();
    for (const [x, y, q] of [[-0.35, -0.3, 0.2], [0.4, -0.4, 0.15], [0.05, 0.3, 0.16]]) { const h = new THREE.Path(); h.absarc(x, y, q, 0, Math.PI * 2, false); f.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(f, {depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 20}); g.translate(0, 0, -0.25); g.rotateX(-Math.PI / 2); return g; })();
  return <group position={p} rotation={rot} scale={s}><mesh geometry={QUESO}><meshPhysicalMaterial color="#ffc21a" roughness={0.45} clearcoat={0.4} /></mesh><mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 3]} /><meshBasicMaterial color="#7a4a02" /></mesh></group>;
};
/** Sillón, botana y resplandor de la tele */
export const Sillon: React.FC<{p?: V; color?: string}> = ({p = [0, 0, 0], color = '#7a4a2c'}) => { const m = <meshStandardMaterial color={color} roughness={0.9} />; const B = (q: V, a: V, k: string) => <mesh key={k} position={q}><boxGeometry args={a} />{m}</mesh>;
  return <group position={p}>{B([0, -0.35, 0], [3.4, 0.5, 1.5], 'a')}{B([0, 0.45, -0.72], [3.4, 1.7, 0.4], 'r')}{B([-1.75, -0.05, 0.05], [0.42, 1.05, 1.6], 'i')}{B([1.75, -0.05, 0.05], [0.42, 1.05, 1.6], 'd')}{[-0.76, 0.76].map((x) => <mesh key={x} position={[x, -0.02, 0.08]}><boxGeometry args={[1.45, 0.22, 1.35]} /><meshStandardMaterial color="#935c38" roughness={0.9} /></mesh>)}</group>; };
/** Lentes oscuros a la medida del casco */
export const Lentes: React.FC = () => <>{[1, -1].map((k) => <mesh key={k} position={[0.31 * k, -0.2, 1.27]} rotation={[Math.PI / 2, 0, 0]} scale={[1.18, 1, 0.8]}><cylinderGeometry args={[0.27, 0.27, 0.06, 32]} /><meshPhysicalMaterial color="#050608" roughness={0.22} clearcoat={0.4} /></mesh>)}<mesh position={[0, -0.12, 1.28]}><boxGeometry args={[0.2, 0.05, 0.05]} /><meshStandardMaterial color="#111" /></mesh></>;
/** Corbata para el papá */
export const Corbata: React.FC<{p?: V; s?: number; rot?: V}> = ({p = [0, 0, 0], s = 1, rot = [0, 0, 0]}) => { const g = useMemo(() => { const f = new THREE.Shape(); f.moveTo(-0.16, 0); f.lineTo(0.16, 0); f.lineTo(0.3, -1.25); f.lineTo(0, -1.6); f.lineTo(-0.3, -1.25); f.closePath(); return new THREE.ExtrudeGeometry(f, {depth: 0.08, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3}); }, []);
  return <group position={p} rotation={rot} scale={s}><mesh geometry={g}><meshPhysicalMaterial color="#ffb81c" roughness={0.4} clearcoat={0.5} /></mesh><mesh position={[0, 0.08, 0.06]}><boxGeometry args={[0.36, 0.26, 0.2]} /><meshPhysicalMaterial color="#e29a08" roughness={0.4} /></mesh>{[-0.4, -0.75, -1.1].map((y) => <mesh key={y} position={[0, y, 0.13]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.46, 0.08, 0.02]} /><meshStandardMaterial color="#9c0f20" /></mesh>)}</group>; };
