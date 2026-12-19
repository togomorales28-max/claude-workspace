import React, { useMemo } from "react";
import * as THREE from "three";
import { textTexture } from "./textures";

/** Casco original (sin logotipos): carcasa metalizada con barniz, franja central y máscara. */
export const Helmet: React.FC<{ shell: string; stripe: string; mask: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number; number?: string; numberColor?: string; frost?: THREE.Texture }> = ({ shell, stripe, mask, position, rotation, scale = 1, number, numberColor = "#C8102E", frost }) => {
  const numTex = number ? textTexture("helmetnum" + number + numberColor, 512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.font = "420px Bebas"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 26; g.strokeStyle = "#0A1730"; g.strokeText(number, 256, 280); g.fillStyle = numberColor; g.fillText(number, 256, 280); }) : null;
  const shellGeos = useMemo(() => {
    const shape = (g: THREE.SphereGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
        v.z *= 1.14; v.y *= 0.95; if (v.z > 0.2 && v.y < 0.1) v.y -= (v.z - 0.2) * 0.15;
        p.setXYZ(i, v.x, v.y, v.z); }
      g.computeVertexNormals(); return g;
    };
    const gap = Math.PI * 0.62; // abertura frontal para la cara
    return [
      shape(new THREE.SphereGeometry(1, 96, 40, 0, Math.PI * 2, 0, Math.PI * 0.44)),
      shape(new THREE.SphereGeometry(1, 96, 30, Math.PI / 2 + gap / 2, Math.PI * 2 - gap, Math.PI * 0.44, Math.PI * 0.36)),
    ];
  }, []);
  const maskBars = useMemo(() => {
    const bars: THREE.TubeGeometry[] = [];
    const arc = (y: number, r: number, spread: number) => new THREE.CatmullRomCurve3(
      [...Array(9)].map((_, i) => { const a = -spread + (i / 8) * spread * 2; return new THREE.Vector3(Math.sin(a) * r, y, 0.75 + Math.cos(a) * r * 0.55); }));
    bars.push(new THREE.TubeGeometry(arc(-0.25, 0.92, 1.15), 48, 0.045, 10));
    bars.push(new THREE.TubeGeometry(arc(-0.52, 0.85, 1.05), 48, 0.045, 10));
    bars.push(new THREE.TubeGeometry(arc(-0.78, 0.7, 0.95), 48, 0.045, 10));
    bars.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.2, 1.27), new THREE.Vector3(0, -0.55, 1.2), new THREE.Vector3(0, -0.85, 1.1)]), 16, 0.045, 10));
    return bars;
  }, []);
  const stripeGeo = useMemo(() => new THREE.TorusGeometry(1.012, 0.09, 12, 96, Math.PI * 1.15), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {shellGeos.map((g, i) => (<mesh key={i} geometry={g}>
        <meshPhysicalMaterial color={shell} metalness={0.75} roughness={0.22} clearcoat={1} clearcoatRoughness={0.05} side={THREE.DoubleSide} bumpMap={frost} bumpScale={frost ? 0.4 : 0} />
      </mesh>))}
      <mesh geometry={stripeGeo} rotation={[0, Math.PI / 2, Math.PI * -0.08]} scale={[1.14, 0.96, 1]}>
        <meshPhysicalMaterial color={stripe} metalness={0.5} roughness={0.25} clearcoat={1} />
      </mesh>
      {numTex && [-1, 1].map((sd) => (
        <mesh key={"n" + sd} position={[sd * 0.985, 0.18, -0.12]} rotation={[0, sd * Math.PI / 2, 0]}>
          <planeGeometry args={[0.62, 0.62]} />
          <meshPhysicalMaterial map={numTex} transparent metalness={0.4} roughness={0.3} clearcoat={1} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {/* orejera */}
      {[-1, 1].map((s) => (<mesh key={s} position={[s * 0.98, -0.25, 0.1]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.05, 32]} /><meshStandardMaterial color="#111" metalness={0.6} roughness={0.3} /></mesh>))}
      {maskBars.map((g, i) => (<mesh key={i} geometry={g}><meshPhysicalMaterial color={mask} metalness={0.9} roughness={0.25} clearcoat={0.6} /></mesh>))}
      {/* interior oscuro */}
      <mesh scale={[0.94, 0.9, 1.05]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#050505" roughness={1} side={THREE.BackSide} /></mesh>
    </group>
  );
};
