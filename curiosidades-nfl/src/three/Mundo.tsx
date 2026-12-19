import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Easing, interpolate } from "remotion";
import * as THREE from "three";
import { EQ, escena, frase, tPalabra } from "../datos";
import { Boleto, Campo, Casco, Chispas, Corona, Entorno, Polvo, Reflector, Tribunas, Trofeo, rnd } from "./modelos";
import { Jaguar3D, Leon3D, Vikingo3D } from "./criaturas";
import { CascoReal } from "./casco";

/** Luz principal con sombras suaves sobre el campo. */
const LuzSombra: React.FC<{ pos: V3; color?: string; intensidad?: number; centro?: V3 }> = ({ pos, color = "#ffffff", intensidad = 2, centro = [0, 0, 0] }) => (
  <directionalLight
    position={pos}
    intensity={intensidad}
    color={color}
    castShadow
    shadow-mapSize={[2048, 2048]}
    shadow-bias={-0.0004}
    shadow-normalBias={0.02}
    shadow-radius={6}
    shadow-camera-left={-7 + centro[0]}
    shadow-camera-right={7 + centro[0]}
    shadow-camera-top={7}
    shadow-camera-bottom={-7}
    shadow-camera-near={1}
    shadow-camera-far={40}
  />
);

type V3 = [number, number, number];
type Toma = { de: [V3, V3]; a: [V3, V3]; fov?: number };

