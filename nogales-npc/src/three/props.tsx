import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, mat, Plane, UNIT_BOX} from './prims';
import {rand, noise1} from '../lib/anim';
import {signTex, stuccoTex, pixelTex, dirtTex} from '../lib/textures';

export const HOUSE_COLORS = ['#f28fb1', '#4fc3c8', '#ffd166', '#f4a259', '#9bd46a', '#7a8cf0', '#e85d5d', '#fff0d6', '#c38be0', '#5fd39b'];

type HouseProps = {
  w?: number;
  h?: number;
  d?: number;
  color: string;
  seed?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  sign?: string;
  doorOpen?: number;
  noTinaco?: boolean;
};

/** posicion X local de la puerta (sobre la fachada) */
export const houseDoorX = (seed: number, w: number) => (rand(seed * 17 + 2) - 0.5) * (w - 3.2);

/** Casa mexicana de bloques: fachada al +Z (techo plano, tinaco, rejas). */
export const House: React.FC<HouseProps> = ({w = 7, h = 4.5, d = 7, color, seed = 1, position, rotation, sign, doorOpen = 0, noTinaco}) => {
  const r = (k: number) => rand(seed * 17 + k);
  const twoFloors = h > 6;
  const wallM = mat('#fff', {map: stuccoTex(color, seed)});
  const trim = new THREE.Color(color).offsetHSL(0, -0.05, -0.18).getStyle();
  const doorC = ['#7a4a2a', '#2f5d8a', '#3a3a3a', '#8a2a2a'][Math.floor(r(1) * 4)];
  const doorX = houseDoorX(seed, w);
  const winX = doorX > 0 ? doorX - 2.3 : doorX + 2.3;
  return (
    <group position={position} rotation={rotation}>
      {/* cuerpo (enterrado 3 unidades para cerros/pendientes) */}
      <mesh geometry={UNIT_BOX} material={wallM} position={[0, (h - 3) / 2, 0]} scale={[w, h + 3, d]} castShadow receiveShadow />
      {/* franja inferior */}
      <B p={[0, 0.35, d / 2 + 0.02]} s={[w + 0.02, 0.7, 0.06]} c={trim} />
      {/* pretil */}
      <B p={[0, h + 0.2, d / 2 - 0.15]} s={[w + 0.1, 0.4, 0.3]} c={trim} />
      <B p={[0, h + 0.2, -d / 2 + 0.15]} s={[w + 0.1, 0.4, 0.3]} c={trim} />
      <B p={[w / 2 - 0.15, h + 0.2, 0]} s={[0.3, 0.4, d]} c={trim} />
      <B p={[-w / 2 + 0.15, h + 0.2, 0]} s={[0.3, 0.4, d]} c={trim} />
      {/* puerta */}
      <group position={[doorX - 0.6, 1.15, d / 2 + 0.05]} rotation={[0, -doorOpen * 1.9, 0]}>
        <B p={[0.6, 0, 0]} s={[1.2, 2.3, 0.12]} c={doorC} />
        <B p={[1.0, 0, 0.08]} s={[0.1, 0.1, 0.06]} c="#e0c060" o={{tex: false, metalness: 0.6, roughness: 0.3}} />
      </group>
      <B p={[doorX, 1.15, d / 2 - 0.02]} s={[1.3, 2.4, 0.1]} c="#1a1210" shadow={false} />
      {/* ventana con rejas */}
      <group position={[winX, 1.9, d / 2 + 0.04]}>
        <B s={[1.6, 1.3, 0.06]} c="#24364f" o={{tex: false, roughness: 0.15, metalness: 0.3}} />
        <B p={[0, -0.72, 0.06]} s={[1.9, 0.16, 0.2]} c={trim} />
        {[-0.6, -0.2, 0.2, 0.6].map((x) => (
          <B key={x} p={[x, 0, 0.08]} s={[0.06, 1.4, 0.06]} c="#1c1c1c" o={{tex: false}} />
        ))}
        <B p={[0, 0, 0.08]} s={[1.7, 0.06, 0.06]} c="#1c1c1c" o={{tex: false}} />
      </group>
      {twoFloors && (
        <group position={[0, h - 1.7, d / 2 + 0.04]}>
          {[-w / 4, w / 4].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <B s={[1.4, 1.2, 0.06]} c="#24364f" o={{tex: false, roughness: 0.15, metalness: 0.3}} />
              <B p={[0, -0.68, 0.06]} s={[1.7, 0.14, 0.2]} c={trim} />
            </group>
          ))}
        </group>
      )}
      {/* tinaco negro */}
      {!noTinaco && (
        <group position={[(r(3) - 0.5) * (w - 2), h + 0.9, (r(4) - 0.5) * (d - 2)]}>
          <mesh castShadow material={mat('#1d1d1f', {tex: false, roughness: 0.6})}>
            <cylinderGeometry args={[0.7, 0.7, 1.5, 10]} />
          </mesh>
          <B p={[0, 0.8, 0]} s={[0.5, 0.15, 0.5]} c="#2a2a2a" />
        </group>
      )}
      {/* minisplit / clima */}
      {r(5) > 0.4 && <B p={[winX, h - 0.7, d / 2 + 0.3]} s={[1.1, 0.6, 0.5]} c="#e8e8e8" />}
      {sign && (
        <group position={[0, h - 0.5, d / 2 + 0.12]}>
          <B s={[w * 0.8 + 0.2, 1.1, 0.12]} c="#1a1a1a" />
          <Plane p={[0, 0, 0.07]} s={[w * 0.8, 0.95]} map={signTex(sign, {bg: '#ffe14a', fg: '#c0182a', border: '#c0182a', w: 768, h: 128})} />
        </group>
      )}
    </group>
  );
};

