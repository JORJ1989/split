// Loads the custom HTP1 tile packs and answers height / landcover / nearby-feature queries.
// Binary files are '.bin'; hosts that only serve text get base64 copies ('.b64.txt'), chosen by <meta name="trails-data-ext">.
export const DATA_EXT = (document.querySelector('meta[name="trails-data-ext"]') || {}).content || '.bin';
export const dataUrl = (u) => u.replace(/\.bin$/, DATA_EXT);
export async function fetchBytes(url, onProg) {
  url = dataUrl(url);
  if (url.endsWith('.txt')) {
    const txt = await (await fetch(url)).text();
    const bin = atob(txt.trim()), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    if (onProg) onProg(out.length, out.length);
    return out;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader();
  const parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    if (onProg) onProg(got, total);
  }
  const out = new Uint8Array(got); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
export async function gunzip(bytes) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer; // server already decoded it
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return await new Response(stream).arrayBuffer();
}

// --- deterministic value noise (also used for flora placement) ---
export function hash2(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const LC = { OCEAN: 0, WETF: 1, DRYF: 2, SCRUB: 3, GRASS: 4, DRYG: 5, ALPINE: 6, CINDER: 7, LAVA: 8, ROCK: 9, SAND: 10, WETLAND: 11, WATER: 12, FARM: 13, ORCHARD: 14, URBAN: 15, PARK: 16 };
export const LC_NAMES = ['Ocean', 'Rainforest', 'Dry forest', 'Shrubland', 'Grassland', 'Dry grassland', 'Alpine shrubland', 'Cinder desert', 'Lava field', 'Bare rock', 'Sand', 'Wetland', 'Fresh water', 'Farmland', 'Orchard', 'Town', 'Park'];

const FINE = 129; // fine lattice samples per tile side (31.25 m)

export class World {
  constructor(base, index, overview) {
    this.base = base; this.ix = index;
    this.X0 = index.x0; this.Y0 = index.y0; this.T = index.tile; this.NTX = index.ntx; this.NTY = index.nty;
    this.Q = index.q; this.QOFF = index.qoff;
    this.tiles = new Map(); this.packs = new Map();
    this.packMeta = new Map(index.packs.map(p => [p[0] + ',' + p[1], p]));
    const dv = new DataView(overview);
    this.ovW = dv.getUint16(4, true); this.ovH = dv.getUint16(6, true);
    this.ovLW = dv.getUint16(8, true); this.ovLH = dv.getUint16(10, true);
    this.ovHeights = new Int16Array(overview.slice(12, 12 + this.ovW * this.ovH * 2));
    this.ovLC = new Uint8Array(overview, 12 + this.ovW * this.ovH * 2, this.ovLW * this.ovLH);
    this.listeners = [];
    this.bytesLoaded = 0;
  }
  key(tx, ty) { return tx + ',' + ty; }
  tileOf(x, y) { return [Math.floor((x - this.X0) / this.T), Math.floor((y - this.Y0) / this.T)]; }
  getTile(tx, ty) { return this.tiles.get(tx + ',' + ty); }

  // --- pack loading ---
  packFor(tx, ty) { return [Math.floor(tx / this.ix.pack), Math.floor(ty / this.ix.pack)]; }
  ensureAround(x, y, r, prio = false) {
    const [tx, ty] = this.tileOf(x, y);
    const want = new Set();
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const [px, py] = this.packFor(tx + dx, ty + dy);
      want.add(px + ',' + py);
    }
    const ps = [];
    for (const k of want) if (this.packMeta.has(k) && !this.packs.has(k)) ps.push(this.loadPack(k));
    return Promise.all(ps);
  }
  async loadPack(k) {
    if (this.packs.has(k)) return this.packs.get(k);
    const [px, py] = k.split(',').map(Number);
    const pr = (async () => {
      const raw = await fetchBytes(`${this.base}/packs/p${px}_${py}.bin`);
      this.bytesLoaded += raw.length;
      const buf = await gunzip(raw);
      const dv = new DataView(buf);
      const n = dv.getUint16(4, true);
      for (let i = 0; i < n; i++) {
        const o = 8 + i * 12;
        const tx = dv.getUint16(o, true), ty = dv.getUint16(o + 2, true), off = dv.getUint32(o + 4, true), len = dv.getUint32(o + 8, true);
        const t = this.parseTile(buf, off, len, tx, ty);
        this.tiles.set(tx + ',' + ty, t);
      }
      for (const f of this.listeners) f(k);
      return true;
    })();
    this.packs.set(k, pr);
    pr.catch(e => { console.warn('pack failed', k, e); this.packs.delete(k); });
    return pr;
  }
  parseTile(buf, off, len, tx, ty) {
    const dv = new DataView(buf, off, len); let o = 8;
    const td = new TextDecoder();
    const T = { tx, ty, ox: this.X0 + tx * this.T, oy: this.Y0 + ty * this.T };
    // heights: 67x67 row-delta int16, 0.2 m units
    const h = new Float32Array(67 * 67);
    for (let r = 0; r < 67; r++) {
      let acc = 0;
      for (let c = 0; c < 67; c++) { acc += dv.getInt16(o, true); o += 2; h[r * 67 + c] = acc * 0.2; }
    }
    T.h = h;
    T.lc = new Uint8Array(buf, off + o, 128 * 128); o += 128 * 128;
    const ns = dv.getUint16(o, true); o += 2;
    const strings = [];
    for (let i = 0; i < ns; i++) { const l = dv.getUint16(o, true); o += 2; strings.push(td.decode(new Uint8Array(buf, off + o, l))); o += l; }
    const nl = dv.getUint32(o, true); o += 4;
    const lines = []; const iq = 1 / this.Q;
    let hmaxLand = -1e9;
    for (let i = 0; i < nl; i++) {
      const kind = dv.getUint8(o), cls = dv.getUint8(o + 1), name = dv.getUint16(o + 2, true), sac = dv.getUint8(o + 4), trail = dv.getUint16(o + 5, true), np = dv.getUint16(o + 7, true);
      o += 9;
      const pts = new Float32Array(np * 2);
      for (let j = 0; j < np; j++) { pts[j * 2] = dv.getUint16(o, true) * iq - this.QOFF; pts[j * 2 + 1] = dv.getUint16(o + 2, true) * iq - this.QOFF; o += 4; }
      lines.push({ kind, cls, name: name === 0xffff ? '' : strings[name], sac, trail: trail === 0xffff ? -1 : trail, pts });
    }
    T.lines = lines;
    const nb = dv.getUint32(o, true); o += 4;
    const b = new Float32Array(nb * 6);
    for (let i = 0; i < nb; i++) {
      b[i * 6] = dv.getUint16(o, true) * iq - this.QOFF; b[i * 6 + 1] = dv.getUint16(o + 2, true) * iq - this.QOFF;
      b[i * 6 + 2] = dv.getUint8(o + 4) * 0.5; b[i * 6 + 3] = dv.getUint8(o + 5) * 0.5;
      b[i * 6 + 4] = dv.getUint8(o + 6) / 256 * Math.PI; b[i * 6 + 5] = dv.getUint8(o + 7) * 0.5; o += 8;
    }
    T.blds = b; T.nb = nb;
    this.buildFine(T);
    this.bucket(T);
    return T;
  }
  // bicubic (Catmull-Rom) on the 62.5 m grid + small detail noise -> 31.25 m lattice used by mesh AND physics
  buildFine(T) {
    const h = T.h, f = new Float32Array(FINE * FINE);
    const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    for (let j = 0; j < FINE; j++) {
      const gy = j * 0.5 + 1, y0 = Math.floor(gy), ty = gy - y0;
      for (let i = 0; i < FINE; i++) {
        const gx = i * 0.5 + 1, x0 = Math.floor(gx), tx = gx - x0;
        let v;
        if (tx === 0 && ty === 0) v = h[y0 * 67 + x0];
        else {
          const row = (r) => {
            const rr = Math.min(66, Math.max(0, r)) * 67;
            const a = Math.max(0, x0 - 1), b = x0, c = Math.min(66, x0 + 1), d = Math.min(66, x0 + 2);
            return cr(h[rr + a], h[rr + b], h[rr + c], h[rr + d], tx);
          };
          v = cr(row(y0 - 1), row(y0), row(y0 + 1), row(y0 + 2), ty);
        }
        const wx = T.ox + i * 31.25, wy = T.oy + j * 31.25;
        if (v > 0.3) {
          const amp = 1.2 + Math.min(v, 900) / 900 * 2.6;
          v += (vnoise(wx / 140, wy / 140) - 0.5) * amp + (vnoise(wx / 66 + 50, wy / 66) - 0.5) * amp * 0.5;
          if (v < 0.25) v = 0.25;
        }
        f[j * FINE + i] = v;
      }
    }
    T.fine = f;
  }
  // segments bucketed into 125 m cells for fast nearest-trail and flora clearance queries
  bucket(T) {
    const B = 32, cs = this.T / B, cells = new Array(B * B);
    const push = (c, item) => { (cells[c] || (cells[c] = [])).push(item); };
    T.lines.forEach((ln, li) => {
      const p = ln.pts;
      for (let k = 0; k + 3 < p.length; k += 2) {
        const x0 = Math.min(p[k], p[k + 2]), x1 = Math.max(p[k], p[k + 2]), y0 = Math.min(p[k + 1], p[k + 3]), y1 = Math.max(p[k + 1], p[k + 3]);
        const pad = 12;
        for (let cy = Math.max(0, Math.floor((y0 - pad) / cs)); cy <= Math.min(B - 1, Math.floor((y1 + pad) / cs)); cy++)
          for (let cx = Math.max(0, Math.floor((x0 - pad) / cs)); cx <= Math.min(B - 1, Math.floor((x1 + pad) / cs)); cx++) push(cy * B + cx, [li, k]);
      }
    });
    const bc = new Array(B * B);
    for (let i = 0; i < T.nb; i++) {
      const x = T.blds[i * 6], y = T.blds[i * 6 + 1];
      const cx = Math.floor(x / cs), cy = Math.floor(y / cs);
      if (cx >= 0 && cy >= 0 && cx < B && cy < B) (bc[cy * B + cx] || (bc[cy * B + cx] = [])).push(i);
    }
    T.cells = cells; T.bcells = bc; T.B = B; T.cs = cs;
  }

  // --- queries ---
  ovHeight(x, y) {
    const gx = (x - this.X0) / 250, gy = (y - this.Y0) / 250;
    const x0 = Math.max(0, Math.min(this.ovW - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(this.ovH - 2, Math.floor(gy)));
    const fx = Math.min(1, Math.max(0, gx - x0)), fy = Math.min(1, Math.max(0, gy - y0));
    const H = this.ovHeights, W = this.ovW;
    const a = H[y0 * W + x0], b = H[y0 * W + x0 + 1], c = H[(y0 + 1) * W + x0], d = H[(y0 + 1) * W + x0 + 1];
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }
  heightAt(x, y) {
    const tx = Math.floor((x - this.X0) / this.T), ty = Math.floor((y - this.Y0) / this.T);
    const T = this.tiles.get(tx + ',' + ty);
    if (!T) return this.ovHeight(x, y);
    const gx = (x - T.ox) / 31.25, gy = (y - T.oy) / 31.25;
    const i = Math.min(127, Math.max(0, Math.floor(gx))), j = Math.min(127, Math.max(0, Math.floor(gy)));
    const fx = gx - i, fy = gy - j, f = T.fine;
    const a = f[j * FINE + i], b = f[j * FINE + i + 1], c = f[(j + 1) * FINE + i], d = f[(j + 1) * FINE + i + 1];
    // match the mesh triangulation (diagonal from (i,j) to (i+1,j+1))
    if (fx >= fy) return a + (b - a) * fx + (d - b) * fy;
    return a + (d - c) * fx + (c - a) * fy;
  }
  hasTile(x, y) { const [tx, ty] = this.tileOf(x, y); return this.tiles.has(tx + ',' + ty); }
  lcAt(x, y) {
    const [tx, ty] = this.tileOf(x, y); const T = this.tiles.get(tx + ',' + ty);
    if (!T) {
      const gx = Math.floor((x - this.X0) / 250), gy = Math.floor((y - this.Y0) / 250);
      if (gx < 0 || gy < 0 || gx >= this.ovLW || gy >= this.ovLH) return 0;
      return this.ovLC[gy * this.ovLW + gx];
    }
    const i = Math.min(127, Math.max(0, Math.floor((x - T.ox) / 31.25))), j = Math.min(127, Math.max(0, Math.floor((y - T.oy) / 31.25)));
    return T.lc[j * 128 + i];
  }
  // nearest line of given kinds (bitmask: 1 trail, 2 road, 4 water) within maxd
  nearestLine(x, y, mask, maxd) {
    const [tx, ty] = this.tileOf(x, y); const T = this.tiles.get(tx + ',' + ty);
    if (!T) return null;
    const lx = x - T.ox, ly = y - T.oy;
    const c = Math.floor(ly / T.cs) * T.B + Math.floor(lx / T.cs);
    const segs = T.cells[c]; if (!segs) return null;
    let best = null, bd = maxd * maxd;
    for (const [li, k] of segs) {
      const ln = T.lines[li]; if (!(mask & (1 << ln.kind))) continue;
      const p = ln.pts, ax = p[k], ay = p[k + 1], bx = p[k + 2], by = p[k + 3];
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      let t = L2 > 0 ? ((lx - ax) * dx + (ly - ay) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const ex = ax + dx * t - lx, ey = ay + dy * t - ly, d2 = ex * ex + ey * ey;
      if (d2 < bd) { bd = d2; best = { line: ln, d: Math.sqrt(d2), dir: Math.atan2(dx, dy) }; }
    }
    return best;
  }
  insideBuilding(x, y, T, pad = 1.5) {
    const lx = x - T.ox, ly = y - T.oy;
    const c = Math.floor(ly / T.cs) * T.B + Math.floor(lx / T.cs);
    const ids = T.bcells[c]; if (!ids) return false;
    for (const i of ids) {
      const b = T.blds, dx = lx - b[i * 6], dy = ly - b[i * 6 + 1], a = b[i * 6 + 4];
      const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(u) < b[i * 6 + 2] / 2 + pad && Math.abs(v) < b[i * 6 + 3] / 2 + pad) return true;
    }
    return false;
  }
}
