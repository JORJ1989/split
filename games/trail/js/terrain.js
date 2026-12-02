// Terrain: near tiles (LOD 128/64/32 quads) built from the 31.25 m lattice, plus a 500 m far mesh for the horizon.
import { program, buffer, vao, tex2D, COMMON, VS_LOGZ, FS_COMMON } from './gl.js';

// landcover palette (linear-ish albedo)
export const PALETTE = [
  [0.20, 0.30, 0.28], // 0 ocean floor
  [0.10, 0.25, 0.08], // 1 rainforest
  [0.24, 0.30, 0.13], // 2 dry forest
  [0.33, 0.34, 0.17], // 3 shrubland
  [0.30, 0.42, 0.15], // 4 grass
  [0.55, 0.47, 0.26], // 5 dry grass
  [0.30, 0.27, 0.17], // 6 alpine shrub
  [0.34, 0.17, 0.11], // 7 cinder
  [0.06, 0.055, 0.055],// 8 lava
  [0.25, 0.22, 0.20], // 9 rock
  [0.80, 0.72, 0.55], // 10 sand
  [0.20, 0.30, 0.14], // 11 wetland
  [0.12, 0.22, 0.26], // 12 fresh water
  [0.40, 0.42, 0.20], // 13 farm
  [0.20, 0.33, 0.12], // 14 orchard
  [0.42, 0.40, 0.37], // 15 urban
  [0.28, 0.45, 0.17], // 16 park
];

const VS = COMMON + VS_LOGZ + `
layout(location=0) in vec3 aPos;     // local x, height, local y(north)
layout(location=1) in vec3 aNrm;
layout(location=2) in float aAO;
uniform vec3 uOff;                   // tile origin - camera (x east, y up, z south)
out vec3 vRel; out vec3 vN; out vec2 vLoc; out float vH; out float vAO;
void main() {
  vec3 rel = vec3(aPos.x, aPos.y, -aPos.z) + uOff;
  vRel = rel; vN = aNrm; vLoc = aPos.xz; vH = aPos.y; vAO = aAO;
  gl_Position = project(rel);
}`;

const FS = COMMON + FS_COMMON + `
uniform highp usampler2D uLC;
uniform sampler2D uNoise;
uniform vec3 uPal[17];
uniform vec2 uWorldMod;
uniform float uCells;       // landcover cells across the texture
uniform float uSpan;        // metres covered by the texture
uniform highp usampler2D uMask; // far mesh: tiles drawn by near meshes
uniform float uFar;
in vec3 vRel; in vec3 vN; in vec2 vLoc; in float vH; in float vAO;
out vec4 frag;
uint lcAt(ivec2 c) { int m = int(uCells) - 1; return texelFetch(uLC, clamp(c, ivec2(0), ivec2(m)), 0).r; }
vec3 palette(uint k) { return uPal[min(int(k), 16)]; }
void main() {
  if (uFar > 0.5) {
    ivec2 t = ivec2(floor(vLoc / 4000.0));
    if (texelFetch(uMask, t, 0).r > 0u) discard;
  }
  writeDepth();
  vec2 cell = vLoc / uSpan * uCells - 0.5;
  ivec2 ci = ivec2(floor(cell)); vec2 f = fract(cell);
  uint k00 = lcAt(ci), k10 = lcAt(ci + ivec2(1,0)), k01 = lcAt(ci + ivec2(0,1)), k11 = lcAt(ci + ivec2(1,1));
  vec2 wp = vLoc + uWorldMod;
  float n1 = texture(uNoise, wp / 97.0).r, n2 = texture(uNoise, wp / 13.0).g, n3 = texture(uNoise, wp / 3.1).b;
  // break up the blocky landcover edges with noise
  vec2 fw = clamp(f + (vec2(n1, texture(uNoise, wp / 71.0).g) - 0.5) * 0.9, 0.0, 1.0);
  fw = smoothstep(0.2, 0.8, fw);
  vec3 c = mix(mix(palette(k00), palette(k10), fw.x), mix(palette(k01), palette(k11), fw.x), fw.y);
  uint kd = fw.x < 0.5 ? (fw.y < 0.5 ? k00 : k01) : (fw.y < 0.5 ? k10 : k11);
  vec3 n = normalize(vN);
  // micro normal detail
  vec2 g = vec2(texture(uNoise, wp / 6.0).r - 0.5, texture(uNoise, wp / 6.0 + 0.37).r - 0.5);
  float rough = (kd == 8u || kd == 7u || kd == 9u) ? 0.55 : 0.22;
  n = normalize(n + vec3(g.x, 0.0, g.y) * rough);
  float slope = 1.0 - n.y;
  c *= 0.78 + 0.32 * n1 + 0.18 * (n2 - 0.5) + 0.12 * (n3 - 0.5);
  bool wet = (kd == 1u || kd == 11u || kd == 14u || kd == 4u || kd == 16u);
  vec3 cliff = wet ? vec3(0.09, 0.17, 0.07) : (kd == 8u ? vec3(0.09, 0.08, 0.08) : vec3(0.36, 0.17, 0.09));
  c = mix(c, cliff * (0.8 + 0.4 * n2), smoothstep(0.32, 0.6, slope));
  // beaches + shoreline
  float sandy = rsmooth(3.2, 1.0, vH) * (1.0 - smoothstep(0.4, 0.7, slope));
  if (kd != 15u && kd != 8u) c = mix(c, vec3(0.78, 0.70, 0.52) * (0.9 + 0.2 * n2), sandy * 0.85);
  if (kd == 8u) c = mix(c, vec3(0.12, 0.11, 0.11), sandy);
  // wet look from rain
  c *= 1.0 - uWet * 0.25;
  vec3 col = light(c, n, vRel, vAO);
  if (vH < 0.0) { // underwater absorption
    float dpt = -vH;
    col = mix(col, vec3(0.02, 0.18, 0.22) * (uSkyAmb + uSunCol * 0.3), 1.0 - exp(-dpt * 0.18));
  }
  // surf foam at the waterline
  float foam = rsmooth(0.7, 0.0, abs(vH + 0.15 + 0.25 * sin(uTime * 1.3 + wp.x * 0.05 + wp.y * 0.04)));
  col = mix(col, (uSkyAmb + uSunCol) * 0.75, foam * 0.55 * (0.6 + 0.4 * n3));
  col = applyFog(col, vRel);
  frag = vec4(tonemap(col), 1.0);
}`;

