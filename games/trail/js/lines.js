// Draped ribbons for trails, roads and streams (one mesh per near tile).
import { program, buffer, vao, COMMON, VS_LOGZ, FS_COMMON } from './gl.js';

const VS = COMMON + VS_LOGZ + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aCol;
layout(location=2) in vec3 aUV;    // across (-1..1), along metres, kind
uniform vec3 uOff;
uniform vec2 uWorldMod;
out vec3 vRel; out vec3 vCol; out vec3 vUV; out vec2 vW;
void main() {
  vec3 rel = vec3(aPos.x, aPos.y, -aPos.z) + uOff;
  vRel = rel; vCol = aCol; vUV = aUV; vW = aPos.xz + uWorldMod;
  gl_Position = project(rel);
}`;
const FS = COMMON + FS_COMMON + `
uniform sampler2D uNoise;
in vec3 vRel; in vec3 vCol; in vec3 vUV; in vec2 vW;
out vec4 frag;
void main() {
  gl_FragDepth = log2(max(vLogZ * 0.9975, 1e-6)) * uLogC * 0.5;
  float kind = vUV.z;
  float a = abs(vUV.x);
  vec3 c = vCol;
  float n = texture(uNoise, vW / 4.0).r, n2 = texture(uNoise, vW / 1.3).g;
  float alpha = 1.0;
  vec3 nrm = vec3(0, 1, 0);
  if (kind < 0.5) {          // trail: soft worn edges, stones
    alpha = rsmooth(1.0, 0.55 + 0.3 * n, a);
    c *= 0.8 + 0.4 * n2;
  } else if (kind < 1.5) {   // road: asphalt, edge lines, centre dashes
    alpha = rsmooth(1.0, 0.92, a);
    c *= 0.85 + 0.25 * n2;
    float edge = smoothstep(0.84, 0.86, a) * rsmooth(0.92, 0.9, a);
    float dash = step(0.5, fract(vUV.y / 9.0)) * rsmooth(0.05, 0.03, a);
    c = mix(c, vec3(0.8, 0.78, 0.7), edge * 0.7 + dash * 0.8 * step(vCol.r, 0.2));
  } else {                   // water: animated ripples, fresnel-ish
    alpha = rsmooth(1.0, 0.55, a) * 0.85;
    float r = texture(uNoise, vec2(vUV.y / 9.0 - uTime * 0.35, vUV.x * 0.3)).r;
    c = mix(c, vec3(0.5, 0.65, 0.7), smoothstep(0.62, 0.75, r) * 0.5);
    nrm = normalize(vec3((r - 0.5) * 0.6, 1.0, 0.0));
  }
  c *= 1.0 - uWet * 0.2;
  vec3 col = light(c, nrm, vRel, 1.0);
  if (kind > 1.5) {
    vec3 v = -normalize(vRel);
    col += uSunCol * pow(max(dot(reflect(-uSunDir, nrm), v), 0.0), 60.0) * 0.6;
  }
  col = applyFog(col, vRel);
  frag = vec4(tonemap(col), alpha);
}`;

const STYLE = {
  // kind,cls -> [half width, r,g,b, lift]
  '0,1': [1.05, 0.36, 0.19, 0.10, 0.10], '0,2': [1.8, 0.42, 0.30, 0.19, 0.10], '0,3': [0.95, 0.38, 0.36, 0.33, 0.12],
  '1,1': [7.0, 0.13, 0.13, 0.14, 0.18], '1,2': [5.0, 0.15, 0.15, 0.16, 0.16], '1,3': [3.3, 0.17, 0.17, 0.18, 0.14], '1,4': [2.2, 0.26, 0.25, 0.23, 0.12],
  '2,1': [4.0, 0.035, 0.11, 0.14, 0.15], '2,2': [1.4, 0.04, 0.12, 0.15, 0.12], '2,3': [1.3, 0.05, 0.12, 0.14, 0.12],
};

export class Lines {
  constructor(gl, world, noise) {
    this.gl = gl; this.world = world; this.noise = noise;
    this.prog = program(gl, VS, FS, 'lines');
    this.meshes = new Map();
  }
  build(T) {
    const w = this.world, pos = [], col = [], uv = [], idx = [];
    // draw order: water, roads, trails (later wins on equal depth)
    const order = [...T.lines].sort((a, b) => (b.kind === 2) - (a.kind === 2) || (a.kind === 0) - (b.kind === 0));
    for (const ln of order) {
      const st = STYLE[ln.kind + ',' + ln.cls]; if (!st) continue;
      const [hw, r, g, b, lift] = st;
      const p = ln.pts, n = p.length / 2;
      // densify to <= 5 m
      const P = [];
      for (let i = 0; i < n; i++) {
        if (i > 0) {
          const dx = p[i * 2] - p[i * 2 - 2], dy = p[i * 2 + 1] - p[i * 2 - 1], L = Math.hypot(dx, dy), k = Math.ceil(L / 5);
          for (let s = 1; s < k; s++) P.push(p[i * 2 - 2] + dx * s / k, p[i * 2 - 1] + dy * s / k);
        }
        P.push(p[i * 2], p[i * 2 + 1]);
      }
      const m = P.length / 2; if (m < 2) continue;
      const base = pos.length / 3; let along = 0;
      for (let i = 0; i < m; i++) {
        const x = P[i * 2], y = P[i * 2 + 1];
        const i0 = Math.max(0, i - 1), i1 = Math.min(m - 1, i + 1);
        let dx = P[i1 * 2] - P[i0 * 2], dy = P[i1 * 2 + 1] - P[i0 * 2 + 1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        if (i > 0) along += Math.hypot(x - P[i * 2 - 2], y - P[i * 2 - 1]);
        const nx = -dy * hw, ny = dx * hw;
        for (const s of [-1, 1]) {
          const px = x + nx * s, py = y + ny * s;
          let h = w.heightAt(T.ox + px, T.oy + py);
          const hc = w.heightAt(T.ox + x, T.oy + y);
          if (ln.kind === 1) h = Math.max(h, hc - 0.4) ; // roads stay level across
          pos.push(px, h + lift, py); col.push(r, g, b); uv.push(s, along, ln.kind);
        }
        if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    if (!idx.length) return { n: 0 };
    const gl = this.gl;
    const bufs = [buffer(gl, new Float32Array(pos)), buffer(gl, new Float32Array(col)), buffer(gl, new Float32Array(uv)),
      buffer(gl, new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER)];
    return { n: idx.length, bufs, vao: vao(gl, [{ loc: 0, buf: bufs[0], size: 3 }, { loc: 1, buf: bufs[1], size: 3 }, { loc: 2, buf: bufs[2], size: 3 }], bufs[3]) };
  }
  update(terrain, budget = 2) {
    // ribbons for tiles that have a fine (<=64 res) terrain mesh
    const want = new Set();
    for (const [k, m] of terrain.meshes) if (m.res >= 64) want.add(k);
    for (const [k, m] of this.meshes) if (!want.has(k)) { this.free(m); this.meshes.delete(k); }
    let built = 0;
    for (const k of want) {
      if (this.meshes.has(k)) continue;
      if (built >= budget) break;
      const T = terrain.meshes.get(k).T;
      const m = this.build(T); m.T = T; this.meshes.set(k, m); built++;
    }
  }
  free(m) { if (!m.n) return; const gl = this.gl; gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); }
  draw(cam, setCommon) {
    const gl = this.gl, p = this.prog;
    gl.useProgram(p.p); setCommon(p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noise); gl.uniform1i(p.u.uNoise, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const m of this.meshes.values()) {
      if (!m.n) continue;
      const T = m.T;
      gl.uniform3f(p.u.uOff, T.ox - cam.x, -cam.h, -(T.oy - cam.y));
      gl.uniform2f(p.u.uWorldMod, T.ox % 4096, T.oy % 4096);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
}
