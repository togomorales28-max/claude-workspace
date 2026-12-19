import React, { useMemo } from "react";
import * as THREE from "three";
import { textTexture } from "./textures";

/** Uniforme genérico (sin logos). */
export type Kit = { jersey: string; number: string; outline: string; pants: string; socks: string; helmet: string; stripe: string; mask: string; skin: string };

export const KIT_BUF: Kit = { jersey: "#f4f7fb", number: "#1f5fd0", outline: "#C8102E", pants: "#1846a3", socks: "#1846a3", helmet: "#eef2f6", stripe: "#C8102E", mask: "#1846a3", skin: "#1b2230" };
export const KIT_SF: Kit = { jersey: "#a5141e", number: "#ffffff", outline: "#c9a227", pants: "#c9a227", socks: "#a5141e", helmet: "#c9a227", stripe: "#a5141e", mask: "#e9e9e9", skin: "#1b2230" };

export type Pose = {
  phase: number;   // ciclo de carrera (rad)
  amp: number;     // 0 = quieto, 1 = carrera plena
  crouch: number;  // 0..1 postura de tres puntos / bloqueo
  dive: number;    // 0..1 plancha horizontal hacia delante
  fall?: number;   // 0..1 derribado (cae de lado)
  armsUp?: number; // 0..1 brazos extendidos (recepción / lanzamiento)
};

const mats = new Map<string, THREE.Material>();
const mat = (c: string, rough = 0.55, metal = 0) => {
  const k = c + rough + metal;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
  return mats.get(k)!;
};

const jerseyFace = (kit: Kit, num: string, name?: string) => textTexture("jf" + kit.jersey + num + (name ?? ""), 256, 320, (g) => {
  g.fillStyle = kit.jersey; g.fillRect(0, 0, 256, 320);
  g.fillStyle = kit.outline; g.fillRect(0, 0, 256, 14);
  if (name) { g.font = "44px Bebas"; g.textAlign = "center"; g.fillStyle = kit.number; g.fillText(name, 128, 62); }
  g.font = `${num.length > 1 ? 230 : 250}px Bebas`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 14; g.strokeStyle = kit.outline; g.strokeText(num, 128, name ? 196 : 176);
  g.fillStyle = kit.number; g.fillText(num, 128, name ? 196 : 176);
});

