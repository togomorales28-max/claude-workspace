import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, WALK_Y} from '../three/StreetSet';
import {Character} from '../three/Character';
import {npcLook} from '../three/cast';
import {Walkers} from '../three/Walkers';
import {at, sceneLen} from '../lib/timeline';
import {camAt, easeOutBack, ramp} from '../lib/anim';
import {Sfx} from '../lib/sfx';
import {GameToast} from '../overlays/GameUI';

export const StreetScene: React.FC = () => {
  const f = useCurrentFrame();
  const cutB = at('n04') - 4;
  const len = sceneLen('street');

  if (f < cutB) {
    // Establecimiento: grua desde la calle hasta ver los cerros
    const cam = camAt(
      [
        {f: 0, pos: [1.5, 2.2, 36], look: [0, 6, -30], fov: 50, roll: 0.25},
        {f: 14, pos: [1.0, 4, 37], look: [0, 7, -30], fov: 46, roll: 0},
        {f: cutB, pos: [-5, 23, 56], look: [0, 9, -50], fov: 44},
      ],
      f,
    );
    return (
      <>
        <Stage cam={cam} sky="day" sun={[35, 42, 30]} shadowCenter={[0, 4, 5]} shadowSize={40} fogNear={80} fogFar={380}>
          <StreetSet frame={f + 2000} />
          <Walkers frame={f + 300} count={18} zMin={-60} zMax={34} />
        </Stage>
        <GameToast f={f} from={22} to={cutB + 4} title="ZONA DESCUBIERTA" text="NOGALES, SONORA" />
        <Sfx at={22} name="bootup" volume={0.35} />
      </>
    );
  }

  // Plano B: fila de NPC haciendo exactamente el mismo idle
  const lf = f - cutB;
  const turn = Math.sin(lf * 0.18) > 0 ? 0.6 : -0.6; // giro de cabeza sincronizado, brusco
  const snap = ramp(lf, 18, 22, easeOutBack);
  const cam = camAt(
    [
      {f: 0, pos: [-1.2, 1.9, 16], look: [-5.2, 1.9, 8], fov: 36},
      {f: len - cutB, pos: [-2.0, 2.1, 12.5], look: [-5.2, 2.0, 7], fov: 30},
    ],
    lf,
  );
  const zoom = interpolate(lf, [16, 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <Stage cam={{...cam, fov: cam.fov - zoom * 6}} sky="day" sun={[35, 42, 30]} shadowCenter={[-5, 0, 6]} shadowSize={14}>
        <StreetSet frame={f + 2000} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Character
            key={i}
            look={npcLook(i + 3)}
            frame={f}
            position={[-5.0, WALK_Y, 11 - i * 1.6]}
            rotation={[0, Math.PI / 2, 0]}
            pose={{head: [0, lf < 18 ? turn : -1.0 * snap, 0], armL: [0, 0, 0.05], armR: [0, 0, -0.05]}}
            face={{}}
          />
        ))}
      </Stage>
      <Sfx at={cutB + 18} name="pop" volume={0.6} />
    </>
  );
};
