// Casco realista modelado por código (carcasa por campos de distancia). Colores de equipo e iniciales; sin logotipos oficiales.
import {useMemo} from 'react';
import * as THREE from 'three';
import {campo, mallar, type Prim} from './sdf';
import {EQ as DIS, type Eq} from '../equipos';
export type {Eq};

let CARCASA: THREE.BufferGeometry | null = null;
const carcasa = () => {
  if (CARCASA) return CARCASA;
  const P = (x: Partial<Prim> & Pick<Prim, 'a'>): Prim => ({hueso: 'c', color: '#fff', ...x}) as Prim;
  const f = campo([
    P({a: [0, 0, -0.02], e: [0.97, 1.0, 1.15], k: 0.05}),
    P({a: [0, -0.42, -0.5], e: [0.86, 0.62, 0.72], k: 0.25}),
    P({a: [0.66, -0.55, 0.28], e: [0.3, 0.42, 0.5], k: 0.22}),
    P({a: [-0.66, -0.55, 0.28], e: [0.3, 0.42, 0.5], k: 0.22}),
    P({a: [0, -0.06, 0], e: [0.87, 0.9, 1.04], resta: true, k: 0.03}),
    P({a: [0, -0.46, -0.45], e: [0.7, 0.5, 0.56], resta: true, k: 0.1}),
    P({a: [0.58, -0.56, 0.28], e: [0.2, 0.36, 0.4], resta: true, k: 0.1}),
    P({a: [-0.58, -0.56, 0.28], e: [0.2, 0.36, 0.4], resta: true, k: 0.1}),
    P({a: [0, -0.6, 1.02], e: [0.6, 0.66, 0.62], resta: true, k: 0.06}),
    P({a: [0, -2.02, 0.55], e: [2.4, 1.12, 1.6], resta: true, k: 0.05}),
    P({a: [0.93, -0.3, 0.12], e: [0.12, 0.085, 0.085], resta: true, k: 0.02}),
    P({a: [-0.93, -0.3, 0.12], e: [0.12, 0.085, 0.085], resta: true, k: 0.02}),
    P({a: [0.2, 0.93, -0.25], e: [0.05, 0.12, 0.16], resta: true, k: 0.02}),
    P({a: [-0.2, 0.93, -0.25], e: [0.05, 0.12, 0.16], resta: true, k: 0.02}),
  ]);
  const {pos, nor, idx} = mallar(f, [-1.12, -1.15, -1.3], [1.12, 1.12, 1.3], 0.036);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return (CARCASA = g);
};

