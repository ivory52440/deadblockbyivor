// Retro 8-bit / 16-bit Arcade Sound Effects Synthesizer (Web Audio API)

class RetroSFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ctx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _osc(type, f1, f2, dur, vol, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, freq = 900, q = 1.0, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.4);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    f.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(t);
  }

  shootPistol() {
    this._noise(0.09, 0.24, 2200);
    this._osc('square', 420, 90, 0.07, 0.14);
  }

  shootShotgun() {
    this._noise(0.24, 0.42, 1100);
    this._osc('sawtooth', 170, 38, 0.19, 0.26);
  }

  shootSmg() {
    this._noise(0.055, 0.18, 2800);
    this._osc('square', 520, 140, 0.045, 0.1);
  }

  shootRifle() {
    this._noise(0.14, 0.3, 1800);
    this._osc('sawtooth', 320, 65, 0.11, 0.2);
  }

  meleeSwing() {
    this._noise(0.09, 0.16, 1200);
    this._osc('triangle', 260, 110, 0.08, 0.14);
  }

  emptyClick() {
    this._osc('square', 850, 600, 0.03, 0.08);
  }

  reload() {
    this._osc('square', 320, 480, 0.06, 0.1, 0);
    this._osc('square', 480, 680, 0.07, 0.12, 0.1);
  }

  pickup() {
    this._osc('square', 523, 523, 0.07, 0.11, 0);
    this._osc('square', 659, 659, 0.07, 0.11, 0.06);
    this._osc('square', 880, 880, 0.12, 0.13, 0.12);
  }

  heal() {
    this._osc('triangle', 440, 660, 0.12, 0.16, 0);
    this._osc('triangle', 660, 990, 0.18, 0.16, 0.1);
  }

  door() {
    this._osc('sawtooth', 140, 95, 0.11, 0.11);
  }

  barricade() {
    this._noise(0.07, 0.22, 800, 1, 0);
    this._osc('square', 190, 90, 0.06, 0.14, 0);
    this._noise(0.07, 0.22, 950, 1, 0.11);
    this._osc('square', 230, 110, 0.06, 0.14, 0.11);
  }

  zombieHit() {
    this._noise(0.06, 0.16, 950);
    this._osc('sawtooth', 160, 70, 0.07, 0.1);
  }

  zombieDie() {
    this._osc('sawtooth', 210, 55, 0.2, 0.14);
    this._noise(0.14, 0.15, 700);
  }

  playerHurt() {
    this._osc('sawtooth', 190, 65, 0.18, 0.22);
    this._noise(0.12, 0.22, 600);
  }

  dash() {
    this._noise(0.1, 0.18, 1900);
    this._osc('triangle', 380, 170, 0.09, 0.12);
  }

  explosion() {
    this._noise(0.45, 0.5, 650);
    this._osc('sawtooth', 110, 26, 0.42, 0.34);
  }

  nightSiren() {
    this._osc('sawtooth', 260, 180, 0.55, 0.15, 0);
    this._osc('sawtooth', 180, 240, 0.55, 0.14, 0.55);
  }

  dayChime() {
    this._osc('triangle', 523, 523, 0.14, 0.14, 0);
    this._osc('triangle', 659, 659, 0.14, 0.14, 0.14);
    this._osc('triangle', 784, 784, 0.28, 0.16, 0.28);
  }
}

window.retroSFX = new RetroSFX();
