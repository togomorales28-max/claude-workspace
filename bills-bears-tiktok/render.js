// Uso: node render.js preview t1,t2,...   |  node render.js video salida.mp4
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
(async () => {
  const [mode, arg] = process.argv.slice(2);
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'datos_partido.json'), 'utf8'));
  const capFile = path.join(__dirname, 'captions.json');
  const caps = fs.existsSync(capFile) ? JSON.parse(fs.readFileSync(capFile, 'utf8')) : [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.addInitScript(([d, c]) => { window.DATA = d; window.CAPTIONS = c; }, [data, caps]);
  await page.goto('file://' + path.join(__dirname, 'escena.html'));
  await page.evaluate(() => window.ready);
  if (mode === 'preview') {
    fs.mkdirSync(path.join(__dirname, 'preview'), { recursive: true });
    for (const t of arg.split(',').map(Number)) {
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(__dirname, 'preview', `t${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 80 });
    }
  } else {
    const FPS = 30, N = 60 * FPS;
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', arg], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < N; i++) {
      await page.evaluate(t => window.render(t), i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log('frame', i, '/', N);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await browser.close();
})();
