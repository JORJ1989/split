// v5: a live grass field around the player. Clumps of tapered, bent blades are scattered over grassy ground
// (meadows, parks, lawns, pasture, verges, golf and sports turf) in 12 m cells within ~70 m, kept off roads,
// buildings and water, swayed by the wind in the vertex shader and faded out with distance so there is no edge.
import * as THREE from './three.module.min.js';
import { ENV, TS } from './world.js';

const CS = 12;                                  // cell size, metres
const GRASSY = new Set([0, 3, 4, 9, 14, 17, 19, 8, 10, 15]);
const DENS = { 0: 45, 3: 110, 4: 70, 9: 140, 14: 90, 17: 140, 19: 130, 8: 100, 10: 70, 15: 90 };

function bladeClump() {
  const pos = [], colr = [], idx = []; let v = 0;
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let b = 0; b < 12; b++) {
    const a = rnd() * Math.PI * 2, r = rnd() * 0.3, ox = Math.cos(a) * r, oz = Math.sin(a) * r;
    const h = 0.25 + rnd() * 0.3, w = 0.03 + rnd() * 0.02, ry = rnd() * Math.PI, bend = 0.1 + rnd() * 0.2;
    const cx = Math.cos(ry), sz = Math.sin(ry), bx = Math.cos(a), bz = Math.sin(a);
    for (let s = 0; s <= 3; s++) {
      const t = s / 3, ww = w * (1 - t * 0.85), y = h * t, off = bend * t * t;
      for (const sd of [-1, 1]) {
        pos.push(ox + cx * ww * sd + bx * off, y, oz + sz * ww * sd + bz * off);
        const k = 0.45 + t * 0.75; colr.push(k, k, k);
      }
      if (s < 3) { const q = v + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    v += 8;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // blades lit as if facing up, so the field reads as a soft surface instead of flickering cards
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3);
  return g;
}

export class Grass {
  constructor(scene, world, opts = {}) {
    this.world = world; this.R = 6; this.cells = new Map(); this.ox = null; this.oy = null; this.enabled = true; this.scale = 1;
    this.geo = bladeClump();
    this.U = { uTime: ENV.time, uWind: { value: 1 }, uFade: { value: new THREE.Vector3() }, uRad: { value: 70 } };
    const U = this.U;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind, uRad; uniform vec3 uFade;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float fd = 1.0 - smoothstep(uRad * 0.6, uRad, distance(ip.xz, uFade.xz));
          transformed.y *= fd;
          float ph = ip.x * 0.21 + ip.z * 0.17, h2 = transformed.y * transformed.y;
          float gust = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.9 + ph * 1.7) * 0.25 + sin(uTime * 0.45 + ip.x * 0.03) * 0.5;
          transformed.x += gust * h2 * 0.35 * uWind; transformed.z += cos(uTime * 1.1 + ph) * h2 * 0.18 * uWind;`);
      // both faces of a blade take the upward-leaning normal, so the back faces are not drawn dark
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    this.group = new THREE.Group(); scene.add(this.group);
  }
  // instance positions for one cell, deterministic per world location
  build(ci, cj) {
    const W = this.world, cov0 = W.coverAt((ci + 0.5) * CS, (cj + 0.5) * CS);
    const seedX = Math.round(ci + this.ox * TS / CS), seedZ = Math.round(cj + this.oy * TS / CS);
    let s = ((seedX * 73856093) ^ (seedZ * 19349663)) >>> 0 || 1; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const n = Math.round((DENS[cov0] || 0) * this.scale); if (!n || !GRASSY.has(cov0)) return null;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sv = new THREE.Vector3();
    const mats = [], cols = [];
    const month = ENV.month, winter = month === 11 || month <= 1, fall = month >= 9 && month <= 10, summer = month >= 5 && month <= 7;
    const road = W.nearestRoad((ci + 0.5) * CS, (cj + 0.5) * CS);
    for (let k = 0; k < n; k++) {
      const x = (ci + rnd()) * CS, z = (cj + rnd()) * CS, sc = 0.7 + rnd() * 0.8, ry = rnd() * 6.283, tint = rnd();
      const cv = W.coverAt(x, z); if (!GRASSY.has(cv)) continue;
      if (road && road.d < CS * 1.6) { const r = W.nearestRoad(x, z); if (r && r.d < (r.seg.hw || 3) + 2.2) continue; }
      const y = W.heightAt(x, z); if (isNaN(y)) continue;
      const wl = W.waterLevelAt(x, z); if (!isNaN(wl) && y < wl + 0.25) continue;
      if (W.collide(x, z, 0.4, y).hit) continue;
      const tall = cv === 19 || cv === 15 ? 1.5 : cv === 9 || cv === 17 ? 0.45 : cv === 14 ? 0.7 : 1;
      E.set(0, ry, 0); Q.setFromEuler(E); M.compose(V.set(x, y - 0.02, z), Q, Sv.set(sc, sc * tall * (0.8 + rnd() * 0.5), sc));
      mats.push(M.clone());
      // colour by season, with a dry or lush cast per clump
      let r, g, b;
      if (winter) { r = 0.36 + tint * 0.12; g = 0.4 + tint * 0.06; b = 0.2; }
      else if (fall) { r = 0.4 + tint * 0.2; g = 0.42 + tint * 0.08; b = 0.2; }
      else if (summer) { r = 0.24 + tint * 0.14; g = 0.4 + tint * 0.1; b = 0.12; }
      else { r = 0.22 + tint * 0.08; g = 0.46 + tint * 0.1; b = 0.12; }
      if (cv === 9 || cv === 17) { r *= 0.85; g *= 1.08; }
      cols.push(r, g, b);
    }
    if (!mats.length) return null;
    const im = new THREE.InstancedMesh(this.geo, this.mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cols), 3);
    im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false;
    return im;
  }
  clear() { for (const m of this.cells.values()) if (m) { this.group.remove(m); m.dispose(); } this.cells.clear(); }
  setDetail(d) { this.scale = [0, 0.5, 1, 1.4][d] ?? 1; this.R = [0, 4, 6, 7][d] ?? 6; this.U.uRad.value = this.R * CS - 4; this.enabled = d > 0; this.clear(); }
  update(x, z, cam) {
    const W = this.world;
    if (W.ox !== this.ox || W.oy !== this.oy) { this.clear(); this.ox = W.ox; this.oy = W.oy; }
    this.group.visible = this.enabled && (ENV.snowCover.value < 0.4);
    if (!this.group.visible) return;
    this.U.uFade.value.set(x, 0, z); this.U.uWind.value = 0.6 + (ENV.wind || 1) * 0.6;
    const ci = Math.floor(x / CS), cj = Math.floor(z / CS), R = this.R;
    // drop far cells, then build at most a few new ones per frame, nearest first
    for (const [k, m] of this.cells) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - ci) > R + 1 || Math.abs(b - cj) > R + 1) { if (m) { this.group.remove(m); m.dispose(); } this.cells.delete(k); } }
    let built = 0;
    for (let rr = 0; rr <= R && built < 3; rr++) for (let a = -rr; a <= rr && built < 3; a++) for (let b = -rr; b <= rr && built < 3; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== rr || a * a + b * b > (R + 0.5) ** 2) continue;
      const k = (ci + a) + ',' + (cj + b); if (this.cells.has(k)) continue;
      if (isNaN(W.heightAt((ci + a + 0.5) * CS, (cj + b + 0.5) * CS))) continue;
      const m = this.build(ci + a, cj + b); this.cells.set(k, m); if (m) this.group.add(m); built++;
    }
  }
}
