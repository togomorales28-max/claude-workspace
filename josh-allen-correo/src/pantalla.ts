// Interfaz de correo genérica dibujada por fotograma. Es una recreación: no reproduce el correo original.
import * as THREE from 'three';
import {cl, miles} from './lib';
export type Pant = {modo: 'nuevo' | 'bandeja' | 'leer' | 'apagada'; n?: number; asunto?: number; caret?: boolean; sel?: number; cursor?: [number, number]; pulsa?: number; sube?: number; visto?: number; anio?: string};
const W = 1280, H = 960; let c: HTMLCanvasElement | null = null, T: THREE.CanvasTexture | null = null, G: CanvasRenderingContext2D, ult = '';
const ASUNTO = 'Josh Allen · QB · Reedley College';
export const pantalla = (p: Pant): THREE.CanvasTexture => {
  if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; G = c.getContext('2d')!; T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; }
  const id = JSON.stringify(p); if (id === ult) return T!; ult = id; const g = G;
  const x = (s: string, a: number, y: number, f: string, col: string, al: CanvasTextAlign = 'left') => { g.font = f + ' Archivo'; g.fillStyle = col; g.textAlign = al; g.fillText(s, a, y); };
  const caja = (a: number, b: number, w: number, h: number, col: string, r = 6) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, b, w, h, r); g.fill(); };
  const barras = (a: number, y: number, ws: number[], col = '#b4c0d6', al = 34) => ws.forEach((w, i) => caja(a, y + i * al, w, 13, col, 6));
  g.textBaseline = 'alphabetic'; g.fillStyle = '#e9eef7'; g.fillRect(0, 0, W, H); const q = g.createLinearGradient(0, 0, 0, 92); q.addColorStop(0, '#1c4aa6'); q.addColorStop(1, '#0d2c6e'); g.fillStyle = q; g.fillRect(0, 0, W, 92);
  const tit = {nuevo: 'Mensaje nuevo', bandeja: 'Bandeja de entrada', leer: 'Mensaje', apagada: ''}[p.modo]; x(tit, 60, 60, '700 40px', '#fff'); if (p.anio) x(p.anio, W - 60, 60, '600 36px', '#c4d5fb', 'right');
  if (p.modo === 'nuevo') {
    const fila = (y: number, k: string) => { x(k, 60, y, '600 36px', '#67758f'); g.fillStyle = '#c5cfe0'; g.fillRect(60, y + 28, W - 120, 2); };
    fila(172, 'Para'); fila(262, 'Asunto'); const n = p.n ?? 1, s = n <= 1 ? '1 destinatario' : miles(n) + ' destinatarios'; g.font = '700 40px Archivo'; const w = g.measureText(s).width; caja(196, 128, w + 48, 62, '#d6e2fb', 31); x(s, 220, 173, '700 40px', '#0d2c6e');
    const a = ASUNTO.slice(0, Math.round((p.asunto ?? 1) * ASUNTO.length)); x(a, 220, 262, '600 40px', '#16223a'); if (p.caret) { g.font = '600 40px Archivo'; g.fillStyle = '#16223a'; g.fillRect(224 + g.measureText(a).width, 228, 4, 44); }
    barras(60, 350, [860, 980, 730, 0, 910, 640].map((v) => v * cl((p.asunto ?? 1) * 1.4 - 0.2))); caja(60, 590, 470, 150, '#fff', 10); caja(80, 610, 190, 110, '#12264f', 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(158, 640); g.lineTo(158, 690); g.lineTo(200, 665); g.fill(); x('jugadas', 295, 660, '700 34px', '#16223a'); x('video', 295, 700, '500 30px', '#67758f');
    const k = p.pulsa ?? 0; caja(60, 800 + k * 4, 300, 92, k > 0.5 ? '#a3121e' : '#cf2230', 12); x('Enviar', 210, 860 + k * 4, '700 44px', '#fff', 'center');
  } else if (p.modo === 'bandeja') {
    const y0 = 92 - (p.sube ?? 0), sel = 9; for (let i = 0; i < 26; i++) { const y = y0 + i * 96; if (y < 0 || y > H) continue; const es = i === sel, k = es ? (p.sel ?? 0) : 0; g.fillStyle = i % 2 ? '#e4eaf5' : '#eef2f9'; g.fillRect(0, y, W, 96); if (k > 0) { g.globalAlpha = k; g.fillStyle = '#fff'; g.fillRect(0, y, W, 96); g.fillStyle = '#cf2230'; g.fillRect(0, y, 14, 96); g.globalAlpha = 1; }
      if (es) { x(ASUNTO, 60, y + 61, '700 40px', '#0f1c36'); x('2014', W - 60, y + 61, '600 36px', '#cf2230', 'right'); } else { barras(60, y + 41, [150 + ((i * 97) % 130)], '#a9b6cd'); barras(360, y + 41, [300 + ((i * 173) % 380)], '#c3cddf'); barras(W - 140, y + 41, [80], '#c3cddf'); } }
    g.fillStyle = q; g.fillRect(0, 0, W, 92); x(tit, 60, 60, '700 40px', '#fff'); if (p.anio) x(p.anio, W - 60, 60, '600 36px', '#c4d5fb', 'right');
  } else if (p.modo === 'leer') {
    x(ASUNTO, 60, 184, '700 46px', '#0f1c36'); x('Recibido hace 12 años', 60, 244, '500 36px', '#67758f'); g.fillStyle = '#c5cfe0'; g.fillRect(60, 282, W - 120, 2); barras(60, 340, [860, 980, 730, 0, 910, 640]); caja(60, 570, 470, 150, '#fff', 10); caja(80, 590, 190, 110, '#12264f', 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(158, 620); g.lineTo(158, 670); g.lineTo(200, 645); g.fill(); x('jugadas', 295, 640, '700 34px', '#16223a'); x('video', 295, 680, '500 30px', '#67758f');
    const k = p.pulsa ?? 0; caja(60, 790 + k * 4, 330, 92, k > 0.5 ? '#a3121e' : '#cf2230', 12); x('Responder', 225, 850 + k * 4, '700 42px', '#fff', 'center');
    if (p.visto) { g.globalAlpha = cl(p.visto); g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1c4aa6'; for (const d of [0, 26]) { g.beginPath(); g.moveTo(800 + d, 838); g.lineTo(816 + d, 856); g.lineTo(850 + d, 814); g.stroke(); } x('Visto', 900, 856, '700 48px', '#1c4aa6'); g.globalAlpha = 1; }
  }
  x('Recreación gráfica', W - 60, H - 26, '500 26px', '#8492ab', 'right');
  if (p.cursor) { const [a, b] = p.cursor; g.save(); g.translate(a, b); g.scale(1.9, 1.9); g.beginPath(); for (const [i, j] of [[0, 0], [0, 28], [7, 22], [12, 33], [17, 31], [12, 20], [21, 20]]) g.lineTo(i, j); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#0a0f1c'; g.lineWidth = 2.4; g.stroke(); g.fill(); g.restore(); }
  T!.needsUpdate = true; return T!;
};
