import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Character, HERO, npcLook, npcPose, Pose} from './Character';
import {Avenue, BorderWall, Boxes, Cars, carSlots, Garita, H, Houses, Lights, Rain, Sky, StreetSign, Terrain, WALL_Z} from './World';
import {clamp, ease, easeOut, lerp, lerpV, rng, seg, textTex} from './util';
import T from './timeline.json';

type V = [number, number, number];
export const CamRig: React.FC<{pos: V; look: V; fov?: number; roll?: number; shake?: number; t?: number}> = ({pos, look, fov = 55, roll = 0, shake = 0, t = 0}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const sx = shake * (Math.sin(t * 91) * 0.6 + Math.sin(t * 57) * 0.4), sy = shake * (Math.cos(t * 83) * 0.6 + Math.sin(t * 41) * 0.4);
  cam.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  cam.up.set(0, 1, 0); cam.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.near = 0.1; cam.far = 3000;
  return null;
};
// piecewise eased camera keys: [time, pos, look, fov?]
type Key = [number, V, V, number?];
function camPath(keys: Key[], t: number) {
  if (t <= keys[0][0]) return {pos: keys[0][1], look: keys[0][2], fov: keys[0][3] ?? 55};
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0, l0, f0 = 55] = keys[i], [t1, p1, l1, f1 = 55] = keys[i + 1];
    if (t <= t1) { const k = ease((t - t0) / (t1 - t0)); return {pos: lerpV(p0, p1, k), look: lerpV(l0, l1, k), fov: lerp(f0, f1, k)}; }
  }
  const l = keys[keys.length - 1]; return {pos: l[1], look: l[2], fov: l[3] ?? 55};
}
const Env: React.FC<{fog: string; near?: number; far?: number}> = ({fog, near = 60, far = 520}) => <fog attach="fog" args={[fog, near, far]} />;

const run = (t: number, sp = 13, amp = 1): Pose => ({la: Math.sin(t * sp) * 1.1 * amp, ra: -Math.sin(t * sp) * 1.1 * amp, ll: -Math.sin(t * sp) * 0.9 * amp, rl: Math.sin(t * sp) * 0.9 * amp, y: Math.abs(Math.sin(t * sp)) * 0.35, lean: 0.25});
const idle = (t: number): Pose => ({la: Math.sin(t * 2) * 0.05, ra: -Math.sin(t * 2) * 0.05, y: Math.sin(t * 4) * 0.04, laz: 0.08, raz: 0.08});

/* ---------------- 1. INTRO ---------------- */
const NPC_SPOTS: [number, number, string][] = [[-5, -2, 'jump'], [5, -4, 'spin'], [7, 2, 'tpose'], [-3.5, -8, 'wave'], [3, -10, 'jacks'], [-11.5, -6, 'look'], [11.5, -1, 'nod'], [9, -13, 'dance'], [-7, -16, 'jump'], [1, -19, 'tpose'], [12, -22, 'spin'], [-12, 6, 'dance']];
const Intro: React.FC<{t: number}> = ({t}) => {
  const c = camPath([[0, [46, 75, 130], [0, 0, -90], 50], [2.9, [9, 7, 22], [0, 1.6, 0], 50], [5, [1.6, 1.9, 9.2], [0, 1.6, 3], 42]], t);
  const wx = -9 + Math.abs(((t * 0.45) % 2) - 1) * 5.5; const wdir = ((t * 0.45) % 2) < 1 ? -1 : 1;
  return (
    <>
      <CamRig {...c} t={t} />
      <Sky top="#4a8fe0" bottom="#d9ecff" sun={[0.4, 0.5, 0.3]} />
      <Env fog="#cfe3f7" near={80} far={600} />
      <Lights sun={[40, 60, 30]} target={[0, 0, -2]} sunInt={2.8} shadowSize={36} />
      <Terrain /><Houses /><Avenue /><BorderWall /><Garita />
      <StreetSign p={[-11.6, 0.3, 7]} text="AV. OBREGÓN" />
      {NPC_SPOTS.map(([x, z, k], i) => <Character key={i} look={npcLook(i)} position={[x, Math.abs(x) > 13 ? 0.3 : 0, z]} rotY={(i * 1.7) % 6.28} pose={npcPose(k, t + i * 0.37)} />)}
      <Character look={npcLook(20)} position={[wx, 0, 1]} rotY={wdir > 0 ? Math.PI / 2 : -Math.PI / 2} pose={npcPose('walk', t)} />
      <Character look={HERO} position={[0, 0, 3]} rotY={t > 3.4 ? lerp(0.4, 0.15, seg(t, 3.4, 4)) : 0.4} pose={{...idle(t), headTilt: -0.1 * seg(t, 3.4, 4)}} />
    </>
  );
};

