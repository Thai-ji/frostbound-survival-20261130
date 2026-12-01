// All sound is synthesised at runtime with WebAudio — no audio files ship with
// the game. If the context cannot start (headless capture), every call no-ops.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ready = false;
    this.noiseBuf = null;
    this.windGain = null;
    this.muted = false;
  }

  init() {
    if (this.ready) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      this.ready = true;
      this.buildNoise();
      this.startWind();
    } catch (e) {
      this.ready = false;
    }
  }

  resume() {
    if (!this.ready) this.init();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  buildNoise() {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    this.noiseBuf = buf;
  }

  startWind() {
    if (!this.ready || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 60;
    const g = ctx.createGain();
    g.gain.value = 0.16;
    this.windGain = g;
    src.connect(lp).connect(hp).connect(g).connect(this.master);
    src.start();

    // slow gust LFO
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lg = ctx.createGain();
    lg.gain.value = 0.09;
    lfo.connect(lg).connect(g.gain);
    lfo.start();
  }

  env(node, a, d, peak = 1) {
    const t = this.ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  tone(freq, dur, type = "sine", gain = 0.2, slideTo = null) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    this.env(g, 0.008, dur, gain);
    o.connect(g).connect(this.master);
    o.start();
    o.stop(ctx.currentTime + dur + 0.05);
  }

  noise(dur, freq = 1200, gain = 0.2, type = "bandpass") {
    if (!this.ready || !this.noiseBuf) return;
    const ctx = this.ctx;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 1;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = 1.1;
    const g = ctx.createGain();
    this.env(g, 0.006, dur, gain);
    s.connect(f).connect(g).connect(this.master);
    s.start();
    s.stop(ctx.currentTime + dur + 0.05);
  }

  ui() { this.tone(680, 0.06, "sine", 0.08); }
  swing() { this.noise(0.12, 900, 0.1); }
  chop() {
    this.tone(150, 0.1, "triangle", 0.18, 90);
    this.noise(0.1, 1800, 0.16);
  }
  mine() {
    this.tone(110, 0.12, "square", 0.1, 60);
    this.noise(0.09, 3000, 0.14, "highpass");
  }
  pickup() {
    this.tone(880, 0.07, "sine", 0.1);
    setTimeout(() => this.tone(1320, 0.09, "sine", 0.08), 55);
  }
  hit() {
    this.tone(220, 0.1, "square", 0.14, 110);
    this.noise(0.08, 700, 0.14);
  }
  bite() {
    this.tone(120, 0.16, "sawtooth", 0.16, 60);
    this.noise(0.12, 400, 0.16);
  }
  eat() {
    this.noise(0.09, 2400, 0.12, "highpass");
    setTimeout(() => this.noise(0.09, 1800, 0.1, "highpass"), 80);
  }
  build() {
    this.tone(90, 0.18, "triangle", 0.2, 60);
    this.noise(0.16, 900, 0.16);
    setTimeout(() => this.tone(520, 0.08, "sine", 0.08), 90);
  }
  deny() { this.tone(180, 0.16, "square", 0.12, 120); }
  crumble() {
    this.noise(0.4, 500, 0.24, "lowpass");
    this.tone(70, 0.3, "sawtooth", 0.14, 40);
  }
  howl(elite = false) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    const base = elite ? 180 : 320;
    const t = ctx.currentTime;
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 2.1, t + 0.35);
    o.frequency.linearRampToValueAtTime(base * 1.7, t + 0.9);
    o.frequency.linearRampToValueAtTime(base * 0.8, t + 1.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    o.connect(g).connect(this.master);
    o.start();
    o.stop(t + 1.8);
  }
  wolfDie(elite = false) {
    this.tone(elite ? 220 : 420, 0.5, "sine", 0.14, 60);
    this.noise(0.3, 600, 0.14);
  }
  phase() {
    this.tone(330, 0.5, "sine", 0.1, 220);
    setTimeout(() => this.tone(220, 0.7, "sine", 0.09, 165), 260);
  }
  victory() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, "sine", 0.12), i * 150));
  }
  death() {
    [330, 262, 196, 147].forEach((f, i) => setTimeout(() => this.tone(f, 0.6, "triangle", 0.13), i * 190));
  }
}