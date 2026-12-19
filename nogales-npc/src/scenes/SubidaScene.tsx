import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, groundY, SLOPE_ANGLE} from '../three/StreetSet';
import {Car} from '../three/props';
import {B} from '../three/prims';
import {Character} from '../three/Character';
import {DRIVER, npcLook} from '../three/cast';
import {at, end, sceneLen} from '../lib/timeline';
import {camAt, rand, ramp, shake, V3} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {ComicText, } from '../overlays/ComicText';
import {FloatTag} from '../overlays/GameUI';

const CARS = [
  {z: -9, c: '#c0392b', t: 'sedan' as const},
  {z: -16, c: '#f4f4f4', t: 'troca' as const},
  {z: -23, c: '#2f6fd0', t: 'sedan' as const},
  {z: -30, c: '#f1c40f', t: 'troca' as const},
  {z: -37, c: '#16a085', t: 'sedan' as const},
  {z: -44, c: '#8e44ad', t: 'sedan' as const},
];
const LANE = 2.0;
const HERO = CARS[0];

const Smoke: React.FC<{f: number; z: number; seed: number}> = ({f, z, seed}) => (
  <>
    {[0, 1, 2, 3].map((i) => {
      const t = ((f * 0.04 + i * 0.25 + rand(seed)) % 1 + 1) % 1;
      const s = 0.3 + t * 0.9;
      return (
        <B
          key={i}
          p={[LANE + (i % 2 ? 1 : -1) * 1.0, groundY(z) + 0.3 + t * 1.6, z + 2.2 + t * 1.5]}
          s={[s, s, s]}
          c="#d8d8d8"
          o={{tex: false, transparent: true, opacity: 0.55 * (1 - t)}}
          shadow={false}
        />
      );
    })}
  </>
);

export const SubidaScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('subida');
  const sB = end('n10') + 2;
  const sC = at('n11') - 2;
  const honks = [sB, sB + 9, sB + 15, sB + 24];
  const lastHonk = honks.filter((h) => h <= f).pop() ?? -100;
  const hp = Math.exp(-(f - lastHonk) / 5) * (f >= lastHonk ? 1 : 0);

  const world = (cam: {pos: V3; look: V3; fov?: number; roll?: number}, glitch = 0) => (
    <Stage cam={cam} sky="day" sun={[-25, 40, 20]} shadowCenter={[LANE, groundY(-25), -25]} shadowSize={30} glitch={glitch}>
      <StreetSet frame={f + 5000} cars={false} />
      {CARS.map((c, i) => {
        const bounce = Math.abs(Math.sin(f * 0.9 + i)) * 0.05 + (f >= sB && f < sC ? hp * 0.18 * ((i + 1) % 2) : 0);
        return (
          <group key={i}>
            <Car
              color={c.c}
              type={c.t}
              position={[LANE, groundY(c.z) + 0.05, c.z]}
              rotation={[SLOPE_ANGLE, Math.PI, 0]}
              wheelSpin={-f * 0.9}
              bounce={bounce}
              cobweb={i === 0}
              driver={<Character look={i === 0 ? DRIVER : npcLook(i + 10)} frame={f} rotation={[0, 0, 0]} pose={{armL: [-1.3, 0, 0], armR: [-1.3, 0, 0], legL: [-1.4, 0, 0], legR: [-1.4, 0, 0]}} scale={0.8} />}
            />
            <Smoke f={f} z={c.z} seed={i} />
          </group>
        );
      })}
    </Stage>
  );

  let content: React.ReactNode;
  if (f < sB) {
    // A: contrapicado de la subida imposible
    content = world(
      camAt(
        [
          {f: 0, pos: [0.5, 0.6, 2], look: [LANE, 6, -30], fov: 44, roll: -0.08},
          {f: sB, pos: [-0.5, 1.2, -1], look: [LANE, 7, -30], fov: 40, roll: -0.03},
        ],
        f,
      ),
    );
  } else if (f < sC) {
    // B: caos de claxons, cortes rapidos
    const lf = f - sB;
    const sh = shake(f, hp * 0.12, 1.2);
    const alt = lf < 14;
    const target = alt ? CARS[0] : CARS[2];
    const cam = {
      pos: [LANE + (alt ? -1.6 : 2.4) + sh[0], groundY(target.z) + 1.4 + sh[1], target.z - (alt ? 5.2 : 4.6)] as V3,
      look: [LANE, groundY(target.z) + 1.1, target.z] as V3,
      fov: 38 - hp * 8,
    };
    content = world(cam);
  } else {
    // C: el conductor con barba de anos y telaranas
    const lf = f - sC;
    const twoK = at('n11') + 30;
    const punch = ramp(f, twoK, twoK + 6);
    const hz = HERO.z;
    content = world(
      {
        pos: [LANE - 0.45 + 0.4, groundY(hz) + 3.4 - punch * 0.3, hz - 5.6 + lf * 0.006 + punch * 1.6] as V3,
        look: [LANE - 0.45, groundY(hz) + 2.4, hz] as V3,
        fov: 34 - punch * 10,
      },
      f >= twoK && f < twoK + 3 ? 0.5 : 0,
    );
  }

  return (
    <>
      {content}
      {honks.map((h, i) => (
        <React.Fragment key={h}>
          <Sfx at={h} name={i === 3 ? 'honk_long' : 'honk'} volume={0.55} />
          <ComicText f={f} at={h} text={i % 2 ? '¡PIP PIP!' : '¡PIIII!'} x={i % 2 ? 0.66 : 0.34} y={0.28 + i * 0.06} color={i % 2 ? '#ff6a3a' : '#ffd400'} size={120} rot={i % 2 ? 8 : -8} dur={12} />
        </React.Fragment>
      ))}
      {/* claxons lejanos de fondo durante toda la escena */}
      {[8, 40, 75].map((h) => (
        <Sfx key={h} at={h} name="honk" volume={0.15} />
      ))}
      {f >= sC && <FloatTag f={f} from={at('n11') + 30} x={0.5} y={0.2} text="ATORADO DESDE: 2009" color="#ffd400" size={38} />}
      <Sfx at={at('n11') + 30} name="zoom" volume={0.5} />
      <Ambience dur={len} name="city" volume={0.3} />
    </>
  );
};
