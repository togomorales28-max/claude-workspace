// Hoja de contacto: node scripts/fotos.mjs salida.jpg [t1,t2,...|planos] [parte/total]
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const [salida, que = 'planos'] = process.argv.slice(2);
const T = JSON.parse(readFileSync(join(RAIZ, 'src/tiempos.json')));
const v = Object.values(T.planos);
const ts = que === 'planos' ? v.map((a, i) => a + 0.72 * ((v[i + 1] ?? T.dur) - a)) : que.split(',').map(Number);
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}); const dir = mkdtempSync(join(tmpdir(), 'fotos-'));
const opt = {browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}}; const b = await openBrowser('chrome', opt);
const composition = await selectComposition({serveUrl, id: 'maldicion', puppeteerInstance: b, ...opt});
await Promise.all([0, 1].map(async (k) => { for (let i = k; i < ts.length; i += 2) await renderStill({serveUrl, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(ts[i] * 60)), output: join(dir, String(i).padStart(3, '0') + '.jpeg'), imageFormat: 'jpeg', scale: ts.length < 4 ? 1 : ts.length > 12 ? 0.3 : 0.45, puppeteerInstance: b, ...opt, timeoutInMilliseconds: 120000}); }));
await b.close({silent: true}); const col = Math.min(6, ts.length);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, '%03d.jpeg'), '-vf', `tile=${col}x${Math.ceil(ts.length / col)}:padding=6`, '-frames:v', '1', salida]); rmSync(dir, {recursive: true});
