import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {HookShotA, bonkFrames} from './HookScene';
import {talkAmount} from '../three/Character';
import {at, sceneLen, speaking} from '../lib/timeline';
import {Sfx, Ambience} from '../lib/sfx';
import {LoadingBar} from '../overlays/GameUI';

/**
 * Final que conecta con el inicio: tras el reinicio volvemos EXACTAMENTE al
 * plano inicial. El ultimo frame de esta escena es el frame -1 del gancho,
 * asi el video se repite sin costura ("Neta, les juro que..." -> "Llevo tres dias...").
 */
export const LoopScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('loop');
  const boot = at('n17') - 2;
  if (f < boot) {
    return (
      <>
        <div style={{position: 'absolute', inset: 0, background: '#04060c'}} />
        <LoadingBar f={f} from={0} to={boot} label="CARGANDO NOGALES..." progress={interpolate(f, [0, boot - 2], [0, 1], {extrapolateRight: 'clamp'})} />
        <Sfx at={0} name="bootup" volume={0.6} />
      </>
    );
  }
  const hf = f - len; // termina en -1 => empata con el frame 0
  const talk = talkAmount(f, speaking('loop', f, 'beto'));
  return (
    <>
      <HookShotA f={hf} talk={talk} />
      {bonkFrames(hf, 0).map((b) => (
        <Sfx key={b} at={b + len} name="bonk" volume={0.35} />
      ))}
      <Ambience from={boot} dur={len - boot} name="city" volume={0.35} />
    </>
  );
};
