// Hoja de contacto: node scripts/fotos.mjs salida.png escena[@seg,seg...] ...   (sin tiempos = 6 repartidos)
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const [salida, ...args] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')});
const dir = mkdtempSync(join(tmpdir(), 'fotos-'));
const opt = {browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}};
const b = await openBrowser('chrome', opt);
const N = Number(process.env.N ?? 6);
let n = 0, col = Math.min(N, 6);
const tareas = [];
for (const a of args) {
  const [id, ts] = a.split('@');
  const composition = await selectComposition({serveUrl, id: id.replace(/_/g, '-'), puppeteerInstance: b, ...opt});
  const d = composition.durationInFrames;
  const fs = ts ? ts.split(',').map((x) => Math.min(d - 1, Math.round(x * 60))) : Array.from({length: N}, (_, i) => Math.round(((i + 0.5) / N) * d));
  if (ts && args.length === 1) col = Math.max(1, Math.min(col, fs.length));
  for (const frame of fs) tareas.push({composition, frame, output: join(dir, String(n++).padStart(3, '0') + '.jpeg')});
}
await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < tareas.length; i += 3) await renderStill({serveUrl, ...tareas[i], imageFormat: 'jpeg', scale: args.length === 1 ? 0.5 : 0.35, puppeteerInstance: b, ...opt}); }));
await b.close({silent: true});
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', join(dir, '%03d.jpeg'), '-vf', `tile=${col}x${Math.ceil(n / col)}:padding=6`, '-frames:v', '1', salida]);
rmSync(dir, {recursive: true});
