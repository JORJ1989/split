// Per-layer vertex buffers. Input is map space (x east, y north, h up); output is
// glTF / three.js space: X east, Y up, Z south.

const toLinear = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const colourCache = new Map();
export function colour(hex) {
  let c = colourCache.get(hex);
  if (!c) {
    const n = Number.parseInt(hex.slice(1), 16);
    c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(toLinear(v) * 65535)).concat(65535);
    colourCache.set(hex, c);
  }
  return c;
}

export class Mesh {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.colours = [];
    this.indices = [];
  }

  /** Convex polygon of map-space [x, y, h] points, counter-clockwise seen from the front. */
  face(points, hex) {
    const v = points.map(([x, y, h]) => [x, h, -y]);
    // Newell normal: stable even when the first three points are collinear.
    let nx = 0; let ny = 0; let nz = 0;
    for (let i = 0; i < v.length; i++) {
      const a = v[i];
      const b = v[(i + 1) % v.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const len = Math.hypot(nx, ny, nz);
    if (!(len > 1e-8)) return;
    const base = this.positions.length / 3;
    const c = colour(hex);
    for (const p of v) {
      this.positions.push(p[0], p[1], p[2]);
      this.normals.push(nx / len, ny / len, nz / len);
      this.colours.push(c[0], c[1], c[2], c[3]);
    }
    for (let i = 1; i + 1 < v.length; i++) this.indices.push(base, base + i, base + i + 1);
  }

  get triangles() { return this.indices.length / 3; }
}
