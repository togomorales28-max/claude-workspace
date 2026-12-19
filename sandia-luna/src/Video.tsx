import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {loadFont} from '@remotion/fonts';
import {Scene} from './World';
import {HUD} from './HUD';
import {Subtitles} from './Subtitles';

const MONT = 'Montserrat';
const MONO = 'JetBrains Mono';
['600', '800', '900'].forEach((w) => loadFont({family: MONT, url: staticFile(`fonts/montserrat-latin-${w}-normal.woff2`), weight: w}));
['400', '700'].forEach((w) => loadFont({family: MONO, url: staticFile(`fonts/jetbrains-mono-latin-${w}-normal.woff2`), weight: w}));
export const FONTS = {MONT, MONO};

export const Video = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{antialias: true, preserveDrawingBuffer: true}}
        onCreated={({gl}) => {
          gl.localClippingEnabled = true;
        }}
        camera={{fov: 40, near: 0.02, far: 3000, position: [0, 1, 7]}}
      >
        <Scene t={t} />
      </ThreeCanvas>
      <HUD t={t} fonts={FONTS} />
      <Subtitles t={t} fonts={FONTS} />
      <Audio src={staticFile('mezcla.wav')} />
    </AbsoluteFill>
  );
};
