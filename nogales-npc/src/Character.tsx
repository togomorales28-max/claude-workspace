import React, {useMemo} from 'react';
import * as THREE from 'three';
import {faceTex, textTex} from './util';

export type Pose = {la?: number; ra?: number; laz?: number; raz?: number; ll?: number; rl?: number; y?: number; lean?: number; head?: number; headTilt?: number; spin?: number; roll?: number};
export type Look = {skin: string; shirt: string; pants: string; shoes?: string; hat?: string; hero?: boolean; face?: 'npc' | 'hero' | 'sad'; tag?: string | null; glasses?: number; aura?: number};

const B: React.FC<{p: [number, number, number]; s: [number, number, number]; c: string; e?: number}> = ({p, s, c, e}) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.6} emissive={e ? c : '#000'} emissiveIntensity={e ?? 0} />
  </mesh>
);

// Blocky original character, ~5 units tall before scaling (feet at y=0)
export const Character: React.FC<{look: Look; pose?: Pose; position?: [number, number, number]; rotY?: number; scale?: number}> = ({look, pose = {}, position = [0, 0, 0], rotY = 0, scale = 0.42}) => {
  const face = useMemo(() => faceTex(look.skin, look.face ?? (look.hero ? 'hero' : 'npc')), [look.skin, look.face, look.hero]);
  const tag = useMemo(() => (look.tag === null ? null : look.hero ? textTex(look.tag ?? '★ YO', {color: '#2a1600', bg: '#ffcc22', border: '#fff7c2', size: 78}) : textTex(look.tag ?? 'NPC', {color: '#e8e8e8', bg: 'rgba(40,40,48,0.85)', size: 78})), [look.tag, look.hero]);
  const {la = 0, ra = 0, laz = 0, raz = 0, ll = 0, rl = 0, y = 0, lean = 0, head = 0, headTilt = 0, spin = 0, roll = 0} = pose;
  const shoes = look.shoes ?? '#222';
  return (
    <group position={position} rotation={[0, rotY + spin, 0]} scale={scale}>
      <group position={[0, y, 0]} rotation={[lean, 0, roll]}>
        {/* legs pivot at hip y=2 */}
        <group position={[-0.5, 2, 0]} rotation={[ll, 0, 0]}>
          <B p={[0, -1, 0]} s={[0.95, 2, 1]} c={look.pants} />
          <B p={[0, -1.85, 0.1]} s={[1, 0.3, 1.2]} c={shoes} />
        </group>
        <group position={[0.5, 2, 0]} rotation={[rl, 0, 0]}>
          <B p={[0, -1, 0]} s={[0.95, 2, 1]} c={look.pants} />
          <B p={[0, -1.85, 0.1]} s={[1, 0.3, 1.2]} c={shoes} />
        </group>
        {/* torso */}
        <B p={[0, 3, 0]} s={[2, 2, 1]} c={look.shirt} />
        {look.hero && <B p={[0, 3.3, 0.51]} s={[0.9, 0.5, 0.04]} c="#ffd23f" e={0.3} />}
        {/* arms pivot at shoulder y=3.8 */}
        <group position={[-1.5, 3.8, 0]} rotation={[la, 0, -laz]}>
          <B p={[0, -0.9, 0]} s={[0.95, 2, 1]} c={look.shirt} />
          <B p={[0, -1.75, 0]} s={[0.9, 0.35, 0.9]} c={look.skin} />
        </group>
        <group position={[1.5, 3.8, 0]} rotation={[ra, 0, raz]}>
          <B p={[0, -0.9, 0]} s={[0.95, 2, 1]} c={look.shirt} />
          <B p={[0, -1.75, 0]} s={[0.9, 0.35, 0.9]} c={look.skin} />
        </group>
        {/* head */}
        <group position={[0, 4, 0]} rotation={[headTilt, head, 0]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[1.3, 1.3, 1.3]} />
            {[0, 1, 2, 3].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color={look.skin} roughness={0.7} />)}
            <meshStandardMaterial attach="material-4" map={face} roughness={0.7} />
            <meshStandardMaterial attach="material-5" color={look.skin} roughness={0.7} />
          </mesh>
          {look.hat && (
            <group>
              <B p={[0, 1.38, 0]} s={[1.38, 0.3, 1.38]} c={look.hat} />
              <B p={[0, 1.27, look.hero ? -0.95 : 0.95]} s={[1.2, 0.1, 0.7]} c={look.hat} />
            </group>
          )}
          {(look.glasses ?? 0) > 0 && (
            <group position={[0, 0.82 + (1 - (look.glasses ?? 0)) * 3, 0.67]}>
              <B p={[-0.32, 0, 0]} s={[0.5, 0.26, 0.06]} c="#050505" />
              <B p={[0.32, 0, 0]} s={[0.5, 0.26, 0.06]} c="#050505" />
              <B p={[0, 0.08, 0]} s={[1.3, 0.1, 0.06]} c="#050505" />
              <B p={[-0.4, 0.04, 0.04]} s={[0.15, 0.06, 0.01]} c="#ffffff" e={1} />
            </group>
          )}
        </group>
        {look.aura ? (
          <mesh position={[0, 2.6, 0]} scale={[1 + look.aura * 0.25, 1 + look.aura * 0.12, 1 + look.aura * 0.25]}>
            <boxGeometry args={[3.6, 6, 2.4]} />
            <meshBasicMaterial color="#ffcf3a" transparent opacity={0.22 * look.aura} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ) : null}
      </group>
      {tag && (
        <sprite position={[0, 6.4 + y, 0]} scale={[2.6, 0.65, 1]}>
          <spriteMaterial map={tag} depthWrite={false} transparent />
        </sprite>
      )}
    </group>
  );
};

