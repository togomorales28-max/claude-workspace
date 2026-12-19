import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Jaguar3D, Leon3D, Vikingo3D } from "./three/criaturas";
import { Entorno } from "./three/modelos";
import { CascoReal } from "./three/casco";
import { EQ } from "./datos";

const Cam: React.FC<{ p: [number, number, number]; m: [number, number, number] }> = ({ p, m }) => {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    camera.position.set(...p);
    camera.lookAt(...m);
    invalidate();
  });
  return null;
};

/** Composición de prueba para revisar modelos y animaciones (no forma parte del video). */
export const Prueba: React.FC<{ quien: string; vista: number }> = ({ quien, vista }) => {
  const f = useCurrentFrame();
  const t = f / 60;
  const vistas: [number, number, number][] = [[2.6, 1.4, 2.8], [3.2, 1.2, 0.3], [0.3, 1.6, 3.2], [0.8, 2.1, 1.8], [0.5, 1.55, 2.4], [0.4, 2.3, 1.3]];
  return (
    <AbsoluteFill style={{ background: "#333" }}>
      <ThreeCanvas width={1080} height={1080} shadows gl={{ toneMapping: THREE.ACESFilmicToneMapping }}>
        <Entorno />
        <color attach="background" args={["#3a3f4a"]} />
        <Cam p={quien.startsWith("casco") ? [0, 1.5, 4.2] : vistas[vista]} m={quien.startsWith("casco") ? [0, 1.05, 0] : vista === 5 ? [0, 2.2, 0] : quien === "vikingo" ? [0, 1.5, 0] : vista >= 3 ? [0, 1.4, 1.2] : [0, 0.9, 0.1]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial color="#4a5a4a" />
        </mesh>
        {quien.startsWith("casco") && (
          <group position={[0, 1.1, 0]} rotation={[0, vista * 0.9 - 0.4, 0]}>
            <CascoReal {...EQ[quien.split(":")[1]]} abrev={quien.split(":")[1]} />
          </group>
        )}
        {quien === "jaguar" && <Jaguar3D t={t} paso={1} frecuencia={1} />}
        {quien === "leon" && <Leon3D t={t} paso={0} rugir={Math.max(0, Math.sin(t * 1.5))} />}
        {quien === "vikingo" && <Vikingo3D t={t} avanza={0} guardia={1} golpe={Math.max(0, Math.sin(t * 1.5))} grito={Math.max(0, Math.sin(t * 1.5))} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