/** Jugador estilizado low-poly. Origen en los pies; mira hacia +Z local. 1 unidad = 1 yarda. */
export const Player: React.FC<{ kit: Kit; num: string; name?: string; pose: Pose; position: [number, number, number]; heading: number; scale?: number; glow?: number }> = ({ kit, num, name, pose, position, heading, scale = 1, glow = 0 }) => {
  const jm = useMemo(() => {
    const side = mat(kit.jersey, 0.6);
    const front = new THREE.MeshStandardMaterial({ map: jerseyFace(kit, num), roughness: 0.6, emissive: new THREE.Color("#7cc8ff"), emissiveIntensity: glow * 0.25 });
    const back = new THREE.MeshStandardMaterial({ map: jerseyFace(kit, num, name), roughness: 0.6, emissive: new THREE.Color("#7cc8ff"), emissiveIntensity: glow * 0.25 });
    return [side, side, side, side, front, back];
  }, [kit, num, name, glow]);
  const { phase, amp, crouch, dive } = pose;
  const fall = pose.fall ?? 0, armsUp = pose.armsUp ?? 0;
  const s = Math.sin(phase);
  const legSwing = s * 0.85 * amp;
  const kneeL = 0.15 + crouch * 1.1 + Math.max(0, Math.sin(phase + 1.2)) * 1.2 * amp;
  const kneeR = 0.15 + crouch * 1.1 + Math.max(0, Math.sin(phase + 1.2 + Math.PI)) * 1.2 * amp;
  const lean = 0.12 + amp * 0.28 + crouch * 0.75;
  const hipY = 1.0 - crouch * 0.32 - dive * 0.15;
  // plancha: el cuerpo gira hacia delante alrededor de la cadera
  const bodyPitch = dive * 1.42;
  const armFwd = (a: number) => lerpN(-a, -2.9, dive) - armsUp * 2.2;
  const legK = 1 - dive;
  return (
    <group position={position} rotation={[0, heading, 0]} scale={scale}>
      {/* sombra de contacto */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, dive * 0.7]}><circleGeometry args={[0.55 + dive * 0.5, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} /></mesh>
      <group rotation={[0, 0, fall * 1.4]} position={[0, -fall * 0.55, 0]}>
        <group position={[0, hipY, 0]} rotation={[bodyPitch, 0, 0]}>
          {/* piernas */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.16, 0, 0]} rotation={[(-sd * legSwing) * legK + dive * 0.25 - crouch * 0.6, 0, 0]}>
              <mesh position={[0, -0.25, 0]} material={mat(kit.pants)}><cylinderGeometry args={[0.13, 0.1, 0.5, 10]} /></mesh>
              <group position={[0, -0.5, 0]} rotation={[(sd < 0 ? kneeL : kneeR) * legK + dive * 0.2, 0, 0]}>
                <mesh position={[0, -0.23, 0]} material={mat(kit.socks)}><cylinderGeometry args={[0.085, 0.07, 0.46, 10]} /></mesh>
                <mesh position={[0, -0.48, 0.07]} material={mat("#11151c", 0.4)}><boxGeometry args={[0.15, 0.1, 0.32]} /></mesh>
              </group>
            </group>
          ))}
          {/* tronco */}
          <group rotation={[lean * (1 - dive), 0, 0]}>
            <mesh position={[0, 0.06, 0]} material={mat(kit.pants)}><boxGeometry args={[0.44, 0.26, 0.3]} /></mesh>
            <mesh position={[0, 0.46, 0]} material={jm}><boxGeometry args={[0.52, 0.62, 0.34]} /></mesh>
            <mesh position={[0, 0.78, 0]} scale={[0.46, 0.15, 0.25]} material={mat(kit.jersey, 0.6)}><sphereGeometry args={[1, 20, 12]} /></mesh>
            {[-1, 1].map((sd) => (<mesh key={sd} position={[sd * 0.38, 0.72, 0]} rotation={[0, 0, sd * 0.5]} material={mat(kit.outline)}><boxGeometry args={[0.16, 0.06, 0.34]} /></mesh>))}
            {/* brazos */}
            {[-1, 1].map((sd) => (
              <group key={sd} position={[sd * 0.4, 0.76, 0]} rotation={[armFwd(sd * s * 0.9 * amp), 0, sd * (0.12 + crouch * 0.1)]}>
                <mesh position={[0, -0.2, 0]} material={mat(kit.jersey, 0.6)}><cylinderGeometry args={[0.085, 0.075, 0.4, 8]} /></mesh>
                <group position={[0, -0.4, 0]} rotation={[lerpN(-0.6 - amp * 0.9, -0.05, Math.max(dive, armsUp)), 0, 0]}>
                  <mesh position={[0, -0.18, 0]} material={mat(kit.skin)}><cylinderGeometry args={[0.065, 0.06, 0.36, 8]} /></mesh>
                  <mesh position={[0, -0.38, 0]} material={mat("#0c0f14", 0.5)}><sphereGeometry args={[0.075, 10, 8]} /></mesh>
                </group>
              </group>
            ))}
            {/* casco */}
            <mesh position={[0, 0.93, 0]} material={mat(kit.skin)}><cylinderGeometry args={[0.08, 0.09, 0.12, 8]} /></mesh>
            <group position={[0, 1.08, 0.02]}>
              <mesh material={mat(kit.helmet, 0.25, 0.3)}><sphereGeometry args={[0.2, 20, 16]} /></mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={mat(kit.stripe, 0.3)}><torusGeometry args={[0.202, 0.025, 6, 24, Math.PI]} /></mesh>
              {[0, 1, 2].map((i) => (<mesh key={i} position={[0, -0.04 - i * 0.055, 0.18]} rotation={[0, 0, Math.PI / 2]} material={mat(kit.mask, 0.4, 0.4)}><cylinderGeometry args={[0.012, 0.012, 0.26, 6]} /></mesh>))}
              <mesh position={[0, -0.03, 0.12]} material={mat("#05070b", 0.9)}><boxGeometry args={[0.2, 0.1, 0.12]} /></mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
