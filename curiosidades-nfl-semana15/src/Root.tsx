import React from 'react';
import {Composition} from 'remotion';
import {DomingoLoco, TOTAL_SECONDS} from './Video';

export const Root: React.FC = () => (
  <Composition id="DomingoLoco" component={DomingoLoco} width={1080} height={1920} fps={60}
    durationInFrames={Math.ceil(TOTAL_SECONDS * 60)} />
);
