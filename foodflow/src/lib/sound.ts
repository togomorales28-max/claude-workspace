/**
 * Aviso sonoro de pedido nuevo (Web Audio, sin archivos). Los navegadores solo
 * permiten sonido después de que la persona toca la pantalla: `unlock()` se
 * llama desde el botón "Activar sonido".
 */
let ctx: AudioContext | null = null;

export function unlockSound(): boolean {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new AC();
    void ctx.resume();
    return ctx.state !== 'closed';
  } catch {
    return false;
  }
}

export function soundReady(): boolean {
  return !!ctx && ctx.state === 'running';
}

export function playNewOrder(): void {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  // Tres notas ascendentes, claras pero no estridentes.
  [659.25, 830.61, 987.77].forEach((freq, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const start = t0 + i * 0.16;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
  navigator.vibrate?.([120, 80, 120]);
}
