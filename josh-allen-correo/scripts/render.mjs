// Render por segmentos (reanudable) + audio: node scripts/render.mjs [--forzar]   -> out/EL_CORREO_DE_UN_FUTURO_MVP.mp4 (y _CORTO)
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const O = join(RAIZ, 'out'), MINI = process.argv.includes('--mini'), G = join(O, MINI ? 'seg_mini' : 'seg'); if (process.argv.includes('--forzar')) rmSync(G, {recursive: true, force: true}); mkdirSync(G, {recursive: true});
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}); const opt = {serveUrl, browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...opt, id: 'correo'}); const N = composition.durationInFrames, L = 420, l = [];
for (let a = 0, i = 0; a < N; a += L, i++) {
  const f = join(G, String(i).padStart(2, '0') + '.mp4'); l.push(`file '${f}'`); if (existsSync(f)) continue; try { mkdirSync(f + '.toma'); } catch { continue; } const t0 = Date.now(), tmp = f.replace('.mp4', '.tmp.mp4');
  await renderMedia({...opt, composition, frameRange: [a, Math.min(N, a + L) - 1], codec: 'h264', crf: 15, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'medium', muted: true, imageFormat: 'jpeg', jpegQuality: 95, concurrency: Number(process.env.HILOS ?? 4), outputLocation: tmp, timeoutInMilliseconds: 120000});
  renameSync(tmp, f); rmSync(f + '.toma', {recursive: true}); console.log(`segmento ${i + 1}/${Math.ceil(N / L)}: ${Math.round((Date.now() - t0) / 1000)} s`);
}
if (process.argv.includes('--segmentos')) process.exit(0); // varios procesos a la vez: lanza N con --segmentos y al final uno sin él
writeFileSync(join(O, 'lista.txt'), l.join('\n'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a.map(String)], {stdio: 'inherit'});
const audio = ['-c:a', 'aac', '-b:a', '256k', '-ar', 48000], fin = ['-movflags', '+faststart', '-shortest'], pub = (f) => join(RAIZ, 'public', f);
if (MINI) { // versión mínima y ligera: dos pasadas a 3 Mb/s, con el grano suavizado para que no pese
  const v = ['-vf', 'hqdn3d=1.2:1.0:3:3', '-r', 60, '-c:v', 'libx264', '-b:v', '3000k', '-maxrate', '6000k', '-bufsize', '9000k', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-passlogfile', join(O, 'pase')];
  const e = ['-f', 'concat', '-safe', 0, '-i', join(O, 'lista.txt')]; ff(...e, ...v, '-pass', 1, '-an', '-f', 'null', '-');
  ff(...e, '-i', pub('mezcla_mini.wav'), '-map', '0:v', '-map', '1:a', ...v, '-pass', 2, '-c:a', 'aac', '-b:a', '160k', '-ar', 48000, ...fin, join(O, 'EL_CORREO_DE_UN_FUTURO_MVP_MINI.mp4')); console.log('listo'); process.exit(0);
}
const soloCorta = process.argv.includes('--corta'); // reutiliza el máster ya armado
if (!soloCorta) ff('-f', 'concat', '-safe', 0, '-i', join(O, 'lista.txt'), '-i', pub('mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...audio, ...fin, join(O, 'master.mp4'));
const x264 = ['-r', 60, '-c:v', 'libx264', '-crf', 18, '-maxrate', '10M', '-bufsize', '20M', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
if (!soloCorta) ff('-i', join(O, 'master.mp4'), ...x264, '-c:a', 'copy', '-movflags', '+faststart', join(O, 'EL_CORREO_DE_UN_FUTURO_MVP_COMPLETO.mp4'));
// corte corto: los mismos planos, con la mezcla recalculada para su línea de tiempo
const {tramos} = JSON.parse(readFileSync(join(RAIZ, 'voz/cortes.json')));
const fc = tramos.map(([a, b], i) => `[0:v]trim=start_frame=${a}:end_frame=${b},setpts=PTS-STARTPTS[v${i}]`).join(';') + ';' + tramos.map((_, i) => `[v${i}]`).join('') + `concat=n=${tramos.length}:v=1[v]`;
ff('-i', join(O, 'master.mp4'), '-i', pub('mezcla_corta.wav'), '-filter_complex', fc, '-map', '[v]', '-map', '1:a', ...x264, ...audio, ...fin, join(O, 'EL_CORREO_DE_UN_FUTURO_MVP.mp4'));
console.log('listo');
