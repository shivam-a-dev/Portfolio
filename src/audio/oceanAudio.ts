class OceanAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private boatOsc: OscillatorNode | null = null;
  private boatGain: GainNode | null = null;
  private initialized = false;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.45;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Procedural ocean wave surf using filtered pink-ish noise
      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;
      this.oceanFilter = filter;

      const oceanGain = ctx.createGain();
      oceanGain.gain.value = 0.24;

      // Slow LFO for gentle ocean swell modulation
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      noiseSource.connect(filter);
      filter.connect(oceanGain);
      oceanGain.connect(master);

      noiseSource.start();
      lfo.start();

      // Soft electric research boat hum modulated by vessel speed
      const boatOsc = ctx.createOscillator();
      boatOsc.type = 'triangle';
      boatOsc.frequency.value = 68;

      const boatFilter = ctx.createBiquadFilter();
      boatFilter.type = 'lowpass';
      boatFilter.frequency.value = 180;

      const boatGain = ctx.createGain();
      boatGain.gain.value = 0.0;

      boatOsc.connect(boatFilter);
      boatFilter.connect(boatGain);
      boatGain.connect(master);
      boatOsc.start();

      this.boatOsc = boatOsc;
      this.boatGain = boatGain;
      this.initialized = true;
    } catch {
      // AudioContext blocked or unavailable
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (!this.initialized && !mute) {
      this.init();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.45, this.ctx.currentTime, 0.08);
    }
  }

  public updateBoatSpeed(normalizedSpeed: number): void {
    if (!this.initialized || !this.ctx || !this.boatGain || !this.boatOsc || !this.oceanFilter) return;
    const clamped = Math.max(0, Math.min(1, normalizedSpeed));
    const now = this.ctx.currentTime;
    this.boatGain.gain.setTargetAtTime(clamped * 0.075, now, 0.12);
    this.boatOsc.frequency.setTargetAtTime(64 + clamped * 44, now, 0.15);
  }

  public playDockChime(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm triad
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.15);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 1.25);
    });
  }

  public playSignalPulse(): void {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880]; // A major shimmering beacon chord
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.13, now + idx * 0.07 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 1.8);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 1.9);
    });
  }
}

export const oceanAudio = new OceanAudioEngine();
