// Render por segmentos (reanudable) + audio de las dos versiones.
//   node scripts/render.mjs [--forzar]      -> out/BALTIMORE_TERMINO_EL_ANO.mp4 y out/BALTIMORE_TERMINO_EL_ANO_corta.mp4
//   node scripts/render.mjs --mini          -> out/BALTIMORE_TERMINO_EL_ANO_ligera.mp4, con lo ya dibujado (más corta y ligera)
//   node scripts/render.mjs --previa        -> out/previa.mp4 (360x640, 20 fps)
//   node scripts/render.mjs --solo=12,13    vuelve a dibujar esos segmentos      --unir  solo junta lo ya dibujado
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1], hay = (n) => process.argv.includes(`--${n}`);
const previa = hay('previa'), mini = hay('mini'), O = join(RAIZ, 'out'), G = join(O, previa ? 'segp' : 'seg'), ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a]);
if (hay('forzar')) rmSync(G, {recursive: true, force: true}); mkdirSync(G, {recursive: true}); for (const i of arg('solo')?.split(',') ?? []) rmSync(join(G, i.padStart(3, '0') + '.mp4'), {force: true});
const opt = {browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'}, T = JSON.parse(readFileSync(join(RAIZ, 'src/tiempos.json'))), N = Math.round(T.dur * 60), L = previa ? 480 : 240, l = [], cola = [];
for (let a = 0, i = 0; a < N; a += L, i++) { const f = join(G, String(i).padStart(3, '0') + '.mp4'); l.push(`file '${f}'`); if (!existsSync(f)) cola.push([i, a, f]); }
if (cola.length && !hay('unir') && !mini) {
  const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), composition = await selectComposition({...opt, serveUrl, id: 'ravens'}), tot = l.length, t00 = Date.now(); let hechos = tot - cola.length;
  // el dibujo 3D por software casi no se reparte entre núcleos: varios navegadores en paralelo
  const obrero = async () => { while (cola.length) { const [i, a, f] = cola.shift(), tmp = f.replace('.mp4', '.tmp.mp4'), nav = await openBrowser('chrome', opt);
    await renderMedia({...opt, serveUrl, puppeteerInstance: nav, composition, frameRange: [a, Math.min(N, a + L) - 1], codec: 'h264', crf: previa ? 24 : 18, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: previa ? 'veryfast' : 'medium', muted: true, imageFormat: 'jpeg', jpegQuality: previa ? 80 : 96, ...(previa ? {everyNthFrame: 3, scale: 1 / 3} : {}), concurrency: 1, outputLocation: tmp, timeoutInMilliseconds: 240000});
    await nav.close({silent: true}); renameSync(tmp, f); console.log(`segmento ${i} · ${++hechos}/${tot} · ${Math.round((Date.now() - t00) / 1000)} s`); } };
  await Promise.all(Array.from({length: Number(process.env.NAVEGADORES ?? 4)}, (_, k) => new Promise((r) => setTimeout(r, k * 3000)).then(obrero)));
}
writeFileSync(join(G, 'lista.txt'), l.join('\n')); const AU = ['-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart'];
const salida = join(O, previa ? 'previa.mp4' : 'BALTIMORE_TERMINO_EL_ANO.mp4');
if (!mini) ff('-f', 'concat', '-safe', '0', '-i', join(G, 'lista.txt'), '-i', join(RAIZ, 'public/mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...AU, '-shortest', salida);
if (hay('previa') === false && !hay('unir') && !mini || hay('ot')) { // apagón con el letrero OVERTIME para la versión corta
  const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), composition = await selectComposition({...opt, serveUrl, id: 'ravens', inputProps: {corta: true}}), nav = await openBrowser('chrome', opt), a = Math.ceil(T.planos.apagon * 60), b = Math.ceil(T.planos.overtime * 60);
  await renderMedia({...opt, serveUrl, puppeteerInstance: nav, composition, inputProps: {corta: true}, frameRange: [a, b - 1], codec: 'h264', crf: 14, pixelFormat: 'yuv420p', colorSpace: 'bt709', muted: true, imageFormat: 'jpeg', jpegQuality: 96, concurrency: 1, outputLocation: join(G, 'ot.mp4'), timeoutInMilliseconds: 240000}); await nav.close({silent: true}); }
if (!previa) { // versión de 65-75 s: los mismos planos, sin los bloques de CORTES
  const Q = JSON.parse(readFileSync(join(RAIZ, mini ? 'voz/cortes_mini.json' : 'voz/cortes.json'))), a = Math.ceil(T.planos.apagon * 60), b = Math.ceil(T.planos.overtime * 60), R = []; let c = 0;
  for (const [x, y] of [...Q, [N, N]]) { if (x > c) R.push([c, x]); c = y; }
  // uniones: los primeros fotogramas tras cada corte se redibujan sin la palabra que venía de la frase quitada
  const J = 9, PAR = [[a, b, join(G, 'ot.mp4')], ...Q.map(([, y]) => [y, y + J, join(G, `union${y}.mp4`)])].sort((p, q) => p[0] - q[0]);
  if (PAR.some(([, , f]) => !existsSync(f))) { const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), inputProps = {corta: true}, composition = await selectComposition({...opt, serveUrl, id: 'ravens', inputProps}), nav = await openBrowser('chrome', opt);
    for (const [x, y, f] of PAR) if (!existsSync(f)) await renderMedia({...opt, serveUrl, puppeteerInstance: nav, composition, inputProps, frameRange: [x, y - 1], codec: 'h264', crf: 14, pixelFormat: 'yuv420p', colorSpace: 'bt709', muted: true, imageFormat: 'jpeg', jpegQuality: 96, concurrency: 1, outputLocation: f, timeoutInMilliseconds: 240000});
    await nav.close({silent: true}); }
  const F = R.flatMap(([x, y]) => { const o = []; let c = x; PAR.forEach(([p, q], k) => { if (p >= x && q <= y) { o.push([0, c, p], [k + 2, 0, q - p]); c = q; } }); return [...o, [0, c, y]]; }).filter(([, x, y]) => y > x), g = F.map(([e, x, y], i) => `[${e}:v]trim=start_frame=${x}:end_frame=${y},setpts=PTS-STARTPTS[p${i}]`).join(';');
  ff('-i', salida, '-i', join(RAIZ, mini ? 'public/mezcla_mini.wav' : 'public/mezcla_corta.wav'), ...PAR.flatMap(([, , f]) => ['-i', f]), '-filter_complex', `${g};${F.map((_, i) => `[p${i}]`).join('')}concat=n=${F.length}:v=1:a=0${mini ? ',hqdn3d=1.5:1.5:5:5' : ''}[v]`, '-map', '[v]', '-map', '1:a', '-r', '60', '-c:v', 'libx264', '-preset', 'medium', ...(mini ? ['-crf', '24', '-maxrate', '6M', '-bufsize', '12M'] : ['-crf', '19', '-maxrate', '18M', '-bufsize', '36M']), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...AU, '-shortest', join(O, mini ? 'BALTIMORE_TERMINO_EL_ANO_ligera.mp4' : 'BALTIMORE_TERMINO_EL_ANO_corta.mp4')); }
console.log('listo');
