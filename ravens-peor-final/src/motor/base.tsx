// Cámara, texto 3D en Anton, lienzos y luces compartidas.
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Font} from 'three/examples/jsm/loaders/FontLoader.js';
import {TTFLoader} from 'three/examples/jsm/loaders/TTFLoader.js';
import {TextGeometry} from 'three/examples/jsm/geometries/TextGeometry.js';
import {staticFile} from 'remotion';
import {azar, type V} from '../lib';

export const Cam: React.FC<{p: V; m: V; fov?: number; giro?: number; sube?: number}> = ({p, m, fov = 40, giro = 0, sube = 130}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const d = new THREE.Vector3(m[0] - p[0], m[1] - p[1], m[2] - p[2]).normalize(), cenital = Math.abs(d.y) > 0.995;
  c.up.set(cenital ? Math.sin(giro) : 0, cenital ? 0 : 1, cenital ? -Math.cos(giro) : 0); c.position.set(...p); c.lookAt(...m); if (!cenital) c.rotateZ(giro);
  c.setViewOffset(1080, 1920, 0, sube, 1080, 1920); c.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * 1.16) * 180) / Math.PI; c.near = 0.12; c.far = 1700; c.updateProjectionMatrix(); c.updateMatrixWorld(); return null;
};
export const lienzo = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep = false, aniso = 4) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const memo = new Map<string, unknown>();
/** recurso único para todo el video (geometrías, materiales, texturas) */
export const uno = <X,>(k: string, f: () => X): X => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as X; };

