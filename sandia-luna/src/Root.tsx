import {Composition} from 'remotion';
import {Video} from './Video';

export const RemotionRoot = () => (
  <Composition id="SandiaLuna" component={Video} durationInFrames={45 * 60} fps={60} width={1080} height={1920} />
);