/** Carro de bloques (sedan o troca) */
export const Car: React.FC<{
  color: string;
  type?: 'sedan' | 'troca';
  wheelSpin?: number;
  bounce?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  driver?: React.ReactNode;
  cobweb?: boolean;
}> = ({color, type = 'sedan', wheelSpin = 0, bounce = 0, position, rotation, driver, cobweb}) => {
  const L = type === 'troca' ? 5.2 : 4.6;
  const wheel = (x: number, z: number) => (
    <group key={`${x}${z}`} position={[x, 0.45, z]} rotation={[wheelSpin, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow material={mat('#1a1a1a', {tex: false, roughness: 0.9})}>
        <cylinderGeometry args={[0.45, 0.45, 0.35, 8]} />
      </mesh>
      <B p={[x > 0 ? 0.18 : -0.18, 0, 0]} s={[0.04, 0.5, 0.18]} c="#bbbbbb" o={{tex: false, metalness: 0.7, roughness: 0.3}} shadow={false} />
    </group>
  );
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, bounce, 0]}>
        <B p={[0, 0.95, 0]} s={[2.1, 0.75, L]} c={color} o={{roughness: 0.35, metalness: 0.25, variation: 0.03}} />
        {type === 'sedan' ? (
          <>
            <B p={[0, 1.65, -0.2]} s={[1.9, 0.7, 2.4]} c={color} o={{roughness: 0.35, metalness: 0.25, variation: 0.03}} />
            <B p={[0, 1.65, 1.0]} s={[1.75, 0.55, 0.06]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[0, 1.65, -1.4]} s={[1.75, 0.55, 0.06]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[0.96, 1.65, -0.2]} s={[0.02, 0.5, 2.1]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[-0.96, 1.65, -0.2]} s={[0.02, 0.5, 2.1]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
          </>
        ) : (
          <>
            <B p={[0, 1.7, 0.7]} s={[1.95, 0.8, 1.7]} c={color} o={{roughness: 0.35, metalness: 0.25, variation: 0.03}} />
            <B p={[0, 1.75, 1.56]} s={[1.8, 0.6, 0.06]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[0.98, 1.75, 0.7]} s={[0.02, 0.5, 1.4]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[-0.98, 1.75, 0.7]} s={[0.02, 0.5, 1.4]} c="#20303f" o={{tex: false, roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.4}} shadow={false} />
            <B p={[0.95, 1.5, -1.3]} s={[0.15, 0.4, 2.4]} c={color} />
            <B p={[-0.95, 1.5, -1.3]} s={[0.15, 0.4, 2.4]} c={color} />
          </>
        )}
        {/* faros y defensa */}
        <B p={[0.7, 1.05, L / 2 + 0.01]} s={[0.4, 0.22, 0.05]} c="#fff6c0" o={{tex: false, emissive: '#fff2a0', emissiveIntensity: 0.6}} shadow={false} />
        <B p={[-0.7, 1.05, L / 2 + 0.01]} s={[0.4, 0.22, 0.05]} c="#fff6c0" o={{tex: false, emissive: '#fff2a0', emissiveIntensity: 0.6}} shadow={false} />
        <B p={[0, 0.65, L / 2 + 0.05]} s={[2.15, 0.2, 0.15]} c="#9a9a9a" o={{tex: false, metalness: 0.6, roughness: 0.4}} />
        <B p={[0.7, 1.05, -L / 2 - 0.01]} s={[0.35, 0.2, 0.05]} c="#ff2a2a" o={{tex: false, emissive: '#ff0000', emissiveIntensity: 0.5}} shadow={false} />
        <B p={[-0.7, 1.05, -L / 2 - 0.01]} s={[0.35, 0.2, 0.05]} c="#ff2a2a" o={{tex: false, emissive: '#ff0000', emissiveIntensity: 0.5}} shadow={false} />
        {driver && <group position={[0.45, 0.55, type === 'troca' ? 0.55 : 0.1]}>{driver}</group>}
        {cobweb && (
          <>
            <B p={[0, 2.05, 0.4]} r={[0, 0.6, 0]} s={[1.4, 0.02, 0.02]} c="#f0f0f0" o={{tex: false, transparent: true, opacity: 0.7}} shadow={false} />
            <B p={[0, 2.05, 0.4]} r={[0, -0.6, 0]} s={[1.4, 0.02, 0.02]} c="#f0f0f0" o={{tex: false, transparent: true, opacity: 0.7}} shadow={false} />
            <B p={[0.6, 1.4, 1.0]} r={[0, 0, 0.7]} s={[0.9, 0.02, 0.02]} c="#f0f0f0" o={{tex: false, transparent: true, opacity: 0.7}} shadow={false} />
            <B p={[0, 1.2, 2.32]} s={[1.6, 0.6, 0.01]} c="#9a8f7a" o={{tex: false, transparent: true, opacity: 0.35}} shadow={false} />
          </>
        )}
      </group>
      {[
        [1.0, L / 2 - 0.9],
        [-1.0, L / 2 - 0.9],
        [1.0, -L / 2 + 0.9],
        [-1.0, -L / 2 + 0.9],
      ].map(([x, z]) => wheel(x, z))}
    </group>
  );
};

