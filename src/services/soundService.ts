export class SoundManager {
  private ctx: AudioContext | null = null;
  private volume: number = 0.5;

  constructor() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error('Web Audio API not supported');
    }
  }

  setVolume(v: number) {
    this.volume = v;
  }

  private createGain(duration: number) {
    if (!this.ctx) return null;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    gain.connect(this.ctx.destination);
    return gain;
  }

  playShoot() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    const gain = this.createGain(0.1);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.1);

    if (!gain) return;

    osc.type = 'square';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 0.1);

    osc.connect(gain);
    noise.connect(filter);
    filter.connect(gain);
    
    osc.start();
    noise.start();
    osc.stop(this.ctx.currentTime + 0.1);
    noise.stop(this.ctx.currentTime + 0.1);
  }

  playExplosion() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.5);

    const gain = this.createGain(0.5);
    if (!gain) return;

    noise.connect(filter);
    filter.connect(gain);
    noise.start();
    noise.stop(this.ctx.currentTime + 0.5);
  }

  playProduction() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.createGain(0.3);
    if (!gain) return;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.3);

    osc.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  startEngine() {
    if (!this.ctx || this.engineOsc) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineGain = this.ctx.createGain();
    this.engineFilter = this.ctx.createBiquadFilter();
    
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(40, this.ctx.currentTime);
    
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(100, this.ctx.currentTime);

    this.engineGain.gain.setValueAtTime(this.volume * 0.02, this.ctx.currentTime);
    
    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
  }

  updateEngine(speed: number) {
    if (!this.engineOsc || !this.engineGain || !this.engineFilter || !this.ctx) return;
    const freq = 40 + speed * 40;
    this.engineOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.1);
    this.engineFilter.frequency.setTargetAtTime(100 + speed * 200, this.ctx.currentTime, 0.1);
    this.engineGain.gain.setTargetAtTime(this.volume * (0.015 + speed * 0.025), this.ctx.currentTime, 0.1);
  }

  stopEngine() {
    if (this.engineOsc) {
      this.engineOsc.stop();
      this.engineOsc = null;
      this.engineGain = null;
    }
  }
}

export const soundManager = new SoundManager();
