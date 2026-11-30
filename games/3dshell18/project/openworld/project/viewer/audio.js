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

// ---- Car radio: music generated on the fly, so there are no audio files or licences ----

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
export const STATIONS = [
  { name: '88.1 Elk River Country', bpm: 104, root: 55, scale: MAJOR, prog: [0, 3, 4, 0, 5, 3, 4, 4], style: 'country' },
  { name: '94.5 Mountain Lo-Fi', bpm: 78, root: 50, scale: MINOR, prog: [0, 5, 3, 6, 0, 5, 3, 4], style: 'lofi' },
  { name: '101.9 Turnpike Rock', bpm: 136, root: 52, scale: MINOR, prog: [0, 0, 5, 6, 0, 0, 3, 4], style: 'rock' },
];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export class Radio {
  constructor(sound) {
    this.sound = sound;
    this.station = -1; // off
    this.step = 0;
    this.next = 0;
    this.seed = 7;
    this.motif = [];
    this.wanted = false;
  }

  get name() { return this.station < 0 ? 'Radio off' : STATIONS[this.station].name; }

  /** Cycle stations, then off. */
  cycle() {
    this.station = this.station + 1 >= STATIONS.length ? -1 : this.station + 1;
    this.step = 0;
    this.motif = [];
    return this.name;
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  ensure() {
    const a = this.sound.context;
    if (!a || this.out) return !!a;
    this.out = a.createGain();
    this.out.gain.value = 0;
    this.out.connect(this.sound.master);
    this.white = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
    const d = this.white.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.timer = setInterval(() => this.schedule(), 50);
    return true;
  }

  /** Call every frame: on is true while the player is driving. */
  update(on) {
    if (!this.ensure()) return;
    const a = this.sound.context;
    const playingNow = on && this.station >= 0;
    this.out.gain.setTargetAtTime(playingNow ? 0.9 : 0, a.currentTime, 0.25);
    this.wanted = playingNow;
  }

  note(type, freq, t, length, volume, cutoff = 3000) {
    const a = this.sound.context;
    const osc = a.createOscillator();
    const gain = a.createGain();
    const filter = a.createBiquadFilter();
    osc.type = type;
    osc.frequency.value = freq;
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(filter).connect(gain).connect(this.out);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  drum(kind, t) {
    const a = this.sound.context;
    if (kind === 'kick') {
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(this.out);
      osc.start(t);
      osc.stop(t + 0.3);
      return;
    }
    const src = a.createBufferSource();
    const filter = a.createBiquadFilter();
    const gain = a.createGain();
    src.buffer = this.white;
    filter.type = kind === 'hat' ? 'highpass' : 'bandpass';
    filter.frequency.value = kind === 'hat' ? 7000 : 1800;
    const length = kind === 'hat' ? 0.04 : 0.16;
    gain.gain.setValueAtTime(kind === 'hat' ? 0.08 : 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter).connect(gain).connect(this.out);
    src.start(t);
    src.stop(t + length + 0.02);
  }

  schedule() {
    const a = this.sound.context;
    if (!a || !this.wanted || this.station < 0) { this.next = 0; return; }
    const st = STATIONS[this.station];
    const sixteenth = 60 / st.bpm / 4;
    if (this.next < a.currentTime) this.next = a.currentTime + 0.05;
    while (this.next < a.currentTime + 0.3) {
      const t = this.next;
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16);
      const degree = st.prog[bar % st.prog.length];
      const tone = (deg, octave = 0) => st.root + st.scale[((deg % 7) + 7) % 7] + 12 * (octave + Math.floor(deg / 7));
      if (bar % 4 === 0 && s === 0) { // a new four-bar phrase gets a fresh melody
        this.motif = Array.from({ length: 16 }, () => (this.random() < (st.style === 'lofi' ? 0.3 : 0.4) ? Math.floor(this.random() * 8) : null));
      }
      // drums
      const kickAt = st.style === 'lofi' ? [0, 10] : st.style === 'rock' ? [0, 6, 8] : [0, 8];
      if (kickAt.includes(s)) this.drum('kick', t);
      if (s === 4 || s === 12) this.drum('snare', t);
      if (s % 2 === 0 || st.style === 'rock') this.drum('hat', t + (st.style === 'lofi' && s % 4 === 2 ? sixteenth * 0.3 : 0));
      // bass
      if (s % 4 === 0 || (st.style === 'rock' && s % 2 === 0)) this.note(st.style === 'rock' ? 'sawtooth' : 'triangle', hz(tone(degree, -2)), t, sixteenth * 3, 0.22, 600);
      // chords
      const triad = [tone(degree), tone(degree + 2), tone(degree + 4)];
      if (st.style === 'lofi' && s === 0) for (const m of triad) this.note('triangle', hz(m), t, sixteenth * 15, 0.06, 1200);
      if (st.style === 'country' && (s === 0 || s === 8 || s === 10)) triad.forEach((m, i) => this.note('square', hz(m), t + i * 0.018, sixteenth * 3, 0.035, 2200));
      if (st.style === 'rock' && s % 2 === 0) for (const m of [tone(degree), tone(degree) + 7]) this.note('sawtooth', hz(m), t, sixteenth * 1.6, 0.04, 1600);
      // melody
      const m = this.motif[s];
      if (m !== null && m !== undefined) this.note(st.style === 'lofi' ? 'sine' : 'square', hz(tone(m, 1)), t, sixteenth * (st.style === 'lofi' ? 3 : 1.8), st.style === 'lofi' ? 0.07 : 0.045, 2600);
      this.step++;
      this.next += sixteenth;
    }
  }
}
