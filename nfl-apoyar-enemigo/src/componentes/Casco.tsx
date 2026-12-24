import {useMemo, type ReactNode} from 'react';
import * as THREE from 'three';
import type {Equipo} from '../data/equipos';

/** Casco original modelado por código: cáscara, borde, rejilla e iniciales. Sin logotipos oficiales. */

const EX = 0.86;
const EZ = 1.08;
const perfil = (y: number) => (y >= 0 ? Math.sqrt(Math.max(0, 1 - y * y)) : Math.pow(Math.max(0, 1 - Math.pow(-y / 1.32, 3)), 0.5));

/** contorno (z, y): de la frente, por la mandíbula, hasta la nuca */
const CONTORNO = new THREE.CatmullRomCurve3(
  [
    [1.03, 0.3], [0.86, 0.27], [0.62, 0.2], [0.46, 0.06], [0.4, -0.16], [0.44, -0.38], [0.56, -0.56], [0.6, -0.74],
    [0.46, -0.9], [0.16, -0.95], [-0.16, -0.9], [-0.44, -0.78], [-0.74, -0.7], [-1.03, -0.66],
  ].map(([z, y]) => new THREE.Vector3(0, y, z)),
  false, 'catmullrom', 0.5,
);
const PUNTOS = CONTORNO.getPoints(120);
const enSuperficie = (z: number, y: number, lado: number, f = 1) => {
  const r = perfil(y);
  const q = 1 - (z / (EZ * r)) ** 2;
  return new THREE.Vector3(lado * EX * r * Math.sqrt(Math.max(0, q)) * f, y * f, z * f);
};

let geoCascara: THREE.BufferGeometry | null = null;
const cascara = () => {
  if (geoCascara) return geoCascara;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 90; i++) {
    const a = -1.02 + (2.02 * i) / 90;
    const y = Math.sin((a * Math.PI) / 2);
    pts.push(new THREE.Vector2(Math.max(0.0001, perfil(y)), y));
  }
  const g = new THREE.LatheGeometry(pts, 128);
  g.scale(EX, 1, EZ);
  g.computeVertexNormals();
  return (geoCascara = g);
};

let mascara: THREE.CanvasTexture | null = null;
const S = 1024;
const ESC = 2.4;
const px = (z: number) => (z / ESC + 0.5) * S;
const py = (y: number) => (0.5 - y / ESC) * S;
const texMascara = () => {
  if (mascara) return mascara;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(px(1.2), py(1.2));
  g.lineTo(px(1.2), py(0.3));
  PUNTOS.forEach((p) => g.lineTo(px(p.z), py(p.y)));
  g.lineTo(px(-1.2), py(-0.66));
  g.lineTo(px(-1.2), py(1.2));
  g.fill();
  mascara = new THREE.CanvasTexture(c);
  mascara.minFilter = THREE.LinearFilter;
  mascara.generateMipmaps = false;
  return mascara;
};

const texLetras = (eq: Equipo) => {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, S, S);
  const cx = S / 2 + 40;
  const cy = py(0.2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${eq.id.length > 2 ? 228 : 300}px Anton`;
  g.save();
  g.translate(cx, cy);
  g.transform(1, 0, -0.14, 1, 0, 0);
  g.lineJoin = 'round';
  g.lineWidth = 26;
  g.strokeStyle = eq.franja === eq.letras ? 'rgba(0,0,0,0)' : eq.franja;
  g.strokeText(eq.id, 0, 0);
  g.fillStyle = eq.letras;
  g.fillText(eq.id, 0, 0);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
};

const material = (eq: Equipo, interior = false) => {
  const m = new THREE.MeshPhysicalMaterial({color: eq.casco, roughness: 0.34, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.12, side: interior ? THREE.BackSide : THREE.FrontSide, envMapIntensity: 0.6});
  const letras = texLetras(eq);
  const franja = new THREE.Color(eq.franja);
  m.onBeforeCompile = (s) => {
    s.uniforms.uMasc = {value: texMascara()};
    s.uniforms.uLet = {value: letras};
    s.uniforms.uFra = {value: franja};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform sampler2D uMasc;uniform sampler2D uLet;uniform vec3 uFra;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 uvM = vec2(vP.z/${ESC.toFixed(2)}+0.5, vP.y/${ESC.toFixed(2)}+0.5);
        if (texture2D(uMasc, uvM).r < 0.5) discard;
        float ax = abs(vP.x);
        float fw = fwidth(vP.x)*1.2;
        diffuseColor.rgb = mix(diffuseColor.rgb, uFra, 1.0 - smoothstep(0.105-fw, 0.105+fw, ax));
        vec2 uvL = vec2(0.539 + sign(vP.x)*(0.03 - vP.z/${ESC.toFixed(2)}), uvM.y);
        vec4 l = texture2D(uLet, uvL);
        if (ax > 0.3) diffuseColor.rgb = mix(diffuseColor.rgb, l.rgb, l.a);
        float oido = length(vec2(vP.z-0.08, vP.y+0.42));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015), 1.0 - smoothstep(0.075, 0.085, oido));
        ${interior ? 'diffuseColor.rgb = vec3(0.02);' : ''}`);
  };
  m.customProgramCacheKey = () => (interior ? 'casco-int' : 'casco');
  return m;
};

