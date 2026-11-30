// Procedural sound design with the Web Audio API: no audio files needed.
// Crowd ambience (filtered noise bed with swells), whistle, hits, catches, kicks, TD horn, UI blips.

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private crowdBus!: GainNode;
  private crowdGain!: GainNode;
  private crowdFilter!: BiquadFilterNode;
  private noise!: AudioBuffer;
  private hype = 0.25;
  private volumes = { master: 0.8, sfx: 0.9, crowd: 0.7 };
  private muted = false;

  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch { this.ctx = null; return; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain(); this.sfx.connect(this.master);
    this.crowdBus = ctx.createGain(); this.crowdBus.connect(this.master);
    // 3 seconds of pinkish noise
    const len = ctx.sampleRate * 3;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056;
      d[i] = (b0 + b1 + b2 + w * 0.05) * 0.9;
    }
    // crowd bed
    const src = ctx.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    this.crowdFilter = ctx.createBiquadFilter();
    this.crowdFilter.type = 'bandpass'; this.crowdFilter.frequency.value = 700; this.crowdFilter.Q.value = 0.6;
    this.crowdGain = ctx.createGain(); this.crowdGain.gain.value = 0;
    src.connect(this.crowdFilter).connect(this.crowdGain).connect(this.crowdBus);
    src.start();
    // second, detuned layer for width
    const src2 = ctx.createBufferSource();
    src2.buffer = this.noise; src2.loop = true; src2.playbackRate.value = 0.83;
    const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 420;
    src2.connect(f2).connect(this.crowdGain);
    src2.start(ctx.currentTime + 0.37);
    this.applyVolumes();
    this.setHype(this.hype);
  }

  setVolumes(v: { master: number; sfx: number; crowd: number }) { this.volumes = { ...v }; this.applyVolumes(); }
  setMuted(m: boolean) { this.muted = m; this.applyVolumes(); }
  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.05);
    this.crowdBus.gain.setTargetAtTime(this.volumes.crowd, t, 0.05);
  }

  /** 0 = quiet murmur, 1 = loud, >1 = roar */
  setHype(h: number, time = 0.6) {
    this.hype = h;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.setTargetAtTime(0.18 + Math.min(1.6, h) * 0.55, t, time);
    this.crowdFilter.frequency.setTargetAtTime(600 + Math.min(1.6, h) * 650, t, time);
  }

  roar(amount = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setTargetAtTime(0.4 + amount * 0.9, t, 0.08);
    this.crowdGain.gain.setTargetAtTime(0.18 + this.hype * 0.55, t + 1.4 + amount, 1.2);
    this.crowdFilter.frequency.setTargetAtTime(1300, t, 0.1);
    this.crowdFilter.frequency.setTargetAtTime(600 + this.hype * 650, t + 1.6, 1);
  }

  private env(g: GainNode, t: number, a: number, peak: number, dcy: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }

  whistle() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.connect(this.sfx);
    this.env(g, t, 0.02, 0.16, 0.42);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 34;
    const lg = ctx.createGain(); lg.gain.value = 90; lfo.connect(lg);
    for (const f of [2750, 3080]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + 0.5);
    }
    lfo.start(t); lfo.stop(t + 0.5);
  }

  hit(intensity = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.noise; n.playbackRate.value = 0.6 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = ctx.createGain(); this.env(g, t, 0.004, 0.55 * intensity, 0.16);
    n.connect(f).connect(g).connect(this.sfx); n.start(t, Math.random() * 2); n.stop(t + 0.25);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    const og = ctx.createGain(); this.env(og, t, 0.004, 0.6 * intensity, 0.18);
    o.connect(og).connect(this.sfx); o.start(t); o.stop(t + 0.25);
  }

  pop() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 2;
    const g = ctx.createGain(); this.env(g, t, 0.002, 0.7, 0.06);
    n.connect(f).connect(g).connect(this.sfx); n.start(t, Math.random()); n.stop(t + 0.1);
  }

  kick() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
    const g = ctx.createGain(); this.env(g, t, 0.003, 0.8, 0.14);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.2);
    this.pop();
  }

  throwWhoosh() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.25);
    const g = ctx.createGain(); this.env(g, t, 0.03, 0.18, 0.25);
    n.connect(f).connect(g).connect(this.sfx); n.start(t, Math.random()); n.stop(t + 0.35);
  }

  horn() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
    g.gain.setValueAtTime(0.22, t + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    f.connect(g).connect(this.sfx);
    for (const fr of [233.1, 277.2, 349.2, 466.2]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      o.detune.value = (Math.random() - 0.5) * 12;
      o.connect(f); o.start(t); o.stop(t + 1.7);
    }
  }

  /** Short rising/falling arpeggio used for big moments (first down, turnover). */
  sting(up = true) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const notes = up ? [392, 494, 587] : [440, 349, 262];
    notes.forEach((fr, i) => {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr;
      const g = ctx.createGain(); this.env(g, t + i * 0.08, 0.01, 0.07, 0.16);
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2000;
      o.connect(fl).connect(g).connect(this.sfx); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.25);
    });
  }

  ui(kind: 'move' | 'select' | 'back' = 'move') {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    const f = kind === 'select' ? 880 : kind === 'back' ? 330 : 620;
    o.frequency.setValueAtTime(f, t);
    if (kind === 'select') o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    const g = ctx.createGain(); this.env(g, t, 0.004, kind === 'move' ? 0.05 : 0.1, 0.09);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.15);
  }
}

export const audio = new AudioEngine();
