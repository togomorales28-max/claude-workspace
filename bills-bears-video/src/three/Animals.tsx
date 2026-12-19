import React, { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../lib/time";
import { furTexture } from "./textures";

/** Geometría "esculpida": icosaedro con desplazamiento de ruido determinista. */
const lumpy = (detail: number, amt: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position as THREE.BufferAttribute; const r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 5 + ph[0]) * Math.sin(v.y * 6 + ph[1]) * Math.sin(v.z * 5.5 + ph[2]) + (r() - 0.5) * 0.06;
    v.multiplyScalar(1 + n * amt); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};

type Part = { p: [number, number, number]; s: [number, number, number]; c: string; r?: [number, number, number]; amt?: number };

const Blob: React.FC<Part & { mats: Record<string, THREE.Material>; seed: number }> = ({ p, s, c, r = [0, 0, 0], amt = 0.06, mats, seed }) => {
  const geo = useMemo(() => lumpy(4, amt, seed), [amt, seed]);
  return <mesh geometry={geo} position={p} scale={s} rotation={r} material={mats[c]} castShadow />;
};

const useFurMats = (colors: string[], rim: string) => useMemo(() => {
  const fur = furTexture();
  const out: Record<string, THREE.Material> = {};
  for (const c of colors) out[c] = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.92, bumpMap: fur, bumpScale: 2.5, sheen: 0.6, sheenColor: new THREE.Color(rim), sheenRoughness: 0.5, flatShading: false });
  out.dark = new THREE.MeshStandardMaterial({ color: "#0c0806", roughness: 0.35, metalness: 0.1 });
  out.eye = new THREE.MeshPhysicalMaterial({ color: "#050302", roughness: 0.05, clearcoat: 1 });
  out.horn = new THREE.MeshPhysicalMaterial({ color: "#1b1712", roughness: 0.35, clearcoat: 0.6 });
  return out;
}, [colors.join(), rim]);

/** Pata articulada: muslo + antebrazo + pie; ang = ángulo de cadera, knee = flexión. */
const Leg: React.FC<{ at: [number, number, number]; ang: number; knee: number; upper: number; lower: number; r1: number; r2: number; mat: THREE.Material; foot: THREE.Material; hoof?: boolean }> = ({ at, ang, knee, upper, lower, r1, r2, mat, foot, hoof }) => (
  <group position={at} rotation={[0, 0, ang]}>
    <mesh position={[0, -upper / 2, 0]} material={mat} castShadow><capsuleGeometry args={[r1, upper, 6, 14]} /></mesh>
    <group position={[0, -upper, 0]} rotation={[0, 0, knee]}>
      <mesh position={[0, -lower / 2, 0]} material={mat} castShadow><capsuleGeometry args={[r2, lower, 6, 14]} /></mesh>
      <mesh position={[hoof ? 0 : 0.08, -lower - r2 * 0.4, 0]} scale={hoof ? [1, 0.9, 1] : [1.5, 0.6, 1.2]} material={foot} castShadow>
        {hoof ? <cylinderGeometry args={[r2 * 0.9, r2 * 1.1, r2 * 1.4, 12]} /> : <sphereGeometry args={[r2 * 1.1, 16, 12]} />}
      </mesh>
    </group>
  </group>
);

/** Ciclo de marcha/galope. phase en ciclos. */
const gait = (phase: number, offs: number[], amp: number) => offs.map((o) => {
  const a = (phase + o) * Math.PI * 2;
  return { ang: Math.sin(a) * amp, knee: -Math.max(0, -Math.cos(a)) * amp * 1.4 };
});

/** Oso original, mirando a +X. */
export const Bear: React.FC<{ phase: number; rim?: string; run?: boolean }> = ({ phase, rim = "#ff7a2a", run }) => {
  const mats = useFurMats(["#3a2416", "#2a190f", "#5b3b24"], rim);
  const L = gait(phase, run ? [0, 0.12, 0.55, 0.65] : [0, 0.5, 0.25, 0.75], run ? 0.75 : 0.42);
  const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * (run ? 0.14 : 0.06);
  const pitch = Math.sin(phase * Math.PI * 2) * (run ? 0.06 : 0.02);
  return (
    <group position={[0, bob, 0]} rotation={[0, 0, pitch]}>
      <Blob mats={mats} seed={1} p={[0, 1.42, 0]} s={[1.35, 0.78, 0.72]} c="#3a2416" />
      <Blob mats={mats} seed={2} p={[0.55, 1.78, 0]} s={[0.62, 0.55, 0.6]} c="#3a2416" />
      <Blob mats={mats} seed={3} p={[-0.75, 1.5, 0]} s={[0.7, 0.68, 0.66]} c="#2a190f" />
      <Blob mats={mats} seed={4} p={[1.1, 1.58, 0]} s={[0.5, 0.45, 0.42]} c="#3a2416" />
      <group position={[1.48, 1.62, 0]} rotation={[0, 0, Math.sin(phase * Math.PI * 2 + 1) * 0.06 - 0.08]}>
        <Blob mats={mats} seed={5} p={[0, 0, 0]} s={[0.42, 0.4, 0.4]} c="#3a2416" />
        <Blob mats={mats} seed={6} p={[0.38, -0.1, 0]} s={[0.3, 0.2, 0.22]} c="#5b3b24" amt={0.03} />
        <mesh position={[0.66, -0.06, 0]} material={mats.dark}><sphereGeometry args={[0.085, 16, 12]} /></mesh>
        {[-1, 1].map((z) => (<group key={z}>
          <mesh position={[0.25, 0.1, z * 0.2]} material={mats.eye}><sphereGeometry args={[0.048, 16, 12]} /></mesh>
          <Blob mats={mats} seed={7 + z} p={[-0.08, 0.36, z * 0.26]} s={[0.12, 0.13, 0.08]} c="#2a190f" />
        </group>))}
      </group>
      <Leg at={[0.72, 1.35, 0.36]} {...L[0]} upper={0.62} lower={0.55} r1={0.24} r2={0.19} mat={mats["#3a2416"]} foot={mats["#2a190f"]} />
      <Leg at={[0.72, 1.35, -0.36]} {...L[1]} upper={0.62} lower={0.55} r1={0.24} r2={0.19} mat={mats["#3a2416"]} foot={mats["#2a190f"]} />
      <Leg at={[-0.8, 1.38, 0.36]} {...L[2]} upper={0.66} lower={0.5} r1={0.27} r2={0.2} mat={mats["#2a190f"]} foot={mats["#2a190f"]} />
      <Leg at={[-0.8, 1.38, -0.36]} {...L[3]} upper={0.66} lower={0.5} r1={0.27} r2={0.2} mat={mats["#2a190f"]} foot={mats["#2a190f"]} />
    </group>
  );
};

