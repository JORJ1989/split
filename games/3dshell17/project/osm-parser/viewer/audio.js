// All sound is synthesised with WebAudio; there are no audio files.
// (Keep imports out of this file: the single-file exporter inlines it.)

export class Sound {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Must be called from a click or key press. */
  start() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    if (this.context) { this.context.resume(); return; }
    const a = (this.context = new Context());
    this.master = a.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(a.destination);

    const voice = (type, frequency, filter) => {
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.value = 0;
      if (filter) {
        const f = a.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = filter;
        osc.connect(f).connect(gain);
      } else osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      return { osc, gain };
    };
    this.engine = voice('sawtooth', 50, 380);
    this.siren = voice('triangle', 700);
    this.horn = voice('square', 370, 1400);
    this.noise = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.context) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** state: {active, driving, speed, throttle, siren: metres or null, horn} */
  update({ active, alive = true, driving, speed = 0, throttle = false, siren = null, horn = false }) {
    if (!this.context) return;
    const t = this.context.currentTime;
    const set = (param, value, lag = 0.08) => param.setTargetAtTime(value, t, lag);
    const v = Math.abs(speed);
    // Rises within each of five "gears".
    set(this.engine.osc.frequency, 42 + v * 1.2 + (v % 9) * 7);
    set(this.engine.gain.gain, active && driving && alive ? 0.12 + (throttle ? 0.08 : 0) : 0);
    set(this.siren.osc.frequency, Math.floor(t * 1.6) % 2 ? 960 : 720, 0.12);
    set(this.siren.gain.gain, active && siren !== null ? 0.14 * Math.max(0, 1 - siren / 200) : 0);
    set(this.horn.gain.gain, active && horn ? 0.16 : 0, 0.01);
  }

  tone(frequency, delay, length = 0.18) {
    const a = this.context;
    const osc = a.createOscillator();
    const gain = a.createGain();
    const t = a.currentTime + delay;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + length);
  }

  play(type) {
    if (!this.context) return;
    if (type === 'crash' || type === 'knock' || type === 'wrecked') {
      const source = this.context.createBufferSource();
      source.buffer = this.noise;
      source.playbackRate.value = type === 'knock' ? 0.5 : type === 'wrecked' ? 0.35 : 1;
      source.connect(this.master);
      source.start();
    } else {
      const notes = { pickup: [660, 880], delivered: [660, 880, 1320], failed: [300, 200], busted: [300, 240, 180], repair: [523, 659, 784, 1047] }[type];
      notes?.forEach((f, i) => this.tone(f, i * 0.13));
    }
  }
}