const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const suave = (k: number) => Easing.bezier(0.33, 0, 0.2, 1)(Math.min(1, Math.max(0, k)));
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Tomas por escena: cada una dura ~2 s y se corta a la siguiente (cambio visual cada dos segundos). */
const TOMAS: Record<number, Toma[]> = {
  1: [
    { de: [[0, 3.4, 5.2], [0, 3.3, 0]], a: [[0.6, 3.6, 4.2], [0, 3.5, 0]], fov: 40 },
    { de: [[-6, 1.2, 9], [0, 2.2, 0]], a: [[-3.5, 1.6, 7], [0, 2.2, 0]] },
    { de: [[7, 6, 7], [0, 2, 0]], a: [[5, 5, 9], [0, 2, 0]] },
    { de: [[0, 0.6, 6.5], [0, 2.8, 0]], a: [[0, 1.2, 5], [0, 2.8, 0]] },
    { de: [[0, 12, 12], [0, 1.5, 0]], a: [[0, 7, 10], [0, 2, 0]] },
  ],
  2: [
    { de: [[0, 1.0, 6], [0, 1.4, -4]], a: [[0, 1.2, 8], [0, 1.4, -1]] },
    { de: [[6, 1.6, 2], [0, 1.4, 1]], a: [[5, 1.6, 6], [0, 1.4, 4]] },
    { de: [[-3, 2.2, 10], [0, 1.6, 5]], a: [[-2, 2, 12], [0, 1.8, 7]] },
    { de: [[3, 5.5, 13], [-3.5, 3, 6]], a: [[1.5, 4.5, 12], [-3.5, 3.4, 6]] },
    { de: [[0, 14, 22], [0, 0, 6]], a: [[0, 10, 18], [0, 1, 7]] },
    { de: [[-8, 3, 12], [-3.5, 3.2, 6]], a: [[-6, 3.5, 12], [-3.5, 3.2, 6]] },
  ],
  3: [
    { de: [[0, 1.6, 9], [0, 1.6, 0]], a: [[0, 1.7, 7.8], [0, 1.6, 0]] },
    { de: [[-3.2, 2.0, 7.6], [-0.3, 1.7, 0]], a: [[-2.6, 1.9, 7.2], [-0.3, 1.7, 0]] },
    { de: [[3.2, 2.0, 7.6], [0.3, 1.7, 0]], a: [[2.6, 1.9, 7.2], [0.3, 1.7, 0]] },
    { de: [[0, 3.4, 9.5], [0, 3.2, 0]], a: [[0, 3.4, 8.2], [0, 3.2, 0]] },
    { de: [[2.5, 2.5, 9], [0, 2.4, 0]], a: [[-2.5, 2.8, 9], [0, 2.6, 0]] },
  ],
  4: [
    { de: [[0, 0.6, 10], [0, 0.6, 0]], a: [[0, 0.6, 7.2], [0, 0.6, 0]], fov: 32 },
    { de: [[5.6, 0.9, 4.2], [0, 0.55, 0]], a: [[4.6, 0.8, 4.6], [0, 0.55, 0]], fov: 32 },
    { de: [[-5.2, 1.0, 4.8], [0, 0.55, 0]], a: [[-4.4, 0.9, 5.2], [0, 0.55, 0]], fov: 32 },
    { de: [[0, 1.5, 9], [1.5, 0.4, 0]], a: [[0.5, 1.5, 8], [1.5, 0.4, 0]] },
    { de: [[-2, 1.2, 8], [0, 0.6, -2]], a: [[-1, 1.0, 7], [0, 0.6, -2]] },
    { de: [[0, 2, 10], [0, 0.8, -2]], a: [[0, 1.6, 8.5], [0, 0.8, -2]] },
  ],
  5: [
    { de: [[0, 2.3, 13], [0, 1.5, 0]], a: [[0, 2.1, 11], [0, 1.5, 0]] },
    { de: [[6.8, 4.4, -3.6], [-1.9, 1.3, 0.3]], a: [[6.2, 4.0, -3.0], [-1.9, 1.3, 0.3]] },
    { de: [[1.6, 1.3, 5.6], [1.9, 2.0, 0]], a: [[1.8, 1.4, 4.8], [1.9, 2.0, 0]] },
    { de: [[1.9, 1.3, 1.6], [-0.6, 1.72, 0]], a: [[1.6, 1.35, 1.3], [-0.6, 1.75, 0]] },
    { de: [[0, 8, 9], [0, 1, 0]], a: [[0, 7, 8], [0, 1, 0]] },
    { de: [[0, 0.5, 6.5], [0, 1.8, 0]], a: [[0, 0.6, 5.8], [0, 1.8, 0]] },
    { de: [[-5.6, 2.2, -2.0], [1.9, 2.1, 0]], a: [[-5.0, 2.0, -1.4], [1.9, 2.1, 0]] },
    { de: [[0, 2.3, 13], [0, 1.5, 0]], a: [[0, 2.1, 11.5], [0, 1.5, 0]] },
  ],
  6: [
    { de: [[4.8, 1.1, 8.6], [0, 0.65, 0]], a: [[3.8, 1.0, 8.4], [0, 0.65, 0]], fov: 34 },
    { de: [[-4.8, 1.2, 8.2], [0, 0.65, 0]], a: [[-3.6, 1.1, 8.6], [0, 0.65, 0]], fov: 34 },
    { de: [[0, 1.2, 9], [0, 0.8, 0]], a: [[0, 1.0, 8], [0, 0.8, 0]] },
    { de: [[0, 1.0, 7.5], [0, 0.8, 0]], a: [[0, 1.0, 7], [0, 0.8, 0]] },
    { de: [[0, 1.2, 8], [0, 0.8, 0]], a: [[0.8, 1.4, 8.5], [0, 0.8, 0]] },
    { de: [[0, 1.6, 9.5], [0, 0.9, 0]], a: [[0, 1.6, 9], [0, 0.9, 0]] },
  ],
};

export const DUR_TOMA = 2;

