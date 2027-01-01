// Dibuja un tramo suelto en orden, como el render final: node scripts/tramo.mjs <desde s> <hasta s> <salida.mp4>
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const [a, b, f] = process.argv.slice(2), opt = {serveUrl: await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
await renderMedia({...opt, composition: await selectComposition({...opt, id: 'ravens'}), frameRange: [Math.round(a * 60), Math.round(b * 60) - 1], codec: 'h264', crf: 18, muted: true, imageFormat: 'jpeg', concurrency: 1, outputLocation: f, timeoutInMilliseconds: 240000});
