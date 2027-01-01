// Actualiza el video ya renderizado sin repetirlo entero: dibuja solo los planos que cambiaron y copia los demás.
//   node scripts/parche.mjs <video_anterior.mp4> <tiempos_anteriores.json> [planos,forzados] [--ver]
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {execFile, execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';
const [VIEJO, TV, FZ = ''] = process.argv.slice(2).filter((x) => !x.startsWith('--')), forz = new Set(FZ.split(',')), ver = process.argv.includes('--ver');
const A = JSON.parse(readFileSync(TV)), B = JSON.parse(readFileSync(join(RAIZ, 'src/tiempos.json'))), O = join(RAIZ, 'out'), G = join(O, 'parche');
const lista = (D) => { const e = Object.entries(D.planos); return e.map(([id, ini], i) => ({id, ini, fin: e[i + 1]?.[1] ?? D.dur, prev: e[i - 1]?.[0], sig: e[i + 1]?.[0]})); };
const pal = (D, p) => D.palabras.filter((w) => w.fin > p.ini && w.ini < p.fin).map((w) => [w.w, w.ini - p.ini, w.fin - p.ini]);
const va = Object.fromEntries(lista(A).map((p) => [p.id, p])), cf = (t) => Math.ceil(t * 60 - 1e-6), L = lista(B), N = Math.round(B.dur * 60), tr = [];
for (const p of L) {
  const v = va[p.id], x = pal(B, p), y = v ? pal(A, v) : [], a = cf(p.ini), b = p.sig ? cf(p.fin) : N;
  const igual = v && !forz.has(p.id) && v.prev === p.prev && Math.abs(v.fin - v.ini - p.fin + p.ini) < 0.01 && x.length === y.length && x.every((q, i) => q[0] === y[i][0] && Math.abs(q[1] - y[i][1]) < 0.01 && Math.abs(q[2] - y[i][2]) < 0.01);
  const o = igual ? cf(v.ini) : 0, n = igual ? Math.min(b - a, cf(v.fin) - o) : b - a, u = tr.at(-1);
  if (igual && u?.copia && u.o + u.n === o && u.n === u.b - u.a) { u.b = b; u.n += n; u.ids.push(p.id); } else if (!igual && u && !u.copia) { u.b = b; u.ids.push(p.id); } else tr.push({a, b, o, n, copia: Boolean(igual), ids: [p.id]});
}
const nuevos = tr.filter((x) => !x.copia); console.log('planos nuevos:', nuevos.flatMap((x) => x.ids).join(' '), '·', nuevos.reduce((s, x) => s + x.b - x.a, 0), 'de', N, 'cuadros');
if (!ver) {
  rmSync(G, {recursive: true, force: true}); mkdirSync(G, {recursive: true});
  const col = ['-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'], pz = [], run = promisify(execFile);
  for (const x of tr) for (let a = x.a; a < x.b; a += x.copia ? 1800 : 150) pz.push({...x, c0: a, c1: Math.min(x.b, a + (x.copia ? 1800 : 150)), f: join(G, String(pz.length).padStart(3, '0') + '.mp4')});
  const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')}), opt = {serveUrl, browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'}, composition = await selectComposition({...opt, id: 'semana17'});
  // mismo codificador y misma escala de tiempo en todos los trozos: si no, al unirlos se desordena el reloj del video
  const cod = ['-r', '60', '-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast', ...col, '-video_track_timescale', '15360'];
  const dib = pz.filter((x) => !x.copia), cop = pz.filter((x) => x.copia);
  await Promise.all([0, 1, 2, 3].map(async () => { while (dib.length) {
    const x = dib.shift(), nav = await openBrowser('chrome', {browserExecutable: CHROME, chromiumOptions: opt.chromiumOptions, logLevel: 'error'});
    await renderMedia({...opt, puppeteerInstance: nav, composition, frameRange: [x.c0, x.c1 - 1], codec: 'h264', crf: 15, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'medium', muted: true, imageFormat: 'jpeg', jpegQuality: 95, concurrency: 1, outputLocation: x.f.replace('.mp4', '.bruto.mp4'), timeoutInMilliseconds: 240000}); await nav.close({silent: true});
    await run('ffmpeg', ['-y', '-v', 'error', '-i', x.f.replace('.mp4', '.bruto.mp4'), '-an', ...cod, x.f]); console.log('dibujado', x.ids.join(' '));
  } }));
  for (const x of cop) { // copia exacta por número de cuadro; si falta uno al final, repite el último
    const o = x.o + x.c0 - x.a, n = x.c1 - x.c0; await run('ffmpeg', ['-y', '-v', 'error', '-ss', String(Math.max(0, (o - 0.5) / 60)), '-i', VIEJO, '-an', '-vf', `trim=end_frame=${Math.min(n, x.o + x.n - o)},tpad=stop=3:stop_mode=clone`, '-frames:v', String(n), ...cod, x.f]); console.log('copiado', x.c0, x.c1);
  }
  const l = join(G, 'lista.txt'), S = join(O, 'SEMANA_17_FUERA_DE_CONTROL.mp4'); writeFileSync(l, pz.map((x) => `file '${x.f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', l, '-i', join(RAIZ, 'public/mezcla.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', S + '.tmp.mp4']);
  const pts = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', S + '.tmp.mp4'], {maxBuffer: 1e8}).toString().trim().split('\n').map(parseFloat).sort((a, b) => a - b);
  if (pts.length !== N || pts.some((v, i) => Math.abs(v - i / 60) > 0.002)) throw new Error('el video unido no va a 60 cuadros por segundo constantes');
  renameSync(S + '.tmp.mp4', S); console.log('listo');
}