const Camara: React.FC<{ id: number; local: number; temblor: number; pos?: V3; mira?: V3; fov?: number }> = ({ id, local, temblor, pos, mira, fov }) => {
  const { camera, invalidate } = useThree();
  const lista = TOMAS[id];
  const i = Math.min(lista.length - 1, Math.floor(local / DUR_TOMA));
  const k = suave((local - i * DUR_TOMA) / DUR_TOMA);
  const toma = lista[i];
  const p = pos ?? lerp3(toma.de[0], toma.a[0], k);
  const m = mira ?? lerp3(toma.de[1], toma.a[1], k);
  // escenas de cascos: cámara más separada para que se vea el casco completo
  const lejos = id === 3 ? 1.6 : id === 6 ? 1.6 : id === 4 ? 1.45 : 1;
  if (lejos !== 1) {
    for (let c = 0; c < 3; c++) p[c] = m[c] + (p[c] - m[c]) * lejos;
  }
  const s = temblor;
  const sh: V3 = [(rnd(local * 60) - 0.5) * s, (rnd(local * 60 + 3) - 0.5) * s, 0];
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(p[0] + sh[0], p[1] + sh[1], p[2]);
    cam.fov = fov ?? toma.fov ?? 42;
    cam.lookAt(m[0], m[1], m[2]);
    cam.updateProjectionMatrix();
    invalidate();
  });
  return null;
};

const Estadio: React.FC<{ t: number; luz?: number; color?: string; tribuna?: string; reflectores?: string[] }> = ({
  t,
  luz = 1,
  color = "#0d3a1c",
  tribuna,
  reflectores = ["#cfe3ff", "#cfe3ff"],
}) => (
  <group>
    <Campo tinte={color} />
    <Tribunas t={t} color={tribuna} />
    <Reflector pos={[-14, 18, -18]} color={reflectores[0]} intensidad={luz} />
    <Reflector pos={[14, 18, -18]} color={reflectores[1]} intensidad={luz} />
    <Reflector pos={[-16, 18, 14]} color={reflectores[0]} intensidad={0} />
    <Reflector pos={[16, 18, 14]} color={reflectores[1]} intensidad={0} />
  </group>
);

