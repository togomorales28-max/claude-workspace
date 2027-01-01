// Fotogramas de revisión: node scripts/prueba.mjs plano[:0..1] ...   -> out/p/<plano>_<k>.jpg   (--esc=0.5)
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const T = JSON.parse(readFileSync(join(RAIZ, 'src/tiempos.json'))), K = Object.entries(T.planos), esc = Number(process.argv.find((a) => a.startsWith('--esc='))?.slice(6) ?? 0.4);
mkdirSync(join(RAIZ, 'out/p'), {recursive: true}); const opt = {serveUrl: await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error', timeoutInMilliseconds: 180000};
const nav = await openBrowser('chrome', {browserExecutable: CHROME, chromiumOptions: opt.chromiumOptions, logLevel: 'error'}), composition = await selectComposition({...opt, puppeteerInstance: nav, id: 'ravens'});
for (const a of process.argv.slice(2).filter((x) => !x.startsWith('--'))) { const [id, k = '0.6'] = a.split(':'), i = K.findIndex(([x]) => x === id), A = K[i][1], B = K[i + 1]?.[1] ?? T.dur, t0 = Date.now();
  const frame = Math.min(composition.durationInFrames - 1, Math.round((A + (B - A) * Number(k)) * 60)); try { await renderStill({...opt, puppeteerInstance: nav, composition, frame, scale: esc, imageFormat: 'jpeg', jpegQuality: 88, output: join(RAIZ, `out/p/${id}_${k}.jpg`), onBrowserLog: (l) => { if (l.type === 'error' || /THREE|ERROR/.test(l.text)) console.log(id, l.text.slice(0, 900)); }}); console.log(id, k, ((Date.now() - t0) / 1000).toFixed(1) + 's'); } catch (e) { console.log('FALLO', id, String(e).slice(0, 500)); } }
if (process.argv.includes('--hoja')) { const {execFileSync} = await import('node:child_process'); const L = process.argv.slice(2).filter((x) => !x.startsWith('--')).map((a) => { const [i, k = '0.6'] = a.split(':'); return join(RAIZ, `out/p/${i}_${k}.jpg`); }); const n = Math.min(L.length, 5), f = Math.ceil(L.length / n); execFileSync('ffmpeg', ['-y', '-v', 'error', ...L.flatMap((x) => ['-i', x]), '-filter_complex', `${L.map((_, i) => `[${i}]`).join('')}xstack=inputs=${L.length}:fill=black:layout=${L.map((_, i) => `${Array(i % n).fill('w0').join('+') || 0}_${Array(Math.floor(i / n)).fill('h0').join('+') || 0}`).join('|')}`, join(RAIZ, 'out/p/hoja.jpg')]); }
await nav.close({silent: true});
