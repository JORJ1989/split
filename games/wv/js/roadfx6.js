// v6.2 road upgrades. Shader (on the road and paint materials): 1 fine aggregate speckle, 2 broad tonal patchwork, 3 tar-sealed crack network,
// 4 repair patches, 5 polished wheel paths, 6 oil drips in the wheel paths, 7 gritty edges, 8 lighter crown, 9 paving seams, 10 darker lane edges,
// 11 faded and chipped line paint, 12 sun-bleached paint. Geometry: 13 manhole covers, 14 storm grates at the kerb, 15 reflective road studs.
import * as THREE from './three.module.min.js';
import { MAT, TS, DRIVE } from './world.js';
import { HOOKS } from './life.js';

const FN = `
float rH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rH(i), rH(i + vec2(1.0, 0.0)), f.x), mix(rH(i + vec2(0.0, 1.0)), rH(i + vec2(1.0, 1.0)), f.x), f.y); }`;
function patch(mat, paint) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; varying vec2 vRU; varying float vRD;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vRP = position; ${paint ? 'vRU = vec2(0.5);' : 'vRU = uv;'} vRD = length((modelViewMatrix * vec4(position, 1.0)).xyz);`);
    const body = '{' + (paint ? `
      float nz = rN(vRP.xz * 2.3) * 0.5 + rN(vRP.xz * 7.1) * 0.5, chip = step(0.78, rN(vRP.xz * 5.7 + 3.0));
      diffuseColor.rgb *= 0.8 + 0.2 * nz;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45, chip * 0.7 * (1.0 - smoothstep(60.0, 140.0, vRD)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(1.02, 1.0, 0.96), 0.15);` : `
      float near = 1.0 - smoothstep(55.0, 150.0, vRD), u = vRU.x, v = vRU.y;
      float gr = rH(floor(vRP.xz * 9.0)); diffuseColor.rgb *= 1.0 + (gr - 0.5) * 0.13 * near;
      float pat = rN(vRP.xz * 0.06) * 0.6 + rN(vRP.xz * 0.19) * 0.4; diffuseColor.rgb *= 0.9 + 0.2 * pat;
      float lane = exp(-pow((u - 0.3) / 0.07, 2.0)) + exp(-pow((u - 0.7) / 0.07, 2.0));
      diffuseColor.rgb *= 1.0 - lane * 0.1 * near * (0.6 + 0.4 * rN(vRP.xz * 0.4));
      float oil = step(0.86, rN(vRP.xz * 0.55 + 11.0)) * lane; diffuseColor.rgb *= 1.0 - oil * 0.22 * near;
      float edge = smoothstep(0.1, 0.0, u) + smoothstep(0.9, 1.0, u); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.12 + vec3(0.03, 0.025, 0.01), edge * 0.5 * (0.5 + rN(vRP.xz * 3.0)));
      diffuseColor.rgb *= 1.0 - edge * 0.05;
      float crown = 1.0 - abs(u - 0.5) * 2.0; diffuseColor.rgb *= 1.0 + crown * crown * 0.035;
      vec2 cp = vRP.xz * 0.55 + vec2(rN(vRP.xz * 0.2) * 1.5); vec2 ci = floor(cp), cf = fract(cp); float md = 9.0;
      if (near > 0.01) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(rH(ci + g), rH(ci + g + 7.3)); float d = length(g + o - cf); md = min(md, d); }
      float crack = smoothstep(0.06, 0.0, abs(md - 0.5 * rN(ci * 0.37 + 2.0) - 0.22)) * step(0.62, rH(ci + 5.0)); diffuseColor.rgb *= 1.0 - crack * 0.28 * near;
      vec2 pc = vRP.xz / vec2(7.0, 11.0), pi = floor(pc), pf = fract(pc); float has = step(0.93, rH(pi + 1.7)); float inside = step(0.12, pf.x) * step(pf.x, 0.88) * step(0.15, pf.y) * step(pf.y, 0.85);
      diffuseColor.rgb *= 1.0 - has * inside * 0.14 * near; diffuseColor.rgb *= 1.0 - has * (1.0 - inside) * step(0.08, pf.x) * step(pf.x, 0.92) * step(0.1, pf.y) * step(pf.y, 0.9) * 0.06 * near;
      float seam = step(fract(v / 3.2), 0.014); diffuseColor.rgb *= 1.0 - seam * 0.1 * near;`) + '}';
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP; varying vec2 vRU; varying float vRD;${FN}`).replace('#include <color_fragment>', '#include <color_fragment>\n' + body);
  };
  mat.needsUpdate = true;
}
patch(MAT.road, false); if (MAT.line) patch(MAT.line, true);

