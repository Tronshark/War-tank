export class SoundManager {
  private ctx: AudioContext | null = null;
  private volume: number = 0.5;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineLfo: OscillatorNode | null = null;
  private engineLfoGain: GainNode | null = null;
  private musicOsc: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: any = null;
  private lastWarningAt = 0;

  constructor() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error('Web Audio API not supported');
    }
  }

  private ensure() {
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(this.volume * 0.04, this.ctx.currentTime, 0.08);
    }
  }

  private master(duration = 0.2) {
    const ctx = this.ensure();
    if (!ctx) return null;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, this.volume), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    gain.connect(ctx.destination);
    return { ctx, gain };
  }

  private noiseBuffer(ctx: AudioContext, duration: number) {
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  playShoot() {
    const m = this.master(0.18);
    if (!m) return;
    const { ctx, gain } = m;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);

    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(90, now);
    osc2.frequency.exponentialRampToValueAtTime(35, now + 0.08);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx, 0.12);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1200, now);
    nFilter.frequency.exponentialRampToValueAtTime(300, now + 0.1);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(this.volume * 0.35, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    osc2.connect(gain);
    noise.connect(nFilter); nFilter.connect(ng); ng.connect(ctx.destination);
    osc.start(now); osc2.start(now); noise.start(now);
    osc.stop(now + 0.16); osc2.stop(now + 0.1); noise.stop(now + 0.12);
  }

  playExplosion() {
    const m = this.master(0.7);
    if (!m) return;
    const { ctx, gain } = m;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(ctx, 0.7);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + 0.6);

    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(90, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.45);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(this.volume * 0.9, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noise.connect(filter); filter.connect(gain);
    boom.connect(boomGain); boomGain.connect(ctx.destination);
    noise.start(now); boom.start(now);
    noise.stop(now + 0.7); boom.stop(now + 0.5);
  }

  playProduction() {
    const m = this.master(0.35);
    if (!m) return;
    const { ctx, gain } = m;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(70, now + 0.25);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(900, now);
    osc.connect(filter); filter.connect(gain);
    osc.start(now); osc.stop(now + 0.32);
  }

  playHit() {
    const m = this.master(0.12);
    if (!m) return;
    const { ctx, gain } = m;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
    osc.connect(gain); osc.start(now); osc.stop(now + 0.1);
  }

  startEngine() {
    const ctx = this.ensure();
    if (!ctx || this.engineOsc) return;
    const now = ctx.currentTime;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(42, now);

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(180, now);
    this.engineFilter.Q.setValueAtTime(2, now);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.setValueAtTime(Math.max(0.0001, this.volume * 0.03), now);

    this.engineLfo = ctx.createOscillator();
    this.engineLfo.type = 'sine';
    this.engineLfo.frequency.setValueAtTime(7, now);
    this.engineLfoGain = ctx.createGain();
    this.engineLfoGain.gain.setValueAtTime(8, now);
    this.engineLfo.connect(this.engineLfoGain);
    this.engineLfoGain.connect(this.engineOsc.frequency);

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);
    this.engineOsc.start(now);
    this.engineLfo.start(now);
  }

  updateEngine(speed: number) {
    const ctx = this.ensure();
    if (!this.engineOsc || !this.engineGain || !this.engineFilter || !ctx) return;
    const now = ctx.currentTime;
    const s = Math.max(0, Math.min(1, speed));
    this.engineOsc.frequency.setTargetAtTime(38 + s * 55, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(160 + s * 260, now, 0.08);
    this.engineGain.gain.setTargetAtTime(this.volume * (0.015 + s * 0.05), now, 0.08);
    if (this.engineLfo) this.engineLfo.frequency.setTargetAtTime(6 + s * 8, now, 0.1);
  }

  stopEngine() {
    if (this.engineLfo) { try { this.engineLfo.stop(); } catch {} try { this.engineLfo.disconnect(); } catch {} this.engineLfo = null; }
    if (this.engineLfoGain) { try { this.engineLfoGain.disconnect(); } catch {} this.engineLfoGain = null; }
    if (this.engineOsc) { try { this.engineOsc.stop(); } catch {} try { this.engineOsc.disconnect(); } catch {} this.engineOsc = null; }
    if (this.engineFilter) { try { this.engineFilter.disconnect(); } catch {} this.engineFilter = null; }
    if (this.engineGain) { try { this.engineGain.disconnect(); } catch {} this.engineGain = null; }
  }

  playPickup() {
    const m = this.master(0.25); if (!m) return; const { ctx, gain } = m; const now = ctx.currentTime;
    const o = ctx.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(440, now); o.frequency.exponentialRampToValueAtTime(880, now+0.12);
    o.connect(gain); o.start(now); o.stop(now+0.2);
  }
  playPower() {
    const m = this.master(0.35); if (!m) return; const { ctx, gain } = m; const now = ctx.currentTime;
    [330,440,660].forEach((f,i)=>{ const o=ctx.createOscillator(); o.type='triangle'; o.frequency.setValueAtTime(f, now+i*0.04); o.connect(gain); o.start(now+i*0.04); o.stop(now+0.2+i*0.04); });
  }
  playWarning() {
    const nowMs = Date.now(); if (nowMs - this.lastWarningAt < 900) return; this.lastWarningAt = nowMs;
    const m = this.master(0.2); if (!m) return; const { ctx, gain } = m; const now = ctx.currentTime;
    const o = ctx.createOscillator(); o.type='square'; o.frequency.setValueAtTime(520, now); o.frequency.setValueAtTime(380, now+0.08);
    o.connect(gain); o.start(now); o.stop(now+0.16);
  }

  startMusic() {
    const ctx = this.ensure(); if (!ctx || this.musicTimer) return;
    const notes = [110, 130.8, 146.8, 130.8];
    let i = 0;
    const tick = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
      o.type='triangle'; o.frequency.setValueAtTime(notes[i % notes.length], t);
      g.gain.setValueAtTime(Math.max(0.0001, this.volume * 0.03), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t+0.35);
      o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t+0.36);
      i++;
    };
    tick();
    this.musicTimer = setInterval(tick, 420);
  }
  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    if (this.musicOsc) { try { this.musicOsc.stop(); } catch {} try { this.musicOsc.disconnect(); } catch {} this.musicOsc = null; }
    if (this.musicGain) { try { this.musicGain.disconnect(); } catch {} this.musicGain = null; }
  }
}

export const soundManager = new SoundManager();
