// v6.1 waterfalls: an animated falling sheet with flowing streaks, a lip of white water, a churning plunge pool with expanding rings,
// rising spray and wet dark rocks. Everything animates in the shaders from the shared clock, so there is no per-frame JS.
import * as THREE from './three.module.min.js';
import { ENV } from './world.js';

const sheetM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: ENV.time, uSky: ENV.skyCol },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uSky;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){
      float x = vUv.x, y = vUv.y; float edge = smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);
      float s1 = n(vec2(x * 14.0, y * 6.0 + uTime * 3.2)), s2 = n(vec2(x * 31.0 + 3.0, y * 11.0 + uTime * 5.1)), s3 = n(vec2(x * 7.0 - 5.0, y * 3.0 + uTime * 2.2));
      float streak = s1 * 0.5 + s2 * 0.3 + s3 * 0.2;
      float top = smoothstep(0.82, 1.0, y), bot = smoothstep(0.25, 0.0, y);
      vec3 water = mix(vec3(0.62, 0.8, 0.88), vec3(0.97, 0.99, 1.0), smoothstep(0.35, 0.85, streak) + top * 0.6 + bot * 0.5);
      water = mix(water, uSky * 0.6 + 0.35, 0.18);
      float a = edge * (0.45 + 0.5 * streak) + top * 0.3 + bot * 0.4; a *= 0.92;
      gl_FragColor = vec4(water, clamp(a, 0.0, 0.95));
    }`,
});
const poolM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: ENV.time, uSky: ENV.skyCol },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec3 uSky;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main(){
      vec2 c = vUv - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard;
      float rings = 0.0; for (int i = 0; i < 3; i++) { float ph = fract(uTime * 0.45 + float(i) / 3.0); rings += smoothstep(0.08, 0.0, abs(r - ph)) * (1.0 - ph); }
      float churn = n(c * 18.0 + vec2(uTime * 1.3, -uTime)) * n(c * 9.0 - uTime * 0.7);
      float foam = smoothstep(0.55, 1.0, churn * 1.8) * (1.0 - r * 0.6) + smoothstep(0.55, 0.0, r) * 0.55;
      vec3 col = mix(vec3(0.16, 0.38, 0.42), vec3(0.95, 0.98, 0.99), clamp(foam + rings * 0.8, 0.0, 1.0));
      gl_FragColor = vec4(col, (1.0 - smoothstep(0.78, 1.0, r)) * (0.55 + 0.4 * foam));
    }`,
});
const sprayM = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { uTime: ENV.time },
  vertexShader: `attribute float aSeed; uniform float uTime; varying float vA;
    void main(){ float t = fract(uTime * 0.28 + aSeed); vec3 p = position; p.y += t * 7.0; p.x += sin(aSeed * 40.0 + t * 3.0) * t * 1.6; p.z += cos(aSeed * 33.0 + t * 3.0) * t * 1.6;
      vA = (1.0 - t) * smoothstep(0.0, 0.1, t) * 0.5; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (14.0 + t * 38.0) * (60.0 / max(8.0, -mv.z)); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: 'varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(0.93, 0.97, 1.0, vA * (1.0 - d * d)); }',
});
const rockM = new THREE.MeshLambertMaterial({ color: 0x4d4f4a });
const sheetG = new THREE.PlaneGeometry(1, 1, 1, 1), poolG = new THREE.PlaneGeometry(1, 1), rockG = new THREE.DodecahedronGeometry(1, 0);

// x,y,z: the lip of the fall; a: downhill heading; drop: height of the fall in metres; H: ground height lookup
export function makeFall(x, y, z, a, drop, H) {
  const g = new THREE.Group(), sa = Math.sin(a), ca = Math.cos(a), w = Math.max(4, Math.min(12, 3 + drop * 0.45)), base = y - drop;
  const sheet = new THREE.Mesh(sheetG, sheetM); sheet.scale.set(w, drop, 1); sheet.position.set(x + sa * 0.9, base + drop / 2, z + ca * 0.9); sheet.rotation.y = a; sheet.renderOrder = 6; g.add(sheet);
  // a second, narrower sheet slightly in front, offset in time by its own scale, gives depth to the fall
  const s2 = new THREE.Mesh(sheetG, sheetM); s2.scale.set(w * 0.6, drop * 0.96, 1); s2.position.set(x + sa * 1.3, base + drop / 2, z + ca * 1.3); s2.rotation.y = a; s2.renderOrder = 7; g.add(s2);
  const pr = Math.max(4, w * 0.9), px = x + sa * (1.8 + drop * 0.12), pz = z + ca * (1.8 + drop * 0.12), py = base + 0.1;
  const pool = new THREE.Mesh(poolG, poolM); pool.rotation.x = -Math.PI / 2; pool.scale.set(pr * 2, pr * 2, 1); pool.position.set(px, py, pz); pool.renderOrder = 5; g.add(pool);
  // rocks flanking the lip and around the pool
  let seed = x * 12.9 + z * 7.7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 9; i++) { const side = i < 4 ? -1 : 1, r = new THREE.Mesh(rockG, rockM), s = 0.7 + rnd() * 1.3; r.scale.set(s * 1.2, s * 0.8, s); r.position.set(x + Math.cos(a) * side * (w / 2 + 0.4 + rnd()) + sa * (rnd() - 0.2), y - rnd() * drop * 0.9 - 0.2, z - Math.sin(a) * side * (w / 2 + 0.4 + rnd()) + ca * (rnd() - 0.2)); r.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); r.castShadow = true; g.add(r); }
  for (let i = 0; i < 8; i++) { const an = rnd() * 6.28, rd = pr * (0.85 + rnd() * 0.3), r = new THREE.Mesh(rockG, rockM), s = 0.5 + rnd() * 0.9; r.scale.set(s, s * 0.7, s); r.position.set(px + Math.cos(an) * rd, py + 0.1, pz + Math.sin(an) * rd); r.rotation.set(rnd() * 3, rnd() * 3, 0); g.add(r); }
  // spray rising from the plunge pool
  const N = 90, pos = new Float32Array(N * 3), seeds = new Float32Array(N); for (let i = 0; i < N; i++) { const an = rnd() * 6.28, rd = rnd() * pr * 0.55; pos[i * 3] = px + Math.cos(an) * rd; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz + Math.sin(an) * rd; seeds[i] = rnd(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1)); const sp = new THREE.Points(sg, sprayM); sp.frustumCulled = false; sp.renderOrder = 8; g.add(sp);
  g.traverse(o => { if (o.geometry && o.geometry !== sg) o.userData.shared = true; });
  return g;
}
