import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {FontGate} from './lib/fonts';
import {ITEMS, scene, SceneName} from './lib/timeline';
import {SceneStart, baseGlitch} from './lib/glitch';
import {Subtitles} from './overlays/Subtitles';
import {HookScene} from './scenes/HookScene';
import {StreetScene} from './scenes/StreetScene';
import {TiendaScene} from './scenes/TiendaScene';
import {DogosScene} from './scenes/DogosScene';
import {SubidaScene} from './scenes/SubidaScene';
import {TiaScene} from './scenes/TiaScene';
import {CerroScene} from './scenes/CerroScene';
import {FreezeScene} from './scenes/FreezeScene';
import {RevealScene} from './scenes/RevealScene';
import {LoopScene} from './scenes/LoopScene';

const SCENES: [SceneName, React.FC][] = [
  ['hook', HookScene],
  ['street', StreetScene],
  ['tienda', TiendaScene],
  ['dogos', DogosScene],
  ['subida', SubidaScene],
  ['tia', TiaScene],
  ['cerro', CerroScene],
  ['freeze', FreezeScene],
  ['reveal', RevealScene],
  ['loop', LoopScene],
];

const VO_GAIN: Record<string, number> = {beto: 1, beto_shout: 1, chuy: 1, tia: 0.95, chorus: 1, system: 1};

export const Video: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontGate>
        {SCENES.map(([name, Comp]) => {
          const s = scene(name);
          return (
            <Sequence key={name} from={s.startFrame} durationInFrames={s.endFrame - s.startFrame} name={name}>
              <SceneStart.Provider value={s.startFrame}>
                <Comp />
              </SceneStart.Provider>
            </Sequence>
          );
        })}
        <Subtitles glitch={baseGlitch(f)} />
      </FontGate>
      {/* voces */}
      {ITEMS.filter((i) => i.type === 'line').map((i) => (
        <Sequence key={i.id} from={i.startFrame} durationInFrames={Math.ceil(i.dur * 30) + 2} layout="none" name={`vo-${i.id}`}>
          <Audio src={staticFile(i.file!)} volume={VO_GAIN[i.speaker!] ?? 1} />
        </Sequence>
      ))}
      {/* musica original */}
      <Audio src={staticFile('audio/music/music.wav')} volume={0.55} />
    </AbsoluteFill>
  );
};
