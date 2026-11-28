// audio.js — one job: every sound in the game, synthesized with WebAudio.
// No audio files, no network. Created lazily on the first user gesture so
// browsers' autoplay rules are satisfied. Mute with M.

export class AudioBus {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    else if (this.musicOn) this.startMusic();
    return this.muted;
  }

  // A short oscillator blip.
  blip(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  // Filtered noise burst (whoosh / thud).
  noise(dur, vol = 0.2, freq = 800, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }

  gobble() {
    // classic turkey gobble: a run of fast descending blips
    const base = 520;
    for (let i = 0; i < 5; i++) {
      this.blip(base - i * 60, 0.07, 'square', 0.1, base - i * 60 - 90, i * 0.06);
    }
    this.blip(300, 0.12, 'triangle', 0.12, 180, 0.32);
  }

  squawk() {
    this.blip(900, 0.22, 'sawtooth', 0.16, 240);
    this.noise(0.15, 0.12, 1200);
  }

  bark() {
    this.blip(220, 0.09, 'square', 0.14, 140);
    this.blip(220, 0.09, 'square', 0.12, 140, 0.12);
  }

  dash() {
    this.noise(0.18, 0.14, 2400);
  }

  click() {
    this.blip(660, 0.05, 'triangle', 0.1);
  }

  gateOpen() {
    [523, 659, 784].forEach((f, i) => this.blip(f, 0.14, 'triangle', 0.12, null, i * 0.09));
  }

  stageClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.18, 'triangle', 0.14, null, i * 0.1));
  }

  caught() {
    [392, 330, 262, 196].forEach((f, i) => this.blip(f, 0.25, 'sawtooth', 0.12, null, i * 0.16));
  }

  escaped() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.blip(f, 0.22, 'triangle', 0.14, null, i * 0.11));
  }

  spotted() {
    this.blip(1180, 0.12, 'square', 0.1, 1180);
    this.blip(1180, 0.12, 'square', 0.1, 1180, 0.16);
  }

  // A light plucky loop: bass + melody, 8 steps, ~140 bpm.
  startMusic() {
    this.musicOn = true;
    if (!this.ctx || this.muted || this.musicTimer) return;
    const melody = [660, 0, 784, 0, 880, 784, 660, 0, 587, 0, 660, 0, 784, 880, 784, 0];
    const bass = [131, 0, 175, 0, 196, 0, 175, 0, 165, 0, 196, 0, 220, 196, 175, 0];
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.musicStep % 16;
      if (melody[i]) this.blip(melody[i], 0.16, 'triangle', 0.05);
      if (bass[i]) this.blip(bass[i], 0.2, 'sine', 0.07);
      this.musicStep += 1;
    }, 214);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
