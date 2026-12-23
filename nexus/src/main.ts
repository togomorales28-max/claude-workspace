import '@fontsource/saira/latin-400.css';
import '@fontsource/saira/latin-500.css';
import '@fontsource/saira/latin-600.css';
import '@fontsource/saira-extra-condensed/latin-500.css';
import '@fontsource/saira-extra-condensed/latin-600.css';
import '@fontsource/saira-extra-condensed/latin-700.css';
import '@fontsource/saira-extra-condensed/latin-800.css';
import './ui/style.css';
import gsap from 'gsap';
import { Game } from './Game';
gsap.config({ nullTargetWarn: false });
const fail = (m: string) => { document.getElementById('ui')!.innerHTML = `<div class="layer on s-pausa"><div class="pan sm"><h2>No se pudo iniciar</h2><p>${m}</p></div></div>`; };
try { const g = new Game(); (window as any).nexus = g; (g as any).gsap = gsap; g.load().catch(e => { console.error(e); fail(`Error al cargar los recursos: ${e?.message ?? e}. Recarga la página para reintentarlo.`); }); } catch (e) { console.error(e); fail('Este dispositivo no ofrece WebGL 2. Actualiza el navegador o activa la aceleración por hardware.'); }