/** Carrito de dogos sonorenses */
export const DogoCart: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]; steam?: number}> = ({position, rotation, steam = 0}) => (
  <group position={position} rotation={rotation}>
    <B p={[0, 1.0, 0]} s={[1.6, 0.9, 2.6]} c="#c9ced6" o={{metalness: 0.5, roughness: 0.35, variation: 0.03}} />
    <B p={[0, 1.5, 0]} s={[1.7, 0.1, 2.7]} c="#8d949e" o={{metalness: 0.6, roughness: 0.3}} />
    {/* plancha con dogos */}
    {[-0.6, -0.2, 0.2, 0.6].map((z, i) => (
      <B key={z} p={[i % 2 ? 0.25 : -0.25, 1.62, z]} s={[0.22, 0.14, 0.5]} c="#d9714f" o={{roughness: 0.5}} />
    ))}
    <B p={[0.55, 1.6, 0.9]} s={[0.25, 0.2, 0.25]} c="#3fa34d" />
    <B p={[0.55, 1.6, 0.55]} s={[0.25, 0.2, 0.25]} c="#e8c43a" />
    {/* letrero */}
    <B p={[0.81, 1.0, 0]} s={[0.04, 0.75, 2.3]} c="#f7f2e8" shadow={false} />
    <Plane p={[0.84, 1.0, 0]} r={[0, Math.PI / 2, 0]} s={[2.2, 0.66]} map={signTex('DOGOS', {bg: '#ffffff', fg: '#d6322b', sub: 'ESTILO SONORA', w: 512, h: 160})} />
    <Plane p={[-0.84, 1.0, 0]} r={[0, -Math.PI / 2, 0]} s={[2.2, 0.66]} map={signTex('DOGOS', {bg: '#ffffff', fg: '#d6322b', sub: 'ESTILO SONORA', w: 512, h: 160})} />
    {/* sombrilla */}
    <B p={[0, 2.6, -1.1]} s={[0.08, 2.2, 0.08]} c="#666" o={{tex: false}} />
    {[0, 1, 2, 3].map((i) => (
      <B key={i} p={[0, 3.65 + (i % 2) * 0.01, -1.1]} r={[0, (i * Math.PI) / 4, 0]} s={[2.8, 0.12, 0.7]} c={i % 2 ? '#ffd23f' : '#e94e3c'} />
    ))}
    {/* ruedas */}
    {[
      [0.85, 0.85],
      [-0.85, 0.85],
      [0.85, -0.85],
      [-0.85, -0.85],
    ].map(([x, z]) => (
      <mesh key={`${x}${z}`} position={[x, 0.35, z]} rotation={[0, 0, Math.PI / 2]} castShadow material={mat('#1a1a1a', {tex: false})}>
        <cylinderGeometry args={[0.35, 0.35, 0.2, 8]} />
      </mesh>
    ))}
    {/* manija */}
    <B p={[0, 1.4, -1.5]} s={[1.4, 0.08, 0.08]} c="#555" o={{tex: false, metalness: 0.6}} />
    {steam > 0 &&
      [0, 1, 2].map((i) => (
        <B key={i} p={[0, 1.9 + i * 0.35, -0.2 + i * 0.1]} s={[0.25 - i * 0.05, 0.25 - i * 0.05, 0.25 - i * 0.05]} c="#ffffff" o={{tex: false, transparent: true, opacity: 0.35 * steam}} shadow={false} />
      ))}
  </group>
);

