// Procedural instanced vegetation, rocks, props (tents, huts, signs, cairns) and building boxes.
import { program, buffer, vao, COMMON, VS_LOGZ, FS_COMMON } from './gl.js';
import { hash2, LC } from './data.js';

const VS = COMMON + VS_LOGZ + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec3 aCol;
layout(location=3) in vec4 aI0;   // x, h, y (relative to flora origin), scale
layout(location=4) in vec4 aI1;   // rotation, tint, sway, sx (building width) / unused
layout(location=5) in vec4 aI2;   // building: length, width, height, kind
uniform vec3 uOff;
uniform float uBld;
out vec3 vRel; out vec3 vN; out vec3 vCol; out float vAO;
void main() {
  vec3 p = aPos; vec3 n = aNrm;
  if (uBld > 0.5) { p *= vec3(aI2.x, aI2.z, aI2.y); }
  else p *= aI0.w;
  float c = cos(aI1.x), s = sin(aI1.x);
  p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
  n = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
  float sway = aI1.z * max(aPos.y, 0.0) * 0.012 * aI0.w;
  float wg = uWindV.z, flutter = 0.65 + 0.35 * sin(uTime * (1.6 + wg * 0.12) + aI0.x * 0.21 + aI0.z * 0.17);
  sway *= 0.55 + 0.11 * wg;
  p.x += sin(uTime * 1.7 + aI0.x * 0.3) * sway * 0.6 + uWindV.x * sway * wg * 0.22 * flutter;
  p.z += cos(uTime * 1.3 + aI0.z * 0.3) * sway * 0.4 + uWindV.y * sway * wg * 0.22 * flutter;
  vec3 rel = p + vec3(aI0.x, aI0.y, -aI0.z) + uOff;
  vRel = rel; vN = n;
  vCol = aCol * (0.85 + aI1.y * 0.3);
  if (uBld > 0.5) {
    float k = aI2.w;
    vec3 wall = mix(vec3(0.78, 0.74, 0.66), vec3(0.62, 0.66, 0.68), fract(k * 7.13));
    vec3 roof = mix(vec3(0.35, 0.18, 0.14), vec3(0.28, 0.32, 0.34), step(0.5, fract(k * 3.7)));
    vCol = (aNrm.y > 0.5 ? roof : wall) * (0.9 + aI1.y * 0.2);
  }
  vAO = clamp(0.45 + aPos.y * 0.25, 0.45, 1.0);
  if (uBld > 0.5) vAO = clamp(0.6 + aPos.y * 0.4, 0.6, 1.0);
  gl_Position = project(rel);
}`;
const FS = COMMON + FS_COMMON + `
in vec3 vRel; in vec3 vN; in vec3 vCol; in float vAO;
out vec4 frag;
void main() {
  writeDepth();
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float wrap = max(dot(n, uSunDir) * 0.7 + 0.3, 0.0);
  vec3 amb = mix(uGndAmb, uSkyAmb, n.y * 0.5 + 0.5) * vAO * 0.8;
  vec3 col = vCol * (uSunCol * wrap * (0.5 + 0.5 * vAO) + amb + lampLight(vRel, n));
  col *= 1.0 - uWet * 0.15;
  col = applyFog(col, vRel);
  frag = vec4(tonemap(col), 1.0);
}`;

// ---------- geometry builders ----------
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, col) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const L = Math.hypot(...n) || 1; n = n.map(x => x / L);
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(...n); this.c.push(...col); }
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  // tapered prism (trunk)
  cyl(x, z, y0, y1, r0, r1, sides, col, bend = [0, 0]) {
    for (let i = 0; i < sides; i++) {
      const a0 = i / sides * Math.PI * 2, a1 = (i + 1) / sides * Math.PI * 2;
      const P = (a, y, r, t) => [x + Math.cos(a) * r + bend[0] * t * t, y, z + Math.sin(a) * r + bend[1] * t * t];
      this.quad(P(a0, y0, r0, 0), P(a0, y1, r1, 1), P(a1, y1, r1, 1), P(a1, y0, r0, 0), col);
    }
  }
  // low poly blob (icosphere-ish) with jitter + per-face colour variation
  blob(cx, cy, cz, rx, ry, rz, col, seed, jit = 0.18, cols = null) {
    const t = (1 + Math.sqrt(5)) / 2;
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const vs = V.map((v, i) => {
      const L = Math.hypot(...v), j = 1 + (hash2(seed * 31 + i, seed) - 0.5) * 2 * jit;
      return [cx + v[0] / L * rx * j, cy + v[1] / L * ry * j, cz + v[2] / L * rz * j];
    });
    F.forEach((f, i) => {
      let c = col;
      if (cols && hash2(seed + i * 7, 99) < 0.07) c = cols;
      const k = 0.85 + hash2(seed + i, 5) * 0.3;
      this.tri(vs[f[0]], vs[f[2]], vs[f[1]], c.map(x => x * k));
    });
  }
  // drooping frond made of segments
  frond(x0, y0, z0, ang, len, droop, width, col, segs = 4) {
    const dx = Math.cos(ang), dz = Math.sin(ang), sx = -dz, sz = dx;
    let prev = null;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, r = len * t;
      const y = y0 + Math.sin(t * Math.PI * 0.55) * len * 0.35 - droop * t * t * len;
      const wdt = width * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08));
      const c = [x0 + dx * r, y, z0 + dz * r];
      const l = [c[0] + sx * wdt, c[1] - wdt * 0.25, c[2] + sz * wdt], rr = [c[0] - sx * wdt, c[1] - wdt * 0.25, c[2] - sz * wdt];
      if (prev) { this.quad(prev[0], l, c, prev[1], col); this.quad(prev[1], c, rr, prev[2], col.map(x => x * 0.85)); }
      prev = [l, c, rr];
    }
  }
}
const BARK = [0.22, 0.16, 0.11], BARK2 = [0.32, 0.27, 0.22];
function makeSpecies() {
  const S = [];
  // 0 ʻōhiʻa lehua: gnarly trunk, clumpy canopy with red blossoms
  let g = new Geo(); g.cyl(0, 0, -0.5, 5.5, 0.32, 0.18, 6, BARK, [0.6, 0.2]);
  g.blob(0.6, 6.5, 0.2, 2.6, 1.9, 2.6, [0.12, 0.24, 0.08], 1, 0.25);
  g.blob(-1.2, 5.6, 0.9, 1.8, 1.4, 1.8, [0.13, 0.26, 0.09], 2, 0.25);
  // lehua blossoms: a few small red puffs on the canopy surface
  [[1.9, 7.4, 1.2], [-0.6, 7.9, -1.4], [0.9, 8.2, 0.4], [-2.4, 6.2, 1.3], [2.3, 6.1, -1.5], [-0.2, 7.0, 2.1]].forEach(([x, y, z], i) => g.blob(x, y, z, 0.32, 0.26, 0.32, [0.55, 0.06, 0.05], 70 + i, 0.2));
  g.blob(1.6, 5.3, -1.0, 1.7, 1.3, 1.7, [0.11, 0.22, 0.08], 3, 0.25);
  S.push(g);
  // 1 hāpuʻu tree fern
  g = new Geo(); g.cyl(0, 0, -0.3, 2.6, 0.28, 0.24, 5, [0.2, 0.13, 0.08]);
  for (let i = 0; i < 9; i++) g.frond(0, 2.6, 0, i / 9 * Math.PI * 2 + 0.3, 2.6 + hash2(i, 4), 0.5, 0.45, [0.22 + hash2(i, 1) * 0.08, 0.42, 0.10]);
  S.push(g);
  // 2 koa: tall, broad flat canopy
  g = new Geo(); g.cyl(0, 0, -0.5, 9, 0.5, 0.3, 7, BARK2, [0.4, -0.3]);
  g.blob(0.4, 10.8, -0.3, 4.2, 2.7, 4.0, [0.15, 0.25, 0.10], 11, 0.22);
  g.blob(-2.4, 9.6, 1.4, 2.8, 1.5, 2.6, [0.16, 0.25, 0.11], 12, 0.22);
  g.blob(2.6, 9.4, 1.8, 2.6, 1.4, 2.4, [0.18, 0.28, 0.12], 13, 0.22);
  S.push(g);
  // 3 coconut palm: curved trunk + fronds
  g = new Geo(); g.cyl(0, 0, -0.5, 9.5, 0.3, 0.2, 6, [0.42, 0.36, 0.28], [1.6, 0]);
  for (let i = 0; i < 11; i++) g.frond(1.6, 9.5, 0, i / 11 * Math.PI * 2, 3.8 + hash2(i, 2) * 0.8, 0.9, 0.55, [0.20, 0.38, 0.10]);
  g.blob(1.6, 9.2, 0, 0.45, 0.4, 0.45, [0.3, 0.25, 0.1], 21, 0.1);
  S.push(g);
  // 4 shrub
  g = new Geo(); g.blob(0, 0.6, 0, 1.2, 0.9, 1.2, [0.14, 0.22, 0.08], 31, 0.3); g.blob(0.7, 0.4, 0.4, 0.8, 0.6, 0.8, [0.16, 0.24, 0.09], 32, 0.3);
  S.push(g);
  // 5 kiawe / dry umbrella tree
  g = new Geo(); g.cyl(0, 0, -0.4, 2.8, 0.25, 0.14, 5, [0.25, 0.22, 0.18], [0.8, 0.5]);
  g.blob(0.8, 3.6, 0.5, 3.2, 1.45, 3.0, [0.23, 0.28, 0.14], 41, 0.3); g.blob(-0.6, 3.2, -0.8, 2.0, 1.1, 2.0, [0.21, 0.27, 0.13], 42, 0.3);
  S.push(g);
  // 6 boulder
  g = new Geo(); g.blob(0, 0.2, 0, 1.0, 0.7, 0.9, [0.3, 0.29, 0.28], 51, 0.35);
  S.push(g);
  // 7 grass tuft
  g = new Geo();
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + hash2(i, 9), r = 0.15;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.35 + hash2(i, 3) * 0.3;
    g.tri([x - 0.06, 0, z], [x + 0.06, 0, z], [x * 3.5, h, z * 3.5], [0.22, 0.34, 0.09]);
  }
  S.push(g);
  // 8 tent
  g = new Geo(); const tc = [0.85, 0.42, 0.12];
  g.tri([-1.2, 0, -1.1], [0, 1.3, -1.1], [1.2, 0, -1.1], tc); g.tri([-1.2, 0, 1.1], [1.2, 0, 1.1], [0, 1.3, 1.1], tc);
  g.quad([-1.2, 0, -1.1], [-1.2, 0, 1.1], [0, 1.3, 1.1], [0, 1.3, -1.1], tc); g.quad([1.2, 0, -1.1], [0, 1.3, -1.1], [0, 1.3, 1.1], [1.2, 0, 1.1], tc.map(x => x * 0.8));
  g.cyl(3, 1.5, -0.2, 0.25, 0.6, 0.5, 6, [0.3, 0.3, 0.3]); // fire ring
  S.push(g);
  // 9 shelter hut
  g = new Geo(); const wc = [0.45, 0.32, 0.2], rc = [0.25, 0.27, 0.25];
  g.quad([-2, 0, -1.5], [2, 0, -1.5], [2, 2.2, -1.5], [-2, 2.2, -1.5], wc); g.quad([-2, 0, 1.5], [-2, 2.2, 1.5], [2, 2.2, 1.5], [2, 0, 1.5], wc);
  g.quad([2, 0, -1.5], [2, 0, 1.5], [2, 2.2, 1.5], [2, 2.2, -1.5], wc);
  g.quad([-2.3, 2.1, -1.8], [-2.3, 3.1, 0], [2.3, 3.1, 0], [2.3, 2.1, -1.8], rc); g.quad([-2.3, 2.1, 1.8], [2.3, 2.1, 1.8], [2.3, 3.1, 0], [-2.3, 3.1, 0], rc);
  S.push(g);
  // 10 trail sign
  g = new Geo(); g.cyl(0, 0, -0.3, 1.9, 0.07, 0.07, 4, [0.35, 0.25, 0.15]);
  g.quad([-0.1, 1.4, -0.06], [0.9, 1.4, -0.06], [0.9, 1.8, -0.06], [-0.1, 1.8, -0.06], [0.48, 0.34, 0.18]);
  g.quad([-0.1, 1.4, 0.06], [-0.1, 1.8, 0.06], [0.9, 1.8, 0.06], [0.9, 1.4, 0.06], [0.48, 0.34, 0.18]);
  S.push(g);
  // 11 summit cairn (ahu)
  g = new Geo(); g.blob(0, 0.3, 0, 0.9, 0.5, 0.9, [0.3, 0.29, 0.27], 61); g.blob(0, 0.9, 0, 0.6, 0.35, 0.6, [0.33, 0.31, 0.29], 62); g.blob(0, 1.35, 0, 0.35, 0.25, 0.35, [0.3, 0.29, 0.27], 63);
  S.push(g);
  // 12 water marker (blue post + basin)
  g = new Geo(); g.cyl(0, 0, -0.2, 1.1, 0.12, 0.1, 6, [0.15, 0.35, 0.65]); g.cyl(0, 0, 0.0, 0.12, 0.9, 0.9, 10, [0.1, 0.4, 0.55]);
  S.push(g);
  // 13 building box (unit, centred, roof slightly peaked)
  g = new Geo();
  const B = (x, y, z) => [x - 0.5, y, z - 0.5];
  g.quad(B(0, 0, 0), B(1, 0, 0), B(1, 1, 0), B(0, 1, 0), [1, 1, 1]); g.quad(B(1, 0, 1), B(0, 0, 1), B(0, 1, 1), B(1, 1, 1), [1, 1, 1]);
  g.quad(B(0, 0, 1), B(0, 0, 0), B(0, 1, 0), B(0, 1, 1), [1, 1, 1]); g.quad(B(1, 0, 0), B(1, 0, 1), B(1, 1, 1), B(1, 1, 0), [1, 1, 1]);
  g.quad(B(0, 1, 0), B(1, 1, 0), B(1, 1, 1), B(0, 1, 1), [1, 1, 1]);
  g.p = g.p.map((v, i) => (i % 3 === 1 ? (v > 0 ? 1 : -0.15) : v)); // sink base a little
  S.push(g);
  // 14 yellow ʻilima, 15 white / pink wildflowers: a stem with a few small blooms
  for (const [bloom, centre] of [[[0.95, 0.72, 0.1], [0.7, 0.35, 0.05]], [[0.95, 0.92, 0.95], [0.85, 0.45, 0.6]]]) {
    g = new Geo();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.7, r = 0.1 + hash2(i, 5) * 0.12, h = 0.32 + hash2(i, 8) * 0.28, x = Math.cos(a) * r, z = Math.sin(a) * r;
      g.tri([x * 0.2 - 0.015, 0, z * 0.2], [x * 0.2 + 0.015, 0, z * 0.2], [x, h, z], [0.16, 0.32, 0.08]);
      g.blob(x, h + 0.02, z, 0.055, 0.03, 0.055, bloom, 90 + i, 0.05);
      g.blob(x, h + 0.04, z, 0.022, 0.016, 0.022, centre, 94 + i, 0.02);
    }
    S.push(g);
  }
  return S;
}

// ---------- third-person hiker (rebuilt each frame so the limbs can swing) ----------
function limb(g, a, b, r0, r1, col, sides = 6) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map(v => v / L);
  const t = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const ul = Math.hypot(...u) || 1; u = u.map(v => v / ul);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const ring = (c, r, k) => { const o = []; for (let i = 0; i < sides; i++) { const q = i / sides * Math.PI * 2; o.push([c[0] + (u[0] * Math.cos(q) + v[0] * Math.sin(q)) * r, c[1] + (u[1] * Math.cos(q) + v[1] * Math.sin(q)) * r, c[2] + (u[2] * Math.cos(q) + v[2] * Math.sin(q)) * r]); } return o; };
  const A = ring(a, r0), B = ring(b, r1);
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; g.quad(A[i], B[i], B[j], A[j], col); }
  for (let i = 1; i < sides - 1; i++) { g.tri(B[0], B[i], B[i + 1], col.map(x => x * 0.9)); g.tri(A[0], A[i + 1], A[i], col.map(x => x * 0.7)); }
}
function box(g, x0, x1, y0, y1, z0, z1, col) {
  const P = (x, y, z) => [x, y, z];
  g.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), col.map(c => c * 0.85)); g.quad(P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z1), P(x1, y1, z1), col.map(c => c * 0.85));
  g.quad(P(x0, y0, z1), P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), col.map(c => c * 0.75)); g.quad(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), col);
  g.quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), col.map(c => c * 1.1)); g.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), col.map(c => c * 0.5));
}
// mesh faces +x, y up, z = the hiker's left/right. swing: -1..1 gait phase, amp: 0 idle..1 run, air: jumping
export function buildHiker(swing, amp, air, lamp, crouch) {
  const g = new Geo();
  const SKIN = [0.62, 0.42, 0.3], PANTS = [0.2, 0.22, 0.27], JACKET = [0.62, 0.2, 0.13], BOOT = [0.1, 0.08, 0.07], PACK = [0.2, 0.3, 0.2], HAT = [0.62, 0.53, 0.36];
  const bob = Math.abs(swing) * 0.05 * amp;
  const cr = crouch ? 0.28 : 0, hipY = 0.93 - bob - cr, shY = 1.47 - bob - cr * 1.3;
  const stride = 0.62 * amp + (air ? 0.5 : 0);
  for (const side of [-1, 1]) {
    const ph = side * swing, a = ph * stride, k = Math.max(0, -ph) * 0.9 * amp + (air ? 0.5 : 0);  // knee bends on the back-swing
    const hip = [0, hipY, side * 0.115];
    const knee = [Math.sin(a) * 0.45, hipY - Math.cos(a) * 0.45, side * 0.115];
    const foot = [knee[0] + Math.sin(a - k) * 0.43, knee[1] - Math.cos(a - k) * 0.43, side * 0.115];
    limb(g, hip, knee, 0.085, 0.07, PANTS); limb(g, knee, foot, 0.068, 0.055, PANTS);
    box(g, foot[0] - 0.09, foot[0] + 0.2, Math.max(0.0, foot[1] - 0.06), foot[1] + 0.07, foot[2] - 0.06, foot[2] + 0.06, BOOT);
    // arm opposite to the same-side leg
    const aa = -side * swing * (0.55 * amp + 0.05) + (air ? 0.9 : 0), sh = [0, shY, side * 0.25];
    const elbow = [Math.sin(aa) * 0.27, shY - Math.cos(aa) * 0.27, side * 0.27];
    const hand = [elbow[0] + Math.sin(aa + 0.5 * amp + 0.15) * 0.26, elbow[1] - Math.cos(aa + 0.5 * amp + 0.15) * 0.26, side * 0.27];
    limb(g, sh, elbow, 0.058, 0.05, JACKET); limb(g, elbow, hand, 0.05, 0.042, JACKET); g.blob(hand[0], hand[1], hand[2], 0.045, 0.045, 0.045, SKIN, 3 + side, 0.05);
  }
  // torso (slight forward lean when moving), pack, head, hat
  const lean = 0.12 * amp;
  limb(g, [0, hipY, 0], [lean, shY - 0.03, 0], 0.16, 0.19, JACKET, 8);
  limb(g, [lean, shY - 0.03, 0], [lean * 1.1, shY + 0.05, 0], 0.19, 0.12, JACKET, 8);
  box(g, -0.33 + lean * 0.5, -0.14 + lean * 0.5, hipY + 0.08, shY + 0.1, -0.17, 0.17, PACK);
  box(g, -0.36 + lean * 0.5, -0.31 + lean * 0.5, hipY + 0.22, hipY + 0.5, -0.12, 0.12, PACK.map(x => x * 0.8));
  box(g, -0.3 + lean * 0.5, -0.17 + lean * 0.5, shY + 0.1, shY + 0.19, -0.1, 0.1, [0.78, 0.6, 0.2]);   // rolled mat
  const hx = lean * 1.2 + 0.02, hy = shY + 0.22;
  g.blob(hx, hy, 0, 0.115, 0.13, 0.105, SKIN, 7, 0.06);
  limb(g, [hx - 0.01, hy + 0.1, 0], [hx - 0.01, hy + 0.12, 0], 0.26, 0.26, HAT, 10);          // brim
  g.blob(hx - 0.01, hy + 0.15, 0, 0.14, 0.09, 0.14, HAT.map(x => x * 0.9), 11, 0.05);
  if (lamp) g.blob(hx + 0.12, hy + 0.1, 0, 0.04, 0.035, 0.05, [1.0, 0.95, 0.7], 5, 0.02);
  return g;
}
export const SP = { OHIA: 0, FERN: 1, KOA: 2, PALM: 3, SHRUB: 4, KIAWE: 5, ROCK: 6, GRASS: 7, TENT: 8, HUT: 9, SIGN: 10, CAIRN: 11, WATER: 12, BLD: 13, ILIMA: 14, BLOOM: 15 };

// species weights per landcover: [density per candidate, [[species, weight]...]]
const MIX = {
  [LC.WETF]: [0.58, [[0, 45], [1, 35], [2, 20]]],
  [LC.DRYF]: [0.32, [[5, 40], [2, 22], [4, 38]]],
  [LC.SCRUB]: [0.2, [[4, 80], [5, 20]]],
  [LC.GRASS]: [0.025, [[4, 70], [2, 30]]],
  [LC.DRYG]: [0.02, [[5, 60], [4, 40]]],
  [LC.ALPINE]: [0.06, [[4, 70], [6, 30]]],
  [LC.CINDER]: [0.012, [[6, 100]]],
  [LC.LAVA]: [0.025, [[6, 60], [4, 25], [0, 15]]],
  [LC.ROCK]: [0.04, [[6, 100]]],
  [LC.SAND]: [0.02, [[3, 100]]],
  [LC.WETLAND]: [0.12, [[4, 100]]],
  [LC.FARM]: [0.006, [[2, 100]]],
  [LC.ORCHARD]: [0.3, [[0, 100]]],
  [LC.URBAN]: [0.03, [[3, 60], [0, 40]]],
  [LC.PARK]: [0.05, [[3, 50], [2, 50]]],
};
const GRASSY = new Set([LC.GRASS, LC.DRYG, LC.SCRUB, LC.PARK, LC.ALPINE, LC.WETF, LC.DRYF, LC.WETLAND, LC.FARM]);


const SH_VS = COMMON + VS_LOGZ + `
layout(location=0) in vec2 aC;
layout(location=3) in vec4 aI0;
layout(location=4) in vec4 aI1;
uniform vec3 uOff; uniform vec2 uShape;   // x: radius (m at scale 1), y: height (m at scale 1)
out vec2 vC; out vec3 vRel; out float vA;
void main() {
  float sc = aI0.w, r = uShape.x * sc, hs = uShape.y * sc;
  vec2 sd = normalize(-uSunDir.xz + vec2(1e-4));
  float tanE = max(uSunDir.y / max(length(uSunDir.xz), 1e-3), 0.22);
  float ext = min(hs / tanE, hs * 3.5);
  vec2 perp = vec2(-sd.y, sd.x);
  float a = (2.0 * r + ext) * 0.5, b = r;
  vec2 ctr = sd * ext * 0.5;
  vec2 q = ctr + sd * aC.x * a + perp * aC.y * b;
  vec3 rel = vec3(q.x + aI0.x, aI0.y + 0.12, q.y - aI0.z) + uOff;
  vC = aC; vRel = rel;
  float sun = clamp(dot(uSunCol, vec3(0.33)) * 0.75, 0.0, 1.0);
  vA = 0.72 * sun * (1.0 - uWet * 0.5);
  gl_Position = project(rel);
}`;
const SH_FS = COMMON + FS_COMMON + `
in vec2 vC; in vec3 vRel; in float vA; out vec4 frag;
void main() {
  float d = length(vC);
  float soft = 1.0 - smoothstep(0.5, 1.0, d);
  float along = 1.0 - 0.45 * (vC.x * 0.5 + 0.5);
  float a = clamp(0.62 * soft * along * clamp(dot(uSunCol, vec3(0.33)) * 0.8, 0.0, 1.0) * (1.0 - uWet * 0.5), 0.0, 1.0);
  if (a < 0.004) discard;
  a *= clamp(1.0 - length(vRel) / 1100.0, 0.0, 1.0);
  frag = vec4(0.012, 0.02, 0.012, a);
  gl_FragDepth = log2(max(vLogZ * 0.997, 1e-6)) * uLogC * 0.5;
}`;
// [radius, height] per species at scale 1
const SHADOW = { 0: [2.4, 8], 1: [1.8, 3], 2: [3.4, 11], 3: [1.1, 10], 4: [1.0, 1], 5: [2.5, 4], 6: [0.9, 1], 8: [1.6, 1.3], 9: [2.2, 3], 10: [0.35, 1.9], 11: [0.8, 1.4], 12: [0.6, 1.1] };

export class Flora {
  constructor(gl, world) {
    this.gl = gl; this.world = world;
    this.prog = program(gl, VS, FS, 'flora');
    this.species = makeSpecies().map(g => {
      const bufs = [buffer(gl, new Float32Array(g.p)), buffer(gl, new Float32Array(g.n)), buffer(gl, new Float32Array(g.c))];
      return { bufs, count: g.p.length / 3, inst: buffer(gl, new Float32Array(12), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), n: 0, vao: null };
    });
    for (const s of this.species) {
      s.vao = vao(gl, [
        { loc: 0, buf: s.bufs[0], size: 3 }, { loc: 1, buf: s.bufs[1], size: 3 }, { loc: 2, buf: s.bufs[2], size: 3 },
        { loc: 3, buf: s.inst, size: 4, stride: 48, offset: 0, divisor: 1 },
        { loc: 4, buf: s.inst, size: 4, stride: 48, offset: 16, divisor: 1 },
        { loc: 5, buf: s.inst, size: 4, stride: 48, offset: 32, divisor: 1 }]);
    }
    this.shProg = program(gl, SH_VS, SH_FS, 'shadow');
    this.quad = buffer(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    for (const s of this.species) s.svao = vao(gl, [{ loc: 0, buf: this.quad, size: 2 }, { loc: 3, buf: s.inst, size: 4, stride: 48, offset: 0, divisor: 1 }, { loc: 4, buf: s.inst, size: 4, stride: 48, offset: 16, divisor: 1 }]);
    this.chunks = new Map(); this.origin = null; this.dirty = true; this.lastKey = '';
    this.CH = 100; this.NEAR = 700; this.FAR = 1700;
    this.props = []; // [{x,y,sp,rot}]
    this.av = { bufs: [0, 1, 2].map(() => buffer(gl, new Float32Array(9), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW)), inst: buffer(gl, new Float32Array(12), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), count: 0, vao: null };
    this.av.vao = vao(gl, [
      { loc: 0, buf: this.av.bufs[0], size: 3 }, { loc: 1, buf: this.av.bufs[1], size: 3 }, { loc: 2, buf: this.av.bufs[2], size: 3 },
      { loc: 3, buf: this.av.inst, size: 4, stride: 48, offset: 0, divisor: 1 }, { loc: 4, buf: this.av.inst, size: 4, stride: 48, offset: 16, divisor: 1 }, { loc: 5, buf: this.av.inst, size: 4, stride: 48, offset: 32, divisor: 1 }]);
  }
  // one animated hiker at a world position; a = {x, y, h, yaw (compass, rad), swing, amp, air, lamp}
  drawAvatar(cam, setCommon, a) {
    const gl = this.gl, p = this.prog, av = this.av, g = buildHiker(a.swing, a.amp, a.air, a.lamp, a.crouch);
    [g.p, g.n, g.c].forEach((arr, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, av.bufs[i]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW); });
    av.count = g.p.length / 3;
    gl.bindBuffer(gl.ARRAY_BUFFER, av.inst);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, a.h, 0, 1, a.yaw - Math.PI / 2, 0.5, 0, 0, 0, 0, 0, 0]), gl.DYNAMIC_DRAW);
    gl.useProgram(p.p); setCommon(p);
    gl.uniform3f(p.u.uOff, a.x - cam.x, -cam.h, -(a.y - cam.y));
    gl.uniform1f(p.u.uBld, 0);
    gl.bindVertexArray(av.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, av.count, 1);
    gl.bindVertexArray(null);
  }
  setProps(list) { this.props = list; this.dirty = true; }
  genChunk(cx, cy, far) {
    const w = this.world, CH = this.CH, sp = far ? 17 : 6.5, out = [];
    const T = w.getTile(...w.tileOf(cx * CH + CH / 2, cy * CH + CH / 2));
    if (!T) return null;
    const n = Math.floor(CH / sp);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gx = cx * n + i, gy = cy * n + j;
      const x = cx * CH + (i + hash2(gx, gy * 3 + 1)) * sp, y = cy * CH + (j + hash2(gx * 5 + 2, gy)) * sp;
      const lc = w.lcAt(x, y); const mix = MIX[lc]; if (!mix) continue;
      let dens = mix[0];
      const h = w.heightAt(x, y);
      if (h < 0.6) continue;
      let list = mix[1];
      if (h < 7 && lc !== LC.LAVA && lc !== LC.ROCK && lc !== LC.CINDER && lc !== LC.SAND) { dens += 0.03; list = list.concat([[3, 40]]); }
      if (h > 2900 && lc !== LC.CINDER) { dens *= 0.4; list = [[4, 50], [6, 50]]; }
      const r = hash2(gx * 7 + 3, gy * 11 + 5);
      if (r > dens * (far ? 0.9 : 1)) continue;
      // keep trails, roads, streams and buildings clear
      const near = w.nearestLine(x, y, 7, far ? 6 : 7.5);
      if (near) { const hw = near.line.kind === 1 ? 7.5 : near.line.kind === 0 ? 2.6 : 2.6; if (near.d < hw) continue; }
      if (lc === LC.URBAN || lc === LC.PARK) { const TT = w.getTile(...w.tileOf(x, y)); if (TT && w.insideBuilding(x, y, TT, 3)) continue; }
      let tot = 0; for (const [, wt] of list) tot += wt;
      let pick = hash2(gx * 13 + 1, gy * 17 + 9) * tot, s = list[0][0];
      for (const [k, wt] of list) { if ((pick -= wt) <= 0) { s = k; break; } }
      if (far && (s === 4 || s === 6)) continue;
      let sc = 0.7 + hash2(gx + 77, gy - 3) * 0.6;
      if (far) sc *= 1.15;
      if (lc === LC.ORCHARD) sc *= 0.55;
      if (h > 1800 && s === 0) sc *= 0.7;
      const tint = hash2(gx * 3, gy * 7);
      const dark = lc === LC.LAVA || lc === LC.CINDER;
      out.push(s, x, h, y, sc * (s === 6 ? 0.6 + tint * 1.6 : 1), hash2(gx, gy) * 6.283, dark && s === 6 ? -1.6 : tint, s === 6 ? 0 : 1);
    }
    // grass tufts very close only
    return out;
  }
  update(cx, cy, budget = 6) {
    const CH = this.CH, ccx = Math.floor(cx / CH), ccy = Math.floor(cy / CH);
    const R = Math.ceil(this.FAR / CH);
    const want = new Map();
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy) * CH;
      if (d > this.FAR) continue;
      want.set((ccx + dx) + ',' + (ccy + dy), { cx: ccx + dx, cy: ccy + dy, far: d > this.NEAR, d });
    }
    for (const [k, c] of this.chunks) { const wv = want.get(k); if (!wv || wv.far !== c.far) { this.chunks.delete(k); this.dirty = true; } }
    const todo = [...want.entries()].filter(([k]) => !this.chunks.has(k)).sort((a, b) => a[1].d - b[1].d);
    let built = 0;
    for (const [k, c] of todo) {
      if (built >= budget) break;
      const data = this.genChunk(c.cx, c.cy, c.far);
      if (!data) continue;
      this.chunks.set(k, { far: c.far, data }); built++; this.dirty = true;
    }
    // grass tufts around the player (regenerated every ~8 m)
    const gk = Math.round(cx / 8) + ',' + Math.round(cy / 8);
    if (gk !== this.grassKey) { this.grassKey = gk; this.grass = this.genGrass(cx, cy); this.dirty = true; }
    if (this.dirty) this.upload(cx, cy);
    return todo.length - built;
  }
  genGrass(px, py) {
    const w = this.world, out = [], sp = 1.7, R = 42;
    if (!w.hasTile(px - R, py - R) || !w.hasTile(px + R, py + R) || !w.hasTile(px - R, py + R) || !w.hasTile(px + R, py - R)) { this.grassKey = null; return []; }
    const i0 = Math.floor((px - R) / sp), i1 = Math.floor((px + R) / sp), j0 = Math.floor((py - R) / sp), j1 = Math.floor((py + R) / sp);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + hash2(i, j)) * sp, y = (j + hash2(j, i + 7)) * sp;
      if ((x - px) ** 2 + (y - py) ** 2 > R * R) continue;
      const lc = w.lcAt(x, y); if (!GRASSY.has(lc)) continue;
      if (hash2(i * 3, j * 5) > (lc === LC.WETF || lc === LC.DRYF ? 0.35 : 0.75)) continue;
      const h = w.heightAt(x, y); if (h < 1.2) continue;
      const near = w.nearestLine(x, y, 7, 3); if (near && near.d < (near.line.kind === 1 ? 7 : 1.1)) continue;
      const dry = lc === LC.DRYG || lc === LC.ALPINE;
      out.push(7, x, h, y, 0.8 + hash2(i, j * 3) * 0.9, hash2(i + 1, j) * 6.28, dry ? 1.6 : hash2(j, i) * 0.6, 1);
      const fr = hash2(i * 11 + 4, j * 13 + 9);
      if (fr < (dry ? 0.05 : 0.11) && h > 2 && lc !== LC.WETLAND) out.push(fr < 0.05 ? 14 : 15, x + 0.4, h, y + 0.3, 0.9 + hash2(i + 5, j) * 0.6, hash2(i, j + 2) * 6.28, hash2(j, i + 3), 1);
    }
    return out;
  }
  upload(cx, cy) {
    const gl = this.gl;
    if (!this.origin || Math.hypot(cx - this.origin[0], cy - this.origin[1]) > 3000) this.origin = [Math.round(cx), Math.round(cy)];
    const [ox, oy] = this.origin;
    const per = this.species.map(() => []);
    const push = (s, x, h, y, sc, rot, tint, sway, ex = [0, 0, 0, 0]) => per[s].push(x - ox, h, y - oy, sc, rot, tint, sway, 0, ...ex);
    for (const c of this.chunks.values()) { const d = c.data; for (let i = 0; i < d.length; i += 8) push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6], d[i + 7]); }
    if (this.grass) { const d = this.grass; for (let i = 0; i < d.length; i += 8) push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6], d[i + 7]); }
    for (const p of this.props) {
      if (Math.hypot(p.x - cx, p.y - cy) > 2500 || !this.world.hasTile(p.x, p.y)) continue;
      push(p.sp, p.x, this.world.heightAt(p.x, p.y), p.y, p.sc || 1, p.rot || 0, 0.5, 0);
    }
    // buildings within ~2.5 km
    const w = this.world, [tx, ty] = w.tileOf(cx, cy);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const T = w.getTile(tx + dx, ty + dy); if (!T) continue;
      const b = T.blds;
      for (let i = 0; i < T.nb; i++) {
        const x = T.ox + b[i * 6], y = T.oy + b[i * 6 + 1];
        if (Math.abs(x - cx) > 2600 || Math.abs(y - cy) > 2600) continue;
        const area = b[i * 6 + 2] * b[i * 6 + 3];
        let ht = b[i * 6 + 5] || (area > 900 ? 9 : area > 300 ? 6 : 4.2);
        const h = w.heightAt(x, y);
        push(SP.BLD, x, h, y, 1, -b[i * 6 + 4], hash2(i, T.tx), 0, [b[i * 6 + 2], b[i * 6 + 3], ht, hash2(i * 7, T.ty)]);
      }
    }
    per.forEach((arr, s) => {
      const sp = this.species[s];
      sp.n = arr.length / 12;
      gl.bindBuffer(gl.ARRAY_BUFFER, sp.inst);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr.length ? arr : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), gl.DYNAMIC_DRAW);
    });
    this.dirty = false;
  }
  draw(cam, setCommon) {
    if (!this.origin) return;
    const gl = this.gl, p = this.prog;
    gl.useProgram(p.p); setCommon(p);
    gl.uniform3f(p.u.uOff, this.origin[0] - cam.x, -cam.h, -(this.origin[1] - cam.y));
    this.species.forEach((s, i) => {
      if (!s.n) return;
      gl.uniform1f(p.u.uBld, i === SP.BLD ? 1 : 0);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, s.count, s.n);
    });
    gl.bindVertexArray(null);
  }
  // soft sun-cast ground shadows (stretched away from the sun) for trees, rocks and props
  drawShadows(cam, setCommon) {
    if (!this.origin) return;
    const gl = this.gl, p = this.shProg;
    gl.useProgram(p.p); setCommon(p);
    gl.uniform3f(p.u.uOff, this.origin[0] - cam.x, -cam.h, -(this.origin[1] - cam.y));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    this.species.forEach((s, i) => {
      const sh = SHADOW[i]; if (!sh || !s.n) return;
      gl.uniform2f(p.u.uShape, sh[0], sh[1]);
      gl.bindVertexArray(s.svao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.n);
    });
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  count() { return this.species.reduce((a, s) => a + s.n, 0); }
}
