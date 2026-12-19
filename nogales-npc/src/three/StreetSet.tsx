import React, {useMemo} from 'react';
import * as THREE from 'three';
import {B, mat} from './prims';
import {House, LampPost, PowerPole, Cable, StopSign, Tree, Clouds, VoxelTerrain, HOUSE_COLORS, Car} from './props';
import {asphaltTex, sidewalkTex} from '../lib/textures';
import {noise1, rand} from '../lib/anim';

/** Pendiente de la calle (subida tipica de Nogales) */
export const SLOPE = 0.2;
export const groundY = (z: number) => (z >= 0 ? 0 : -z * SLOPE);
export const SLOPE_ANGLE = Math.atan(SLOPE);

export const ROAD_HALF = 4;
export const WALK_W = 2.5;
export const HOUSE_X = ROAD_HALF + WALK_W; // donde empiezan las fachadas
export const WALK_Y = 0.25;

export const TIENDA_Z = 2;
export const TIA_Z = 17;
export const POST_POS: [number, number, number] = [4.85, WALK_Y, 6];

type Lot = {z: number; w: number; side: 1 | -1; color: string; h: number; sign?: string; seed: number};

const buildLots = (): Lot[] => {
  const lots: Lot[] = [];
  for (const side of [1, -1] as const) {
    let z = 38;
    let i = 0;
    while (z > -120) {
      const w = 6 + Math.round(rand(i * 7 + side * 3) * 3);
      const zc = z - w / 2;
      let color = HOUSE_COLORS[Math.floor(rand(i * 13 + side * 5) * HOUSE_COLORS.length)];
      let sign: string | undefined;
      let h = 4 + Math.round(rand(i * 5 + side) * 4);
      if (side === 1 && Math.abs(zc - TIENDA_Z) < w / 2 + 0.01) {
        color = '#ffe9b0';
        sign = 'ABARROTES DON CHUY';
        h = 5;
      }
      if (side === -1 && Math.abs(zc - TIA_Z) < w / 2 + 0.01) {
        color = '#f28fb1';
        h = 4.6;
      }
      lots.push({z: zc, w, side, color, h, sign, seed: i * 2 + (side > 0 ? 1 : 0)});
      z -= w + 0.4;
      i++;
    }
  }
  return lots;
};

/** Fija la posicion exacta de la tienda / casa de la tia (centro de su lote) */
export const LOTS = buildLots();
export const lotAt = (side: 1 | -1, z: number) => LOTS.filter((l) => l.side === side).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z))[0];
export const TIENDA_LOT = lotAt(1, TIENDA_Z);
export const TIA_LOT = lotAt(-1, TIA_Z);

const terrainH = (x: number, z: number) => {
  const ax = Math.abs(x);
  const g = groundY(Math.min(z, 0));
  if (ax < 17 && z > -125) return -12; // corredor de la calle
  const side = Math.max(0, ax - 15) * 0.5;
  const back = Math.max(0, -z - 115) * 0.3;
  const n = noise1(x * 0.06 + 3, 2) * 3 + noise1(z * 0.05, 5) * 3 + noise1((x + z) * 0.11, 8) * 1.2;
  return g - 1 + side + back + n;
};

