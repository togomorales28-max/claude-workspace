import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet} from '../three/StreetSet';
import {Character, EXPR, talkAmount} from '../three/Character';
import {BETO} from '../three/cast';
import {at, sceneLen, speaking} from '../lib/timeline';
import {camAt, ramp, shake, V3, rand} from '../lib/anim';
import {Sfx} from '../lib/sfx';
import {Flash, LoadingBar} from '../overlays/GameUI';

export const RevealScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('reveal');
  const sS = at('s01') - 4;
  const talk = talkAmount(f, speaking('reveal', f, 'beto'));
  const plate = ramp(f, 26, 34);

  if (f < sS) {
    // tilt hacia arriba: el nombre flotante sobre su cabeza
    const tilt = ramp(f, 34, 62);
    const cam = camAt(
      [
        {f: 0, pos: [0.3, 2.4, 3.2], look: [0, 2.15, 0], fov: 34},
        {f: 34, pos: [0.3, 2.4, 3.6], look: [0, 2.2, 0], fov: 34},
        {f: 62, pos: [0.2, 2.6, 5.0], look: [0, 2.8, 0], fov: 38},
      ],
      f,
    );
    return (
      <>
        <Stage cam={cam} sky="void" sun={[-20, 30, 30]} shadowCenter={[0, 0, 0]} shadowSize={10} glitch={0.12 + tilt * 0.2} fogNear={15} fogFar={90}>
          <StreetSet frame={8000} cars={false} />
          <Character
            look={BETO}
            frame={f}
            position={[0, 0, -0.2]}
            face={f < 34 ? {...EXPR.confused, pupil: [0, 0]} : {...EXPR.shocked, pupil: [0, 1], mouthOpen: 0.2}}
            talk={talk}
            pose={{head: [-0.35 * tilt, 0, 0], armR: [-tilt * 2.6, 0, -0.2]}}
            nameplate={plate > 0 ? 'NPC #0623 · BETO' : undefined}
            nameplateOpacity={Math.round(plate * 10) / 10}
          />
        </Stage>
        <Sfx at={26} name="pop" volume={0.7} />
        <Sfx at={34} name="zoom" volume={0.5} />
        <Sfx at={36} name="glitch1" volume={0.5} />
      </>
    );
  }

  // Reiniciando Nogales: el mundo se desintegra
  const lf = f - sS;
  const k = ramp(lf, 0, len - sS - 6, (t) => t);
  const sh = shake(f, 0.15 * k, 1.6);
  const cam = {pos: [0.2 + sh[0], 2.6 + sh[1] + k * 6, 5.0 + k * 10] as V3, look: [0, 2.6, 0] as V3, fov: 38, roll: k * 0.6};
  return (
    <>
      <Stage cam={cam} sky="void" sun={[-20, 30, 30]} shadowCenter={[0, 0, 0]} shadowSize={10} glitch={0.6 + 0.4 * k} pixel={Math.floor(k * 9) * 4} invert={rand(Math.floor(f / 2)) < 0.15 * k ? 1 : 0} fogNear={10} fogFar={70}>
        <StreetSet frame={8000} cars={false} />
        <Character look={BETO} frame={f} position={[0, 0, -0.2]} face={{...EXPR.shocked, pupil: [0, 1]}} nameplate="NPC #0623 · BETO" pose={{head: [-0.3, 0, 0]}} scale={1 - k * 0.3} />
      </Stage>
      <LoadingBar f={f} from={sS + 8} to={len} label="REINICIANDO NOGALES..." progress={ramp(lf, 8, len - sS, (t) => t * t)} />
      <Flash f={f} at={len - 4} dur={4} />
      <Sfx at={sS} name="glitch3" volume={0.6} />
      <Sfx at={sS + 10} name="powerdown" volume={0.7} />
    </>
  );
};
