import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Mapa de entorno PBR (reflejos realistas en cascos, trofeo y metal). */
export const Env: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => { env.dispose(); pmrem.dispose(); };
  }, [gl, scene, intensity]);
  return null;
};

/** Cámara controlada por fotograma. */
export const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number; roll?: number; zUp?: boolean }> = ({ pos, look, fov = 40, roll = 0, zUp }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...pos);
  if (zUp) cam.up.set(0, 0, 1); else cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(...look);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.near = 0.05; cam.far = 600;
  return null;
};

export const Fog: React.FC<{ color: string; near: number; far: number }> = ({ color, near, far }) => {
  const { scene } = useThree();
  useLayoutEffect(() => { scene.fog = new THREE.Fog(color, near, far); return () => { scene.fog = null; }; }, [scene, color, near, far]);
  return null;
};

/** Haz de luz volumétrico falso (cono aditivo con degradado). */
export const LightBeam: React.FC<{ position: [number, number, number]; target: [number, number, number]; color?: string; opacity?: number; length?: number; radius?: number }> = ({ position, target, color = "#cfe3ff", opacity = 0.18, length = 60, radius = 9 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float a = uOpacity * edge * pow(vY, 1.4); gl_FragColor = vec4(uColor, a); }`,
  }), [color, opacity]);
  const { quat, mid } = useMemo(() => {
    const a = new THREE.Vector3(...position), b = new THREE.Vector3(...target);
    const dir = b.clone().sub(a).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    const mid = a.clone().add(dir.multiplyScalar(length / 2));
    return { quat, mid };
  }, [position, target, length]);
  return (
    <mesh position={mid} quaternion={quat} material={mat}>
      <cylinderGeometry args={[0.4, radius, length, 40, 1, true]} />
    </mesh>
  );
};

/** Torre de focos de estadio con brillo. */
export const LightTower: React.FC<{ position: [number, number, number]; on: number; facing?: number }> = ({ position, on, facing = 0 }) => (
  <group position={position} rotation={[0, facing, 0]}>
    <mesh position={[0, -10, 0]}><cylinderGeometry args={[0.25, 0.4, 20, 8]} /><meshStandardMaterial color="#1a1d24" metalness={0.8} roughness={0.4} /></mesh>
    {[...Array(12)].map((_, i) => (
      <mesh key={i} position={[(i % 4 - 1.5) * 1.1, Math.floor(i / 4) * 1.1, 0]}>
        <boxGeometry args={[0.9, 0.9, 0.3]} />
        <meshStandardMaterial color="#222" emissive="#fff6df" emissiveIntensity={on * 6} />
      </mesh>
    ))}
  </group>
);
