import React, {useMemo} from 'react';
import '@react-three/fiber';
import * as THREE from 'three';
import {Team} from './teams';

// Casco de fútbol americano procedural (geometría propia, sin logos): concha, franja, careta, orejera.
// cúpula completa + banda inferior abierta por delante (hueco de la cara, +Z)
const shellGeo = (() => {
  const g = new THREE.SphereGeometry(1, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.5);
  g.scale(1, 1.02, 1.12);
  return g;
})();
const lowerGeo = (() => {
  const g = new THREE.SphereGeometry(1, 64, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.5, Math.PI * 0.27);
  g.scale(1, 1.02, 1.12);
  return g;
})();
const stripeGeo = (() => {
  const g = new THREE.SphereGeometry(1.012, 16, 48, -0.11, 0.22, 0, Math.PI * 0.62);
  g.scale(1, 1.02, 1.12);
  g.rotateY(Math.PI / 2 + Math.PI); // a lo largo del centro (de frente a nuca)
  return g;
})();

function bar(points: [number, number, number][], r = 0.045) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 48, r, 10, false);
}
// la careta mira hacia +Z
const maskGeos = [
  bar([[-0.82, -0.05, 0.55], [-0.5, -0.12, 1.13], [0, -0.14, 1.27], [0.5, -0.12, 1.13], [0.82, -0.05, 0.55]]),
  bar([[-0.78, -0.42, 0.5], [-0.45, -0.46, 1.1], [0, -0.48, 1.22], [0.45, -0.46, 1.1], [0.78, -0.42, 0.5]]),
  bar([[-0.6, -0.78, 0.45], [-0.3, -0.82, 0.95], [0, -0.83, 1.02], [0.3, -0.82, 0.95], [0.6, -0.78, 0.45]]),
  bar([[0, -0.14, 1.27], [0, -0.48, 1.22], [0, -0.83, 1.02]]),
  bar([[-0.5, -0.12, 1.13], [-0.45, -0.46, 1.1], [-0.3, -0.82, 0.95]]),
  bar([[0.5, -0.12, 1.13], [0.45, -0.46, 1.1], [0.3, -0.82, 0.95]]),
];
const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 32);

export const Helmet: React.FC<{team: Team; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; glow?: number}> = ({
  team, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, glow = 0,
}) => {
  const mats = useMemo(() => ({
    shell: new THREE.MeshStandardMaterial({color: team.shell, metalness: 0.55, roughness: 0.22}),
    stripe: new THREE.MeshStandardMaterial({color: team.stripe, metalness: 0.4, roughness: 0.3}),
    mask: new THREE.MeshStandardMaterial({color: team.mask, metalness: 0.7, roughness: 0.35}),
    inner: new THREE.MeshStandardMaterial({color: '#0a0a0a', roughness: 0.9, side: THREE.BackSide}),
  }), [team]);
  mats.shell.emissive = new THREE.Color(team.accent);
  mats.shell.emissiveIntensity = glow * 0.35;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={shellGeo} material={mats.shell} />
      <mesh geometry={lowerGeo} material={mats.shell} />
      <mesh geometry={shellGeo} material={mats.inner} scale={0.97} />
      <mesh geometry={lowerGeo} material={mats.inner} scale={0.97} />
      <mesh geometry={stripeGeo} material={mats.stripe} />
      {maskGeos.map((g, i) => <mesh key={i} geometry={g} material={mats.mask} />)}
      <mesh geometry={earGeo} material={mats.mask} position={[0.99, -0.3, 0.15]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={earGeo} material={mats.mask} position={[-0.99, -0.3, 0.15]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
};

export const StadiumLights: React.FC<{intensity?: number}> = ({intensity = 1}) => (
  <>
    <ambientLight intensity={0.35 * intensity} />
    <directionalLight position={[4, 6, 5]} intensity={2.2 * intensity} />
    <directionalLight position={[-5, 2, 3]} intensity={0.9 * intensity} color="#8fb8ff" />
    <pointLight position={[0, -3, 4]} intensity={18 * intensity} distance={14} color="#ffd27a" />
    <directionalLight position={[0, 3, -6]} intensity={1.6 * intensity} color="#ffffff" />
  </>
);