export const LampPost: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]}> = ({position, rotation}) => (
  <group position={position} rotation={rotation}>
    <B p={[0, 2.6, 0]} s={[0.22, 5.2, 0.22]} c="#5a5f66" o={{metalness: 0.4, roughness: 0.5}} />
    <B p={[0, 5.1, 0.7]} s={[0.15, 0.15, 1.5]} c="#5a5f66" />
    <B p={[0, 4.95, 1.35]} s={[0.5, 0.2, 0.6]} c="#3a3f46" />
    <B p={[0, 4.83, 1.35]} s={[0.4, 0.05, 0.5]} c="#fff6d0" o={{tex: false, emissive: '#ffe9a0', emissiveIntensity: 0.4}} shadow={false} />
  </group>
);

export const PowerPole: React.FC<{position?: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <B p={[0, 4, 0]} s={[0.3, 8, 0.3]} c="#6b4a2e" o={{variation: 0.1}} />
    <B p={[0, 7.4, 0]} s={[2.4, 0.18, 0.2]} c="#6b4a2e" />
    <B p={[0.9, 7.6, 0]} s={[0.12, 0.25, 0.12]} c="#e0e0e0" />
    <B p={[-0.9, 7.6, 0]} s={[0.12, 0.25, 0.12]} c="#e0e0e0" />
    <mesh position={[0.4, 6.4, 0.25]} castShadow material={mat('#5a6068', {tex: false, metalness: 0.4})}>
      <cylinderGeometry args={[0.3, 0.3, 0.9, 8]} />
    </mesh>
  </group>
);

