// Renderiza fotogramas sueltos para revision visual.
// Uso: node scripts/stills.mjs out_dir 10 200 345 ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [outDir, ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browserExecutable = process.env.BROWSER || undefined;
const chromiumOptions = {gl: 'angle'};
const composition = await selectComposition({serveUrl, id: 'NogalesNPC', browserExecutable, chromiumOptions});
for (const f of frames) {
  await renderStill({composition, serveUrl, frame: Number(f), output: path.join(outDir, `f${String(f).padStart(4, '0')}.jpeg`), imageFormat: 'jpeg', scale: 0.3, browserExecutable, chromiumOptions});
  process.stdout.write(`${f} `);
}
console.log('listo');