/** Bisonte original, mirando a +X. */
export const Bison: React.FC<{ phase: number; rim?: string; run?: boolean }> = ({ phase, rim = "#3b7bff", run = true }) => {
  const mats = useFurMats(["#4a2f1b", "#2b1a0f", "#6b4426", "#1d120a"], rim);
  const L = gait(phase, run ? [0, 0.1, 0.5, 0.6] : [0, 0.5, 0.25, 0.75], run ? 0.8 : 0.4);
  const bob = Math.abs(Math.sin(phase * Math.PI * 2)) * (run ? 0.16 : 0.05);
  const pitch = Math.sin(phase * Math.PI * 2 + 0.6) * (run ? 0.07 : 0.02);
  const horn = useMemo(() => [-1, 1].map((z) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, z * 0.3), new THREE.Vector3(0.02, 0.08, z * 0.52), new THREE.Vector3(0.12, 0.3, z * 0.58), new THREE.Vector3(0.22, 0.42, z * 0.48)]), 20, 0.06, 10)), []);
  // los cuernos se afinan: escalar radio a lo largo del tubo
  return (
    <group position={[0, bob, 0]} rotation={[0, 0, pitch]}>
      <Blob mats={mats} seed={11} p={[0.35, 2.0, 0]} s={[0.95, 0.85, 0.7]} c="#4a2f1b" amt={0.09} />
      <Blob mats={mats} seed={12} p={[0.7, 1.45, 0]} s={[0.85, 0.85, 0.72]} c="#6b4426" amt={0.1} />
      <Blob mats={mats} seed={13} p={[-0.65, 1.45, 0]} s={[1.0, 0.6, 0.55]} c="#2b1a0f" amt={0.04} />
      <group position={[1.45, 1.2, 0]} rotation={[0, 0, Math.sin(phase * Math.PI * 2) * 0.08 - 0.15]}>
        <Blob mats={mats} seed={14} p={[0, 0, 0]} s={[0.48, 0.52, 0.44]} c="#4a2f1b" amt={0.1} />
        <Blob mats={mats} seed={15} p={[0.1, 0.32, 0]} s={[0.38, 0.28, 0.4]} c="#6b4426" amt={0.14} />
        <Blob mats={mats} seed={16} p={[0.05, -0.55, 0]} s={[0.22, 0.38, 0.2]} c="#1d120a" amt={0.15} />
        <mesh position={[0.46, -0.14, 0]} material={mats.dark}><sphereGeometry args={[0.13, 16, 12]} /></mesh>
        {horn.map((g, i) => (<mesh key={i} geometry={g} position={[0.05, 0.22, 0]} material={mats.horn} />))}
        {[-1, 1].map((z) => (<mesh key={z} position={[0.32, 0.1, z * 0.3]} material={mats.eye}><sphereGeometry args={[0.05, 16, 12]} /></mesh>))}
      </group>
      <mesh position={[-1.55, 1.55, 0]} rotation={[0, 0, -0.5 + Math.sin(phase * 12) * 0.2]} material={mats["#1d120a"]}><capsuleGeometry args={[0.04, 0.6, 4, 8]} /></mesh>
      <Leg at={[0.78, 1.15, 0.32]} {...L[0]} upper={0.55} lower={0.58} r1={0.2} r2={0.12} mat={mats["#6b4426"]} foot={mats.dark} hoof />
      <Leg at={[0.78, 1.15, -0.32]} {...L[1]} upper={0.55} lower={0.58} r1={0.2} r2={0.12} mat={mats["#6b4426"]} foot={mats.dark} hoof />
      <Leg at={[-0.95, 1.3, 0.3]} {...L[2]} upper={0.62} lower={0.6} r1={0.2} r2={0.11} mat={mats["#2b1a0f"]} foot={mats.dark} hoof />
      <Leg at={[-0.95, 1.3, -0.3]} {...L[3]} upper={0.62} lower={0.6} r1={0.2} r2={0.11} mat={mats["#2b1a0f"]} foot={mats.dark} hoof />
    </group>
  );
};
