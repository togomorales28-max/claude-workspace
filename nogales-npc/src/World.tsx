import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {rng, textTex} from './util';

export const WALL_Z = -222;
// Nogales: narrow valley with the avenue at x≈0, houses climbing the hills on both sides
export function H(x: number, z: number) {
  const d = Math.abs(x);
  const base = d < 20 ? 0 : Math.pow(d - 20, 1.08) * 0.5;
  const wob = (Math.sin(z * 0.025 + x * 0.04) * 4 + Math.sin(z * 0.061 - x * 0.03) * 2.5) * Math.min(1, Math.max(0, (d - 20) / 25));
  return Math.max(0, base + wob);
}

export const Sky: React.FC<{top: string; bottom: string; sun?: [number, number, number]; sunColor?: string}> = ({top, bottom, sun = [0, 0.3, -1], sunColor = '#ffdd99'}) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new THREE.Color()}, bottom: {value: new THREE.Color()}, sun: {value: new THREE.Vector3()}, sunColor: {value: new THREE.Color()}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 sun; uniform vec3 sunColor; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); vec3 c = mix(bottom, top, pow(h,0.8)); float s = max(dot(normalize(vP), normalize(sun)),0.0); c += sunColor*(pow(s,600.0)*2.0 + pow(s,12.0)*0.35); gl_FragColor = vec4(c,1.0);} ',
  }), []);
  mat.uniforms.top.value.set(top); mat.uniforms.bottom.value.set(bottom); mat.uniforms.sun.value.set(...sun); mat.uniforms.sunColor.value.set(sunColor);
  return <mesh material={mat} scale={1500}><sphereGeometry args={[1, 32, 16]} /></mesh>;
};

export const Lights: React.FC<{sun: [number, number, number]; target: [number, number, number]; sunColor?: string; sunInt?: number; sky?: string; ground?: string; hemi?: number; shadowSize?: number}> = ({sun, target, sunColor = '#fff1d6', sunInt = 2.6, sky = '#bfd9ff', ground = '#8a6b4a', hemi = 0.9, shadowSize = 40}) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(...target);
  useLayoutEffect(() => { if (ref.current) { ref.current.target = tgt; tgt.updateMatrixWorld(); } });
  return (
    <>
      <primitive object={tgt} />
      <hemisphereLight args={[sky, ground, hemi]} />
      <directionalLight ref={ref} position={[target[0] + sun[0], target[1] + sun[1], target[2] + sun[2]]} color={sunColor} intensity={sunInt} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-shadowSize} shadow-camera-right={shadowSize} shadow-camera-top={shadowSize} shadow-camera-bottom={-shadowSize} shadow-camera-near={1} shadow-camera-far={400} />
    </>
  );
};

function useInstances(ref: React.RefObject<THREE.InstancedMesh>, items: {p: number[]; s: number[]; c: string; r?: number}[]) {
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return; const o = new THREE.Object3D(); const col = new THREE.Color();
    items.forEach((it, i) => { o.position.set(it.p[0], it.p[1], it.p[2]); o.rotation.set(0, it.r ?? 0, 0); o.scale.set(it.s[0], it.s[1], it.s[2]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(it.c)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere();
  }, [items]);
}
export const Boxes: React.FC<{items: {p: number[]; s: number[]; c: string; r?: number}[]; rough?: number; cast?: boolean; emissive?: number; metal?: number}> = ({items, rough = 0.85, cast = true, emissive = 0, metal = 0}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useInstances(ref, items);
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, items.length]} castShadow={cast} receiveShadow frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={rough} metalness={metal} emissive={emissive ? '#ffffff' : '#000'} emissiveIntensity={emissive} />
    </instancedMesh>
  );
};
export const Cyls: React.FC<{items: {p: number[]; s: number[]; c: string}[]}> = ({items}) => {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useInstances(ref, items);
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, items.length]} castShadow receiveShadow frustumCulled={false}>
      <cylinderGeometry args={[0.5, 0.5, 1, 12]} />
      <meshStandardMaterial roughness={0.5} />
    </instancedMesh>
  );
};