const tubo = (pts: THREE.Vector3[], r: number, cerrado = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, cerrado, 'centripetal'), 90, r, 10, cerrado);

let geoRejilla: THREE.BufferGeometry[] | null = null;
let geoBorde: THREE.BufferGeometry | null = null;
const rejilla = () => {
  if (geoRejilla) return geoRejilla;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const barra = (y0: number, z0: number, y1: number, z1: number, ancho = 0.84) =>
    [v(-ancho, y0, z0), v(-ancho * 0.86, mez(y0, y1, 0.5), mez(z0, z1, 0.5)), v(-0.4, y1, z1 - 0.06), v(0, y1, z1), v(0.4, y1, z1 - 0.06), v(ancho * 0.86, mez(y0, y1, 0.5), mez(z0, z1, 0.5)), v(ancho, y0, z0)];
  geoRejilla = [
    tubo(barra(-0.2, 0.34, -0.2, 1.4), 0.042),
    tubo(barra(-0.42, 0.4, -0.46, 1.44), 0.042),
    tubo(barra(-0.66, 0.46, -0.76, 1.36, 0.8), 0.046),
    ...[-0.3, 0.3].map((x) => tubo([v(x, -0.2, 1.36), v(x, -0.46, 1.4), v(x, -0.76, 1.32)], 0.036)),
    ...[-0.71, 0.71].map((x) => tubo([v(x * 1.02, 0.12, 0.62), v(x * 1.0, -0.2, 0.88), v(x * 0.98, -0.45, 0.93), v(x * 0.95, -0.71, 0.9)], 0.036)),
  ];
  return geoRejilla;
};
const mez = (a: number, b: number, k: number) => a + (b - a) * k;
const borde = () => {
  if (geoBorde) return geoBorde;
  const der = PUNTOS.filter((_, i) => i % 3 === 0).map((p) => enSuperficie(p.z, p.y, 1));
  const izq = [...der].reverse().map((p) => new THREE.Vector3(-p.x, p.y, p.z));
  const curva = new THREE.CatmullRomCurve3([...der, ...izq.slice(1, -1)], true, 'centripetal');
  return (geoBorde = new THREE.TubeGeometry(curva, 260, 0.026, 8, true));
};

export type Pose = {x: number; y: number; z?: number; rx?: number; ry: number; rz?: number; s: number};

export const Casco: React.FC<{equipo: Equipo; pose: Pose; children?: ReactNode}> = ({equipo, pose, children}) => {
  const mat = useMemo(() => material(equipo), [equipo]);
  const dentro = useMemo(() => material(equipo, true), [equipo]);
  const reja = useMemo(() => new THREE.MeshStandardMaterial({color: equipo.rejilla, roughness: 0.3, metalness: 0.35}), [equipo]);
  if (pose.s <= 0.001) return null;
  return (
    <group position={[pose.x, pose.y, pose.z ?? 0]} rotation={[pose.rx ?? 0, pose.ry, pose.rz ?? 0]} scale={pose.s}>
      <mesh geometry={cascara()} material={mat} />
      <mesh geometry={cascara()} material={dentro} />
      <mesh geometry={borde()}><meshStandardMaterial color="#141414" roughness={0.6} /></mesh>
      <mesh scale={[0.7, 0.8, 0.86]} position={[0, 0.02, -0.06]}><sphereGeometry args={[1, 40, 30]} /><meshBasicMaterial color="#060606" /></mesh>
      {rejilla().map((g, i) => <mesh key={i} geometry={g} material={reja} />)}
      {children}
    </group>
  );
};

let geoQueso: THREE.BufferGeometry | null = null;
/** Cuña de queso 3D para el casco del "aficionado temporal". k: 0 = arriba, 1 = puesta. */
export const Queso: React.FC<{k: number}> = ({k}) => {
  if (!geoQueso) {
    const s = new THREE.Shape();
    s.moveTo(-0.85, -0.75); s.lineTo(0.85, -0.75); s.lineTo(0, 1.15); s.closePath();
    geoQueso = new THREE.ExtrudeGeometry(s, {depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4});
    geoQueso.rotateX(-Math.PI / 2);
    geoQueso.rotateY(Math.PI);
  }
  const hoyos: [number, number, number, number][] = [[0.62, 0.3, 0.2, 0.13], [0.42, 0.18, 0.62, 0.1], [0.72, 0.16, -0.2, 0.09], [-0.62, 0.3, 0.2, 0.13], [-0.42, 0.18, 0.62, 0.1], [-0.72, 0.16, -0.2, 0.09], [0.2, 0.54, 0.1, 0.13], [-0.25, 0.54, -0.35, 0.15], [0.35, 0.54, -0.4, 0.09]];
  return (
    <group position={[0, 0.86 + (1 - k) * 3, 0]} rotation={[-0.08, 0, 0.1 + (1 - k) * 1.5]}>
      <mesh geometry={geoQueso}><meshPhysicalMaterial color="#ffc21f" roughness={0.5} clearcoat={0.3} /></mesh>
      {hoyos.map(([x, y, z, r], i) => <mesh key={i} position={[x * 0.98, y, z]} scale={y > 0.5 ? [1, 0.25, 1] : [0.35, 1, 1]}><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color="#c98500" roughness={0.8} /></mesh>)}
    </group>
  );
};
