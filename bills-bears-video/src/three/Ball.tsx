import React, { useMemo } from "react";
import * as THREE from "three";
import { leatherTexture } from "./textures";

/** Balón de fútbol americano original (perfil prolato + cordones). */
export const Ball: React.FC<{ rotation?: [number, number, number]; position?: [number, number, number]; scale?: number }> = ({ rotation = [0, 0, 0], position = [0, 0, 0], scale = 1 }) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI; const y = -Math.cos(a) * 1.0; const r = Math.pow(Math.sin(a), 1.15) * 0.6; pts.push(new THREE.Vector2(Math.max(r, 0.001), y)); }
    const g = new THREE.LatheGeometry(pts, 96); g.rotateZ(Math.PI / 2); return g;
  }, []);
  const tex = leatherTexture();
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} castShadow>
        <meshPhysicalMaterial map={tex} roughness={0.55} metalness={0} clearcoat={0.35} clearcoatRoughness={0.5} bumpMap={tex} bumpScale={0.6} />
      </mesh>
      {/* costura central y cordones */}
      <mesh position={[0, 0.598, 0]} scale={[1, 1, 1]}><boxGeometry args={[0.95, 0.015, 0.035]} /><meshStandardMaterial color="#f2efe8" roughness={0.6} /></mesh>
      {[...Array(8)].map((_, i) => (
        <mesh key={i} position={[-0.32 + i * 0.09, 0.6, 0]}><boxGeometry args={[0.03, 0.03, 0.15]} /><meshStandardMaterial color="#f7f4ee" roughness={0.5} /></mesh>
      ))}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[Math.sqrt(1 - x * x) * 0.6 * 0.98, 0.014, 8, 64]} /><meshStandardMaterial color="#f2efe8" roughness={0.6} /></mesh>
      ))}
    </group>
  );
};