export const Terrain: React.FC<{tint?: string}> = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 1500, 220, 420); g.rotateX(-Math.PI / 2); g.translate(0, 0, 350);
    const pos = g.attributes.position; const cols: number[] = []; const c = new THREE.Color(); const r = rng(3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i); const h = H(x, z); pos.setY(i, h - (Math.abs(x) < 15 ? 0.02 : 0));
      const n = r();
      if (Math.abs(x) < 15) c.set('#4a4a4f'); else c.set(n > 0.55 ? '#8a7a4e' : n > 0.25 ? '#a68a5f' : '#6f7d45');
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
  }, []);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} flatShading /></mesh>;
};

const HOUSE_COLS = ['#f28cb1', '#3fc1c9', '#ffd25e', '#f5f1e6', '#ff8c42', '#8fd16a', '#a98fe0', '#e85d5d', '#6cb4ee', '#f7b2a0', '#fff07a'];
export const Houses: React.FC<{zMin?: number; zMax?: number; clear?: [number, number, number]}> = ({zMin = -400, zMax = 300, clear}) => {
  const {boxes, tanks} = useMemo(() => {
    const r = rng(11); const boxes: any[] = []; const tanks: any[] = [];
    for (const side of [-1, 1]) for (let xi = 0; xi < 22; xi++) for (let z = zMin; z < zMax; z += 6.5) {
      if (Math.abs(z - WALL_Z) < 6) continue;
      if (r() < 0.18) continue;
      const x = side * (26 + xi * 6.4 + r() * 2.5); const zz = z + r() * 2.5;
      if (clear && Math.hypot(x - clear[0], zz - clear[1]) < clear[2]) { r(); r(); r(); r(); r(); r(); r(); continue; }
      const w = 4 + r() * 2.2, d = 4 + r() * 2.2, h = 2.6 + r() * 2.6 + (r() < 0.2 ? 2.8 : 0);
      const y = H(x, zz); const col = HOUSE_COLS[Math.floor(r() * HOUSE_COLS.length)];
      boxes.push({p: [x, y + h / 2 - 1.2, zz], s: [w, h + 2.4, d], c: col});
      boxes.push({p: [x, y + h + 0.15, zz], s: [w + 0.3, 0.3, d + 0.3], c: '#d8d2c4'});
      // door + window
      boxes.push({p: [x - side * (w / 2 + 0.02), y + 0.9, zz - d * 0.2], s: [0.08, 1.8, 0.9], c: '#5a3a22'});
      boxes.push({p: [x - side * (w / 2 + 0.02), y + 1.6, zz + d * 0.22], s: [0.08, 0.9, 1.1], c: '#26394d'});
      if (r() < 0.5) tanks.push({p: [x + r() * 1.5 - 0.7, y + h + 0.95, zz + r() * 1.5 - 0.7], s: [1.2, 1.4, 1.2], c: '#151515'});
    }
    return {boxes, tanks};
  }, [zMin, zMax, clear?.[0]]);
  return <><Boxes items={boxes} /><Cyls items={tanks} /></>;
};