/* ---------------- 2. FILA ---------------- */
const Fila: React.FC<{t: number}> = ({t}) => {
  const slots = useMemo(() => carSlots(WALL_Z + 18, 1100), []);
  const c = camPath([[0, [15, 4.5, -168], [1, 1.6, -205], 52], [1.6, [18, 9, -170], [0, 1, -200], 52], [4.8, [24, 62, -250], [0, 0, 120], 52]], t);
  const vz = -150 + ((t * 2.5) % 30);
  return (
    <>
      <CamRig {...c} t={t} />
      <Sky top="#3f86d6" bottom="#f3e3c2" sun={[-0.5, 0.35, 0.4]} sunColor="#ffd28a" />
      <Env fog="#e9dcc0" near={90} far={700} />
      <Lights sun={[-50, 45, 30]} target={[0, 0, -190]} sunColor="#ffe2b0" sunInt={2.7} shadowSize={45} />
      <Terrain /><Houses zMax={900} /><Avenue zMax={900} /><BorderWall /><Garita />
      <Cars slots={slots} t={t} crawl={0.15} />
      <Character look={npcLook(3, {tag: 'NPC · CHURROS'})} position={[0, 0, vz]} rotY={Math.PI} pose={npcPose('walk', t)} />
      <Character look={npcLook(5)} position={[2, 1.5, -185]} pose={npcPose('jacks', t)} />
      <Character look={npcLook(7)} position={[-4, 0, -194]} rotY={0.4} pose={npcPose('look', t)} />
      <Character look={npcLook(8)} position={[-10, 0, -200]} pose={npcPose('tpose', t)} />
      <Character look={npcLook(2)} position={[4, 0, -178]} rotY={-1} pose={npcPose('nod', t)} />
    </>
  );
};