/* ---------- ESCENA 1: trofeo + cascos + cuenta regresiva ---------- */
const E1: React.FC<{ t: number; local: number }> = ({ t, local }) => {
  const cascos = ["JAX", "HOU", "DEN", "LV", "MIA", "GB", "DET", "MIN"];
  return (
    <group>
      <fog attach="fog" args={["#03050a", 8, 40]} />
      <ambientLight intensity={0.08} />
      <spotLight position={[0, 12, 2]} angle={0.35} penumbra={0.6} intensity={interpolate(local, [0, 0.8], [0, 900], clamp)} color="#ffe6b0" distance={30} decay={2} />
      <pointLight position={[0, 4.5, 2.5]} intensity={20} color="#ffd27a" distance={8} />
      <Estadio t={t} luz={0.7} color="#0a2414" />
      <group position={[0, 0.7, 0]} rotation={[0, local * 0.35, 0]}>
        <Trofeo brillo={interpolate(local, [0, 1.2], [0.2, 1], clamp)} />
      </group>
      <Polvo t={t} n={500} area={10} />
      {cascos.map((ab, i) => {
        const e = EQ[ab];
        const a = Math.PI * (0.15 + (i / (cascos.length - 1)) * 0.7);
        const r = 5.2;
        const aparece = interpolate(local, [1.2 + i * 0.35, 1.9 + i * 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
        return (
          <group key={ab} position={[Math.cos(a) * r, -1.2 + aparece * 2.2, -Math.sin(a) * r * 0.6 - 1]} rotation={[0, -a + Math.PI / 2 + Math.PI, 0]} scale={0.75 * aparece + 0.001}>
            <CascoReal {...e} abrev={ab} />
            <pointLight position={[0, 1.5, 1.5]} intensity={6 * aparece} color={e.c1} distance={4} />
          </group>
        );
      })}
    </group>
  );
};

/* ---------- ESCENA 2: jaguar sobre el campo + corona AFC Sur ---------- */
export const jaguarZ = (local: number) => {
  const zLin = -6 + local * 1.7;
  return {
    z: zLin < 3.2 ? zLin : 3.2 + (1 - Math.exp(-(zLin - 3.2) / 1.1)) * 1.1,
    paso: zLin < 3.2 ? 1 : Math.exp(-(zLin - 3.2) / 0.7),
  };
};
const E2: React.FC<{ t: number; local: number; dur: number; tCorona: number }> = ({ t, local, tCorona }) => {
  // camina a 1.7 u/s y frena con suavidad frente al pedestal
  const { z, paso } = jaguarZ(local);
  const rugido2 = interpolate(local, [tCorona + 0.3, tCorona + 0.7, tCorona + 1.9], [0, 1, 0], clamp);
  const mira = interpolate(local, [tCorona - 0.6, tCorona + 0.2], [0, -0.55], clamp);
  const corona = interpolate(local, [tCorona, tCorona + 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <group>
      <fog attach="fog" args={["#020812", 12, 55]} />
      <ambientLight intensity={0.15} />
      <hemisphereLight args={["#7fd3df", "#0a1a10", 0.4]} />
      <LuzSombra pos={[6, 12, 10]} intensidad={2.2} color="#fff1d6" centro={[0, 0, 0]} />
      <spotLight position={[-6, 10, 8]} angle={0.5} penumbra={0.7} intensity={500} color="#00b6c9" distance={40} />
      <Estadio t={t} color="#0c3b22" reflectores={["#9ff3ff", "#ffe39a"]} />
      <group position={[0, 0, z]} rotation={[0, mira * 0.6, 0]}>
        <Jaguar3D t={t} paso={paso} frecuencia={1.0} rugir={rugido2} agazapar={rugido2 * 0.35} />
      </group>
      {/* pedestal AFC Sur con la corona */}
      <group position={[-3.5, 0, 6]}>
        <mesh position={[0, 1, 0]}>
          <cylinderGeometry args={[1.1, 1.3, 2, 6]} />
          <meshStandardMaterial color="#006778" metalness={0.6} roughness={0.3} emissive="#00343c" />
        </mesh>
        <mesh position={[0, 2.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 1.08, 6]} />
          <meshBasicMaterial color="#D7A22A" toneMapped={false} />
        </mesh>
        <group position={[0, 2.9 + (1 - corona) * 4, 0]} rotation={[0.15, local * 0.8, 0]} scale={0.7}>
          <Corona />
        </group>
        <pointLight position={[0, 4, 1.5]} intensity={30 * corona} color="#ffd27a" distance={8} />
      </group>
      <Chispas t={local} t0={tCorona + 1.0} origen={[-3.5, 3.0, 6]} color="#ffd27a" />
      <Polvo t={t} n={400} area={16} color="#bff6ff" />
    </group>
  );
};

/* ---------- ESCENA 3: cascos enfrentados + boleto ---------- */
const E3: React.FC<{ t: number; local: number; tBoleto: number; tCond: number }> = ({ t, local, tBoleto, tCond }) => {
  const acerca = interpolate(local, [0, 1.2], [1.2, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const boleto = interpolate(local, [tBoleto, tBoleto + 0.9], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.3)) });
  const progreso = interpolate(local, [tBoleto + 0.6, tBoleto + 1.4, tCond, tCond + 0.8], [0, 0.5, 0.5, 0.5], clamp);
  return (
    <group>
      <fog attach="fog" args={["#05040a", 8, 45]} />
      <ambientLight intensity={0.12} />
      <spotLight position={[-6, 6, 4]} angle={0.5} penumbra={0.8} intensity={180} color="#FB4F14" distance={20} />
      <spotLight position={[6, 6, 4]} angle={0.5} penumbra={0.8} intensity={170} color="#c9d1d6" distance={20} />
      <directionalLight position={[0, 6, 8]} intensity={0.8} />
      <Estadio t={t} luz={0.6} color="#0b2a18" reflectores={["#ff9a6b", "#e8eef2"]} />
      <group position={[-1.35 - acerca, 1.2, 0]} rotation={[0, Math.PI / 2 - 0.25, 0]}>
        <CascoReal {...EQ.DEN} abrev="DEN" />
      </group>
      <group position={[1.35 + acerca, 1.2, 0]} rotation={[0, -Math.PI / 2 + 0.25, 0]}>
        <CascoReal {...EQ.LV} abrev="LV" />
      </group>
      <group position={[0, 3.4 + Math.sin(t * 1.6) * 0.08, 0.6]} rotation={[0.05, Math.sin(t * 0.9) * 0.18, 0]} scale={boleto * 0.9 + 0.001}>
        <Boleto progreso={progreso} />
        <pointLight position={[0, 0, 2]} intensity={10} color="#ffb48a" distance={5} />
      </group>
      <Polvo t={t} n={350} area={10} color="#ffc2a8" />
    </group>
  );
};

/* ---------- ESCENA 4: silencio, casco de Miami ---------- */
const E4: React.FC<{ t: number; local: number; tGB: number; tLions: number }> = ({ t, local, tGB, tLions }) => {
  const luz = interpolate(local, [0.2, 2.8], [0, 1], clamp);
  const gb = interpolate(local, [tGB, tGB + 0.8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const det = interpolate(local, [tLions, tLions + 1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <group>
      <fog attach="fog" args={["#000000", 4, 22]} />
      <ambientLight intensity={0.03} />
      <spotLight position={[0, 9, 2]} angle={0.28} penumbra={0.9} intensity={600 * luz} color="#bff9ff" distance={20} />
      <pointLight position={[2, 1, 3]} intensity={6 * luz} color="#FC4C02" distance={6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]}>
        <circleGeometry args={[3.2, 64]} />
        <meshStandardMaterial color="#0b0f14" roughness={0.3} metalness={0.5} />
      </mesh>
      <group position={[0 - gb * 1.4, 0.15, 0]} rotation={[0, -0.5 + local * 0.12, 0]} scale={0.95}>
        <CascoReal {...EQ.MIA} abrev="MIA" brillo={luz} />
      </group>
      <group position={[2.2, 0.15 - (1 - gb) * 3, -0.6]} rotation={[0, -Math.PI / 2 - 0.4, 0]} scale={0.9}>
        <CascoReal {...EQ.GB} abrev="GB" brillo={gb} />
        <pointLight position={[0, 2, 1]} intensity={12 * gb} color="#FFB612" distance={5} />
      </group>
      <group position={[0, 0.8, -4]} scale={1.2 * det + 0.001} rotation={[0, 0.3, 0]}>
        <CascoReal {...EQ.DET} abrev="DET" brillo={det} />
        <pointLight position={[0, 2, 2]} intensity={25 * det} color="#3aa7ff" distance={8} />
      </group>
      <Polvo t={t} n={250} area={8} color="#9ff3ff" />
    </group>
  );
};

/* ---------- ESCENA 5: león vs vikingo ---------- */
const E5: React.FC<{ t: number; local: number; tRugido: number; tHacha: number }> = ({ t, local, tRugido, tHacha }) => {
  const rugir = interpolate(local, [tRugido, tRugido + 0.35, tRugido + 1.6], [0, 1, 0], clamp);
  const hacha = interpolate(local, [tHacha, tHacha + 0.4, tHacha + 1.6], [0, 1, 0.2], clamp);
  // ambos entran caminando y se plantan frente a frente
  const ent = (x: number) => interpolate(x, [0, 3.2], [3.0, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const avance = ent(local);
  const vel = (ent(local - 0.05) - ent(local + 0.05)) / 0.1;
  const pasoL = Math.min(1, vel / 1.4);
  const agaz = interpolate(local, [3.0, 3.8, Math.max(3.9, tRugido), Math.max(4.0, tRugido + 0.3)], [0, 0.45, 0.45, 0.1], clamp);
  const guardia = interpolate(local, [2.6, 3.6], [0, 1], clamp);
  return (
    <group>
      <fog attach="fog" args={["#06031a", 10, 50]} />
      <ambientLight intensity={0.1} />
      <spotLight position={[-8, 8, 5]} angle={0.55} penumbra={0.7} intensity={420} color="#1e8bff" distance={30} />
      <spotLight position={[8, 8, 5]} angle={0.55} penumbra={0.7} intensity={420} color="#9b4dff" distance={30} />
      <LuzSombra pos={[2, 12, 9]} intensidad={1.4} color="#dcd6ff" />
      <pointLight position={[0, 4, 2.5]} intensity={3} color="#ffffff" distance={8} />
      <Estadio t={t} color="#0a1f2a" tribuna="#3b2f7a" reflectores={["#3aa7ff", "#b07bff"]} />
      <group position={[-1.9 - avance, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={1.0}>
        <Leon3D t={t} paso={pasoL} rugir={rugir} agazapar={agaz} />
      </group>
      <group position={[1.9 + avance, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.95}>
        <Vikingo3D t={t} avanza={pasoL} guardia={guardia} golpe={hacha} grito={Math.max(hacha * 0.9, rugir * 0.3)} />
      </group>
      <Polvo t={t} n={600} area={14} color="#c9b8ff" />
    </group>
  );
};

/* ---------- ESCENA 6: Miami y choque Detroit-Minnesota ---------- */
const E6: React.FC<{ t: number; local: number; tChoque: number }> = ({ t, local, tChoque }) => {
  const miami = interpolate(local, [tChoque - 1.3, tChoque - 0.8], [1, 0], clamp);
  const k = interpolate(local, [tChoque - 0.9, tChoque], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const rebote = local > tChoque ? Math.exp(-(local - tChoque) * 3) * Math.sin((local - tChoque) * 14) * 0.15 : 0;
  const x = 4.5 * (1 - k) + 1.3 + rebote;
  return (
    <group>
      <fog attach="fog" args={["#05040e", 6, 35]} />
      <ambientLight intensity={0.1} />
      <spotLight position={[0, 9, 3]} angle={0.4} penumbra={0.8} intensity={500} color="#e6f4ff" distance={20} />
      <spotLight position={[-7, 5, 4]} angle={0.5} penumbra={0.7} intensity={500} color="#1e8bff" distance={25} />
      <spotLight position={[7, 5, 4]} angle={0.5} penumbra={0.7} intensity={500} color="#9b4dff" distance={25} />
      {miami > 0.01 && (
        <group position={[0, 0.15, 0]} rotation={[0, -0.3 + local * 0.2, 0]} scale={miami}>
          <CascoReal {...EQ.MIA} abrev="MIA" />
          <pointLight position={[1.5, 1, 2]} intensity={10} color="#FC4C02" distance={6} />
        </group>
      )}
      {miami < 0.99 && (
        <>
          <Estadio t={t} luz={0.6} color="#0a1f2a" tribuna="#3b2f7a" reflectores={["#3aa7ff", "#b07bff"]} />
          <group position={[-x, 0.9, 0]} rotation={[0, Math.PI / 2, 0.08]}>
            <CascoReal {...EQ.DET} abrev="DET" />
          </group>
          <group position={[x, 0.9, 0]} rotation={[0, -Math.PI / 2, -0.08]}>
            <CascoReal {...EQ.MIN} abrev="MIN" />
          </group>
          <Chispas t={local} t0={tChoque} origen={[0, 0.6, 0.3]} color="#fff2c4" n={400} />
          {local > tChoque && local < tChoque + 0.25 && <pointLight position={[0, 1, 1.5]} intensity={200} color="#ffffff" distance={10} />}
        </>
      )}
      <Polvo t={t} n={400} area={12} color="#d8ccff" />
    </group>
  );
};

/** Instantes clave (segundos relativos a cada escena), derivados de la narración real. */
export const momentos = () => {
  const e2 = escena(2), e3 = escena(3), e4 = escena(4), e5 = escena(5), e6 = escena(6);
  return {
    corona: tPalabra("campeones", e2.inicio) - e2.inicio - 0.3,
    boleto: tPalabra("boleto", e3.inicio) - e3.inicio - 0.2,
    cond: tPalabra("Patriots", e3.inicio) - e3.inicio,
    gb: tPalabra("Green", e4.inicio) - e4.inicio - 0.2,
    lions: tPalabra("Lions", e4.inicio) - e4.inicio - 0.1,
    miami4: tPalabra("Miami", e4.inicio) - e4.inicio,
    rugido: frase(15).ini - e5.inicio + 0.2,
    hacha: frase(14).ini - e5.inicio + 0.2,
    choque: frase(17).ini - e6.inicio - 0.1,
  };
};

export const Mundo: React.FC<{ t: number }> = ({ t }) => {
  const id = [...[1, 2, 3, 4, 5, 6]].reverse().find((i) => t >= escena(i).inicio) ?? 1;
  const e = escena(id);
  const local = t - e.inicio;
  const m = momentos();
  let temblor = 0;
  if (id === 6) temblor = local > m.choque ? Math.exp(-(local - m.choque) * 5) * 0.35 : 0;
  if (id === 2) temblor = local > m.corona + 1 ? Math.exp(-(local - m.corona - 1) * 6) * 0.15 : 0;
  if (id === 5) temblor = local > m.rugido + 0.2 ? Math.exp(-(local - m.rugido - 0.2) * 3) * 0.08 : 0;

  // Escena 6: cámara fija frontal durante el choque
  let pos: V3 | undefined, mira: V3 | undefined;
  if (id === 2 && local < 6) {
    const z = jaguarZ(local).z;
    const k = suave((local % DUR_TOMA) / DUR_TOMA);
    const tomas: [V3, V3, V3, V3][] = [
      [[1.2, 1.3, 6.2], [0.9, 1.3, 5.3], [0, 1.6, 0], [0, 1.6, 0]],
      [[5.6, 1.6, 1.2], [5.0, 1.7, 2.0], [0, 1.5, 0.2], [0, 1.5, 0.4]],
      [[-1.6, 1.5, 4.4], [-1.2, 1.5, 3.7], [0, 1.6, 0.9], [0, 1.6, 1.0]],
    ];
    const tt = tomas[Math.floor(local / DUR_TOMA)];
    const pp = lerp3(tt[0], tt[1], k), mm = lerp3(tt[2], tt[3], k);
    pos = [pp[0], pp[1], pp[2] + z];
    mira = [mm[0], mm[1], mm[2] + z];
  }
  if (id === 6 && local > m.choque - 1.2) {
    const k = suave((local - m.choque + 1.2) / 6);
    pos = lerp3([0, 1.1, 7.2], [0, 1.4, 8.6], k);
    mira = [0, 0.9, 0];
  }
  return (
    <>
      <color attach="background" args={["#03040a"]} />
      <Entorno />
      <Camara id={id} local={local} temblor={temblor} pos={pos} mira={mira} />
      {id === 1 && <E1 t={t} local={local} />}
      {id === 2 && <E2 t={t} local={local} dur={e.fin - e.inicio} tCorona={m.corona} />}
      {id === 3 && <E3 t={t} local={local} tBoleto={m.boleto} tCond={m.cond} />}
      {id === 4 && <E4 t={t} local={local} tGB={m.gb} tLions={m.lions} />}
      {id === 5 && <E5 t={t} local={local} tRugido={m.rugido} tHacha={m.hacha} />}
      {id === 6 && <E6 t={t} local={local} tChoque={m.choque} />}
    </>
  );
};