/** Cable colgante entre dos puntos (bloques pequenos) */
export const Cable: React.FC<{a: [number, number, number]; b: [number, number, number]; sag?: number}> = ({a, b, sag = 0.8}) => {
  const segs = 10;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t));
  }
  return (
    <>
      {pts.slice(0, -1).map((p, i) => {
        const q = pts[i + 1];
        const mid = p.clone().add(q).multiplyScalar(0.5);
        const len = p.distanceTo(q);
        const obj = new THREE.Object3D();
        obj.position.copy(mid);
        obj.lookAt(q);
        return <mesh key={i} geometry={UNIT_BOX} material={mat('#151515', {tex: false})} position={mid} rotation={obj.rotation} scale={[0.05, 0.05, len]} />;
      })}
    </>
  );
};

export const StopSign: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]}> = ({position, rotation}) => (
  <group position={position} rotation={rotation}>
    <B p={[0, 1.4, 0]} s={[0.12, 2.8, 0.12]} c="#8a8f96" o={{metalness: 0.5}} />
    <mesh position={[0, 3.0, 0.08]} rotation={[Math.PI / 2, Math.PI / 8, 0]} castShadow material={mat('#d6322b', {tex: false, roughness: 0.4})}>
      <cylinderGeometry args={[0.6, 0.6, 0.06, 8]} />
    </mesh>
    <Plane p={[0, 3.0, 0.12]} s={[0.95, 0.4]} map={signTex('ALTO', {bg: '#d6322b', fg: '#ffffff', w: 256, h: 108})} />
  </group>
);

/** Arbol de mezquite estilo bloque */
export const Tree: React.FC<{position?: [number, number, number]; seed?: number; scale?: number}> = ({position, seed = 1, scale = 1}) => (
  <group position={position} scale={scale}>
    <B p={[0, 1.2, 0]} s={[0.4, 2.4, 0.4]} c="#5a3a22" o={{variation: 0.12}} />
    <B p={[0.4, 2.3, 0]} r={[0, 0, -0.6]} s={[0.25, 1.2, 0.25]} c="#5a3a22" />
    {[0, 1, 2, 3, 4].map((i) => (
      <B
        key={i}
        p={[(rand(seed + i) - 0.5) * 2.4, 2.8 + rand(seed + i + 9) * 0.9, (rand(seed + i + 3) - 0.5) * 2.4]}
        s={[1.4 + rand(seed + i + 5), 0.9, 1.4 + rand(seed + i + 7)]}
        c={i % 2 ? '#5f8a3a' : '#6f9a42'}
        o={{variation: 0.12}}
      />
    ))}
  </group>
);

/** Nubes de bloques */
export const Clouds: React.FC<{frame: number; y?: number; spread?: number; count?: number; z?: number}> = ({frame, y = 70, spread = 260, count = 14, z = -120}) => (
  <group>
    {Array.from({length: count}).map((_, i) => {
      const x = ((rand(i * 3) - 0.5) * spread + frame * 0.03 * (1 + rand(i))) % spread;
      return (
        <group key={i} position={[x, y + rand(i * 7) * 30, z + (rand(i * 11) - 0.5) * 160]}>
          <B s={[14 + rand(i) * 10, 3, 8]} c="#ffffff" o={{tex: false, emissive: '#ffffff', emissiveIntensity: 0.25}} shadow={false} receive={false} />
          <B p={[3, 2, 0]} s={[8, 3, 6]} c="#ffffff" o={{tex: false, emissive: '#ffffff', emissiveIntensity: 0.25}} shadow={false} receive={false} />
        </group>
      );
    })}
  </group>
);

/**
 * Terreno de voxeles instanciado (cerros) con casitas de colores encima.
 * height(x,z) define la altura; una columna por celda.
 */
