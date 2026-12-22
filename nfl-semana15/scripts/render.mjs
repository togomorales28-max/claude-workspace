/**
 * Renderiza solo lo que falta y une el video.
 *   node scripts/render.mjs [--solo det_min] [--forzar] [--sin-unir]
 * Cada escena queda en salida/segmentos/<id>.mp4 (sin audio). Si ya existe con la duración correcta, no se toca.
 */
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {CHROME, RAIZ} from './comun.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const T = JSON.parse(readFileSync(join(RAIZ, 'src/data/tiempos.json'), 'utf8'));
const LISTO = /LISTO: boolean = true/.test(readFileSync(join(RAIZ, 'src/escenas/MondayNightFootball.tsx'), 'utf8'));
const ORDEN = ['gancho', 'sf_lac', 'sea_phi', 'buf_chi', 'car_cin', 'no_tb', 'gb_mia', 'jax_hou', 'nyg_cle', 'bal_pit', 'ten_ind', 'atl_wsh', 'nyj_ari', 'dal_lar', 'den_lv', 'det_min', 'ne_kc', 'despedida'];
const ids = ORDEN.filter((id) => T[id] && (id !== 'ne_kc' || LISTO));
const S = join(RAIZ, 'salida'), seg = (id) => join(S, 'segmentos', `${id}.mp4`), wav = (id) => join(S, 'audio', `${id}.wav`);
mkdirSync(join(S, 'segmentos'), {recursive: true});
const cuadros = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', f]).toString().replace(',', ''));
const solo = arg('--solo')?.split(',');
const faltan = ids.filter((id) => (!solo || solo.includes(id)) && (process.argv.includes('--forzar') || !existsSync(seg(id)) || cuadros(seg(id)) !== Math.round(T[id].dur * 60)));
if (faltan.length) {
  const serveUrl = await bundle({entryPoint: join(RAIZ, 'src/index.ts')});
  for (const id of faltan) {
    const opt = {serveUrl, browserExecutable: CHROME, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
    const composition = await selectComposition({...opt, id: id.replace(/_/g, '-')});
    const t0 = Date.now(), tmp = seg(id).replace('.mp4', '.tmp.mp4');
    await renderMedia({...opt, composition, codec: 'h264', crf: 19, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'fast', muted: true, imageFormat: 'jpeg', jpegQuality: 92, concurrency: Number(process.env.HILOS ?? 4), outputLocation: tmp, timeoutInMilliseconds: 120000});
    renameSync(tmp, seg(id));
    console.log(id, composition.durationInFrames, 'fotogramas,', Math.round((Date.now() - t0) / 1000), 's');
  }
}
const unir = (partes, salida) => {
  if (partes.some((id) => !existsSync(seg(id)) || !existsSync(wav(id)))) return console.log('faltan partes para', salida);
  const lv = join(S, '_v.txt'), la = join(S, '_a.txt');
  writeFileSync(lv, partes.map((id) => `file '${seg(id)}'`).join('\n'));
  writeFileSync(la, partes.map((id) => `file '${wav(id)}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lv, '-f', 'concat', '-safe', '0', '-i', la, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', join(S, salida)]);
  console.log('listo', salida);
};
if (!process.argv.includes('--sin-unir')) {
  if (LISTO) unir(ids, 'semana15-FINAL.mp4');
  else {
    unir(ids.filter((id) => id !== 'despedida'), 'semana15-parte1-15partidos.mp4');
    unir(['despedida'], 'semana15-despedida.mp4');
  }
}
