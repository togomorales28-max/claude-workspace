import React from 'react';
import * as THREE from 'three';
import {pixelTex} from '../lib/textures';

export const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
export const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

const matCache = new Map<string, THREE.Material>();

type MatOpts = {
  tex?: boolean;
  variation?: number;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  map?: THREE.Texture;
  transparent?: boolean;
  opacity?: number;
  basic?: boolean;
};

export const mat = (color: string, o: MatOpts = {}) => {
  const key = color + JSON.stringify({...o, map: o.map?.uuid});
  const hit = matCache.get(key);
  if (hit) return hit;
  let m: THREE.Material;
  if (o.basic) {
    m = new THREE.MeshBasicMaterial({
      color: o.map ? '#ffffff' : color,
      map: o.map ?? null,
      transparent: o.transparent,
      opacity: o.opacity ?? 1,
      toneMapped: false,
    });
  } else {
    const useTex = o.tex !== false && !o.map;
    m = new THREE.MeshStandardMaterial({
      color: useTex || o.map ? '#ffffff' : color,
      map: o.map ?? (useTex ? pixelTex(color, o.variation ?? 0.05, 8, color.length) : null),
      roughness: o.roughness ?? 0.85,
      metalness: o.metalness ?? 0,
      emissive: o.emissive ?? '#000000',
      emissiveIntensity: o.emissiveIntensity ?? 0,
      transparent: o.transparent,
      opacity: o.opacity ?? 1,
    });
  }
  matCache.set(key, m);
  return m;
};

type BProps = {
  p?: [number, number, number];
  s?: [number, number, number];
  r?: [number, number, number];
  c?: string;
  m?: THREE.Material;
  o?: MatOpts;
  shadow?: boolean;
  receive?: boolean;
  children?: React.ReactNode;
};

/** Caja (bloque) basica */
export const B: React.FC<BProps> = ({p = [0, 0, 0], s = [1, 1, 1], r, c = '#ff00ff', m, o, shadow = true, receive = true}) => (
  <mesh
    geometry={UNIT_BOX}
    material={m ?? mat(c, o)}
    position={p}
    scale={s}
    rotation={r}
    castShadow={shadow}
    receiveShadow={receive}
  />
);

/** Plano con textura (letreros) */
export const Plane: React.FC<{
  p?: [number, number, number];
  s?: [number, number];
  r?: [number, number, number];
  map: THREE.Texture;
  basic?: boolean;
  transparent?: boolean;
  opacity?: number;
}> = ({p = [0, 0, 0], s = [1, 1], r, map, basic, transparent, opacity}) => (
  <mesh geometry={UNIT_PLANE} position={p} scale={[s[0], s[1], 1]} rotation={r} material={mat('#fff', {map, basic, transparent, opacity})} />
);
