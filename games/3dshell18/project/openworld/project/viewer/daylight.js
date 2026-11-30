// Sun, sky and night for a time of day, and a game clock (one game hour per real minute).
// (Keep imports out of this file: the single-file exporter inlines it. Names are prefixed.)

const dlMix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const dlStep = (lo, hi, x) => { const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

/** hours 0..24 → lighting. Directions are in world axes (+X east, +Y up, +Z south). */
export function daylight(hours) {
  const a = ((hours - 6) / 24) * Math.PI * 2; // sunrise in the east at 06:00, highest at noon
  const raw = [Math.cos(a), Math.sin(a) * 0.92, 0.38];
  const len = Math.hypot(...raw);
  const sunDir = raw.map((v) => v / len);
  const elevation = sunDir[1];
  const day = dlStep(-0.12, 0.3, elevation);
  const night = 1 - dlStep(-0.14, 0.06, elevation);
  const dusk = Math.max(0, 1 - Math.abs(elevation - 0.03) / 0.22) * (1 - night * 0.6);
  const above = elevation > -0.04;
  const lightDir = above ? sunDir : sunDir.map((v) => -v); // the moon opposite the sun
  const sunLight = above
    ? dlMix([1.0, 0.5, 0.25], [0.66, 0.62, 0.55], dlStep(0.02, 0.4, elevation)).map((v) => v * dlStep(-0.04, 0.12, elevation))
    : [0.07, 0.09, 0.15];
  return {
    hours, sunDir, lightDir, elevation, day, night, dusk,
    sunLight,
    ambient: dlMix([0.05, 0.06, 0.1], [0.36, 0.39, 0.45], day),
    skyTop: dlMix([0.01, 0.015, 0.05], [0.33, 0.53, 0.82], day),
    horizon: dlMix([0.03, 0.045, 0.1], [0.73, 0.82, 0.91], day).map((v, i) => v + dusk * [0.45, 0.2, 0.02][i]),
  };
}

export class GameClock {
  constructor({ key = 'osm-city-clock', now = () => Date.now(), start = null } = {}) {
    this.key = key;
    this.now = now;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* storage unavailable */ }
    if (start !== null) this.set(start);
    else if (saved && Number.isFinite(saved.hours) && Number.isFinite(saved.at)) Object.assign(this, saved);
    else { const d = new Date(now()); this.set(d.getHours() + d.getMinutes() / 60); } // real local time
  }

  set(hours) {
    this.hours = ((hours % 24) + 24) % 24;
    this.at = this.now();
    try { localStorage.setItem(this.key, JSON.stringify({ hours: this.hours, at: this.at })); } catch { /* storage unavailable */ }
  }

  /** Game time in hours, 0..24. */
  get time() { return (this.hours + (this.now() - this.at) / 60000) % 24; }

  advance(h) { this.set(this.time + h); }

  label() {
    const t = this.time;
    const h = Math.floor(t);
    const m = Math.floor((t - h) * 60);
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  }
}
