import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
const frames = process.argv.slice(3).map(Number); const out = process.argv[2];
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {browserExecutable: process.env.BX, chromiumOptions: {gl: 'angle'}});
const composition = await selectComposition({serveUrl, id: 'NogalesNPC', puppeteerInstance: browser});
for (const f of frames) { const t0 = Date.now(); await renderStill({composition, serveUrl, frame: f, output: `${out}/f${String(f).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.4, puppeteerInstance: browser, chromiumOptions: {gl: 'angle'}}); console.log(f, Date.now() - t0, 'ms'); }
await browser.close({silent: true});
