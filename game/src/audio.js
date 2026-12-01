// Tiny synthesized sound effects via WebAudio — no audio files, no network.
// Everything is created lazily on the first user gesture so browsers allow it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null; // stored so M actually silences the sea wash
    this.ambientLfoGain = null;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientGain) {
      this.ambientGain.gain.value = this.muted ? 0 : 0.05;
      this.ambientLfoGain.gain.value = this.muted ? 0 : 0.02;
    }
    return this.muted;
  }

  blip(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, gain = 0.2, lowpass = 800) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
  }

  cannon() {
    // A layered boom: low thump + noise crack, so it reads as a cannon, not a beep.
    this.noise(0.35, 0.30, 500);
    this.blip(90, 0.25, 'triangle', 0.18, 40);
    this.blip(55, 0.4, 'sine', 0.22, 28);
  }
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 'triangle', 0.12), i * 160)); }

  // Ambient sea: a looped, low-passed noise wash, started once on the first
  // gesture (browsers need one) and kept very quiet under the effects.
  startAmbient() {
    if (this.muted || this.ambientStarted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.ambientStarted = true;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish, soft
      data[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    // A slow swell: the gain breathes in and out like waves.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(g.gain);
    lfo.start();
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
    this.ambientGain = g;
    this.ambientLfoGain = lfoGain;
  }
  hit() {
    this.noise(0.15, 0.16, 1200);
    this.blip(160, 0.08, 'square', 0.06, 90); // wooden crunch under the crack
  }
  coin() {
    // A three-note arpeggio instead of a single ping.
    [880, 1174, 1568].forEach((f, i) => setTimeout(() => this.blip(f, 0.12, 'sine', 0.09), i * 70));
  }
  splash() { this.noise(0.25, 0.10, 900); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.22, 'triangle', 0.12), i * 110)); }
}