export const VoxelTerrain: React.FC<{
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  step?: number;
  height: (x: number, z: number) => number;
  houseChance?: (x: number, z: number, h: number) => number;
  seed?: number;
  base?: number;
  castShadow?: boolean;
}> = ({x0, x1, z0, z1, step = 2, height, houseChance, seed = 1, base = -10, castShadow = false}) => {
  const {terrain, houses} = useMemo(() => {
    const cols: {x: number; z: number; h: number}[] = [];
    for (let x = x0; x < x1; x += step)
      for (let z = z0; z < z1; z += step) {
        const h = Math.round(height(x, z) / 0.5) * 0.5;
        if (h > -9) cols.push({x, z, h});
      }
    const tMat = new THREE.MeshStandardMaterial({map: dirtTex(), roughness: 0.95, vertexColors: false});
    const terrain = new THREE.InstancedMesh(UNIT_BOX, tMat, cols.length);
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    const hs: {x: number; z: number; h: number; w: number; hh: number; c: string; rot: number}[] = [];
    cols.forEach((c, i) => {
      const hgt = c.h - base;
      m.makeScale(step, hgt, step);
      m.setPosition(c.x, base + hgt / 2, c.z);
      terrain.setMatrixAt(i, m);
      const n = noise1(c.x * 0.15 + c.z * 0.07, seed);
      // mezcla de tierra (cafe) y monte (verde seco)
      if (n > 0.1) col.set('#7d8a3e');
      else if (n > -0.3) col.set('#a07a4a');
      else col.set('#b88a55');
      col.offsetHSL(0, 0, (rand(i + seed) - 0.5) * 0.06);
      terrain.setColorAt(i, col);
      if (houseChance) {
        const p = houseChance(c.x, c.z, c.h);
        if (rand(i * 3.3 + seed) < p) {
          hs.push({
            x: c.x + (rand(i + 1) - 0.5) * 0.4,
            z: c.z + (rand(i + 2) - 0.5) * 0.4,
            h: c.h,
            w: step * (0.7 + rand(i + 4) * 0.25),
            hh: 1.2 + rand(i + 5) * 1.6,
            c: HOUSE_COLORS[Math.floor(rand(i + 6) * HOUSE_COLORS.length)],
            rot: Math.floor(rand(i + 7) * 4) * (Math.PI / 2),
          });
        }
      }
    });
    terrain.instanceMatrix.needsUpdate = true;
    if (terrain.instanceColor) terrain.instanceColor.needsUpdate = true;
    terrain.receiveShadow = true;
    terrain.castShadow = castShadow;

    const hMat = new THREE.MeshStandardMaterial({map: pixelTex('#ffffff', 0.08, 8, 4), roughness: 0.8});
    const housesMesh = new THREE.InstancedMesh(UNIT_BOX, hMat, Math.max(1, hs.length * 2));
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    hs.forEach((h, i) => {
      e.set(0, h.rot, 0);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(h.x, h.h + h.hh / 2, h.z), q, new THREE.Vector3(h.w, h.hh, h.w * 0.85));
      housesMesh.setMatrixAt(i * 2, m);
      housesMesh.setColorAt(i * 2, col.set(h.c));
      // tinaco / segundo piso
      m.compose(new THREE.Vector3(h.x + h.w * 0.2, h.h + h.hh + 0.3, h.z), q, new THREE.Vector3(0.5, 0.6, 0.5));
      housesMesh.setMatrixAt(i * 2 + 1, m);
      housesMesh.setColorAt(i * 2 + 1, col.set('#1d1d1f'));
    });
    housesMesh.count = hs.length * 2;
    housesMesh.instanceMatrix.needsUpdate = true;
    if (housesMesh.instanceColor) housesMesh.instanceColor.needsUpdate = true;
    housesMesh.castShadow = true;
    housesMesh.receiveShadow = true;
    return {terrain, houses: housesMesh};
  }, [x0, x1, z0, z1, step, seed, base]);
  return (
    <>
      <primitive object={terrain} />
      <primitive object={houses} />
    </>
  );
};

