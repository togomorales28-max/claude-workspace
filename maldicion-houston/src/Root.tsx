import {Composition} from 'remotion';
import {DUR, FPS} from './lib';
import {Video} from './Video';
export const Root: React.FC = () => <Composition id="maldicion" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil(DUR * FPS)} />;
