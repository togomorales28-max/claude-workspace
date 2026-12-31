// Render por segmentos (reanudable) + audio: node scripts/render.mjs [--forzar]   -> out/SEMANA_17_FUERA_DE_CONTROL.mp4
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const O = join(RAIZ, 'out'), G = join(O, 'seg'); if (process.argv.includes('--forzar')) rmSync(G, {recursive: true, force: true}); mkdirSync(G, {recursive: true});
const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}); const opt = {serveUrl, browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...opt, id: 'semana17'}); const N = composition.durationInFrames, L = 240, l = [], cola = [];
for (let a = 0, i = 0; a < N; a += L, i++) { const f = join(G, String(i).padStart(3, '0') + '.mp4'); l.push(`file '${f}'`); if (!existsSync(f)) cola.push([i, a, f]); }
const tot = l.length, t00 = Date.now(); let hechos = tot - cola.length;
// el dibujo 3D por software usa un solo núcleo por navegador: varios navegadores en paralelo
const obrero = async () => {
  while (cola.length) {
    const [i, a, f] = cola.shift(), tmp = f.replace('.mp4', '.tmp.mp4'), nav = await openBrowser('chrome', {browserExecutable: CHROME, chromiumOptions: opt.chromiumOptions, logLevel: 'error'});
    await renderMedia({...opt, puppeteerInstance: nav, composition, frameRange: [a, Math.min(N, a + L) - 1], codec: 'h264', crf: 17, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'medium', muted: true, imageFormat: 'jpeg', jpegQuality: 95, concurrency: 1, outputLocation: tmp, timeoutInMilliseconds: 240000});
    await nav.close({silent: true}); renameSync(tmp, f); console.log(`segmento ${i + 1} · ${++hechos}/${tot} · ${Math.round((Date.now() - t00) / 1000)} s`);
  }
};
await Promise.all(Array.from({length: Number(process.env.NAVEGADORES ?? 4)}, (_, k) => new Promise((r) => setTimeout(r, k * 4000)).then(obrero)));
writeFileSync(join(O, 'lista.txt'), l.join('\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(O, 'lista.txt'), '-i', join(RAIZ, 'public/mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', join(O, 'SEMANA_17_FUERA_DE_CONTROL.mp4')]);
console.log('listo');