/* ---------------- 3. OXXO ---------------- */
const Store: React.FC<{night: number}> = ({night}) => {
  const it = useMemo(() => [
    {p: [0, 2.5, -9], s: [16, 5, 8], c: '#f2efe8'},
    {p: [0, 5.6, -5.2], s: [16.4, 1.6, 0.6], c: '#d62828'},
    {p: [0, 4.65, -5.05], s: [16.4, 0.3, 0.5], c: '#ffc300'},
    {p: [0, 0.1, -3], s: [20, 0.2, 4], c: '#c8c2b5'},
    {p: [-6, 0.6, 2], s: [0.4, 1.2, 0.4], c: '#ffc300'}, {p: [6, 0.6, 2], s: [0.4, 1.2, 0.4], c: '#ffc300'},
  ], []);
  const glass = night;
  return (
    <>
      <Boxes items={it} />
      {/* windows & door */}
      {[[-4.5, 4.6], [5.5, 4.2]].map(([x, w], i) => (
        <mesh key={i} position={[x, 2.1, -4.98]}><planeGeometry args={[w, 2.8]} /><meshStandardMaterial color="#20334a" emissive="#fff1c4" emissiveIntensity={0.15 + glass * 1.1} roughness={0.1} metalness={0.5} /></mesh>
      ))}
      <mesh position={[1.4, 1.5, -4.97]}><planeGeometry args={[1.8, 3]} /><meshStandardMaterial color="#1b2a3a" emissive="#fff1c4" emissiveIntensity={0.1 + glass * 0.9} /></mesh>
      <mesh position={[0, 5.6, -4.88]}><planeGeometry args={[9, 1.4]} /><meshStandardMaterial map={textTex('TIENDITA 24H', {color: '#fff', bg: '#d62828', size: 96, w: 900, h: 140, radius: 6})} emissive="#ffffff" emissiveIntensity={0.25 + night * 0.8} emissiveMap={textTex('TIENDITA 24H', {color: '#fff', bg: '#d62828', size: 96, w: 900, h: 140, radius: 6})} /></mesh>
      <pointLight position={[0, 3, -2]} color="#fff0c8" intensity={night * 60} distance={18} decay={2} />
    </>
  );
};
const Oxxo: React.FC<{t: number}> = ({t}) => {
  const night = ease(seg(t, 1.3, 2.9));
  const c = camPath([[0, [9, 4.2, 21], [1, 2.4, -4], 50], [4, [6, 3.4, 16], [1.2, 2.2, -4], 48]], t);
  const sunA = lerp(0.9, -0.25, night);
  const sky = new THREE.Color('#5aa0ea').lerp(new THREE.Color('#0c1030'), night).getStyle();
  const hor = new THREE.Color('#e6f2ff').lerp(new THREE.Color('#ff7b3a'), Math.sin(night * Math.PI)).lerp(new THREE.Color('#1b1d45'), clamp(night * 1.3 - 0.3)).getStyle();
  const walkers = [0, 1, 2, 3, 4].map((i) => {
    const st = i * 0.32; const k = clamp((t - st) / 1.5);
    const x = lerp(13 + i * 1.5, 1.4, Math.min(1, k * 1.25)); const z = k < 0.8 ? -2.2 : lerp(-2.2, -6.5, (k - 0.8) / 0.2);
    return {i, x, z, hidden: k >= 0.97, rot: k < 0.8 ? -Math.PI / 2 : Math.PI};
  });
  const out = clamp((t - 3.0) / 1.0);
  return (
    <>
      <CamRig {...c} t={t} />
      <Sky top={sky} bottom={hor} sun={[0.6, sunA, -0.7]} sunColor="#ffb070" />
      <Env fog={hor} near={60} far={500} />
      <Lights sun={[30, 40 * Math.max(0.15, sunA), -20]} target={[0, 0, -4]} sunColor={night > 0.5 ? '#8fa6ff' : '#ffe9c4'} sunInt={lerp(2.6, 0.35, night)} sky={night > 0.5 ? '#2b3a7a' : '#bfd9ff'} hemi={lerp(0.9, 0.35, night)} shadowSize={25} />
      <Terrain /><Houses zMin={-200} zMax={120} />
      <Store night={night} />
      {walkers.map((w) => !w.hidden && <Character key={w.i} look={npcLook(w.i + 2)} position={[w.x, 0, w.z]} rotY={w.rot} pose={npcPose('walk', t + w.i)} />)}
      {t > 3.0 && (
        <group>
          <Character look={npcLook(2)} position={[1.4, 0, lerp(-5.5, -2.5, out)]} rotY={0} pose={{...npcPose('walk', t), ra: -1.4}} />
          <mesh position={[1.4 + 0.63, 1.05, lerp(-5.5, -2.5, out) + 0.85]}><cylinderGeometry args={[0.15, 0.12, 0.5, 10]} /><meshStandardMaterial color="#d62828" /></mesh>
        </group>
      )}
    </>
  );
};

