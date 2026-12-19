import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';

/** Efecto de sonido sincronizado a un frame (relativo a la escena) */
export const Sfx: React.FC<{at: number; name: string; volume?: number; dur?: number; rate?: number}> = ({at, name, volume = 0.8, dur, rate = 1}) => (
  <Sequence from={Math.round(at)} durationInFrames={dur} layout="none">
    <Audio src={staticFile(`audio/sfx/${name}.wav`)} volume={volume} playbackRate={rate} />
  </Sequence>
);

/** Ambiente en loop durante un rango */
export const Ambience: React.FC<{from?: number; dur: number; name: string; volume?: number}> = ({from = 0, dur, name, volume = 0.3}) => (
  <Sequence from={from} durationInFrames={dur} layout="none">
    <Audio src={staticFile(`audio/sfx/${name}.wav`)} volume={volume} loop />
  </Sequence>
);
