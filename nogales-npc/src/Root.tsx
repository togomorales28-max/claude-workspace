import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import {TOTAL_FRAMES, FPS} from './lib/timeline';

export const Root: React.FC = () => (
  <>
    <Composition id="NogalesNPC" component={Video} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
  </>
);