const ESC = 2.4;
const letras = (eq: Eq) => {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d')!; const d = DIS[eq];
  g.font = `${eq.length > 2 ? 270 : 350}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.translate(512 + 105, 512 - 85); g.transform(1, 0, -0.16, 1, 0, 0);
  g.lineWidth = 30; g.strokeStyle = d.borde; g.strokeText(eq, 0, 0); g.fillStyle = d.letras; g.fillText(eq, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const pintura = (eq: Eq) => {
  const d = DIS[eq];
  const m = new THREE.MeshPhysicalMaterial({color: '#fff', metalness: d.metal, roughness: d.rug, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide});
  const u = {uC: {value: new THREE.Color(d.casco)}, uF: {value: new THREE.Color(d.franja)}, uB: {value: new THREE.Color(d.filete)}, uL: {value: letras(eq)}};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform vec3 uC;uniform vec3 uF;uniform vec3 uB;uniform sampler2D uL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool dentro = dot(normalize(vNo), normalize(vP-vec3(0.,-.2,0.))) < 0.0;
        vec3 col = uC; float ax = abs(vP.x);
        float arriba = smoothstep(-.05,.1,vP.y+vP.z*.35+.15);
        col = mix(col, uF, (1.-smoothstep(.078,.086,ax))*arriba);
        col = mix(col, uB, (smoothstep(.095,.1,ax)-smoothstep(.125,.13,ax))*arriba);
        vec4 l = texture2D(uL, vec2(.5 - sign(vP.x)*vP.z/${ESC.toFixed(1)}, vP.y/${ESC.toFixed(1)}+.5));
        if (ax > .4) col = mix(col, l.rgb, l.a);
        if (dentro) col = vec3(.022);
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (dentro) roughnessFactor = .95;');
  };
  m.customProgramCacheKey = () => 'casco';
  return m;
};

const tubo = (pts: [number, number, number][], rr = 0.034) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.3), 48, rr, 12, false);
let BARRAS: THREE.BufferGeometry[] | null = null;
const careta = () => {
  if (BARRAS) return BARRAS;
  const arco = (y: number, rx: number, rz: number, z0: number, ang: number) => Array.from({length: 17}, (_, i) => { const a = -ang + (i / 16) * ang * 2; return [Math.sin(a) * rx, y, z0 + Math.cos(a) * rz] as [number, number, number]; });
  return (BARRAS = [
    tubo(arco(-0.06, 0.7, 0.55, 0.68, 1.15)), tubo(arco(-0.36, 0.62, 0.5, 0.72, 1.12)), tubo(arco(-0.62, 0.5, 0.42, 0.72, 1)), tubo(arco(-0.84, 0.32, 0.28, 0.78, 0.95)),
    tubo([[0, -0.06, 1.23], [0, -0.36, 1.22], [0, -0.62, 1.14], [0, -0.84, 1.06]]),
    ...[1, -1].flatMap((s) => [
      tubo([[0.33 * s, -0.06, 1.16], [0.3 * s, -0.36, 1.15], [0.24 * s, -0.62, 1.08], [0.15 * s, -0.84, 1.03]]),
      tubo([[0.64 * s, -0.06, 0.95], [0.7 * s, -0.3, 0.88], [0.6 * s, -0.62, 0.86]]),
    ]),
  ]);
};

const MATS: Partial<Record<Eq, {p: THREE.Material; m: THREE.Material}>> = {};
/** pasada previa solo de profundidad: evita calcular pintura que luego queda tapada */
const PRE = new THREE.MeshBasicMaterial({colorWrite: false, side: THREE.DoubleSide});
const GOMA = new THREE.MeshStandardMaterial({color: '#151517', roughness: 0.85});
const CLIP = new THREE.MeshStandardMaterial({color: '#d8dde3', metalness: 0.8, roughness: 0.3});
const HULE = new THREE.MeshPhysicalMaterial({color: '#f2f2f2', roughness: 0.3, clearcoat: 1});

export type PropsCasco = {eq: Eq; p?: [number, number, number]; rot?: [number, number, number]; s?: number; aplasta?: number; nariz?: number; ojos?: string; ojosI?: number};
export const Casco: React.FC<PropsCasco> = ({eq, p = [0, 0, 0], rot = [0, 0, 0], s = 1, aplasta = 1, nariz = 0, ojos, ojosI = 1}) => {
  const geo = useMemo(carcasa, []);
  const mat = (MATS[eq] ??= {p: pintura(eq), m: new THREE.MeshStandardMaterial({color: DIS[eq].mascara, metalness: 0.35, roughness: 0.22})});
  if (s < 0.002) return null;
  return (
    <group position={p} rotation={rot} scale={[s * (2 - aplasta), s * aplasta, s * (2 - aplasta)]}>
      <mesh geometry={geo} material={PRE} renderOrder={-1} /><mesh geometry={geo} material={mat.p} />
      {careta().map((b, i) => <mesh key={i} geometry={b} material={mat.m} />)}
      {/* fondo oscuro para que no se vea hueco */}
      <mesh position={[0, -0.12, -0.05]} scale={[0.72, 0.72, 0.8]}><sphereGeometry args={[1, 32, 24]} /><meshBasicMaterial color="#040506" /></mesh>
      {[1, -1].map((k) => (
        <group key={k}>
          <mesh position={[0.66 * k, -0.04, 0.93]} material={CLIP}><boxGeometry args={[0.1, 0.08, 0.07]} /></mesh>
          <mesh position={[0.62 * k, -0.6, 0.85]} material={CLIP}><boxGeometry args={[0.1, 0.08, 0.07]} /></mesh>
          <mesh position={[0.5 * k, -0.86, 0.72]} rotation={[0.3, k * 0.6, 0]} material={GOMA}><boxGeometry args={[0.04, 0.05, 0.42]} /></mesh>
          <mesh position={[0.62 * k, -0.5, 0.38]} scale={[0.12, 0.3, 0.32]} material={GOMA}><sphereGeometry args={[1, 20, 14]} /></mesh>
          {ojos ? <mesh position={[0.25 * k, -0.2, 0.78]} rotation={[0, 0, k * 0.45]} scale={[0.17, 0.065, 0.05]}><sphereGeometry args={[1, 20, 12]} /><meshBasicMaterial color={new THREE.Color(ojos).multiplyScalar(ojosI)} toneMapped={false} /></mesh> : null}
        </group>
      ))}
      <mesh position={[0, -0.98, 0.86]} scale={[0.17, 0.11, 0.12]} material={HULE}><sphereGeometry args={[1, 24, 16]} /></mesh>
      {nariz > 0.01 ? <mesh position={[0, -0.36, 1.4]} scale={0.27 * nariz}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#ff1322" roughness={0.18} clearcoat={1} emissive="#7a0008" /></mesh> : null}
    </group>
  );
};
