// Play-by-play narrator: Spanish lines spoken with the device's own voice (Web Speech API, works offline
// with built-in voices) plus an on-screen caption. Throttled so it never talks over itself.

export type NarrKey =
  | 'gameStart' | 'kickoff' | 'punt' | 'td' | 'int' | 'sack' | 'fumble' | 'bigPlay' | 'firstDown' | 'thirdDown'
  | 'fgGood' | 'fgMiss' | 'safety' | 'downs' | 'halftime' | 'final' | 'bigReturn' | 'hitstick' | 'truck' | 'incomplete' | 'twoMin';

const LINES: Record<NarrKey, string[]> = {
  gameStart: ['¡Bienvenidos! {away} visita a {home}. Todo listo para el kickoff.', 'Gran ambiente en el estadio: {away} contra {home}. ¡Empezamos!'],
  kickoff: ['Patada inicial… {team} se prepara para devolver.', 'Kickoff en el aire, {team} va a recibir.'],
  punt: ['Les toca despejar. {team} recibirá el balón.', 'Punt al aire… veremos el retorno de {team}.'],
  td: ['¡TOUCHDOWN! ¡{player} lo lleva hasta la zona de anotación!', '¡Anota {team}! ¡{player} no pudo ser detenido!', '¡Seis puntos para {team}! ¡Qué jugada de {player}!'],
  int: ['¡INTERCEPTADO! ¡{player} se queda con el balón!', '¡Lo robaron! Intercepción de {player}.'],
  sack: ['¡Capturado detrás de la línea! Sack de {player}.', '¡Llegó la presión! {player} derriba al quarterback.'],
  fumble: ['¡Balón suelto! ¡Fumble!', '¡Se le cae el balón! ¡Hay fumble en el campo!'],
  bigPlay: ['¡Qué jugada! Ganancia de {yards} yardas.', '¡Se escapa! {yards} yardas en esa jugada.', '¡Gran avance de {yards} yardas!'],
  firstDown: ['Primer down.', 'Mueven las cadenas: primer down.', 'Y consiguen el primero y diez.'],
  thirdDown: ['Tercer down. Momento clave.', 'Tercera oportunidad: necesitan avanzar.'],
  fgGood: ['¡El field goal es bueno! Tres puntos para {team}.', '¡Pasa entre los postes! Bueno de {yards} yardas.'],
  fgMiss: ['¡Falla el field goal! Se va desviado.', 'No entra. El intento de {yards} yardas falla.'],
  safety: ['¡SAFETY! Dos puntos para la defensa.'],
  downs: ['¡Los frenan en cuarto down! Cambio de posesión.', '¡La defensa aguanta! Pérdida en downs.'],
  halftime: ['Final de la primera mitad. {score}.', 'Nos vamos al descanso: {score}.'],
  final: ['¡Se acabó! Resultado final: {score}.', 'Termina el partido. {score}.'],
  bigReturn: ['¡Gran retorno! ¡{yards} yardas!', '¡Se abre camino en el retorno! {yards} yardas.'],
  hitstick: ['¡Qué golpe! ¡Eso se escuchó en todo el estadio!', '¡Placaje demoledor!'],
  truck: ['¡Lo atropelló!', '¡Pasa por encima del defensor!'],
  incomplete: ['Incompleto.', 'Pase incompleto.', 'No hay recepción.'],
  twoMin: ['Quedan dos minutos. Todo se decide ahora.'],
};

export class Narrator {
  enabled = true;
  voice = true;
  private last = 0;
  private es: SpeechSynthesisVoice | null = null;
  private onCaption: ((t: string) => void) | null = null;

  constructor() {
    const pick = () => {
      const vs = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
      this.es = vs.find((v) => /^es(-|_)(MX|US|419)/i.test(v.lang)) ?? vs.find((v) => /^es/i.test(v.lang)) ?? null;
    };
    try {
      pick();
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', pick);
    } catch { /* no speech */ }
  }

  setCaptionSink(fn: ((t: string) => void) | null) { this.onCaption = fn; }

  /** priority 2 = big moment (interrupts), 1 = normal, 0 = filler (skipped if anything was said recently). */
  say(key: NarrKey, vars: Record<string, string | number> = {}, priority = 1) {
    if (!this.enabled) return;
    const now = performance.now() / 1000;
    if (priority === 0 && now - this.last < 6) return;
    if (priority === 1 && now - this.last < 2.2) return;
    const list = LINES[key];
    let text = list[Math.floor(Math.random() * list.length)];
    for (const [k, v] of Object.entries(vars)) text = text.split(`{${k}}`).join(String(v));
    this.last = now;
    this.onCaption?.(text);
    if (!this.voice) return;
    try {
      if (typeof speechSynthesis === 'undefined') return;
      if (priority >= 2 || speechSynthesis.speaking) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.es?.lang ?? 'es-ES';
      if (this.es) u.voice = this.es;
      u.rate = priority >= 2 ? 1.12 : 1.05;
      u.pitch = priority >= 2 ? 1.1 : 1;
      u.volume = 1;
      speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }

  stop() { try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch { /* ignore */ } }
}

export const narrator = new Narrator();
