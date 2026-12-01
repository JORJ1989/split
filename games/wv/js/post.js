// v5 post-processing: the scene renders into a multisampled HDR buffer, then one chain adds
// bloom (bright pass + four-level blur pyramid), filmic tone mapping, colour grading by time of day and weather,
// split toning, a soft vignette, subtle film grain, chromatic fringe at the frame edges, and output to sRGB.
import * as THREE from './three.module.min.js';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const oscene = new THREE.Scene(); oscene.add(quad); const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false;

const BRIGHT = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null }, uThresh: { value: 1.0 }, uKnee: { value: 0.6 } },
  fragmentShader: `uniform sampler2D tSrc; uniform float uThresh, uKnee; varying vec2 vUv;
  void main() { vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b));
    float s = clamp(l - uThresh + uKnee, 0.0, 2.0 * uKnee); s = s * s / (4.0 * uKnee + 1e-4);
    float w = max(s, l - uThresh) / max(l, 1e-4); gl_FragColor = vec4(min(c * w, vec3(40.0)), 1.0); }` });
const BLUR = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
  fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
  void main() { vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270;
    c += (texture2D(tSrc, vUv + uDir * 1.3846153).rgb + texture2D(tSrc, vUv - uDir * 1.3846153).rgb) * 0.3162162;
    c += (texture2D(tSrc, vUv + uDir * 3.2307692).rgb + texture2D(tSrc, vUv - uDir * 3.2307692).rgb) * 0.0702703;
    gl_FragColor = vec4(c, 1.0); }` });
const FINAL = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null },
    uBloom: { value: 0.6 }, uExpo: { value: 1.0 }, uSat: { value: 1.08 }, uContrast: { value: 1.06 }, uWarm: { value: 0.0 }, uVig: { value: 0.28 },
    uTime: { value: 0 }, uGrain: { value: 0.025 }, uFringe: { value: 0.0004 }, uRes: { value: new THREE.Vector2(1, 1) }, uShadowTint: { value: new THREE.Vector3(0.0, 0.01, 0.03) }, uSun: { value: new THREE.Vector3(0.5, 0.5, 0) }, uSunCol: { value: new THREE.Vector3(1, 0.85, 0.6) }, uSpeed: { value: 0 }, uSharp: { value: 0.35 }, uHiTint: { value: new THREE.Vector3(0.03, 0.015, -0.01) } },
  fragmentShader: `uniform sampler2D tSrc, tB0, tB1, tB2, tB3; uniform float uBloom, uExpo, uSat, uContrast, uVig, uTime, uGrain, uFringe; uniform vec2 uRes; uniform vec3 uShadowTint, uHiTint, uSun, uSunCol; uniform float uSpeed, uSharp; varying vec2 vUv;
  vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
  vec3 aces(vec3 c) { const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    c = I * c; c = RRTAndODTFit(c); c = O * c; return clamp(c, 0.0, 1.0); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main() {
    vec2 d = vUv - 0.5; float r2 = dot(d, d);
    vec3 c = vec3(texture2D(tSrc, vUv + d * uFringe * r2 * 8.0).r, texture2D(tSrc, vUv).g, texture2D(tSrc, vUv - d * uFringe * r2 * 8.0).b);
    // contrast-adaptive sharpening: restores crispness lost to MSAA resolve and texture filtering
    vec2 px = 1.0 / uRes;
    vec3 nb = texture2D(tSrc, vUv + vec2(px.x, 0.0)).rgb + texture2D(tSrc, vUv - vec2(px.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, px.y)).rgb + texture2D(tSrc, vUv - vec2(0.0, px.y)).rgb;
    vec3 hp = c - nb * 0.25; float lc = dot(c, vec3(0.333));
    c += clamp(hp, -0.25 * (lc + 0.05), 0.25 * (lc + 0.05)) * uSharp * 2.0;
    // speed blur: a radial streak toward the frame edges at highway speed, the centre stays sharp
    if (uSpeed > 0.01) { vec3 acc = c; float k = uSpeed * 0.035 * smoothstep(0.02, 0.25, r2);
      for (int i = 1; i <= 5; i++) acc += texture2D(tSrc, vUv - d * k * float(i) / 5.0).rgb;
      c = acc / 6.0; }
    // sun: soft atmospheric glare and light shafts that stream from the sun past ridgelines, trees and buildings
    if (uSun.z > 0.0) {
      vec2 sd = vUv - uSun.xy; sd.x *= uRes.x / uRes.y; float sdist = length(sd);
      vec3 sh = vec3(0.0); vec2 st = (uSun.xy - vUv) / 14.0; vec2 sp = vUv; float wgt = 1.0;
      for (int i = 0; i < 14; i++) { sp += st; vec3 bs = texture2D(tB1, sp).rgb; sh += bs * wgt; wgt *= 0.9; }
      c += sh * 0.06 * uSun.z * uSunCol;
      c += uSunCol * uSun.z * (exp(-sdist * 9.0) * 0.9 + exp(-sdist * 2.5) * 0.12);
    }
    vec3 b = texture2D(tB0, vUv).rgb * 0.5 + texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb * 0.9 + texture2D(tB3, vUv).rgb * 1.1;
    c += b * uBloom * 0.33;
    c = aces(c * uExpo / 0.6);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, uSat);
    c = toSRGB(clamp(c, 0.0, 1.0));
    float ls = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c += uShadowTint * (1.0 - smoothstep(0.0, 0.5, ls)) + uHiTint * smoothstep(0.5, 1.0, ls);   // split toning in display space
    c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);
    c *= 1.0 - uVig * smoothstep(0.12, 0.75, r2 * 2.2);
    c += (hash(vUv * uRes + uTime) - 0.5) * uGrain;
    gl_FragColor = vec4(c, 1.0); }` });

export class Post {
  constructor(renderer) {
    this.r = renderer; this.enabled = true; this.tune = {}; this.w = 0; this.h = 0; this.pr = 1;
    const isGL2 = renderer.capabilities.isWebGL2;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: isGL2 ? 4 : 0, depthBuffer: true });
    this.mips = []; for (let i = 0; i < 4; i++) this.mips.push([0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })));
    this.U = FINAL.uniforms;
  }
  setSize(w, h, pr) {
    this.w = w; this.h = h; this.pr = pr; const W = Math.max(4, Math.round(w * pr)), H = Math.max(4, Math.round(h * pr));
    this.main.setSize(W, H); this.U.uRes.value.set(W, H);
    this.mips.forEach((m, i) => { const s = 2 ** (i + 1); m.forEach(t => t.setSize(Math.max(2, W / s | 0), Math.max(2, H / s | 0))); });
  }
  pass(mat, target) { quad.material = mat; this.r.setRenderTarget(target); this.r.render(oscene, ocam); }
  render(scene, camera, env) {
    const r = this.r;
    if (!this.enabled) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const sz = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(); if (sz.x !== this.w || sz.y !== this.h || pr !== this.pr) this.setSize(sz.x, sz.y, pr);
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.main); r.render(scene, camera);
    // bloom pyramid
    const night = env.night || 0;
    BRIGHT.uniforms.tSrc.value = this.main.texture; BRIGHT.uniforms.uThresh.value = 1.2 - night * 0.3; this.pass(BRIGHT, this.mips[0][0]);
    for (let i = 0; i < 4; i++) {
      const [a, b] = this.mips[i];
      if (i > 0) { BLUR.uniforms.tSrc.value = this.mips[i - 1][0].texture; BLUR.uniforms.uDir.value.set(0, 0); this.pass(BLUR, a); }
      BLUR.uniforms.tSrc.value = a.texture; BLUR.uniforms.uDir.value.set(1 / a.width, 0); this.pass(BLUR, b);
      BLUR.uniforms.tSrc.value = b.texture; BLUR.uniforms.uDir.value.set(0, 1 / a.height); this.pass(BLUR, a);
    }
    const U = this.U; U.tSrc.value = this.main.texture; this.mips.forEach((m, i) => U['tB' + i].value = m[0].texture);
    // grade: warmer, more saturated golden hours; cooler, bluer nights; flatter and greyer in rain and fog
    const golden = env.golden || 0, grey = env.grey || 0;
    U.uExpo.value = r.toneMappingExposure * (1 - night * 0.18);
    U.uBloom.value = 0.3 + night * 0.35 + golden * 0.2;
    U.uSat.value = 1.08 + golden * 0.1 - grey * 0.18 - night * 0.1;
    U.uContrast.value = 1.04 - grey * 0.05;
    U.uShadowTint.value.set(-0.004, 0.0, 0.012 + night * 0.012);
    U.uHiTint.value.set(0.012 + golden * 0.03, 0.006 + golden * 0.012, -0.008 - golden * 0.01);
    U.uTime.value = (U.uTime.value + 0.618) % 100;
    U.uSpeed.value = env.speed || 0;
    // sun position on screen; strength fades as it nears or leaves the frame and as it sets
    if (env.sun && camera) {
      const v = this._v || (this._v = new THREE.Vector3());
      v.copy(env.sun).multiplyScalar(5000).add(camera.position).project(camera);
      const on = v.z < 1 && env.sun.y > -0.03 ? Math.max(0, 1 - Math.max(Math.abs(v.x), Math.abs(v.y)) * 0.75) * Math.min(1, (env.sun.y + 0.03) * 8) * (1 - (env.grey || 0)) : 0;
      U.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, on * (1 - night));
      U.uSunCol.value.set(1, 0.82 + 0.12 * Math.min(1, env.sun.y * 3), 0.55 + 0.35 * Math.min(1, env.sun.y * 3));
    } else U.uSun.value.z = 0;
    { const T = this.tune; U.uBloom.value *= T.bloom ?? 1; U.uExpo.value *= T.expo ?? 1; U.uSat.value += T.sat ?? 0; U.uContrast.value += T.con ?? 0;
      U.uVig.value = T.vig ?? 0.28; U.uGrain.value = T.grain ?? 0.025; U.uSharp.value = T.sharp ?? 0.35; U.uFringe.value = T.fringe ?? 0.0004;
      if (T.blur === 0) U.uSpeed.value = 0; if (T.shafts === 0) U.uSun.value.z = 0; }
    this.pass(FINAL, null);
    r.toneMapping = tm;
  }
}
