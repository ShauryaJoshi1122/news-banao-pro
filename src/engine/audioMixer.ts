import { BgmType } from '../types';

export class BroadcastAudioMixer {
  private ctx: AudioContext | null = null;
  private dest: MediaStreamAudioDestinationNode | null = null;
  private mainGain: GainNode | null = null;
  private pipGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private voGain: GainNode | null = null;

  private connectedElements = new WeakSet<HTMLMediaElement>();
  private synthTimer: number | null = null;
  private synthStep = 0;

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.dest = this.ctx.createMediaStreamDestination();

      this.mainGain = this.ctx.createGain();
      this.pipGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.voGain = this.ctx.createGain();

      for (const g of [this.mainGain, this.pipGain, this.bgmGain, this.voGain]) {
        g.connect(this.ctx.destination);
        g.connect(this.dest);
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  getMixedStream(): MediaStream | null {
    this.ensureContext();
    return this.dest ? this.dest.stream : null;
  }

  attachMediaElement(el: HTMLMediaElement, channel: 'main' | 'pip' | 'bgm' | 'vo'): void {
    const ctx = this.ensureContext();
    if (this.connectedElements.has(el)) return;
    try {
      const src = ctx.createMediaElementSource(el);
      const target =
        channel === 'main'
          ? this.mainGain!
          : channel === 'pip'
            ? this.pipGain!
            : channel === 'bgm'
              ? this.bgmGain!
              : this.voGain!;
      src.connect(target);
      this.connectedElements.add(el);
    } catch {
      // Element already routed or cross-origin restricted
    }
  }

  setVolumes(opts: { main: number; pip: number; bgm: number; vo: number }): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.mainGain?.gain.setTargetAtTime(opts.main, t, 0.04);
    this.pipGain?.gain.setTargetAtTime(opts.pip, t, 0.04);
    this.bgmGain?.gain.setTargetAtTime(opts.bgm, t, 0.04);
    this.voGain?.gain.setTargetAtTime(opts.vo, t, 0.04);
  }

  startBuiltinBgm(type: BgmType): void {
    this.stopBuiltinBgm();
    if (type !== 'builtin-breaking' && type !== 'builtin-studio') return;

    const ctx = this.ensureContext();
    this.synthStep = 0;
    const bpm = type === 'builtin-breaking' ? 132 : 108;
    const intervalMs = Math.round((60 / bpm / 2) * 1000);

    const tick = () => {
      if (!this.ctx || !this.bgmGain) return;
      const now = this.ctx.currentTime;
      const step = this.synthStep % 8;
      this.synthStep += 1;

      // Low broadcast pulse
      if (step === 0 || step === 3 || step === 6) {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = type === 'builtin-breaking' ? 'sawtooth' : 'triangle';
        const freq = type === 'builtin-breaking' ? (step === 0 ? 110 : 98) : step === 0 ? 82.4 : 92.5;
        osc.frequency.setValueAtTime(freq, now);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(type === 'builtin-breaking' ? 420 : 280, now);

        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.32, now + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Crisp newsroom telemetry tick
      if (step % 2 === 0 || type === 'builtin-breaking') {
        const hi = ctx.createOscillator();
        const env = ctx.createGain();
        hi.type = 'sine';
        hi.frequency.setValueAtTime(step === 0 ? 1320 : 880, now);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(step === 0 ? 0.08 : 0.035, now + 0.005);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        hi.connect(env);
        env.connect(this.bgmGain);
        hi.start(now);
        hi.stop(now + 0.08);
      }
    };

    tick();
    this.synthTimer = window.setInterval(tick, intervalMs);
  }

  stopBuiltinBgm(): void {
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  playSfx(kind: 'breaking' | 'whoosh' | 'alert'): void {
    const ctx = this.ensureContext();
    if (!this.bgmGain) return;
    const now = ctx.currentTime;

    if (kind === 'breaking') {
      // Punchy 3-note newsroom brass/synth hit
      const notes = [220, 277.18, 329.63, 440];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.08;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);

        env.gain.setValueAtTime(0.001, t);
        env.gain.linearRampToValueAtTime(0.28, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.bgmGain!);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    } else if (kind === 'alert') {
      // Dual urgent telemetry beep
      [0, 0.16].forEach((offset) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5, t);
        env.gain.setValueAtTime(0.001, t);
        env.gain.linearRampToValueAtTime(0.25, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(env);
        env.connect(this.bgmGain!);
        osc.start(t);
        osc.stop(t + 0.14);
      });
    } else if (kind === 'whoosh') {
      // Filtered noise sweep
      const bufSize = Math.floor(ctx.sampleRate * 0.35);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.28);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.01, now);
      env.gain.linearRampToValueAtTime(0.32, now + 0.12);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.bgmGain!);
      src.start(now);
    }
  }
}
