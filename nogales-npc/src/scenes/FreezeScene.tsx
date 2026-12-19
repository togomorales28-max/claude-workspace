import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, WALK_Y} from '../three/StreetSet';
import {TiendaSet} from '../three/TiendaSet';
import {Character, EXPR, talkAmount, Look} from '../three/Character';
import {BETO, CHUY, DOGOS, TIA, VAQUERO, DRIVER, npcLook} from '../three/cast';
import {Walkers} from '../three/Walkers';
import {at, sceneLen, speaking} from '../lib/timeline';
import {camAt, ramp, shake, V3, rand, noise1} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {Flash} from '../overlays/GameUI';

const SNAP = 3; // frames para girar la cabeza de golpe

/** Primer plano de un NPC que voltea de golpe hacia la camara */
const SnapShot: React.FC<{f: number; look: Look; interior?: boolean; seed: number}> = ({f, look, interior, seed}) => {
  const k = Math.min(1, f / SNAP);
  const pos: V3 = interior ? [0, 0, -1] : [-5.0, WALK_Y, 12];
  const sh = shake(f + seed * 10, 0.05, 1.5);
  return (
    <Stage
      cam={{pos: [pos[0] + 0.6 + sh[0], pos[1] + 2.25 + sh[1], pos[2] + 2.6], look: [pos[0], pos[1] + 2.05, pos[2]], fov: 34}}
      sky={interior ? 'interior' : 'day'}
      sun={[30, 36, 30]}
      shadowCenter={pos}
      shadowSize={8}
      glitch={f < 3 ? 0.6 : 0.15}
      tint={[1.1, 0.85, 0.85]}
    >
      {interior ? <TiendaSet /> : <StreetSet frame={7000} cars={false} />}
      <Character look={look} frame={f} position={pos} rotation={[0, (1 - k) * (seed % 2 ? 1.5 : -1.5), 0]} face={{redEyes: k >= 1 ? 1 : 0}} alert={k} alertColor="#ff2a2a" />
    </Stage>
  );
};

const CROWD: {look: Look; pos: V3}[] = [
  {look: CHUY, pos: [-1.2, 0, 4]},
  {look: TIA, pos: [1.3, 0, 4.4]},
  {look: DOGOS, pos: [0.1, 0, 6.8]},
  {look: VAQUERO, pos: [-2.9, 0, 6.2]},
  {look: DRIVER, pos: [2.9, 0, 6.6]},
  ...Array.from({length: 14}).map((_, i) => ({look: npcLook(i + 20), pos: [-4 + (i % 7) * 1.35 + rand(i) * 0.3, 0, 9 + Math.floor(i / 7) * 2.2 - (i % 2) * 0.5] as V3})),
];

export const FreezeScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('freeze');
  const sX = at('x01') - 3;
  const sN = at('n15') - 4;
  const cut = Math.floor(f / 7);

  let content: React.ReactNode;
  if (f < 7) {
    // 1) la calle entera se congela y todos voltean
    content = (
      <Stage cam={{pos: [0.5, 3.0, 30], look: [0, 3.0, 0], fov: 40}} sky="day" sun={[30, 36, 30]} shadowCenter={[0, 0, 14]} shadowSize={24} glitch={f < 2 ? 0.8 : 0.2} tint={[1.1, 0.85, 0.85]}>
        <StreetSet frame={7000} />
        <Walkers frame={f + 900} freeze={900} lookAt={[0.5, 3, 30]} alert={Math.min(1, f / 3)} redEyes={1} count={20} zMin={-30} zMax={26} />
      </Stage>
    );
  } else if (f < sX) {
    const looks = [CHUY, DOGOS, TIA];
    const i = Math.min(2, cut - 1);
    content = <SnapShot f={f - cut * 7} look={looks[i]} interior={i === 0} seed={i + 1} />;
  } else if (f < sN) {
    // "JUGADOR DETECTADO": todos los NPC juntos mirando a camara
    const lf = f - sX;
    const cam = camAt(
      [
        {f: 0, pos: [0, 1.3, 26], look: [0, 2.6, 4], fov: 40},
        {f: sN - sX, pos: [0, 1.6, 17.5], look: [0, 2.5, 4], fov: 36},
      ],
      lf,
    );
    const spike = noise1(lf * 0.7, 3) > 0.55 ? 0.7 : 0.25;
    content = (
      <Stage cam={cam} sky="dusk" sun={[-20, 18, -40]} shadowCenter={[0, 0, 8]} shadowSize={14} glitch={spike} fogNear={20} fogFar={140}>
        <StreetSet frame={7000} cars={false} />
        {CROWD.map((c, i) => (
          <Character
            key={i}
            look={c.look}
            frame={f}
            position={c.pos}
            rotation={[0, Math.atan2(cam.pos[0] - c.pos[0], cam.pos[2] - c.pos[2]) * 0.6, 0]}
            face={{redEyes: 1}}
            talk={talkAmount(f, speaking('freeze', f, 'chorus'), true)}
            alert={1}
            alertColor="#ff2a2a"
            pose={{head: [0.05 * Math.sin(f * 0.6 + i), 0, 0.12 * Math.sin(f * 0.13 + i)]}}
          />
        ))}
      </Stage>
    );
  } else {
    // Beto: "ok... eso no me lo esperaba"
    const lf = f - sN;
    const cam = {pos: [0.4, 2.35, 3.0 - lf * 0.006] as V3, look: [0, 2.1, 0] as V3, fov: 34};
    content = (
      <Stage cam={cam} sky="dusk" sun={[-20, 18, -40]} shadowCenter={[0, 0, 0]} shadowSize={10} fogNear={20} fogFar={140}>
        <StreetSet frame={7000} cars={false} />
        <Character
          look={BETO}
          frame={f}
          position={[0, 0, -0.2]}
          rotation={[0, 0.1, 0]}
          face={{...EXPR.scared, pupil: [Math.sin(lf * 0.3) > 0 ? 0.8 : -0.8, 0], sweat: 1}}
          talk={talkAmount(f, speaking('freeze', f, 'beto'))}
          pose={{head: [lf > 30 ? 0.1 : 0, 0, 0], armL: [0, 0, 0.15], armR: [0, 0, -0.15], squash: lf > 30 && lf < 36 ? 0.97 : 1}}
        />
        {CROWD.slice(0, 5).map((c, i) => (
          <Character key={i} look={c.look} frame={f} position={[c.pos[0] * 1.3, 0, -9 - c.pos[2] * 0.6]} face={{redEyes: 1}} alert={1} alertColor="#ff2a2a" />
        ))}
      </Stage>
    );
  }

  return (
    <>
      {content}
      <Flash f={f} at={0} dur={6} />
      <Sfx at={0} name="freeze" volume={1} />
      <Sfx at={0} name="tapestop" volume={0.6} />
      {[0, 7, 14, 21].map((a) => (
        <Sfx key={a} at={a} name="alert" volume={0.55} />
      ))}
      <Sfx at={sX} name="dun" volume={0.9} />
      <Sfx at={sX + 20} name="glitch3" volume={0.4} />
      <Sfx at={sN + 32} name="blip" volume={0.6} />
      <Ambience from={sX} dur={len - sX} name="wind" volume={0.25} />
    </>
  );
};