let FUENTE: Font;
export const cargarFuente = async () => { FUENTE = new Font((await new TTFLoader().loadAsync(staticFile('fonts/anton.ttf'))) as never); };
export const geoTexto = (s: string, grosor = 0.3) => uno(`tx:${s}:${grosor}`, () => { const g = new TextGeometry(s, {font: FUENTE, size: 1, depth: grosor, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 3}); g.center(); return g; });
/** letras con volumen: cara satinada y costado metálico */
export const Texto3D: React.FC<{s: string; p?: V; rot?: V; e?: number | V; color?: string; lado?: string; brillo?: number; grosor?: number; metal?: number; rug?: number; sombra?: boolean; op?: number}> = ({s, p = [0, 0, 0], rot = [0, 0, 0], e = 1, color = '#fff6e6', lado = '#2a2a30', brillo = 0.1, grosor = 0.3, metal = 0.35, rug = 0.28, sombra = true, op = 1}) => {
  if ((typeof e === 'number' ? e : e[0]) < 0.003 || op < 0.01) return null;
  return <mesh geometry={geoTexto(s, grosor)} position={p} rotation={rot} scale={e} castShadow={sombra}>
    <meshStandardMaterial attach="material-0" color={color} metalness={metal} roughness={rug} emissive={color} emissiveIntensity={brillo} transparent={op < 1} opacity={op} />
    <meshStandardMaterial attach="material-1" color={lado} metalness={0.9} roughness={0.25} emissive={color} emissiveIntensity={brillo * 0.12} transparent={op < 1} opacity={op} />
  </mesh>;
};
const texBrillo = () => uno('brillo', () => lienzo(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.15, 'rgba(255,255,255,.6)'); q.addColorStop(0.45, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
export const Destello: React.FC<{p: V; s: number | V; color?: string; op?: number; i?: number}> = ({p, s, color = '#fff', op = 1, i = 1}) => op <= 0.003 ? null :
  <sprite position={p} scale={s}><spriteMaterial map={texBrillo()} color={new THREE.Color(color).multiplyScalar(i)} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
/** mancha suave sobre el piso: luz (aditiva) o sombra de contacto */
export const Mancha: React.FC<{p: V; s: number | V; color?: string; op?: number; sombra?: boolean}> = ({p, s, color = '#fff', op = 1, sombra}) => op <= 0.003 ? null :
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={s}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={texBrillo()} color={sombra ? '#000' : color} transparent opacity={op} depthWrite={false} blending={sombra ? THREE.NormalBlending : THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-2} /></mesh>;

/** estudio de softboxes para los reflejos de la pintura y el metal */
export const Entorno: React.FC<{i?: number}> = ({i = 1}) => {
  const {gl, scene} = useThree();
  scene.environment = uno('env', () => {
    const e = new THREE.Scene(); e.background = new THREE.Color('#0a0b10');
    const caja = (p: V, w: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
    for (let k = -3; k <= 3; k++) caja([k * 2.4, 8, -2 + Math.abs(k)], 1.5, 0.8, '#fff6e6', 16); // torres del estadio
    caja([-8, 2.5, 4], 1.4, 8, '#ffb48a', 7); caja([8, 2, 3], 1.4, 8, '#b6a0ff', 7); caja([0, 1.5, -9], 14, 1.4, '#ffd9b0', 4); caja([3, 4, 9], 4, 1, '#fff2dd', 5); caja([0, -8, 0], 16, 16, '#10220f', 1);
    const pm = new THREE.PMREMGenerator(gl), x = pm.fromScene(e, 0.015).texture; pm.dispose(); return x;
  });
  scene.environmentIntensity = i; return null;
};
/** luz principal con sombra que sigue al sujeto */
export const Sol: React.FC<{m?: V; dir?: V; i?: number; color?: string; radio?: number}> = ({m = [0, 0, 0], dir = [-0.5, 1, 0.45], i = 2.6, color = '#fff3df', radio = 14}) => {
  const L = uno('sol', () => { const l = new THREE.DirectionalLight(); l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 5; return l; });
  L.intensity = i; L.color.set(color); L.position.set(m[0] + dir[0] * 40, m[1] + dir[1] * 40, m[2] + dir[2] * 40); L.target.position.set(...m); const c = L.shadow.camera; if (c.right !== radio) { c.left = c.bottom = -radio; c.right = c.top = radio; c.near = 1; c.far = 110; c.updateProjectionMatrix(); }
  return <><primitive object={L} /><primitive object={L.target} /></>;
};
/** chispas, confeti o esquirlas deterministas: una sola geometría instanciada */
const TMP = new THREE.Object3D(), COL = new THREE.Color();
export const Lluvia: React.FC<{n: number; t: number; fn: (i: number, t: number, o: THREE.Object3D) => string | null; geo?: 'plano' | 'bola' | 'caja'; i?: number; luz?: boolean}> = ({n, t, fn, geo = 'plano', i = 1, luz}) => {
  return <instancedMesh args={[undefined, undefined, n]} frustumCulled={false} ref={(m) => { if (!m) return; for (let k = 0; k < n; k++) { TMP.position.set(0, 0, 0); TMP.rotation.set(0, 0, 0); TMP.scale.setScalar(1); const c = fn(k, t, TMP); if (!c) TMP.scale.setScalar(0); else m.setColorAt(k, COL.set(c).multiplyScalar(i)); TMP.updateMatrix(); m.setMatrixAt(k, TMP.matrix); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }}>
    {geo === 'plano' ? <planeGeometry args={[1, 1]} /> : geo === 'bola' ? <icosahedronGeometry args={[1, 1]} /> : <boxGeometry args={[1, 1, 1]} />}
    {luz ? <meshBasicMaterial side={THREE.DoubleSide} /> : <meshStandardMaterial side={THREE.DoubleSide} roughness={0.45} metalness={0.2} />}
  </instancedMesh>;
};
/** confeti que cae con aleteo */
export const Confeti: React.FC<{t: number; n?: number; c?: V; ancho?: number; alto?: number; colores?: string[]; e?: number}> = ({t, n = 260, c = [0, 0, 0], ancho = 14, alto = 12, colores = ['#fb4f14', '#fff6e6', '#111', '#ff7a3c'], e = 0.16}) => t <= 0 ? null :
  <Lluvia n={n} t={t} fn={(i, u, o) => { const v = 2.2 + azar(i) * 2, y = alto * (0.9 + azar(i + 9) * 0.9) - v * u; if (y < 0.02) return null; o.position.set(c[0] + (azar(i + 1) - 0.5) * ancho + Math.sin(u * 2 + i) * 0.5, c[1] + y, c[2] + (azar(i + 2) - 0.5) * ancho); o.rotation.set(u * (3 + azar(i) * 5) + i, u * 2 + i, i); o.scale.set(e, e * 0.6, 1); return colores[i % colores.length]; }} />;
