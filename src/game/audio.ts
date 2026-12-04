class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = true;
  public musicVolume = 0.45;
  public sfxEnabled = true;
  public sfxVolume = 0.75;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private surfGain: GainNode | null = null;
  private surfSource: AudioBufferSourceNode | null = null;

  private ensureContext(forMusic = false): AudioContext | null {
    if (this.muted) return null;
    if (forMusic && (!this.musicEnabled || this.musicVolume <= 0.01)) return null;
    if (!forMusic && (!this.sfxEnabled || this.sfxVolume <= 0.01)) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public applySettings(opts: {
    musicEnabled: boolean;
    musicVolume: number;
    sfxEnabled: boolean;
    sfxVolume: number;
  }): void {
    this.musicEnabled = opts.musicEnabled;
    this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume));
    this.sfxEnabled = opts.sfxEnabled;
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    this.muted = !opts.musicEnabled && !opts.sfxEnabled;

    if (this.surfGain && this.ctx) {
      this.surfGain.gain.setTargetAtTime(
        this.musicEnabled && !this.muted ? 0.025 * this.musicVolume : 0,
        this.ctx.currentTime,
        0.15,
      );
    }
    if (!this.musicEnabled || this.muted || this.musicVolume <= 0.01) {
      this.stopAmbientMusic();
    }
  }

  public startAmbientMusic(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    // Gentle looping ocean wave surf buffer
    if (!this.surfSource) {
      const len = Math.floor(ctx.sampleRate * 3.0);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const swell = 0.55 + 0.45 * Math.sin((i / len) * Math.PI * 2);
        ch[i] = (Math.random() * 2 - 1) * swell;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 380;

      const gain = ctx.createGain();
      gain.gain.value = 0.025 * this.musicVolume;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      this.surfSource = src;
      this.surfGain = gain;
    }

    if (this.musicTimer !== null) return;
    // Cheerful coastal acoustic-marimba arpeggio (C major pentatonic)
    const melody = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];
    this.musicTimer = window.setInterval(() => {
      const activeCtx = this.ensureContext(true);
      if (!activeCtx) return;
      const now = activeCtx.currentTime;
      const note = melody[this.musicStep % melody.length];
      this.musicStep++;

      const osc = activeCtx.createOscillator();
      const gain = activeCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      const peak = 0.045 * this.musicVolume;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(gain).connect(activeCtx.destination);
      osc.start(now);
      osc.stop(now + 0.68);

      // Subtle distant seagull chirp every ~16 steps
      if (this.musicStep % 16 === 6) {
        const gull = activeCtx.createOscillator();
        const gullGain = activeCtx.createGain();
        gull.type = 'triangle';
        gull.frequency.setValueAtTime(1450, now + 0.1);
        gull.frequency.exponentialRampToValueAtTime(1120, now + 0.28);
        gullGain.gain.setValueAtTime(0.0001, now + 0.1);
        gullGain.gain.linearRampToValueAtTime(0.018 * this.musicVolume, now + 0.14);
        gullGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.3);
        gull.connect(gullGain).connect(activeCtx.destination);
        gull.start(now + 0.1);
        gull.stop(now + 0.32);
      }
    }, 520);
  }

  public stopAmbientMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.surfGain && this.ctx) {
      this.surfGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  public playButtonClick(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
    gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playStep(pitch = 380): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.08 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playSplash(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  public playBiteAlert(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.12 * this.sfxVolume, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.13);
    });
  }

  public playCatchSuccess(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.11 * this.sfxVolume, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.2);
    });
  }

  public playCashRegister(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.1 * this.sfxVolume, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.23);
    });
  }

  public playLevelComplete(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.14 * this.sfxVolume, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.47);
    });
  }

  public playWarning(): void {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.18);
    gain.gain.setValueAtTime(0.09 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}

export const soundFX = new SoundFX();