/** Refri de tienda con botellas */
export const Fridge: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]; glow?: number}> = ({position, rotation, glow = 0.5}) => (
  <group position={position} rotation={rotation}>
    <B p={[0, 1.4, 0]} s={[1.6, 2.8, 1.0]} c="#d6322b" o={{roughness: 0.4}} />
    <B p={[0, 1.45, 0.51]} s={[1.35, 2.3, 0.04]} c="#bfe6ff" o={{tex: false, transparent: true, opacity: 0.35, emissive: '#e6f6ff', emissiveIntensity: glow * 0.4}} shadow={false} />
    {[0.6, 1.3, 2.0].map((y) =>
      [-0.45, -0.15, 0.15, 0.45].map((x, i) => (
        <group key={`${x}${y}`} position={[x, y, 0.2]}>
          <B p={[0, 0, 0]} s={[0.16, 0.42, 0.16]} c={i % 2 ? '#3a1a0a' : '#e85a2a'} o={{roughness: 0.2}} />
          <B p={[0, 0.28, 0]} s={[0.08, 0.12, 0.08]} c="#d6322b" o={{tex: false}} />
        </group>
      )),
    )}
    <Plane p={[0, 2.67, 0.52]} s={[1.3, 0.22]} map={signTex('REFRESCOS', {bg: '#d6322b', fg: '#ffffff', w: 512, h: 96})} />
  </group>
);

/** Repisa con productos de colores */
export const Shelf: React.FC<{position?: [number, number, number]; rotation?: [number, number, number]; seed?: number; w?: number}> = ({position, rotation, seed = 1, w = 4}) => {
  const colors = ['#f1c40f', '#e74c3c', '#3498db', '#2ecc71', '#e67e22', '#9b59b6', '#ffffff', '#d35400'];
  return (
    <group position={position} rotation={rotation}>
      <B p={[0, 1.6, -0.25]} s={[w, 3.2, 0.1]} c="#8a5a3a" />
      {[0.3, 1.1, 1.9, 2.7].map((y, row) => (
        <group key={y}>
          <B p={[0, y, 0]} s={[w, 0.08, 0.6]} c="#a06a40" />
          {Array.from({length: Math.floor(w / 0.42)}).map((_, i) => {
            const hh = 0.3 + rand(seed + row * 31 + i) * 0.35;
            return (
              <B
                key={i}
                p={[-w / 2 + 0.25 + i * 0.42, y + 0.04 + hh / 2, 0.02]}
                s={[0.34, hh, 0.4]}
                c={colors[Math.floor(rand(seed * 7 + row * 13 + i * 3) * colors.length)]}
                o={{variation: 0.1}}
              />
            );
          })}
        </group>
      ))}
    </group>
  );
};

/** Plato con tortillas / comida de la tia */
export const Plate: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[0.9, 0.06, 0.9]} c="#f4f4f4" o={{tex: false, roughness: 0.3}} />
    <B p={[0, 0.08, 0]} s={[0.6, 0.1, 0.6]} c="#e8c98a" />
    <B p={[0.1, 0.16, 0.05]} s={[0.4, 0.08, 0.4]} c="#7a3b1f" />
    <B p={[-0.15, 0.2, -0.1]} s={[0.15, 0.08, 0.15]} c="#3fa34d" />
  </group>
);

/** Moneda */
export const Coin: React.FC<{position?: [number, number, number]; spin?: number}> = ({position, spin = 0}) => (
  <group position={position} rotation={[0, spin, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={mat('#ffcc33', {tex: false, metalness: 0.8, roughness: 0.25, emissive: '#7a5a00', emissiveIntensity: 0.4})}>
      <cylinderGeometry args={[0.25, 0.25, 0.06, 10]} />
    </mesh>
  </group>
);
