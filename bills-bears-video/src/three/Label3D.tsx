import React from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { textTexture } from "./textures";

/** Etiqueta 3D tipo "billboard" (siempre de cara a la cámara). */
export const Label3D: React.FC<{ text: string; sub?: string; color: string; position: [number, number, number]; scale?: number; opacity?: number }> = ({ text, sub, color, position, scale = 1, opacity = 1 }) => {
  const { camera } = useThree();
  const tex = textTexture(text + sub + color, 1024, 320, (g) => {
    g.fillStyle = "rgba(5,8,14,0.82)"; g.fillRect(0, 40, 1024, 240);
    g.fillStyle = color; g.fillRect(0, 40, 22, 240);
    g.font = "180px Bebas"; g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(text, 60, sub ? 140 : 165);
    if (sub) { g.font = "700 64px 'Barlow Condensed'"; g.fillStyle = "#FFD60A"; g.fillText(sub, 64, 240); }
  });
  return (
    <mesh position={position} quaternion={camera.quaternion.clone()} scale={[3.2 * scale, 1 * scale, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthTest={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
};