/* ---------------- 4. LLUVIA / PARKOUR ---------------- */
const JUMPS = T.jumps.map((j: number) => j - 13.8);
const AIR = 0.42, JH = 2.4;
function parkour(t: number) {
  const z = 10 - t * 6.2; let y = 0, flip = 0, spin = 0, air = false, idx = -1;
  JUMPS.forEach((j: number, i: number) => { if (t >= j && t < j + AIR) { const k = (t - j) / AIR; y = 4 * k * (1 - k) * JH; air = true; idx = i; if (i === 2) flip = k * Math.PI * 2; if (i === 4) spin = k * Math.PI * 2; } });
  return {z, y, flip, spin, air, idx};
}
const Splash: React.FC<{at: number; t: number; p: V}> = ({at, t, p}) => {
  const k = (t - at) / 0.6; if (k < 0 || k > 1) return null;
  const parts = Array.from({length: 14}, (_, i) => { const a = (i / 14) * Math.PI * 2; const r = 0.4 + k * 1.6; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(k * Math.PI) * (0.8 + (i % 3) * 0.3), p[2] + Math.sin(a) * r] as V; });
  return <>{parts.map((q, i) => <mesh key={i} position={q} scale={0.18 * (1 - k)}><boxGeometry /><meshStandardMaterial color="#bfe3ff" emissive="#7fb6ff" emissiveIntensity={0.4} transparent opacity={0.85} /></mesh>)}</>;
};
const Lluvia: React.FC<{t: number}> = ({t}) => {
  const P = parkour(t);
  const flash = Math.max(0, 1 - Math.abs(t - 0.35) * 10) + Math.max(0, 1 - Math.abs(t - 3.25) * 10);
  const landing = JUMPS.reduce((m: number, j: number) => Math.max(m, Math.max(0, 1 - Math.abs(t - (j + AIR)) * 6)), 0);
  const c = {pos: [7.2, 2.7, P.z + 3.2] as V, look: [0, 1.3 + P.y * 0.35, P.z - 1.5] as V, fov: 54};
  const puddles = JUMPS.map((j: number) => 10 - (j + AIR / 2) * 6.2);
  const pose: Pose = P.air ? {la: -2.6, ra: -2.6, ll: -0.9, rl: 0.5, lean: 0.2 + P.flip, spin: P.spin} : run(t, 15);
  const floatZ = -6 + t * 1.2;
  return (
    <>
      <CamRig {...c} t={t} shake={landing * 0.12} />
      <Sky top="#1a2333" bottom="#3a4a5e" sun={[0, -1, 0]} sunColor="#000000" />
      <Env fog="#3b4a5e" near={25} far={240} />
      <Lights sun={[20, 50, 20]} target={[0, 0, P.z]} sunColor="#b9cbe6" sunInt={1.5 + flash * 4} sky="#8fa6c8" ground="#3a4656" hemi={1.1 + flash * 2} shadowSize={30} />
      <Terrain /><Houses zMin={-200} zMax={150} /><Avenue zMin={-120} zMax={80} />
      {/* flooded street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -20]}><planeGeometry args={[26, 200]} /><meshStandardMaterial color="#26384d" roughness={0.08} metalness={0.7} transparent opacity={0.7} /></mesh>
      {puddles.map((z, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, z]}><circleGeometry args={[1.8, 24]} /><meshStandardMaterial color="#4f7fb0" roughness={0.02} metalness={0.9} emissive="#2d5a8a" emissiveIntensity={0.4} /></mesh>)}
      <Cars slots={useMemo(() => carSlots(-60, 40, [-8.5]), [])} t={0} />
      <Rain t={t + 13.8} center={[4, 8, P.z]} />
      <pointLight position={[3, 4, P.z + 1]} color="#ffb35c" intensity={35} distance={14} decay={1.6} />
      {JUMPS.map((j: number, i: number) => <Splash key={i} at={j + AIR} t={t} p={[0, 0.2, 10 - (j + AIR) * 6.2]} />)}
      <Character look={HERO} position={[0, P.y, P.z]} rotY={Math.PI} pose={pose} />
      <Character look={npcLook(4, {tag: 'NPC · flotando'})} position={[-4.5, 0.55, floatZ]} rotY={t} pose={{ll: -1.5, rl: -1.5, y: -0.6, la: -0.5, ra: -0.5}} />
      <mesh position={[-4.5, 0.3, floatZ]} rotation={[0, t, 0]}><torusGeometry args={[1.1, 0.42, 10, 20]} /><meshStandardMaterial color="#ff4fa3" roughness={0.3} /></mesh>
      <Character look={npcLook(6)} position={[6, 0, -8]} rotY={-1.2} pose={npcPose('walk', t)} />
      <Character look={npcLook(9)} position={[-10.5, 0.3, -14]} rotY={1.2} pose={npcPose('tpose', t)} />
      <Character look={npcLook(1)} position={[7, 0, -22]} rotY={-0.6} pose={npcPose('spin', t)} />
    </>
  );
};

/* ---------------- 5. DIFERENTE ---------------- */
const Dust: React.FC<{t: number}> = ({t}) => {
  const seeds = useMemo(() => { const r = rng(4); return Array.from({length: 160}, () => [r(), r(), r()]); }, []);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const arr = new Float32Array(seeds.length * 3);
  seeds.forEach(([a, b, c], i) => arr.set([(a - 0.5) * 8, ((b * 5 + t * 0.15) % 5), (c - 0.5) * 6 - 1], i * 3));
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return <points geometry={geo}><pointsMaterial color="#ffd9a0" size={0.035} transparent opacity={0.7} /></points>;
};
const Diferente: React.FC<{t: number}> = ({t}) => {
  const g = t < 0.7 ? 0 : Math.max(0.001, easeOut(seg(t, 0.7, 1.05)));
  const c = camPath([[0, [0.6, 1.75, 4.6], [0, 1.85, 0], 40], [2.2, [0.05, 1.98, 2.4], [0, 1.95, 0], 34]], t);
  return (
    <>
      <CamRig {...c} roll={lerp(0.06, 0.0, t / 2.2)} t={t} shake={Math.max(0, 1 - Math.abs(t - 1.05) * 8) * 0.03} />
      <color attach="background" args={['#06070c']} />
      <fog attach="fog" args={['#06070c', 4, 14]} />
      <ambientLight intensity={0.12} />
      <spotLight position={[-3, 3, -2]} angle={0.6} penumbra={0.6} intensity={90} color="#ff8a2a" />
      <spotLight position={[3, 3, -2]} angle={0.6} penumbra={0.6} intensity={90} color="#2ad4ff" />
      <spotLight position={[0.5, 5, 4]} angle={0.35} penumbra={0.8} intensity={60 + t * 10} color="#fff4e0" castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#111318" roughness={0.25} metalness={0.6} /></mesh>
      <Dust t={t} />
      <Character look={{...HERO, glasses: g, tag: null}} position={[0, 0, 0]} pose={{...idle(t), headTilt: t > 1.05 ? -0.08 : 0.05, head: lerp(-0.3, 0, ease(seg(t, 0, 0.8)))}} />
    </>
  );
};

/* ---------------- 6+7. ENTRENO / HUSS on the hill ---------------- */
const HX = 46, HZ = -150; const GY = H(HX, HZ); const HY = GY + 7;
const P0: V = [HX, HY, HZ];
const Rooftop: React.FC = () => {
  const it = useMemo(() => [
    {p: [HX, GY + 3, HZ], s: [11, 8.2, 11], c: '#3fc1c9'},
    {p: [HX, HY - 0.1, HZ], s: [11.6, 0.3, 11.6], c: '#d8d2c4'},
    {p: [HX, HY + 0.4, HZ - 5.6], s: [11.6, 0.9, 0.3], c: '#3fc1c9'},
    {p: [HX - 4, HY + 0.9, HZ + 3.5], s: [1.6, 1.8, 1.6], c: '#151515'},
    {p: [HX + 3.8, HY + 0.4, HZ + 3.8], s: [1.8, 0.8, 1.8], c: '#222'},
    {p: [HX + 3.8, HY + 0.85, HZ + 3.8], s: [1.2, 0.3, 1.2], c: '#3a3a3a'},
  ], []);
  return <Boxes items={it} />;
};
const ArizonaSign: React.FC<{t: number}> = ({t}) => (
  <group position={[0, 52 + Math.sin(t * 1.5) * 1.5, -330]}>
    <sprite scale={[70, 17.5, 1]}><spriteMaterial map={textTex('ARIZONA', {color: '#ffd23f', stroke: '#3a1d00', size: 100})} fog={false} /></sprite>
    <sprite position={[0, -12, 0]} scale={[56, 7, 1]}><spriteMaterial map={textTex('NIVEL BLOQUEADO', {color: '#fff', bg: 'rgba(200,30,30,0.92)', size: 64, w: 1024, h: 128, border: '#fff'})} fog={false} /></sprite>
  </group>
);
const Stairs: React.FC = () => {
  const it = useMemo(() => Array.from({length: 18}, (_, i) => ({p: [HX - 8, GY + i * 0.32 + 0.16 - 0.6, HZ + 6 - i * 0.65], s: [2.4, 0.32 + 1.2, 0.65], c: i % 2 ? '#d9d2c3' : '#cbc3b3'})), []);
  return <Boxes items={it} />;
};
const HillWorld: React.FC<{t: number; red?: number}> = ({t, red = 0}) => {
  const top = new THREE.Color('#2b2a6b').lerp(new THREE.Color('#3a0b1e'), red).getStyle();
  const bot = new THREE.Color('#ff8a3d').lerp(new THREE.Color('#ff3b1f'), red).getStyle();
  return (
    <>
      <Sky top={top} bottom={bot} sun={[-0.9, 0.08, -0.4]} sunColor="#ffb347" />
      <Env fog={bot} near={70} far={520} />
      <Lights sun={[-60, 18, -25]} target={P0} sunColor="#ffa24d" sunInt={3.4} sky="#a98ad6" ground="#6a4a3a" hemi={0.95} shadowSize={20} />
      <Terrain /><Houses zMin={-215} zMax={60} clear={[HX, HZ, 13]} /><Avenue zMin={-210} zMax={0} signs={false} /><Rooftop /><BorderWall /><Garita />
      <Cars slots={useMemo(() => carSlots(WALL_Z + 18, 300), [])} t={0} />
      <ArizonaSign t={t} />
      {/* Arizona-side hills houses */}
      <Houses zMin={-400} zMax={-232} />
    </>
  );
};
const Entreno: React.FC<{t: number}> = ({t}) => {
  const rep = (t - 0.3) / 0.62; const ph = (Math.cos(rep * Math.PI * 2) + 1) / 2; // 1 = up
  let hero: React.ReactNode, cam: {pos: V; look: V; fov?: number};
  const jug = (p: V) => <mesh position={p}><cylinderGeometry args={[0.3, 0.3, 0.75, 14]} /><meshStandardMaterial color="#4aa3ff" transparent opacity={0.85} roughness={0.1} /></mesh>;
  if (t < 1.3) {
    const lean = lerp(1.32, 1.06, ph);
    hero = <Character look={HERO} position={[HX, HY + 0.05, HZ]} rotY={Math.PI / 2} pose={{lean, la: -lean, ra: -lean, y: 0, headTilt: -0.4}} />;
    cam = {pos: [HX + 5.2, HY + 1.8, HZ + 6], look: [HX + 0.9, HY + 0.6, HZ], fov: 50};
  } else if (t < 2.6) {
    const d = 1 - ph; const y = HY - d * 0.35;
    hero = <><Character look={HERO} position={[HX, y, HZ]} rotY={0} pose={{laz: 2.75, raz: 2.75, ll: -d * 1.0, rl: -d * 1.0, lean: d * 0.2, y: 0}} />{jug([HX, y + 2.35, HZ])}</>;
    cam = {pos: [HX + 2.2, HY + 1.4, HZ + 4.8], look: [HX, HY + 1.2, HZ], fov: 48};
  } else if (t < 3.9) {
    const k = (t - 2.6) / 1.3; const i = Math.min(17, k * 17); const sy = GY - 0.6 + Math.floor(i) * 0.32 + 0.32 + 0.6; const sz = HZ + 6 - i * 0.65;
    hero = <Character look={HERO} position={[HX - 8, sy, sz]} rotY={Math.PI} pose={run(t, 16)} />;
    cam = {pos: [HX - 6.2, sy + 1.6, sz + 4.2], look: [HX - 8, sy + 1.0, sz - 2], fov: 55};
  } else {
    const s = Math.sin(t * 22);
    hero = <Character look={HERO} position={[HX, HY, HZ]} rotY={0.3} pose={{la: s > 0 ? -1.57 : -0.5, ra: s > 0 ? -0.5 : -1.57, lean: 0.1, y: Math.abs(Math.sin(t * 11)) * 0.1, head: -0.1}} />;
    const a = lerp(0.9, 0.5, (t - 3.9) / 1.3);
    cam = {pos: [HX + Math.sin(a) * 6, HY + 2.2, HZ + Math.cos(a) * 6], look: [HX - 4, HY + 3, HZ - 30], fov: 58};
  }
  return (
    <>
      <CamRig pos={cam.pos} look={cam.look} fov={cam.fov} t={t} />
      <HillWorld t={t} />
      <Stairs />
      {hero}
    </>
  );
};
const Huss: React.FC<{t: number}> = ({t}) => {
  const hits = T.huss.map((h: number) => h - 26.8);
  let pose: Pose = {laz: 0.3, raz: 0.3, la: -0.4, ra: -0.4, y: 0};
  let hitAmt = 0;
  hits.forEach((h: number, i: number) => {
    const k = t - h; const a = k < -0.15 ? 0 : k < 0 ? (k + 0.15) / 0.15 : Math.max(0, 1 - Math.max(0, k - 0.25) / 0.25);
    hitAmt = Math.max(hitAmt, k >= 0 ? Math.max(0, 1 - k / 0.35) : 0);
    if (a > 0) {
      if (i === 0) pose = {...pose, ra: lerp(-0.4, k < 0 ? 0.6 : -1.57, a), lean: k < 0 ? -0.1 : 0.15, ll: -0.3, rl: 0.2};
      if (i === 1) pose = {...pose, la: lerp(-0.4, k < 0 ? 0.6 : -1.57, a), lean: k < 0 ? -0.1 : 0.15, ll: 0.2, rl: -0.3};
      if (i === 2) pose = {...pose, la: 0, ra: 0, laz: lerp(0.3, 2.8, a), raz: lerp(0.3, 2.8, a), y: a * 0.6, ll: -0.2, rl: 0.2};
    }
  });
  const power = ease(seg(t, 2.4, 3.6));
  if (t > 2.8) pose = {...pose, y: (pose.y ?? 0) + power * 0.8 + Math.sin(t * 20) * 0.04 * power};
  const zoom = hitAmt * 10;
  const c = camPath([[0, [HX, HY + 1.55, HZ + 5.2], [HX, HY + 1.4, HZ], 52], [3.8, [HX, HY + 1.2, HZ + 4.2], [HX, HY + 1.9, HZ], 58]], t);
  return (
    <>
      <CamRig pos={c.pos} look={c.look} fov={c.fov - zoom} shake={hitAmt * 0.12} t={t} />
      <HillWorld t={t} red={ease(seg(t, 0, 3))} />
      <pointLight position={[HX, HY + 2, HZ + 2]} color="#ffcc33" intensity={hitAmt * 40 + power * 30} distance={10} />
      <Character look={{...HERO, aura: Math.max(hitAmt * 0.8, power), tag: null}} position={P0} rotY={0} pose={pose} />
    </>
  );
};

/* ---------------- 8. FRONTERA ---------------- */
const Frontera: React.FC<{t: number}> = ({t}) => {
  const slots = useMemo(() => carSlots(WALL_Z + 18, 600, [-2, 2, 6]), []);
  const X = -10.2;
  let z: number, y = 0, pose: Pose, look = HERO, rot = Math.PI;
  const impact = 3.0;
  if (t < impact) { z = lerp(-170, WALL_Z + 1.2, ease(t / impact) * 0.4 + (t / impact) * 0.6); pose = run(t, 17); }
  else if (t < impact + 0.45) { const k = (t - impact) / 0.45; z = lerp(WALL_Z + 1.2, WALL_Z + 6, k); y = 4 * k * (1 - k) * 1.2; pose = {la: 0.8, ra: 0.8, laz: 1.2, raz: 1.2, lean: -0.5 * k, ll: -0.6, rl: -0.6}; look = {...HERO, face: 'sad'}; }
  else { z = WALL_Z + 6; pose = {ll: -1.5, rl: -1.5, y: -1.9, la: -0.6, ra: -0.6, headTilt: 0.35 + Math.sin(t * 2) * 0.03, lean: -0.1}; look = {...HERO, face: 'sad'}; }
  const glow = Math.max(0, 1 - Math.abs(t - impact) * 2.2) + 0.15 * Math.sin(t * 6) + 0.15;
  const vipZ = lerp(WALL_Z + 14, WALL_Z - 40, ease(seg(t, 3.7, 6.2)));
  const chase = {pos: [X + 2.2, 2.7, z + 6] as V, look: [X, 1.4, z - 5] as V, fov: 56};
  const c0 = camPath([[2.6, chase.pos, chase.look, 56], [3.0, [X + 6, 2.2, WALL_Z + 5], [X, 1.4, WALL_Z + 3], 50], [4.3, [X + 6.5, 2.6, WALL_Z + 13], [X, 1.0, WALL_Z + 6], 50], [6.4, [X + 9, 6, WALL_Z + 25], [X + 0.5, 1.6, WALL_Z + 6], 55]], t);
  const c = t < 2.6 ? chase : c0;
  return (
    <>
      <CamRig {...c} shake={Math.max(0, 1 - Math.abs(t - impact) * 4) * 0.25} t={t} />
      <Sky top="#2a2160" bottom="#ff9a5a" sun={[0.9, 0.05, -0.3]} sunColor="#ffb36b" />
      <Env fog="#d78b6a" near={60} far={450} />
      <Lights sun={[50, 22, -30]} target={[X, 0, WALL_Z + 6]} sunColor="#ffb27a" sunInt={3} sky="#a99ae0" ground="#6a4a3a" hemi={1.1} shadowSize={30} />
      <Terrain /><Houses zMin={-400} zMax={200} /><Avenue zMin={-210} zMax={200} /><BorderWall /><Garita glow={clamp(glow)} />
      <Cars slots={slots} t={t} crawl={0.1} />
      {/* the one NPC car that does have a visa, rolling through */}
      <group position={[10, 0, vipZ]}>
        <Boxes items={useMemo(() => [{p: [0, 0.95, 0], s: [2, 1.1, 4.4], c: '#f1c40f'}, {p: [0, 1.85, 0.2], s: [1.8, 0.8, 2.4], c: '#22313f'}], [])} />
        <sprite position={[0, 3.4, 0]} scale={[4.4, 1.1, 1]}><spriteMaterial map={textTex('NPC · CON VISA', {color: '#fff', bg: 'rgba(30,120,60,0.9)', size: 66})} /></sprite>
      </group>
      <Character look={npcLook(3)} position={[-4.5, 0, WALL_Z + 12]} rotY={0.5} pose={npcPose('look', t)} />
      <Character look={npcLook(9)} position={[-12, 0.3, WALL_Z + 16]} rotY={0.8} pose={npcPose('jump', t)} />
      <pointLight position={[X + 2, 6, WALL_Z + 5]} color="#ffd6a0" intensity={40} distance={20} decay={1.5} />
      <Character look={look} position={[X, y, z]} rotY={t < impact ? rot : 0} pose={pose} />
    </>
  );
};

export const SceneSwitch: React.FC<{time: number}> = ({time}) => {
  const s = T.scenes.find((x) => time >= x.start && time < x.end) ?? T.scenes[T.scenes.length - 1];
  const t = time - s.start;
  switch (s.id) {
    case 'intro': return <Intro t={t} />;
    case 'fila': return <Fila t={t} />;
    case 'oxxo': return <Oxxo t={t} />;
    case 'lluvia': return <Lluvia t={t} />;
    case 'diferente': return <Diferente t={t} />;
    case 'entreno': return <Entreno t={t} />;
    case 'huss': return <Huss t={t} />;
    default: return <Frontera t={t} />;
  }
};