export class Terrain {
  constructor(gl, world) {
    this.gl = gl; this.world = world;
    this.prog = program(gl, VS, FS, 'terrain');
    this.meshes = new Map(); // key -> {res, vao, n, lcTex, T}
    this.noiseTex = makeNoiseTex(gl);
    // tile mask for far mesh
    this.maskData = new Uint8Array(world.NTX * world.NTY);
    this.maskTex = tex2D(gl, world.NTX, world.NTY, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, this.maskData, gl.NEAREST);
    this.maskDirty = false;
    this.buildFar();
    this.palFlat = new Float32Array(PALETTE.flat());
    this.emptyMask = tex2D(gl, 1, 1, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, new Uint8Array([0]), gl.NEAREST);
  }
  buildFar() {
    const gl = this.gl, w = this.world, S = 2; // every 2nd overview sample -> 500 m
    const W = Math.floor((w.ovW - 1) / S) + 1, Hh = Math.floor((w.ovH - 1) / S) + 1;
    const hAt = (i, j) => w.ovHeights[Math.min(w.ovH - 1, j * S) * w.ovW + Math.min(w.ovW - 1, i * S)];
    const idxMap = new Int32Array(W * Hh).fill(-1);
    const pos = [], nrm = [], ao = [], idx = [];
    const vert = (i, j) => {
      const k = j * W + i; if (idxMap[k] >= 0) return idxMap[k];
      const h = hAt(i, j);
      const hx = hAt(Math.min(W - 1, i + 1), j) - hAt(Math.max(0, i - 1), j), hy = hAt(i, Math.min(Hh - 1, j + 1)) - hAt(i, Math.max(0, j - 1));
      const nx = -hx, nz = hy, ny = 2 * 250 * S; const L = Math.hypot(nx, ny, nz);
      pos.push(i * 250 * S, h, j * 250 * S); nrm.push(nx / L, ny / L, nz / L); ao.push(255);
      idxMap[k] = pos.length / 3 - 1; return idxMap[k];
    };
    for (let j = 0; j < Hh - 1; j++) for (let i = 0; i < W - 1; i++) {
      const a = hAt(i, j), b = hAt(i + 1, j), c = hAt(i, j + 1), d = hAt(i + 1, j + 1);
      if (Math.max(a, b, c, d) < -3) continue;
      const v00 = vert(i, j), v10 = vert(i + 1, j), v01 = vert(i, j + 1), v11 = vert(i + 1, j + 1);
      idx.push(v00, v11, v10, v00, v01, v11);
    }
    const p = this.prog;
    this.far = {
      vao: vao(gl, [
        { loc: 0, buf: buffer(gl, new Float32Array(pos)), size: 3 },
        { loc: 1, buf: buffer(gl, new Float32Array(nrm)), size: 3 },
        { loc: 2, buf: buffer(gl, new Uint8Array(ao)), size: 1, type: gl.UNSIGNED_BYTE, norm: true },
      ], buffer(gl, new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER)),
      n: idx.length,
      lcTex: tex2D(gl, w.ovLW, w.ovLH, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, w.ovLC, gl.NEAREST),
    };
  }
  buildTile(T, res) {
    const gl = this.gl, step = 128 / res, F = 129, f = T.fine, cs = 31.25;
    const N = res + 1, nv = N * N + 4 * res;
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), ao = new Uint8Array(nv);
    const hat = (i, j) => f[Math.min(128, Math.max(0, j)) * F + Math.min(128, Math.max(0, i))];
    const w = this.world;
    const hN = (i, j) => { // allow sampling neighbours across tile edges for normals
      if (i >= 0 && j >= 0 && i <= 128 && j <= 128) return f[j * F + i];
      return w.heightAt(T.ox + i * cs, T.oy + j * cs);
    };
    let v = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const fi = i * step, fj = j * step, h = hat(fi, fj);
      pos[v * 3] = fi * cs; pos[v * 3 + 1] = h; pos[v * 3 + 2] = fj * cs;
      const d = Math.max(1, step);
      const hx = hN(fi + d, fj) - hN(fi - d, fj), hy = hN(fi, fj + d) - hN(fi, fj - d);
      const nx = -hx, nz = hy, ny = 2 * cs * d, L = Math.hypot(nx, ny, nz);
      nrm[v * 3] = nx / L; nrm[v * 3 + 1] = ny / L; nrm[v * 3 + 2] = nz / L;
      // cheap ambient occlusion from concavity
      const r = 3;
      const avg = (hN(fi + r, fj) + hN(fi - r, fj) + hN(fi, fj + r) + hN(fi, fj - r)) * 0.25;
      ao[v] = Math.max(70, Math.min(255, 215 - (avg - h) * 2.2));
      v++;
    }
    // skirts
    const edge = [];
    for (let i = 0; i < res; i++) edge.push([i, 0]);
    for (let j = 0; j < res; j++) edge.push([res, j]);
    for (let i = res; i > 0; i--) edge.push([i, res]);
    for (let j = res; j > 0; j--) edge.push([0, j]);
    const skirtStart = v;
    for (const [i, j] of edge) {
      const s = j * N + i;
      pos[v * 3] = pos[s * 3]; pos[v * 3 + 1] = pos[s * 3 + 1] - 18 - step * 4; pos[v * 3 + 2] = pos[s * 3 + 2];
      nrm[v * 3] = nrm[s * 3]; nrm[v * 3 + 1] = nrm[s * 3 + 1]; nrm[v * 3 + 2] = nrm[s * 3 + 2]; ao[v] = ao[s];
      v++;
    }
    const idx = new Uint16Array(res * res * 6 + edge.length * 6);
    let k = 0;
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      // CCW seen from above (render z = -y): (a,d,b) and (a,c,d)
      idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = c;
    }
    for (let e = 0; e < edge.length; e++) {
      const [i, j] = edge[e], [i2, j2] = edge[(e + 1) % edge.length];
      const t0 = j * N + i, t1 = j2 * N + i2, s0 = skirtStart + e, s1 = skirtStart + (e + 1) % edge.length;
      idx[k++] = t0; idx[k++] = s0; idx[k++] = t1; idx[k++] = t1; idx[k++] = s0; idx[k++] = s1;
    }
    return {
      res, n: k,
      bufs: [buffer(gl, pos), buffer(gl, nrm), buffer(gl, ao), buffer(gl, idx, gl.ELEMENT_ARRAY_BUFFER)],
      vao: null,
    };
  }
  // keep meshes for tiles around the camera; LOD by ring distance
  update(cx, cy, maxRing, budget = 3) {
    const w = this.world, [ctx, cty] = w.tileOf(cx, cy), gl = this.gl;
    const want = new Map();
    for (let dy = -maxRing; dy <= maxRing; dy++) for (let dx = -maxRing; dx <= maxRing; dx++) {
      const T = w.getTile(ctx + dx, cty + dy); if (!T) continue;
      // distance from camera to the tile rectangle decides LOD
      const ex = Math.max(T.ox - cx, 0, cx - (T.ox + w.T)), ey = Math.max(T.oy - cy, 0, cy - (T.oy + w.T));
      const dist = Math.hypot(ex, ey);
      const res = dist < 1500 ? 128 : dist < 5500 ? 64 : 32;
      want.set(ctx + dx + ',' + (cty + dy), { T, res, dist });
    }
    for (const [k, m] of this.meshes) if (!want.has(k)) { this.free(m); this.meshes.delete(k); this.maskData[m.T.ty * w.NTX + m.T.tx] = 0; this.maskDirty = true; }
    const todo = [...want.entries()].filter(([k, x]) => { const m = this.meshes.get(k); return !m || m.res !== x.res; }).sort((a, b) => a[1].dist - b[1].dist);
    let built = 0;
    for (const [k, x] of todo) {
      if (built >= budget) break;
      const old = this.meshes.get(k);
      const m = this.buildTile(x.T, x.res);
      m.vao = vao(gl, [
        { loc: 0, buf: m.bufs[0], size: 3 }, { loc: 1, buf: m.bufs[1], size: 3 },
        { loc: 2, buf: m.bufs[2], size: 1, type: gl.UNSIGNED_BYTE, norm: true }], m.bufs[3]);
      m.T = x.T;
      m.lcTex = old ? old.lcTex : tex2D(gl, 128, 128, gl.R8UI, gl.RED_INTEGER, gl.UNSIGNED_BYTE, x.T.lc, gl.NEAREST);
      if (old) { old.lcTex = null; this.free(old); }
      this.meshes.set(k, m);
      this.maskData[x.T.ty * w.NTX + x.T.tx] = 1; this.maskDirty = true;
      built++;
    }
    return todo.length - built;
  }
  free(m) {
    const gl = this.gl;
    gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b));
    if (m.lcTex) gl.deleteTexture(m.lcTex);
  }
  draw(cam, setCommon) {
    const gl = this.gl, p = this.prog, w = this.world;
    gl.useProgram(p.p); setCommon(p);
    gl.uniform3fv(p.u.uPal, this.palFlat);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noiseTex); gl.uniform1i(p.u.uNoise, 1);
    if (this.maskDirty) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w.NTX, w.NTY, gl.RED_INTEGER, gl.UNSIGNED_BYTE, this.maskData);
      this.maskDirty = false;
    }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.emptyMask); gl.uniform1i(p.u.uMask, 2);
    gl.uniform1f(p.u.uFar, 0); gl.uniform1f(p.u.uCells, 128); gl.uniform1f(p.u.uSpan, w.T);
    for (const m of this.meshes.values()) {
      const T = m.T;
      gl.uniform3f(p.u.uOff, T.ox - cam.x, -cam.h, -(T.oy - cam.y));
      gl.uniform2f(p.u.uWorldMod, T.ox % 4096, T.oy % 4096);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.lcTex); gl.uniform1i(p.u.uLC, 0);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    }
    // far mesh
    gl.uniform1f(p.u.uFar, 1); gl.uniform1f(p.u.uCells, w.ovLW); gl.uniform1f(p.u.uSpan, w.ovLW * 250);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform3f(p.u.uOff, w.X0 - cam.x, -cam.h, -(w.Y0 - cam.y));
    gl.uniform2f(p.u.uWorldMod, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.far.lcTex); gl.uniform1i(p.u.uLC, 0);
    gl.bindVertexArray(this.far.vao);
    gl.drawElements(gl.TRIANGLES, this.far.n, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }
}

export function makeNoiseTex(gl) {
  const N = 256, d = new Uint8Array(N * N * 4);
  const lat = (s, seed) => { const a = new Float32Array(s * s); let x = seed; for (let i = 0; i < a.length; i++) { x = (x * 1664525 + 1013904223) >>> 0; a[i] = x / 4294967296; } return a; };
  const chans = [[8, 1], [16, 7], [32, 13], [64, 29]];
  for (let c = 0; c < 4; c++) {
    const out = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0; o < 3; o++) {
      const s = chans[(c + o) % 4][0] * (o + 1), L = lat(s, chans[c][1] + o * 101);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = x / N * s, gy = y / N * s, xi = Math.floor(gx), yi = Math.floor(gy), fx = gx - xi, fy = gy - yi;
        const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const g = (i, j) => L[((j + s) % s) * s + ((i + s) % s)];
        out[y * N + x] += amp * ((g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v);
      }
      tot += amp; amp *= 0.5;
    }
    for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.round(out[i] / tot * 255);
  }
  return tex2D(gl, N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
}
