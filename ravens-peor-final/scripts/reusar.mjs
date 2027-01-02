// Versión ligera reutilizando planos ya dibujados de un render anterior: solo dibuja lo que cambió.
//   --todo dibuja todos los planos de la versión ligera desde cero
//   node scripts/reusar.mjs <viejo.mp4> <tiempos viejos.json> <dir con ot.mp4 y unionN.mp4>
// Los planos reutilizados deben estar a un número entero de fotogramas del original (tiempos.py --casa).
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const [viejo, tv, dv] = process.argv.slice(2), lee = (f) => JSON.parse(readFileSync(f)), T = lee(join(RAIZ, 'src/tiempos.json')), V = lee(tv), Q = lee(join(RAIZ, 'voz/cortes_mini.json')), N = Math.round(T.dur * 60), D = join(RAIZ, 'out/nuevo'); mkdirSync(D, {recursive: true});
const c = (x) => Math.ceil(x * 60 - 1e-6), P = T.planos, W = V.planos, dx = Math.round((P.buscando - W.buscando) * 60), todo = process.argv.includes('--todo'), A = todo ? N : c(P.buscando), B = c(P.escritorio); // [A, B) se reutiliza
console.log('desfase', dx, 'fotogramas; planos desalineados:', Object.keys(P).filter((k) => W[k] !== undefined && P[k] >= P.buscando && P[k] <= P.escritorio && Math.abs((P[k] - W[k]) * 60 - dx) > 0.1).join() || 'ninguno');
const R = []; let u = 0; for (const [x, y] of [...Q, [N, N]]) { if (x > u) R.push([u, x]); u = y; }
const J = 9, a = c(P.apagon), b = c(P.overtime), PAR = [[a, b, join(dv, 'ot.mp4')], ...Q.filter(([, y]) => y <= B).map(([, y]) => [y, y + J, join(dv, `union${y - dx}.mp4`)])].sort((p, q) => p[0] - q[0]);
const piezas = [], dib = []; for (const [x, y] of R) { let k = x; while (k < y) {
  if (k < A || k >= B) { const z = Math.min(y, k < A ? A : N, k + 222), f = join(D, `${k}-${z}.mp4`); dib.push([k, z, f]); piezas.push([f, 0, z - k]); k = z; continue; }
  const p = PAR.find(([s]) => s === k); if (p) { piezas.push([p[2], 0, p[1] - p[0]]); k = p[1]; continue; }
  const z = Math.min(y, B, ...PAR.map(([s]) => s).filter((s) => s > k)); piezas.push([viejo, k - dx, z - dx]); k = z; } }
const falta = dib.filter(([, , f]) => !existsSync(f)), t0 = Date.now(), opt = {browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
if (falta.length) { const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), inputProps = {corta: true}, composition = await selectComposition({...opt, serveUrl, id: 'ravens', inputProps}); console.log('por dibujar:', falta.map(([x, y]) => y - x).join('+'));
  const obrero = async () => { while (falta.length) { const [x, y, f] = falta.shift(), tmp = f.replace('.mp4', '.tmp.mp4'), nav = await openBrowser('chrome', opt); await renderMedia({...opt, serveUrl, puppeteerInstance: nav, composition, inputProps, frameRange: [x, y - 1], codec: 'h264', crf: 16, pixelFormat: 'yuv420p', colorSpace: 'bt709', muted: true, imageFormat: 'jpeg', jpegQuality: 96, concurrency: 1, outputLocation: tmp, timeoutInMilliseconds: 240000}); await nav.close({silent: true}); renameSync(tmp, f); console.log(x, y, Math.round((Date.now() - t0) / 1000) + ' s'); } };
  await Promise.all([0, 1, 2, 3].map((k) => new Promise((r) => setTimeout(r, k * 2000)).then(obrero))); }
const fs = [...new Set(piezas.map(([f]) => f))], g = piezas.map(([f, x, y], i) => [f, x, y, i]), usos = fs.map((f) => g.filter((p) => p[0] === f));
const cad = usos.map((U, e) => U.length > 1 ? `[${e}:v]split=${U.length}${U.map((p) => `[s${p[3]}]`).join('')}` : `[${e}:v]null[s${U[0][3]}]`).join(';') + ';' + g.map(([, x, y, i]) => `[s${i}]trim=start_frame=${x}:end_frame=${y},setpts=PTS-STARTPTS[p${i}]`).join(';');
execFileSync('ffmpeg', ['-y', '-v', 'error', ...fs.flatMap((f) => ['-i', f]), '-i', join(RAIZ, 'public/mezcla_mini.wav'), '-filter_complex', `${cad};${g.map((p) => `[p${p[3]}]`).join('')}concat=n=${g.length}:v=1:a=0,hqdn3d=1.5:1.5:5:5[v]`, '-map', '[v]', '-map', `${fs.length}:a`, '-r', '60', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', join(RAIZ, 'out/BALTIMORE_TERMINO_EL_ANO_ligera.mp4')]);
console.log('listo');