export const HERO: Look = {skin: '#c98c5e', shirt: '#ff5a1f', pants: '#2b4c8c', shoes: '#f2f2f2', hat: '#141414', hero: true};
const SKINS = ['#e0ac7e', '#c68642', '#8d5524', '#d9a066', '#b07a4f', '#f1c27d'];
const SHIRTS = ['#7a8a99', '#8f9b7a', '#9a8f86', '#6f7f8f', '#a1a1a1', '#5d6d7e', '#8c7b6b', '#7d8f99'];
export const npcLook = (i: number, extra: Partial<Look> = {}): Look => ({skin: SKINS[i % SKINS.length], shirt: SHIRTS[(i * 3) % SHIRTS.length], pants: ['#3b3f4a', '#4a4036', '#2f3b4f'][i % 3], hat: i % 4 === 1 ? '#5a5a5a' : undefined, ...extra});

// Repeating absurd NPC behaviours
export function npcPose(kind: string, t: number): Pose {
  const w = (f: number) => Math.sin(t * f);
  switch (kind) {
    case 'jump': { const p = (t * 1.6) % 1; return {y: Math.max(0, Math.sin(p * Math.PI)) * 1.6, la: -2.6, ra: -2.6, ll: -0.3, rl: 0.3}; }
    case 'spin': return {spin: t * 5, laz: 1.4, raz: 1.4};
    case 'tpose': return {laz: Math.PI / 2, raz: Math.PI / 2, head: w(1.3) * 0.2};
    case 'wave': return {raz: 2.6 + w(14) * 0.4, head: 0.2};
    case 'walk': return {la: w(9) * 0.7, ra: -w(9) * 0.7, ll: -w(9) * 0.6, rl: w(9) * 0.6, y: Math.abs(w(9)) * 0.15};
    case 'look': return {head: Math.sign(w(3)) * 0.9};
    case 'jacks': { const s = (w(10) + 1) / 2; return {laz: 0.2 + s * 2.6, raz: 0.2 + s * 2.6, y: Math.abs(w(10)) * 0.4}; }
    case 'dance': return {la: -1.2 + w(12) * 1.2, ra: -1.2 - w(12) * 1.2, y: Math.abs(w(12)) * 0.3, roll: w(6) * 0.12};
    case 'nod': return {headTilt: Math.abs(w(8)) * 0.5};
    default: return {};
  }
}
