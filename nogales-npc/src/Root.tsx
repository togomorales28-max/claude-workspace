import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import T from './timeline.json';
export const RemotionRoot: React.FC = () => (
  <Composition id="NogalesNPC" component={Video} durationInFrames={Math.round(T.total * T.fps)} fps={T.fps} width={1080} height={1920} />
);