const SHOP_COLS = ['#d94f3d', '#2f8f83', '#f0b33a', '#6a4fb3', '#e86f9a', '#3a7bd5', '#f2e3c6', '#78a843'];
const SIGNS = ['FARMACIA', 'DENTISTA', 'CURIOS', 'TACOS', 'ÓPTICA', 'CAMBIO $', 'BIRRIA', 'FARMACIA', 'DULCERÍA', 'MARISCOS'];
export const Avenue: React.FC<{zMin?: number; zMax?: number; signs?: boolean}> = ({zMin = -210, zMax = 160, signs = true}) => {
  const {items, signList} = useMemo(() => {
    const r = rng(5); const items: any[] = []; const signList: {p: [number, number, number]; r: number; t: string; c: string}[] = [];
    // sidewalks & lane marks
    for (const s of [-1, 1]) items.push({p: [s * 14.5, 0.15, (zMin + zMax) / 2], s: [3, 0.3, zMax - zMin], c: '#b9b2a6'});
    for (let z = zMin; z < zMax; z += 6) items.push({p: [4, 0.02, z], s: [0.3, 0.04, 3], c: '#f4f1e8'});
    for (let z = zMin; z < zMax; z += 6) items.push({p: [-4, 0.02, z], s: [0.3, 0.04, 3], c: '#f4f1e8'});
    let i = 0;
    for (const s of [-1, 1]) for (let z = zMin + 8; z < zMax; z += 9 + r() * 3) {
      const w = 8 + r() * 2, h = 5 + r() * 5, d = 7 + r() * 2; const c = SHOP_COLS[Math.floor(r() * SHOP_COLS.length)];
      items.push({p: [s * (16 + w / 2), h / 2, z], s: [w, h, d], c});
      items.push({p: [s * 15.6, 3.1, z], s: [1.4, 0.2, d * 0.9], c: ['#2a6e3f', '#c0392b', '#f0f0f0', '#1f4e79'][i % 4]}); // awning
      items.push({p: [s * 15.95, 1.3, z], s: [0.1, 2.4, d * 0.6], c: '#2a2a2a'}); // shop opening
      if (signs) signList.push({p: [s * 15.9, 4.1, z], r: s > 0 ? -Math.PI / 2 : Math.PI / 2, t: SIGNS[i % SIGNS.length], c});
      i++;
    }
    return {items, signList};
  }, [zMin, zMax, signs]);
  return (
    <>
      <Boxes items={items} />
      {signList.map((s, k) => (
        <mesh key={k} position={s.p} rotation={[0, s.r, 0]}>
          <planeGeometry args={[5.2, 1.3]} />
          <meshStandardMaterial map={textTex(s.t, {color: '#fff', bg: '#1d1d1d', size: 84, border: s.c})} emissive="#ffffff" emissiveIntensity={0.15} emissiveMap={textTex(s.t, {color: '#fff', bg: '#1d1d1d', size: 84, border: s.c})} />
        </mesh>
      ))}
    </>
  );
};

export const StreetSign: React.FC<{p: [number, number, number]; text: string; rot?: number}> = ({p, text, rot = 0}) => (
  <group position={p} rotation={[0, rot, 0]}>
    <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.08, 0.08, 4.4, 8]} /><meshStandardMaterial color="#888" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[1.4, 4.1, 0]} castShadow>
      <boxGeometry args={[3.2, 0.8, 0.08]} />
      {[0, 1, 2, 3].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#1c6b3a" />)}
      <meshStandardMaterial attach="material-4" map={textTex(text, {color: '#fff', bg: '#1c6b3a', border: '#fff', size: 82, radius: 10})} />
      <meshStandardMaterial attach="material-5" map={textTex(text, {color: '#fff', bg: '#1c6b3a', border: '#fff', size: 82, radius: 10})} />
    </mesh>
  </group>
);

export const BorderWall: React.FC<{xMin?: number; xMax?: number}> = ({xMin = -260, xMax = 260}) => {
  const items = useMemo(() => {
    const it: any[] = [];
    for (let x = xMin; x < xMax; x += 0.75) {
      if (x > -13 && x < 13) continue; // garita gap
      const y = H(x, WALL_Z); it.push({p: [x, y + 4.5, WALL_Z], s: [0.3, 11, 0.3], c: '#7d3c1a'});
    }
    for (let x = xMin; x < xMax; x += 6) { const y = H(x, WALL_Z); it.push({p: [x, y + 9.6, WALL_Z], s: [6.1, 0.8, 0.5], c: '#6a3317'}); }
    return it;
  }, [xMin, xMax]);
  return <Boxes items={items} metal={0.3} rough={0.7} />;
};

