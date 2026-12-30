// Render por segmentos (reanudable) + audio: node scripts/render.mjs [--forzar]   -> out/NFL_PERDIO_LA_CABEZA_S16.mp4
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const O = join(RAIZ, 'out'), G = join(O, 'seg'); if (process.argv.includes('--forzar')) rmSync(G, {recursive: true, force: true}); mkdirSync(G, {recursive: true});
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}); const opt = {serveUrl, browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...opt, id: 'semana16'}); const N = composition.durationInFrames, L = 420, l = [];
for (let a = 0, i = 0; a < N; a += L, i++) {
  const f = join(G, String(i).padStart(2, '0') + '.mp4'); l.push(`file '${f}'`); if (existsSync(f)) continue; const t0 = Date.now(), tmp = f.replace('.mp4', '.tmp.mp4');
  await renderMedia({...opt, composition, frameRange: [a, Math.min(N, a + L) - 1], codec: 'h264', crf: 17, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'medium', muted: true, imageFormat: 'jpeg', jpegQuality: 95, concurrency: Number(process.env.HILOS ?? 4), outputLocation: tmp, timeoutInMilliseconds: 120000});
  renameSync(tmp, f); console.log(`segmento ${i + 1}/${Math.ceil(N / L)}: ${Math.round((Date.now() - t0) / 1000)} s`);
}
writeFileSync(join(O, 'lista.txt'), l.join('\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(O, 'lista.txt'), '-i', join(RAIZ, 'public/mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', join(O, 'NFL_PERDIO_LA_CABEZA_S16.mp4')]);
console.log('listo');
