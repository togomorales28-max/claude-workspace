// Casco realista modelado en Blender (ver scripts/casco_blender.py). Colores de equipo e iniciales; sin logotipos oficiales.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile} from 'remotion';
import {EQ as DIS, type Eq} from '../equipos';
export type {Eq};

/** piezas del casco modeladas en Blender (scripts/casco_blender.py), con la oclusión ambiental guardada en los vértices */
const PIEZA: Record<string, THREE.BufferGeometry> = {};
export const cargarCasco = async () => { const g = await new GLTFLoader().loadAsync(staticFile('modelos/casco.glb')); g.scene.traverse((o) => { if (o instanceof THREE.Mesh) PIEZA[o.name] = o.geometry; }); };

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
  const m = new THREE.MeshPhysicalMaterial({color: '#fff', metalness: d.metal, roughness: d.rug, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true, side: THREE.DoubleSide});
  const u = {uC: {value: new THREE.Color(d.casco)}, uF: {value: new THREE.Color(d.franja)}, uB: {value: new THREE.Color(d.filete)}, uL: {value: letras(eq)}};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform vec3 uC;uniform vec3 uF;uniform vec3 uB;uniform sampler2D uL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool dentro = dot(normalize(vNo), normalize(vP-vec3(0.,-.2,0.))) < 0.0;
        vec3 col = uC; float ax = abs(vP.x);
        float arriba = 1.;
        col = mix(col, uF, (1.-smoothstep(.078,.086,ax))*arriba);
        col = mix(col, uB, (smoothstep(.095,.1,ax)-smoothstep(.125,.13,ax))*arriba);
        vec4 l = texture2D(uL, vec2(.5 - sign(vP.x)*vP.z/${ESC.toFixed(1)}, vP.y/${ESC.toFixed(1)}+.5));
        if (ax > .4) col = mix(col, l.rgb, l.a);
        if (dentro) col = vec3(.022);
        diffuseColor.rgb = col * mix(1., vColor.r, dentro ? 1. : .75);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (dentro) roughnessFactor = .95;');
  };
  m.customProgramCacheKey = () => 'casco';
  return m;
};

const MATS: Partial<Record<Eq, {p: THREE.Material; m: THREE.Material}>> = {};
/** pasada previa solo de profundidad: evita calcular pintura que luego queda tapada */
const PRE = new THREE.MeshBasicMaterial({colorWrite: false, side: THREE.DoubleSide});
const GOMA = new THREE.MeshStandardMaterial({color: '#1b1b1e', roughness: 0.6, vertexColors: true}), METAL = new THREE.MeshStandardMaterial({color: '#dfe3e8', metalness: 0.9, roughness: 0.25, vertexColors: true});
const HULE = new THREE.MeshPhysicalMaterial({color: '#f4f4f4', roughness: 0.35, clearcoat: 0.6, vertexColors: true}), TELA = new THREE.MeshStandardMaterial({color: '#1a1b1f', roughness: 0.95, vertexColors: true});

export type PropsCasco = {eq: Eq; p?: [number, number, number]; rot?: [number, number, number]; s?: number; aplasta?: number; nariz?: number; ojos?: string; ojosI?: number};
export const Casco: React.FC<PropsCasco> = ({eq, p = [0, 0, 0], rot = [0, 0, 0], s = 1, aplasta = 1, nariz = 0, ojos, ojosI = 1}) => {
  const mat = (MATS[eq] ??= {p: pintura(eq), m: new THREE.MeshStandardMaterial({color: DIS[eq].mascara, metalness: 0.25, roughness: 0.25, vertexColors: true})});
  if (s < 0.002) return null;
  return (
    <group position={p} rotation={rot} scale={[s * (2 - aplasta), s * aplasta, s * (2 - aplasta)]}>
      <mesh geometry={PIEZA.pintura} material={PRE} renderOrder={-1} /><mesh geometry={PIEZA.pintura} material={mat.p} />
      <mesh geometry={PIEZA.mascara} material={mat.m} /><mesh geometry={PIEZA.goma} material={GOMA} /><mesh geometry={PIEZA.metal} material={METAL} /><mesh geometry={PIEZA.blanco} material={HULE} /><mesh geometry={PIEZA.tela} material={TELA} />
      {/* fondo oscuro para que no se vea hueco */}
      <mesh position={[0, -0.12, -0.05]} scale={[0.72, 0.72, 0.8]}><sphereGeometry args={[1, 32, 24]} /><meshBasicMaterial color="#040506" /></mesh>
      {[1, -1].map((k) => (
        <group key={k}>
          {ojos ? <mesh position={[0.25 * k, -0.2, 0.78]} rotation={[0, 0, k * 0.45]} scale={[0.17, 0.065, 0.05]}><sphereGeometry args={[1, 20, 12]} /><meshBasicMaterial color={new THREE.Color(ojos).multiplyScalar(ojosI)} toneMapped={false} /></mesh> : null}
        </group>
      ))}
      {nariz > 0.01 ? <mesh position={[0, -0.36, 1.5]} scale={0.27 * nariz}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial color="#ff1322" roughness={0.18} clearcoat={1} emissive="#7a0008" /></mesh> : null}
    </group>
  );
};
