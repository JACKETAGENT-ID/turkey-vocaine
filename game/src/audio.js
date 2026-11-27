// Synthesised sound only: every effect is built from WebAudio oscillators
// and filtered noise, so the game ships no audio files at all.
export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this._noiseBuffer = null;
  }

  // Call from a user gesture (key press / click) so the browser allows it.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
      const length = this.context.sampleRate;
      this._noiseBuffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = this._noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, seconds, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  _noise(seconds, volume, filterFreq) {
    if (!this.context || this.muted || !this._noiseBuffer) return;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this._noiseBuffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + seconds + 0.02);
  }

  // The turkey's own voice: three quick descending gobbles.
  gobble() {
    if (!this.context) return;
    [0, 0.11, 0.22].forEach((delay, i) => {
      window.setTimeout(() => this._tone(340 - i * 60, 0.12, 'sawtooth', 0.12, 180 - i * 30), delay * 1000);
    });
  }

  pickup() {
    this._tone(880, 0.09, 'sine', 0.16, 1320);
  }

  dashWhoosh() {
    this._noise(0.22, 0.2, 1400);
  }

  // The farmer has spotted you: a short rising alarm.
  alertSting() {
    this._tone(220, 0.16, 'square', 0.14, 440);
    window.setTimeout(() => this._tone(330, 0.2, 'square', 0.14, 660), 140);
  }

  caughtSting() {
    this._tone(392, 0.22, 'triangle', 0.2, 196);
    window.setTimeout(() => this._tone(262, 0.34, 'triangle', 0.2, 131), 180);
  }

  stageClear() {
    [523, 659, 784].forEach((freq, i) => {
      window.setTimeout(() => this._tone(freq, 0.18, 'sine', 0.16), i * 110);
    });
  }

  escapedFanfare() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      window.setTimeout(() => this._tone(freq, 0.26, 'triangle', 0.18), i * 130);
    });
  }

  click() {
    this._tone(660, 0.05, 'sine', 0.1);
  }
}
