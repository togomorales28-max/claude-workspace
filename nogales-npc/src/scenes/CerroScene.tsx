import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {VoxelTerrain, Clouds, Tree} from '../three/props';
import {B} from '../three/prims';
import {Character, EXPR, talkAmount} from '../three/Character';
import {BETO} from '../three/cast';
import {at, end, sceneLen, speaking} from '../lib/timeline';
import {camAt, noise1, ramp, shake, V3, easeOutExpo} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';

export const PEAK = 34;

/** Cerro con la ciudad en el valle y mas cerros alrededor */
export const cerroH = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  const peak = PEAK - Math.max(0, d - 4) * 0.62;
  const ringD = Math.hypot(x + 20, z + 150);
  const ring = Math.max(0, ringD - 95) * 0.45 + noise1(Math.atan2(z + 150, x + 20) * 6, 3) * 6;
  const n = noise1(x * 0.05 + 7, 1) * 2.5 + noise1(z * 0.06 + 2, 4) * 2.5;
  return Math.max(Math.min(PEAK, peak + n * 0.6), ring + n, 0.5 + n * 0.3);
};

export const CerroSet: React.FC<{frame: number}> = ({frame}) => (
  <group>
    <VoxelTerrain
      x0={-220}
      x1={180}
      z0={-330}
      z1={90}
      step={4}
      seed={9}
      height={cerroH}
      houseChance={(x, z, h) => {
        const d = Math.hypot(x, z);
        if (d < 12) return 0;
        return h < 9 ? 0.62 : h < 22 ? 0.35 : 0.12;
      }}
    />
    {/* cima: plataforma, antena y tinaco grande */}
    <B p={[0, PEAK - 0.5, 0]} s={[9, 1, 9]} c="#a07a4a" />
    <group position={[-3.0, PEAK, -2.5]}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <B key={i} p={[0, 1 + i * 2, 0]} s={[0.5 - i * 0.05, 2, 0.5 - i * 0.05]} c={i % 2 ? '#d6322b' : '#f4f4f4'} />
      ))}
      <B p={[0, 12.4, 0]} s={[0.25, 0.25, 0.25]} c="#ff2a2a" o={{tex: false, emissive: '#ff0000', emissiveIntensity: 3}} shadow={false} />
    </group>
    <Tree position={[3.0, PEAK, -2.0]} seed={21} scale={0.9} />
    {[-3, -1, 1, 3].map((x) => (
      <B key={x} p={[x, PEAK + 0.5, 3.6]} s={[0.15, 1, 0.15]} c="#6b4a2e" />
    ))}
    <B p={[0, PEAK + 0.85, 3.6]} s={[7, 0.08, 0.08]} c="#888" o={{tex: false}} shadow={false} />
    <Clouds frame={frame} y={85} count={16} z={-180} spread={400} />
  </group>
);

export const CerroScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('cerro');
  const talk = talkAmount(f, speaking('cerro', f, 'beto'), false);
  const sB = at('b04') - 4;
  const shoutEnd = end('b04');
  const BP: V3 = [0, PEAK, 1.2];

  let cam: {pos: V3; look: V3; fov?: number; roll?: number};
  let face = {...EXPR.suspicious, brow: 0.4, pupil: [0, 0] as [number, number]};
  let pose = {};
  if (f < sB) {
    // A: contrapicado heroico, hora dorada
    cam = camAt(
      [
        {f: 0, pos: [3.5, PEAK + 0.6, 7.5], look: [0, PEAK + 2.4, 0], fov: 42, roll: 0.06},
        {f: sB, pos: [1.6, PEAK + 1.2, 4.8], look: [0, PEAK + 2.2, 1.0], fov: 36, roll: 0.02},
      ],
      f,
    );
    pose = {armL: [0, 0, 0.6], armR: [0, 0, -0.6], body: [0, 0, 0]};
  } else {
    // B: grito + pull-back gigante sobre la ciudad
    const lf = f - sB;
    const pull = ramp(f, shoutEnd - 2, shoutEnd + 50, easeOutExpo);
    const sh = shake(f, f < shoutEnd + 4 ? 0.07 : 0, 1.3);
    const near: V3 = [0.2, PEAK + 2.3, 3.4];
    const far: V3 = [55, PEAK + 70, 130];
    cam = {
      pos: [near[0] + (far[0] - near[0]) * pull + sh[0], near[1] + (far[1] - near[1]) * pull + sh[1], near[2] + (far[2] - near[2]) * pull] as V3,
      look: [0, PEAK + 2.3 - pull * 18, 1.2 - pull * 30] as V3,
      fov: 30 + pull * 16 - (lf < 8 ? (8 - lf) * 0.8 : 0),
    };
    face = {...EXPR.shout, pupil: [0, 0.6]} as typeof face;
    pose = {armL: [-0.3, 0, 1.9], armR: [-0.3, 0, -1.9], head: [-0.35, 0, 0], body: [-0.12, 0, 0]};
    if (f > shoutEnd + 6) {
      face = {...EXPR.deadpan, pupil: [0, 0]} as typeof face;
      pose = {armL: [0, 0, 0.1], armR: [0, 0, -0.1]};
    }
  }

  return (
    <>
      <Stage cam={cam} sky="golden" sun={[-50, 16, 25]} shadowCenter={[0, PEAK, 0]} shadowSize={f < sB + 40 ? 12 : 60} fogNear={90} fogFar={650} exposure={1.05}>
        <CerroSet frame={f} />
        <Character look={BETO} frame={f} position={BP} rotation={[0, 0.35, 0]} face={face} talk={f >= sB ? talk * 0.4 : talk} pose={pose} />
      </Stage>
      <Sfx at={8} name="riser" volume={0.5} />
      <Sfx at={sB + 3} name="whoosh" volume={0.7} />
      <Sfx at={shoutEnd + 30} name="crickets" volume={0.8} />
      <Ambience dur={len} name="wind" volume={0.45} />
    </>
  );
};
