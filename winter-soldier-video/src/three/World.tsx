import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rng } from "../lib/time";
import { dotTexture, fieldLinesTexture, grassTexture } from "./textures";
import { C } from "../lib/theme";

/** Campo: césped procedural con franjas de corte + marcas reglamentarias. 1 unidad = 1 yarda. */
export const Field: React.FC<{ left?: string; right?: string }> = ({ left = C.bufBlue, right = C.chiNavyLight }) => {
  const grass = grassTexture();
  const mat = useMemo(() => {
    const t = grass.clone(); t.needsUpdate = true; t.repeat.set(40, 18);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, bumpMap: t, bumpScale: 1.2 });
    m.onBeforeCompile = (sh) => { // franjas de corte (mowing stripes)
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix*vec4(transformed,1.)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;")
        .replace("#include <map_fragment>", "#include <map_fragment>\nfloat st = step(0.5, fract(vWp.x/10.0)); diffuseColor.rgb *= mix(0.82, 1.08, st);");
    };
    return m;
  }, [grass]);
  const lines = fieldLinesTexture(left, right);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow><planeGeometry args={[170, 100]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[120, 53.3]} />
        <meshStandardMaterial map={lines} transparent roughness={0.9} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Estadio: graderío en anillo + público instanciado (colores de ambos equipos). */
export const Stadium: React.FC<{ t: number; flash?: number; count?: number }> = ({ t, flash = 1, count = 7000 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const r = rng(99); const arr: { m: THREE.Matrix4; c: THREE.Color; ph: number }[] = [];
    const palette = [C.bufBlue, C.bufRed, C.chiNavyLight, C.chiOrange, "#ffffff", "#20242c", "#3a3f4a"];
    for (let i = 0; i < count; i++) {
      const tier = r(); const a = r() * Math.PI * 2;
      const rx = 78 + tier * 40, rz = 50 + tier * 34, y = 2 + tier * 26;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rx, y + r() * 0.6, Math.sin(a) * rz), new THREE.Quaternion(), new THREE.Vector3(0.7, 1.1 + r() * 0.3, 0.7));
      arr.push({ m, c: new THREE.Color(palette[Math.floor(r() * palette.length)]).multiplyScalar(0.35 + r() * 0.35), ph: r() * 100 });
    }
    return arr;
  }, [count]);
  useLayoutEffect(() => {
    const im = ref.current!; data.forEach((d, i) => im.setMatrixAt(i, d.m)); im.instanceMatrix.needsUpdate = true;
  }, [data]);
  // flashes de cámaras / movimiento del público, deterministas por fotograma
  useLayoutEffect(() => {
    const im = ref.current!; const c = new THREE.Color();
    data.forEach((d, i) => {
      const f = Math.sin(t * 23 + d.ph * 7.1) > 0.995 ? 8 * flash : 1;
      c.copy(d.c).multiplyScalar(f); im.setColorAt(i, c);
    });
    im.instanceColor!.needsUpdate = true;
  });
  const bowl = useMemo(() => {
    const pts = [new THREE.Vector2(1, 0), new THREE.Vector2(1.55, 0.36), new THREE.Vector2(1.6, 0.45)];
    const g = new THREE.LatheGeometry(pts, 96); g.scale(76, 60, 76); return g;
  }, []);
  return (
    <group>
      <mesh geometry={bowl} scale={[1, 1, 0.68]} position={[0, 0, 0]}><meshStandardMaterial color="#0d1016" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.8} /></instancedMesh>
      {/* aro de pantallas LED */}
      <mesh position={[0, 30, 0]} scale={[1, 1, 0.7]}><torusGeometry args={[121, 0.6, 8, 160]} /><meshStandardMaterial color="#000" emissive="#9fc3ff" emissiveIntensity={2.5} /></mesh>
    </group>
  );
};

/** Partículas (nieve, césped, chispas) con caída determinista. */
export const Particles: React.FC<{ t: number; count: number; area: [number, number, number]; center?: [number, number, number]; color?: string; size?: number; fall?: number; drift?: number; seed?: number; opacity?: number; additive?: boolean }> = ({ t, count, area, center = [0, 0, 0], color = "#ffffff", size = 0.3, fall = 2, drift = 0.6, seed = 3, opacity = 0.9, additive }) => {
  const base = useMemo(() => { const r = rng(seed); return Float32Array.from({ length: count * 4 }, () => r()); }, [count, seed]);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); return g; }, [count]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < count; i++) {
    const [a, b, c, d] = [base[i * 4], base[i * 4 + 1], base[i * 4 + 2], base[i * 4 + 3]];
    const y = ((b * area[1] - t * fall * (0.6 + d * 0.8)) % area[1] + area[1]) % area[1];
    pos.setXYZ(i, center[0] + (a - 0.5) * area[0] + Math.sin(t * 1.3 + d * 40) * drift, center[1] + y - area[1] / 2, center[2] + (c - 0.5) * area[2] + Math.cos(t * 1.1 + a * 30) * drift);
  }
  pos.needsUpdate = true;
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={dotTexture()} color={color} size={size} transparent opacity={opacity} depthWrite={false} sizeAttenuation blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </points>
  );
};

/** Ráfaga radial (explosión de césped/chispas) para impactos. */
export const Burst: React.FC<{ k: number; count?: number; origin: [number, number, number]; color: string; speed?: number; size?: number; seed?: number; gravity?: number }> = ({ k, count = 400, origin, color, speed = 14, size = 0.25, seed = 5, gravity = 9 }) => {
  const dirs = useMemo(() => { const r = rng(seed); return [...Array(count)].map(() => { const v = new THREE.Vector3(r() - 0.5, r() * 0.9 + 0.1, r() - 0.5).normalize().multiplyScalar(0.3 + r()); return v; }); }, [count, seed]);
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); return g; }, [count]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  dirs.forEach((d, i) => pos.setXYZ(i, origin[0] + d.x * speed * k, Math.max(0.05, origin[1] + d.y * speed * k - gravity * k * k), origin[2] + d.z * speed * k));
  pos.needsUpdate = true;
  return (<points geometry={geo} frustumCulled={false}><pointsMaterial map={dotTexture()} color={color} size={size} transparent opacity={Math.max(0, 1 - k * 0.9)} depthWrite={false} /></points>);
};

/** Trofeo genérico original (copa dorada sobre peana). */
export const Trophy: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const geo = useMemo(() => {
    const p = [[0, 0], [0.9, 0], [0.9, 0.35], [0.55, 0.4], [0.5, 0.7], [0.18, 0.85], [0.14, 1.6], [0.3, 1.75], [0.85, 2.3], [1.05, 3.1], [1.0, 3.15], [0.15, 2.55], [0, 2.5]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(p, 96);
  }, []);
  return (
    <group>
      <mesh geometry={geo}><meshPhysicalMaterial color="#ffcf5a" metalness={1} roughness={0.12} clearcoat={1} emissive="#ff9d00" emissiveIntensity={glow * 0.4} /></mesh>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.95, 1.05, 0.4, 64]} /><meshPhysicalMaterial color="#14161c" metalness={0.9} roughness={0.2} /></mesh>
      {[-1, 1].map((s) => (<mesh key={s} position={[s * 1.05, 2.45, 0]} rotation={[0, 0, s * 0.3]}><torusGeometry args={[0.32, 0.06, 12, 40, Math.PI * 1.3]} /><meshPhysicalMaterial color="#ffcf5a" metalness={1} roughness={0.12} /></mesh>))}
    </group>
  );
};
