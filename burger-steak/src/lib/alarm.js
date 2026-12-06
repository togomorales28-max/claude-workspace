// Alarma de pedido nuevo.
// Navegadores y el WebView de Android bloquean el audio hasta que la persona toca la pantalla,
// así que usamos UN solo AudioContext que se desbloquea con el primer toque y se reutiliza siempre.
// Respaldo: un <audio> con un WAV generado (también desbloqueado con ese toque).

let ctx = null;
let audioEl = null;
const listeners = new Set();

function getCtx() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC();
    ctx.onstatechange = notify;
  } catch {
    ctx = null;
  }
  return ctx;
}

/** WAV de 3 tonos (880/1175/1568 Hz) generado en memoria. */
function wavUrl() {
  const rate = 22050;
  const tones = [880, 1175, 1568];
  const len = Math.floor(rate * 0.75);
  const data = new Int16Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    const idx = Math.min(2, Math.floor(t / 0.18));
    const local = t - idx * 0.18;
    const env = local < 0.02 ? local / 0.02 : Math.max(0, 1 - (local - 0.02) / 0.33);
    data[i] = Math.sin(2 * Math.PI * tones[idx] * t) * env * 0.5 * 32767;
  }
  const buf = new ArrayBuffer(44 + len * 2);
  const v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + len * 2, true);
  str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, len * 2, true);
  new Int16Array(buf, 44).set(data);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

function getAudioEl() {
  if (audioEl || typeof Audio === 'undefined') return audioEl;
  try {
    audioEl = new Audio(wavUrl());
    audioEl.preload = 'auto';
  } catch {
    audioEl = null;
  }
  return audioEl;
}

function notify() {
  for (const fn of listeners) fn(isUnlocked());
}

/** true cuando el sonido ya puede sonar sin que nadie toque la pantalla. */
export function isUnlocked() {
  return !!ctx && ctx.state === 'running';
}

export function onUnlockChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Llamar dentro de un toque/clic: desbloquea el audio para el resto de la sesión. */
export function unlockAudio() {
  const c = getCtx();
  if (c) {
    try {
      // Un sonido mudo dentro del gesto desbloquea el contexto en iOS/Android.
      const o = c.createOscillator();
      const g = c.createGain();
      g.gain.value = 0;
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 0.01);
      c.resume?.().then(notify, () => {});
    } catch {
      /* nada */
    }
  }
  const a = getAudioEl();
  if (a && !a.dataset?.unlocked) {
    a.muted = true;
    a.play()
      .then(() => {
        a.pause();
        a.currentTime = 0;
        a.muted = false;
        if (a.dataset) a.dataset.unlocked = '1';
      })
      .catch(() => {
        a.muted = false;
      });
  }
  notify();
}

/** Desbloquea con el primer toque/tecla de la página (se queda escuchando hasta lograrlo). */
export function installAudioUnlock() {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    unlockAudio();
    if (isUnlocked()) remove();
  };
  const evs = ['pointerdown', 'touchend', 'keydown', 'click'];
  const remove = () => evs.forEach((e) => window.removeEventListener(e, handler, true));
  evs.forEach((e) => window.addEventListener(e, handler, true));
  // Al volver a la app el contexto puede quedar suspendido.
  const onVis = () => document.visibilityState === 'visible' && ctx?.resume?.().then(notify, () => {});
  document.addEventListener('visibilitychange', onVis);
  return () => {
    remove();
    document.removeEventListener('visibilitychange', onVis);
  };
}

/** Suena la campanita (y vibra). */
export function playAlarm() {
  let played = false;
  const c = getCtx();
  if (c) {
    try {
      if (c.state !== 'running') c.resume?.().catch(() => {});
      if (c.state === 'running') {
        const play = (freq, at) => {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = 'sine';
          o.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, c.currentTime + at);
          g.gain.exponentialRampToValueAtTime(0.5, c.currentTime + at + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + 0.35);
          o.connect(g).connect(c.destination);
          o.start(c.currentTime + at);
          o.stop(c.currentTime + at + 0.4);
        };
        play(880, 0);
        play(1175, 0.18);
        play(1568, 0.36);
        played = true;
      }
    } catch {
      /* respaldo abajo */
    }
  }
  if (!played) {
    const a = getAudioEl();
    if (a) {
      try {
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch {
        /* sin audio */
      }
    }
  }
  try {
    navigator.vibrate?.([300, 120, 300, 120, 300]);
  } catch {
    /* sin vibración */
  }
}