export const StreetSet: React.FC<{frame: number; doorOpenTienda?: number; doorOpenTia?: number; hideTia?: boolean; cars?: boolean}> = ({
  frame,
  doorOpenTienda = 0,
  doorOpenTia = 0,
  cars = true,
}) => {
  const road = useMemo(() => {
    const t = asphaltTex().clone();
    t.needsUpdate = true;
    t.repeat.set(2, 30);
    return mat('#fff', {map: t, roughness: 0.92});
  }, []);
  const walk = useMemo(() => {
    const t = sidewalkTex().clone();
    t.needsUpdate = true;
    t.repeat.set(1, 60);
    return mat('#fff', {map: t, roughness: 0.9});
  }, []);
  const slopeLen = 130 / Math.cos(SLOPE_ANGLE);
  const dashes = [];
  for (let z = 38; z > -128; z -= 4) dashes.push(z);

  return (
    <group>
      {/* suelo lejano */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, -100]} receiveShadow material={mat('#a07a4a', {variation: 0.05})}>
        <planeGeometry args={[800, 800]} />
      </mesh>
      {/* calle plana + calle en subida */}
      <mesh geometry={new THREE.BoxGeometry(1, 1, 1)} material={road} position={[0, -0.5, 20]} scale={[ROAD_HALF * 2, 1, 40]} receiveShadow />
      <group position={[0, 13 - 0.5 * Math.cos(SLOPE_ANGLE), -65]} rotation={[SLOPE_ANGLE, 0, 0]}>
        <mesh geometry={new THREE.BoxGeometry(1, 1, 1)} material={road} scale={[ROAD_HALF * 2, 1, slopeLen]} receiveShadow />
      </group>
      {/* banquetas */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh geometry={new THREE.BoxGeometry(1, 1, 1)} material={walk} position={[s * (ROAD_HALF + WALK_W / 2), WALK_Y - 0.5, 20]} scale={[WALK_W, 1, 40]} receiveShadow castShadow />
          <group position={[s * (ROAD_HALF + WALK_W / 2), 13 + WALK_Y - 0.5 * Math.cos(SLOPE_ANGLE), -65]} rotation={[SLOPE_ANGLE, 0, 0]}>
            <mesh geometry={new THREE.BoxGeometry(1, 1, 1)} material={walk} scale={[WALK_W, 1, slopeLen]} receiveShadow />
          </group>
          {/* guarnicion pintada */}
          <B p={[s * (ROAD_HALF + 0.08), WALK_Y - 0.1, 20]} s={[0.16, 0.3, 40]} c="#e8e0c8" />
        </group>
      ))}
      {/* lineas amarillas */}
      {dashes.map((z) => (
        <B key={z} p={[0, groundY(z) + 0.02, z]} r={[z < 0 ? SLOPE_ANGLE : 0, 0, 0]} s={[0.18, 0.04, 2]} c="#f2c230" o={{tex: false, roughness: 0.6}} shadow={false} />
      ))}
      {/* casas */}
      {LOTS.map((l, i) => {
        const x = l.side * (HOUSE_X + 3.5);
        return (
          <House
            key={i}
            w={l.w}
            h={l.h}
            d={7}
            color={l.color}
            seed={l.seed}
            sign={l.sign}
            position={[x, groundY(l.z) + (l.z < 0 ? WALK_Y : WALK_Y), l.z]}
            rotation={[0, l.side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
            doorOpen={l === TIENDA_LOT ? doorOpenTienda : l === TIA_LOT ? doorOpenTia : 0}
          />
        );
      })}
      {/* postes de luz y arboles */}
      <LampPost position={POST_POS} rotation={[0, -Math.PI / 2, 0]} />
      <LampPost position={[-5.7, WALK_Y, -6]} rotation={[0, Math.PI / 2, 0]} />
      <LampPost position={[5.7, groundY(-22) + WALK_Y, -22]} rotation={[0, -Math.PI / 2, 0]} />
      <LampPost position={[-5.7, groundY(-40) + WALK_Y, -40]} rotation={[0, Math.PI / 2, 0]} />
      <Tree position={[-5.6, WALK_Y, 28]} seed={3} />
      <Tree position={[5.8, WALK_Y, 22]} seed={8} scale={0.9} />
      <Tree position={[-5.8, groundY(-28) + WALK_Y, -28]} seed={12} />
      <StopSign position={[4.6, WALK_Y, 30]} rotation={[0, 0, 0]} />
      {/* postes de luz electrica y cables */}
      {[34, 14, -6, -26, -46, -66, -86].map((z, i, arr) => (
        <group key={z}>
          <PowerPole position={[-6.2, groundY(z) + WALK_Y, z]} />
          {i < arr.length - 1 && (
            <>
              <Cable a={[-5.3, groundY(z) + 7.6, z]} b={[-5.3, groundY(arr[i + 1]) + 7.6, arr[i + 1]]} sag={0.9} />
              <Cable a={[-7.1, groundY(z) + 7.6, z]} b={[-7.1, groundY(arr[i + 1]) + 7.6, arr[i + 1]]} sag={1.0} />
            </>
          )}
          {/* cable cruzando la calle hacia las casas */}
          {i % 2 === 0 && <Cable a={[-6.2, groundY(z) + 7.2, z]} b={[HOUSE_X + 0.2, groundY(z) + 5.2, z - 1]} sag={1.2} />}
        </group>
      ))}
      {cars && (
        <>
          <Car color="#2f6fd0" position={[-3.0, 0, 24]} rotation={[0, Math.PI, 0]} />
          <Car color="#efefef" type="troca" position={[3.0, 0, 33]} />
          <Car color="#c0392b" position={[-3.0, groundY(-14) + 0.1, -14]} rotation={[SLOPE_ANGLE, Math.PI, 0]} />
          <Car color="#27ae60" type="troca" position={[3.0, groundY(-34) + 0.1, -34]} rotation={[SLOPE_ANGLE, 0, 0]} />
        </>
      )}
      {/* cerros con casitas */}
      <VoxelTerrain
        x0={-160}
        x1={160}
        z0={-280}
        z1={60}
        step={3}
        seed={4}
        height={terrainH}
        houseChance={(x, z, h) => (h > groundY(Math.min(z, 0)) + 0.5 && Math.abs(x) > 18 ? 0.42 : 0)}
      />
      <Clouds frame={frame} />
    </group>
  );
};
