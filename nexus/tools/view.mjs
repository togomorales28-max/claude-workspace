// node tools/view.mjs "<query>" salida.png  (requiere vite en :5199)
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1600,height:900}});p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.goto('http://localhost:5199/tools/viewer.html?'+process.argv[2]);await p.waitForFunction(()=>document.title=='ok',null,{timeout:30000});await p.locator('canvas').screenshot({path:process.argv[3]});await b.close();
