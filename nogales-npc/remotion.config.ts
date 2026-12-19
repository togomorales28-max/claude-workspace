import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setCrf(20);
Config.setPixelFormat('yuv420p');
// WebGL por software (sin GPU): ANGLE + SwiftShader
Config.setChromiumOpenGlRenderer('angle');
Config.setConcurrency(4);
