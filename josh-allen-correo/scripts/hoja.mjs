// Fotogramas de prueba: node scripts/hoja.mjs salida.png plano[:fracción] ...   (sin planos = todos a 0.6)
import {bundle} from '@remotion/bundler'; import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import {execFileSync} from 'node:child_process'; import {readFileSync, mkdirSync, rmSync} from 'node:fs'; import {join} from 'node:path'; import {CHROME, RAIZ} from './comun.mjs';
const [sal, ...ar] = process.argv.slice(2); const T = JSON.parse(readFileSync(join(RAIZ, 'src/tiempos.json'))), L = JSON.parse(readFileSync(join(RAIZ, 'src/planos.json'))).filter((x) => x[1] in T.lineas);
const lim = (s) => s.toLowerCase().replace(/[^\p{L}\d]/gu, ''); const ini = L.map(([id, l, p, d], i) => (i ? (p ? T.palabras.find((q) => q.linea === l && lim(q.w) === p).ini : T.lineas[l][0]) + d : 0));
const dir = sal + '.d'; rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true});
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}); const chromiumOptions = {gl: 'swangle'}; const br = await openBrowser('chrome', {browserExecutable: CHROME, chromiumOptions}); const o = {serveUrl, puppeteerInstance: br, chromiumOptions, logLevel: 'error'};
const composition = await selectComposition({...o, id: 'correo'}); const fs = [];
const cola = (ar.length ? ar : L.map((x) => x[0] + ':0.6')).map((a, k) => { const [id, q = '0.6'] = a.split(':'); const i = L.findIndex((x) => x[0] === id); const f = Math.min(composition.durationInFrames - 1, Math.round((ini[i] + ((ini[i + 1] ?? T.dur) - ini[i]) * Number(q)) * 60)); const s = join(dir, String(k).padStart(2, '0') + '.jpg'); fs.push(s); return {a, f, s}; });
const w = async () => { for (let j; (j = cola.shift()); ) { const t0 = Date.now(); try { await renderStill({...o, composition, frame: j.f, output: j.s, imageFormat: 'jpeg', jpegQuality: 88, scale: 0.5, timeoutInMilliseconds: 180000}); console.log(j.a, j.f, Date.now() - t0, 'ms'); } catch (e) { console.log('ERROR', j.a, String(e).slice(0, 700)); } } };
await Promise.all([w(), w()]); await br.close({silent: true});
execFileSync('montage', [...fs, '-tile', process.env.COL ?? '6x', '-geometry', '+4+4', '-background', '#333', sal]);
