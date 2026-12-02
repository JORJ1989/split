// Procedural ambience: wind, rain, surf-free forest birds, footsteps. No assets.
export class Sound {
  constructor() { this.on = true; this.ctx = null; this.stepT = 0; this.birdT = 2; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.7 : 0; this.master.connect(c.destination);
    const mk = (type, f, q) => {
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7;
      const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.master); s.start(); return { fl, g };
    };
    this.wind = mk('bandpass', 420, 0.5); this.rain = mk('highpass', 2600, 0.4);
  }
  toggle() { this.on = !this.on; if (this.master) this.master.gain.value = this.on ? 0.7 : 0; return this.on; }
  update(dt, o) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime;
    const w = Math.min(1, o.wind / 40);
    this.wind.g.gain.setTargetAtTime(0.03 + w * 0.22, t, 0.4);
    this.wind.fl.frequency.setTargetAtTime(260 + w * 600 + o.gust * 8, t, 0.4);
    this.rain.g.gain.setTargetAtTime(o.rain * 0.16, t, 0.5);
    this.stepT -= dt;
    if (o.moving && o.ground && this.stepT <= 0) { this.step(o.run, o.wet, o.swim); this.stepT = o.run ? 0.30 : 0.50; }
    this.birdT -= dt;
    if (this.birdT <= 0) { this.birdT = 3 + Math.random() * 7; if (o.night < 0.5 && o.rain < 0.3 && !o.high) this.bird(); else if (o.night > 0.6) this.cricket(); }
  }
  step(run, wet, swim) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = swim ? 900 : wet ? 700 : 520;
    const g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(run ? 0.34 : 0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.2);
  }
  bird() {
    const c = this.ctx, t = c.currentTime, n = 2 + (Math.random() * 4 | 0), base = 1800 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator(), g = c.createGain(), t0 = t + i * 0.13; o.type = 'sine';
      o.frequency.setValueAtTime(base * (1 + Math.random() * 0.3), t0); o.frequency.exponentialRampToValueAtTime(base * (0.8 + Math.random() * 0.6), t0 + 0.1);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.11);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 0.13);
    }
  }
  cricket() {
    const c = this.ctx, t = c.currentTime;
    for (let i = 0; i < 6; i++) {
      const o = c.createOscillator(), g = c.createGain(), t0 = t + i * 0.07; o.type = 'square'; o.frequency.value = 4300;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.012, t0 + 0.01); g.gain.linearRampToValueAtTime(0, t0 + 0.05);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 0.06);
    }
  }
}
