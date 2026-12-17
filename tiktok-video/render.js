// Uso: node render.js            -> genera tiktok-microapps.mp4 (con tu voz si existe audio/voz.wav)
//      node render.js preview    -> genera capturas de prueba en ./preview
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const timing = path.join(__dirname, 'audio', 'timing.json');
  const voz = path.join(__dirname, 'audio', 'voz.wav');
  const conVoz = fs.existsSync(timing) && fs.existsSync(voz);
  if (conVoz) await page.addInitScript(t => { window.TIMING = t; }, JSON.parse(fs.readFileSync(timing, 'utf8')));
  await page.goto('file://' + path.join(__dirname, 'anim.html'));
  await page.evaluate(() => document.fonts.ready);
  const grab = t => page.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, t);

  if (process.argv[2] === 'preview') {
    const dir = path.join(__dirname, 'preview'); fs.mkdirSync(dir, { recursive: true });
    const T = await page.evaluate(() => [TIM.cortes[0] - .3, TIM.cortes[1] - .3, TIM.cortes[2] - .3, TIM.cortes[3] - .3, TIM.dur - .2]);
    for (const t of T.map(v => +v.toFixed(2))) {
      const d = await grab(t);
      fs.writeFileSync(path.join(dir, `t${t}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await browser.close(); return;
  }

  const FPS = 30, DUR = await page.evaluate(() => window.DUR);
  const out = path.join(__dirname, 'tiktok-microapps.mp4');
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    ...(conVoz ? ['-i', voz] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']),
    '-t', String(DUR), '-ac', '2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '18', '-c:a', 'aac',
    '-movflags', '+faststart', out], { stdio: ['pipe', 'ignore', 'inherit'] });
  for (let f = 0; f < FPS * DUR; f++) {
    const d = await grab(f / FPS);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('Listo:', out);
})();
