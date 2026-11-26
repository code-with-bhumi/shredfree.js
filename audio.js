/** Procedural 8-bit sound effects built on the Web Audio API (no audio files). */
class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.lastCarve = 0; }

  /** Create/resume the AudioContext. Must be called from a user gesture. */
  init() {
    if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  /** Play a pitch-sweeping oscillator blip. */
  tone(f0, f1, dur, type = 'square', vol = 0.07, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  }

  /** Play a burst of low-passed white noise. */
  noise(dur, vol = 0.1, cutoff = 1500) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = vol; s.buffer = buf;
    s.connect(f).connect(g).connect(this.ctx.destination); s.start();
  }

  jump()  { this.tone(240, 640, 0.15); }
  bump()  { this.tone(120, 70, 0.1, 'triangle', 0.1); }
  bonus() { this.tone(660, 990, 0.08); this.tone(990, 1480, 0.1, 'square', 0.07, 0.08); }
  crash() { this.noise(0.4, 0.22, 900); this.tone(180, 40, 0.35, 'sawtooth', 0.1); }
  roar()  { this.tone(95, 38, 0.9, 'sawtooth', 0.16); this.tone(140, 60, 0.9, 'square', 0.06); this.noise(0.7, 0.12, 500); }
  chomp() { for (let i = 0; i < 4; i++) this.tone(220, 70, 0.1, 'square', 0.1, i * 0.22); }

  /** Throttled ski-carving hiss; louder and higher with speed. */
  carve(speed) {
    const now = performance.now();
    if (now - this.lastCarve < 110) return;
    this.lastCarve = now;
    this.noise(0.06, Math.min(0.05, speed / 12000), 2500 + speed * 4);
  }
}