// geometry
const cyl = new THREE.CylinderGeometry(0.45, 0.45, 0.03, 12), box = new THREE.BoxGeometry(1, 1, 1);
const mMan = new THREE.MeshLambertMaterial({ color: 0x2b2b2e }), mGrate = new THREE.MeshLambertMaterial({ color: 0x18181a }), mStud = new THREE.MeshLambertMaterial({ color: 0xfff1a8, emissive: 0x6a5a20 });
const tmp = new THREE.Matrix4(), qd = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
const h01 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
HOOKS.roadFx = (t, grp, H) => {
  const man = [], gra = [], stu = [];
  for (const p of t.pieces || []) {
    if (!p.pts || p.pts.length < 2 || !DRIVE.has(p.type) || p.bridge || p.tunnel || p.hw < 2.5) continue;
    const major = MAJOR.has(p.type); let acc = 0, nm = 20 + h01(p.pts[0][0], p.pts[0][1]) * 40, ng = 35 + h01(p.pts[0][1], p.pts[0][0]) * 50, ns = 6;
    for (let i = 0; i < p.pts.length - 1; i++) {
      const A = p.pts[i], B = p.pts[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.01) continue; const nx = -dz / L, nz = dx / L, ang = Math.atan2(dx, dz);
      while (acc + L >= nm) { const u = (nm - acc) / L, x = A[0] + dx * u, z = A[1] + dz * u, s = h01(x, z) > 0.5 ? 1 : -1; nm += 55 + h01(z, x) * 50; if (man.length < 500) man.push([x + nx * p.hw * 0.25 * s, z + nz * p.hw * 0.25 * s, 0]); }
      while (acc + L >= ng) { const u = (ng - acc) / L, x = A[0] + dx * u, z = A[1] + dz * u; ng += 70 + h01(x, z) * 60; for (const s of [1, -1]) if (gra.length < 600 && p.type !== 'service') gra.push([x + nx * (p.hw - 0.55) * s, z + nz * (p.hw - 0.55) * s, ang]); }
      if (major) while (acc + L >= ns) { const u = (ns - acc) / L, x = A[0] + dx * u, z = A[1] + dz * u; ns += 13; if (stu.length < 700 && x > 0 && z > 0 && x < TS && z < TS) stu.push([x, z, ang]); }
      acc += L;
    }
  }
  const put = (list, geo, mat, fn) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, j) => { const g = H(q[0], q[1]); fn(q, g); im.setMatrixAt(j, tmp); }); im.frustumCulled = false; im.userData.shared = true; grp.add(im); };
  put(man, cyl, mMan, (q, g) => tmp.compose(ps.set(q[0], g + 0.13, q[1]), qd.identity(), sc.set(1, 1, 1)));
  put(gra, box, mGrate, (q, g) => tmp.compose(ps.set(q[0], g + 0.13, q[1]), qd.setFromEuler(e.set(0, q[2], 0)), sc.set(0.5, 0.03, 0.95)));
  put(stu, box, mStud, (q, g) => tmp.compose(ps.set(q[0], g + 0.15, q[1]), qd.setFromEuler(e.set(0, q[2], 0)), sc.set(0.12, 0.05, 0.12)));
};