export const Garita: React.FC<{glow?: number}> = ({glow = 0}) => {
  const items = useMemo(() => {
    const it: any[] = [];
    it.push({p: [0, 7.5, WALL_Z + 4], s: [28, 0.8, 14], c: '#e9e6df'});
    it.push({p: [0, 8.3, WALL_Z + 4], s: [28.4, 0.6, 14.4], c: '#9b2335'});
    for (const x of [-12, -4, 4, 12]) for (const z of [-2, 10]) it.push({p: [x, 3.7, WALL_Z + z], s: [0.8, 7.4, 0.8], c: '#cfcac0'});
    for (const x of [0, 8]) { it.push({p: [x, 1.4, WALL_Z + 4], s: [2, 2.8, 2.4], c: '#f4f1ea'}); it.push({p: [x, 1.8, WALL_Z + 5.21], s: [1.4, 1, 0.05], c: '#3b5f7a'}); }
    return it;
  }, []);
  return (
    <>
      <Boxes items={items} />
      <mesh position={[0, 10.2, WALL_Z + 11.25]}>
        <planeGeometry args={[18, 2.6]} />
        <meshStandardMaterial map={textTex('GARITA  ▸ USA', {color: '#fff', bg: '#123c69', border: '#fff', size: 86, w: 1024, h: 150})} emissive="#ffffff" emissiveIntensity={0.25} emissiveMap={textTex('GARITA  ▸ USA', {color: '#fff', bg: '#123c69', border: '#fff', size: 86, w: 1024, h: 150})} />
      </mesh>
      {/* force field over the crossing */}
      <mesh position={[0, 4, WALL_Z]}>
        <planeGeometry args={[26, 8]} />
        <meshBasicMaterial color="#39c6ff" transparent opacity={0.2 + glow * 0.4} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
};

// Instanced endless car line
const CAR_COLS = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#27ae60', '#2980b9', '#f1c40f', '#8e44ad', '#d35400', '#bdc3c7', '#1abc9c', '#34495e'];
export function carSlots(zFrom: number, zTo: number, lanes = [-6, -2, 2, 6]) {
  const r = rng(21); const out: {x: number; z: number; c: string; truck: boolean}[] = [];
  for (const x of lanes) for (let z = zFrom; z < zTo; z += 6.4 + r() * 0.8) out.push({x: x + (r() - 0.5) * 0.4, z, c: CAR_COLS[Math.floor(r() * CAR_COLS.length)], truck: r() < 0.25});
  return out;
}
export const Cars: React.FC<{slots: ReturnType<typeof carSlots>; t: number; crawl?: number}> = ({slots, t, crawl = 0}) => {
  const {body, cab, wheels, heads} = useMemo(() => {
    const body: any[] = [], cab: any[] = [], wheels: any[] = [], heads: any[] = [];
    slots.forEach((s, i) => {
      const len = s.truck ? 5.4 : 4.4;
      body.push({p: [s.x, 0.95, s.z], s: [2, 1.1, len], c: s.c});
      cab.push({p: [s.x, 1.85, s.z + (s.truck ? 0.6 : 0.2)], s: [1.8, 0.8, s.truck ? 2 : 2.4], c: '#22313f'});
      if (s.truck) body.push({p: [s.x, 1.6, s.z - 1.6], s: [2, 0.2, 2.2], c: s.c});
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) wheels.push({p: [s.x + dx * 0.95, 0.45, s.z + dz * (len / 2 - 0.9)], s: [0.5, 0.9, 0.9], c: '#111'});
      heads.push({p: [s.x - 0.45, 1.95, s.z + 0.6], s: [0.5, 0.5, 0.5], c: ['#e0ac7e', '#c68642', '#8d5524'][i % 3]});
    });
    return {body, cab, wheels, heads};
  }, [slots]);
  const off = -crawl * t;
  return (
    <group position={[0, 0, off]}>
      <Boxes items={body} rough={0.35} metal={0.35} />
      <Boxes items={cab} rough={0.1} metal={0.6} />
      <Boxes items={wheels} />
      <Boxes items={heads} />
    </group>
  );
};

export const Rain: React.FC<{t: number; center: [number, number, number]; n?: number; size?: number}> = ({t, center, n = 3000, size = 40}) => {
  const seeds = useMemo(() => { const r = rng(9); return Array.from({length: n}, () => [r(), r(), r()]); }, [n]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const arr = new Float32Array(n * 6); const Hh = 30;
  seeds.forEach(([a, b, c], i) => {
    const x = center[0] + (a - 0.5) * size, z = center[2] + (b - 0.5) * size;
    const y = center[1] - 8 + ((c * Hh - t * 38) % Hh + Hh) % Hh;
    arr.set([x, y, z, x - 0.15, y + 1.1, z], i * 6);
  });
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  return <lineSegments geometry={geo}><lineBasicMaterial color="#a9c7e8" transparent opacity={0.55} /></lineSegments>;
};
