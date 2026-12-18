export class SoundEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  enabled = true;
  noise: AudioBuffer | null = null;
  private engineNodes: {
    o: OscillatorNode;
    o2: OscillatorNode;
    g: GainNode;
    fl: BiquadFilterNode;
  } | null = null;

  ensure(): boolean {
    if (this.ctx) return true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.52 : 0;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      return true;
    } catch {
      return false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.28,
    when = 0
  ) {
    if (!this.enabled || !this.ensure() || !this.ctx || !this.master) return;
    this.resume();
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  burst(dur = 0.08, vol = 0.2, f = 1200, when = 0) {
    if (!this.enabled || !this.ensure() || !this.ctx || !this.master || !this.noise) return;
    this.resume();
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const fl = this.ctx.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = f;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.03);
  }

  pop() {
    this.tone(520, 180, 0.12, 'triangle', 0.28);
    this.burst(0.05, 0.12, 2200);
  }

  thud() {
    this.tone(180, 58, 0.17, 'sine', 0.36);
    this.burst(0.09, 0.2, 300);
  }

  whoosh() {
    this.burst(0.28, 0.14, 920);
  }

  click() {
    this.tone(720, 920, 0.06, 'triangle', 0.1);
  }

  /** Playful double-toot car horn ("BI-BII!") + bright sparkle chime for lights reveal */
  horn() {
    if (!this.enabled || !this.ensure() || !this.ctx || !this.master) return;
    this.resume();
    const toot = (when: number, dur: number) => {
      if (!this.ctx || !this.master) return;
      const t = this.ctx.currentTime + when;
      const g = this.ctx.createGain();
      const fl = this.ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = 1850;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.018);
      g.gain.setValueAtTime(0.21, t + dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      [415, 523].forEach((freq) => {
        const o = this.ctx!.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, t);
        o.connect(fl);
        o.start(t);
        o.stop(t + dur + 0.03);
      });
      fl.connect(g);
      g.connect(this.master);
    };
    toot(0, 0.16);
    toot(0.22, 0.27);
  }

  lightsChime() {
    this.tone(988, 1319, 0.18, 'sine', 0.18, 0);
    this.tone(1568, 1568, 0.28, 'sine', 0.14, 0.09);
  }

  countdownBeep(go = false) {
    if (go) {
      this.tone(880, 1174, 0.35, 'triangle', 0.28, 0);
      this.horn();
    } else {
      this.tone(440, 440, 0.16, 'triangle', 0.24, 0);
    }
  }

  turboBoost() {
    this.burst(0.45, 0.24, 1500, 0);
    this.tone(240, 880, 0.42, 'sawtooth', 0.16, 0);
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.26, 'triangle', 0.22, i * 0.12));
    this.tone(1319, 1319, 0.45, 'sine', 0.16, 0.5);
  }

  engineStart() {
    if (!this.enabled || !this.ensure() || !this.ctx || !this.master) return;
    this.resume();
    if (this.engineNodes) return;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const fl = this.ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = 68;
    o2.type = 'square';
    o2.frequency.value = 34;
    fl.type = 'lowpass';
    fl.frequency.value = 440;
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.11, this.ctx.currentTime + 0.35);
    o.connect(fl);
    o2.connect(fl);
    fl.connect(g);
    g.connect(this.master);
    o.start();
    o2.start();
    this.engineNodes = { o, o2, g, fl };
  }

  engineSet(s: number) {
    if (!this.engineNodes || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineNodes.o.frequency.setTargetAtTime(60 + s * 98, t, 0.1);
    this.engineNodes.o2.frequency.setTargetAtTime(30 + s * 49, t, 0.1);
    this.engineNodes.fl.frequency.setTargetAtTime(320 + s * 560, t, 0.1);
  }

  engineStop() {
    if (!this.engineNodes || !this.ctx) return;
    const e = this.engineNodes;
    this.engineNodes = null;
    e.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    setTimeout(() => {
      try {
        e.o.stop();
        e.o2.stop();
      } catch {
        // already stopped
      }
    }, 500);
  }

  setMuted(m: boolean) {
    this.enabled = !m;
    if (m) this.engineStop();
    if (this.master) this.master.gain.value = m ? 0 : 0.52;
  }
}

export const SoundKit = new SoundEngine();
