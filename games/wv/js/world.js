// World streaming: z14 vector tiles + terrarium elevation, floating origin.
import * as THREE from './three.module.min.js';
import { makeBuildingTextures, atlasize } from './bldtex.js';

export const Z = 14, N = 1 << Z, K = 0.7771;
export const TS = 40075016.686 / N * K;          // metres per z14 tile (≈1900 m)
export const G = 64;                               // terrain cells per tile edge
export const CELL = TS / G;
const Q = 4096;
const CFG = Object.assign({
  tiles: 'tiles/14/{x}/{y}.json.gz',
  terrain: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  map: 'map.json.gz',
  xtra: 'xtra/14/{x}/{y}.json.gz', xtraIndex: 'xtra/index.json.gz',
  buildRadius: 2, nearRadius: 1, decoScale: 1,
}, window.KC_CONFIG || {});
export { CFG };
// shared environment state, updated every frame by main.js
export const ENV = { skyCol: { value: new THREE.Color(0x9ab4cc) }, time: { value: 0 }, night: 0, wind: 1, rain: 0, month: new Date().getMonth(), lit: { value: 0 }, snowCover: { value: 0 }, frost: { value: 0 }, cloudCov: { value: 0.4 }, wet: { value: 0 } };
// adds snow on upward-facing surfaces, morning frost and moving cloud shadows to a Lambert material
export function weatherize(mat, o = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, { uSnow: ENV.snowCover, uFrost: ENV.frost, uCov: ENV.cloudCov, uTime: ENV.time, uWet: ENV.wet, uSkyW: ENV.skyCol });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPw; varying vec3 vWNw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPw = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNw = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPw; varying vec3 vWNw; uniform float uSnow, uFrost, uCov, uTime, uWet; uniform vec3 uSkyW;\nfloat wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float up = clamp(vWNw.y, 0., 1.), sn = uSnow * ${(o.snow ?? 1).toFixed(2)} * smoothstep(${(o.lo ?? 0.72).toFixed(2)}, ${(o.hi ?? 0.92).toFixed(2)}, up) * (0.75 + 0.25 * wn(vWPw.xz * 0.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), clamp(sn * 1.3, 0., 0.92));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.84, 0.9), uFrost * ${(o.frost ?? 0).toFixed(2)} * up * (0.6 + 0.4 * wn(vWPw.xz * 2.)));
        ${o.puddles ? 'float pd = smoothstep(0.62, 0.7, wn(vWPw.xz * 0.15)) * uWet; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.42, 0.5), pd * 0.55);' : ''}
        ${o.puddles ? 'float wf = pow(1.0 - abs(dot(normalize(cameraPosition - vWPw), vWNw)), 5.0); diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.25 * uWet), uSkyW * 0.9, clamp(wf * uWet * (0.55 + pd * 0.4), 0.0, 0.7));' : ''}
        ${o.clouds ? 'vec2 cp = vWPw.xz / 2600. + vec2(uTime * .004, uTime * .0015); float cn = wn(cp) * .5 + wn(cp * 2.03) * .25 + wn(cp * 4.1) * .125; diffuseColor.rgb *= 1. - 0.38 * smoothstep(1. - uCov, 1. - uCov + .28, cn + .06) * step(0.05, uCov);' : ''}`);
  };
  mat.needsUpdate = true; return mat;
}

export const lonlatToTile = (lon, lat, z = Z) => {
  const n = 2 ** z, r = lat * Math.PI / 180;
  return [(lon + 180) / 360 * n, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n];
};
export const tileToLonLat = (fx, fy, z = Z) => {
  const n = 2 ** z, lon = fx / n * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * fy / n))) * 180 / Math.PI;
  return [lon, lat];
};

const JSONC = new Map(); // in-flight and finished requests for the few big shared files (atlas, indexes, map meta), so nothing is fetched twice
export function loadJSON(url) { if (url && !/\/14\//.test(url)) { let p = JSONC.get(url); if (!p) { p = loadJSON0(url); JSONC.set(url, p); p.then(v => { if (v === null) JSONC.delete(url); }); } return p; } return loadJSON0(url); }
async function loadJSON0(url) {
  try {
    const r = await fetch(url); if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    let text;
    if (buf[0] === 0x1f && buf[1] === 0x8b) {
      const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(s).text();
    } else text = new TextDecoder().decode(buf);
    return JSON.parse(text);
  } catch (e) { console.warn('load failed', url, e); return null; }
}
const terrCache = new Map();
export function loadTerrain(z, x, y) {
  const key = `${z}/${x}/${y}`;
  if (terrCache.has(key)) return terrCache.get(key);
  const p = new Promise(res => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536);
        for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
        res(h);
      } catch (e) { res(null); }
    };
    // v4 fix: a self-hosted terrain folder that lacks a tile used to leave that area at sea level (whole towns under water);
    // now a missing tile falls back to the public elevation tiles before giving up
    const AWS = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', url = u => u.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    img.onerror = () => { if (img.dataset.fb || CFG.terrain === AWS) return res(null); img.dataset.fb = 1; img.src = url(AWS); };
    img.src = url(CFG.terrain);
  });
  terrCache.set(key, p);
  if (terrCache.size > 400) terrCache.delete(terrCache.keys().next().value);
  return p;
}

// ---------- style tables ----------
export const RT = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street', 'road',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'track', 'footway', 'path', 'cycleway', 'pedestrian', 'steps', 'bridleway'];
const RS = {
  motorway: [12, 0x46443f, 7], trunk: [10, 0x46443f, 6], primary: [9, 0x42403d, 5], secondary: [8, 0x403e3b, 4], tertiary: [7, 0x3e3c3a, 3],
  residential: [6, 0x3d3b39, 2], unclassified: [6, 0x45413b, 2], road: [6, 0x45413b, 2], living_street: [5, 0x4a4743, 2], service: [3.8, 0x55524d, 1],
  motorway_link: [6.5, 0x46443f, 5], trunk_link: [6.5, 0x46443f, 5], primary_link: [6, 0x42403d, 4], secondary_link: [6, 0x403e3b, 4], tertiary_link: [6, 0x3e3c3a, 3],
  track: [3.2, 0x7d6a4c, 0], footway: [2, 0xa9a59c, 0], path: [1.6, 0x8f7c5c, 0], cycleway: [2, 0x8d6a5e, 0], pedestrian: [5, 0xa9a39a, 1], steps: [2, 0x9c978e, 0], bridleway: [1.8, 0x8f7c5c, 0],
};
export const DRIVE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'road', 'living_street', 'service',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'track']);
export const WALK = new Set(['footway', 'path', 'cycleway', 'pedestrian', 'steps', 'bridleway']);
export const roadStyle = t => RS[t] || RS.road;
export const PROPS = ['sig', 'stop', 'yield', 'xing', 'bus', 'lamp', 'mile', 'bench', 'picnic', 'bin', 'mailbox', 'fountain', 'water', 'bikes', 'phone', 'vend', 'hydrant', 'play', 'fire', 'tree',
  'pylon', 'upole', 'wind', 'solar', 'wtower', 'mast', 'well', 'silo', 'flag', 'lighthouse', 'tank', 'chimney', 'windmill', 'billboard', 'memorial', 'camp', 'view', 'art', 'gate', 'rxing'];
const col = h => new THREE.Color(h);
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export { rnd };

// ---------- procedural textures ----------
function canvasTex(w, h, draw, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const noise = (x, w, h, a, b, n) => { for (let i = 0; i < n; i++) { const v = a + Math.random() * (b - a); x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } };
const TEX = {
  // upper floors: 4x4 windows per tile, one floor per row
  window: canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#5d6670'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) x.fillRect(c * 32 + 8, r * 32 + 9, 16, 15); x.fillStyle = 'rgba(0,0,0,.12)'; for (let r = 0; r < 4; r++) x.fillRect(0, r * 32 + 28, 128, 2); }),
  // emissive pattern: a random subset of the same windows lit warm
  windowLit: canvasTex(128, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (Math.random() < 0.45) { x.fillStyle = Math.random() < 0.7 ? '#ffd890' : '#cfe4ff'; x.fillRect(c * 32 + 8, r * 32 + 9, 16, 15); } }),
  // brick walls with windows
  brick: canvasTex(128, 128, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(0,0,0,.10)'; for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++) x.fillRect(c * 16 + (r % 2) * 8, r * 4, 15, 1); x.fillStyle = '#4a4f56'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) x.fillRect(c * 32 + 10, r * 32 + 8, 12, 17); }),
  // storefront ground floor: big glass, door, sign band
  store: canvasTex(128, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#2c3a44'; x.fillRect(6, 18, 52, 40); x.fillRect(70, 18, 52, 40); x.fillStyle = '#1b2228'; x.fillRect(58, 26, 12, 32); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 4, 128, 10); }),
  storeLit: canvasTex(128, 64, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffe2a8'; x.fillRect(6, 18, 52, 40); x.fillRect(70, 18, 52, 40); x.fillStyle = '#fff3d0'; x.fillRect(0, 4, 128, 10); }),
  // corrugated metal for warehouses and factories
  metal: canvasTex(64, 64, (x) => { for (let i = 0; i < 64; i++) { const v = 200 + (i % 4 < 2 ? 40 : 0); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 64); } x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, 62, 64, 2); }),
  // glass curtain wall
  glass: canvasTex(64, 64, (x) => { x.fillStyle = '#9fb8cc'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d8e4ee'; for (let i = 0; i < 64; i += 16) { x.fillRect(i, 0, 2, 64); x.fillRect(0, i, 64, 2); } }),
  glassLit: canvasTex(64, 64, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (Math.random() < 0.5) { x.fillStyle = '#ffe9b8'; x.fillRect(c * 16 + 2, r * 16 + 2, 14, 14); } }),
  // wood siding for houses
  siding: canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < 64; i += 4) x.fillRect(0, i, 64, 1); x.fillStyle = '#4f5a63'; x.fillRect(10, 16, 14, 18); x.fillRect(40, 16, 14, 18); x.fillStyle = '#fff'; x.fillRect(16, 16, 2, 18); x.fillRect(46, 16, 2, 18); }),
  asphalt: canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); noise(x, w, h, 150, 255, 900); }),
  ground: canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); noise(x, w, h, 120, 255, 2600); }),
  roof: canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 64; i += 6) x.fillRect(0, i, 64, 2); noise(x, w, h, 160, 255, 300); }),
};
export { TEX };

// ---------- shared materials ----------
const windLit = m => { m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0; return m; };
export const MAT = {
  terrain: new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.ground, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }),
  road: new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.asphalt, side: THREE.DoubleSide }),
  line: new THREE.MeshBasicMaterial({ vertexColors: true }),
  rail: new THREE.MeshLambertMaterial({ color: 0x6b6158 }),
  steel: new THREE.MeshPhongMaterial({ color: 0x8a8d90, shininess: 60 }),
  bridge: new THREE.MeshLambertMaterial({ color: 0xb9b3a6, side: THREE.DoubleSide }),
  girder: new THREE.MeshLambertMaterial({ color: 0x8f8a80, side: THREE.DoubleSide }),
  pier: new THREE.MeshLambertMaterial({ color: 0x9d968a }),
  wood: new THREE.MeshLambertMaterial({ color: 0x8e3b2a, side: THREE.DoubleSide }),
  wall: windLit(new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.window, emissiveMap: TEX.windowLit })),
  brick: windLit(new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.brick, emissiveMap: TEX.windowLit })),
  store: windLit(new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.store, emissiveMap: TEX.storeLit })),
  siding: windLit(new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.siding, emissiveMap: TEX.windowLit })),
  metal: new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.metal }),
  glass: windLit(new THREE.MeshPhongMaterial({ vertexColors: true, map: TEX.glass, emissiveMap: TEX.glassLit, shininess: 120, specular: 0xc8d8e8 })),
  plain: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  truss: new THREE.MeshLambertMaterial({ color: 0x5a6a78, side: THREE.DoubleSide }),
  roof: new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.roof, side: THREE.DoubleSide }),
  water: new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xfff1cf, shininess: 90, transparent: true, opacity: 0.9 }),
};
export const LIT_MATS = [MAT.wall, MAT.brick, MAT.store, MAT.siding, MAT.glass];
// v4: facade and roof atlases (four styles each) with bump maps; style picked per building via attribute fv
const BT = makeBuildingTextures();
for (const k of ['wall', 'brick', 'store', 'siding', 'glass', 'metal']) MAT[k].side = THREE.DoubleSide;
for (const [k, a, bs] of [['wall', BT.wall, 1.4], ['brick', BT.brick, 1.6], ['store', BT.store, 1.2], ['siding', BT.siding, 1.2], ['glass', BT.glass, 0.5], ['metal', BT.metal, 1.6], ['roof', BT.roof, 1.5]]) {
  const m = MAT[k]; m.map = a.map; if (m.emissiveMap) m.emissiveMap = a.lit; m.bumpMap = a.bump; m.bumpScale = bs; atlasize(m); m.needsUpdate = true;
}
// v5: by day, window panes pick up a reflection of the sky, stronger at glancing angles; it fades as the lights come on
for (const k of ['wall', 'brick', 'store', 'siding', 'glass']) {
  const m = MAT[k], prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r); sh.uniforms.uSkyCol = ENV.skyCol;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkyCol;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float wm = clamp(dot(atlT(emissiveMap, vEmissiveMapUv).rgb, vec3(0.45)), 0.0, 1.0);
        float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0), dayW = 1.0 - clamp(emissive.r * 2.0, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSkyCol * 0.85, wm * (${k === 'glass' ? '0.2' : '0.3'} + 0.5 * fr) * dayW); }`);
  };
  m.needsUpdate = true;
}
// animated water (v6.1): layered swells and ripples, whitecaps, sun glitter, sky reflection with Fresnel, shallow turquoise near the
// shore with drifting foam bands, rain rings, and ice on lakes when the ground is snowy
MAT.water.onBeforeCompile = sh => {
  sh.uniforms.uTime = ENV.time; sh.uniforms.uSnow = ENV.snowCover; sh.uniforms.uWet = ENV.wet; sh.uniforms.uSkyCol = ENV.skyCol;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vInfo; attribute vec2 aInfo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position; vInfo = aInfo;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uTime; uniform vec3 uSkyCol; uniform float uSnow; uniform float uWet; varying vec3 vWP; varying vec2 vInfo;
    float wH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1.0, 0.0)), f.x), mix(wH(i + vec2(0.0, 1.0)), wH(i + vec2(1.0, 1.0)), f.x), f.y); }
    float wF(vec2 p) { return wN(p) * 0.5 + wN(p * 2.03 + 7.1) * 0.25 + wN(p * 4.1 + 3.3) * 0.125; }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    float dist = length(vViewPosition), near = clamp(90.0 / dist, 0.0, 1.0), far = clamp(dist / 900.0, 0.0, 1.0);
    float ice = (vInfo.y > 0.5 ? smoothstep(0.7, 0.95, uSnow) : 0.0);
    vec2 P = vWP.xz, g = vec2(0.0);
    // domain-warped swells so the wave pattern never looks like a grid
    vec2 Pw = P + vec2(wF(P * 0.02 + uTime * 0.03), wF(P * 0.02 - uTime * 0.025)) * 6.0;
    vec2 d1 = vec2(0.82, 0.57), d2 = vec2(-0.37, 0.93), d3 = vec2(0.97, -0.24), d4 = vec2(-0.71, -0.70), d5 = vec2(0.28, 0.96), d6 = vec2(-0.94, 0.33), d7 = vec2(0.55, -0.83), d8 = vec2(-0.2, -0.98);
    g += d1 * cos(dot(Pw, d1) * 0.09 + uTime * 0.6) * 0.7;
    g += d2 * cos(dot(Pw, d2) * 0.15 + uTime * 0.85) * 0.55;
    g += d7 * cos(dot(Pw, d7) * 0.27 + uTime * 1.1) * 0.45;
    g += (d3 * cos(dot(Pw, d3) * 0.43 + uTime * 1.6) * 0.4 + d4 * cos(dot(Pw, d4) * 0.61 + uTime * 1.9) * 0.35) * (0.35 + 0.65 * near);
    g += (d5 * cos(dot(Pw, d5) * 1.37 + uTime * 2.7) * 0.3 + d6 * cos(dot(Pw, d6) * 1.91 + uTime * 3.1) * 0.25 + d8 * cos(dot(Pw, d8) * 2.9 + uTime * 3.7) * 0.18) * near;
    float wind = 0.5 + 0.5 * wN(P * 0.01 + uTime * 0.02);
    // rain rings
    float rain = clamp(uWet * 1.4, 0.0, 1.0) * near;
    if (rain > 0.02 && near > 0.25) { vec2 cp = P * 0.55, ci = floor(cp), cf = fract(cp) - 0.5; float ph = fract(uTime * 0.9 + wH(ci) * 6.0), rr = length(cf - (vec2(wH(ci + 3.1), wH(ci + 9.7)) - 0.5) * 0.5); float ring = smoothstep(0.07, 0.0, abs(rr - ph * 0.5)) * (1.0 - ph); g += normalize(cf + 0.001) * ring * 3.5 * rain; }
    g *= (1.0 - ice * 0.9);
    normal = normalize(normal + (viewMatrix * vec4(g.x * 0.06 * (0.8 + 0.5 * wind), 0.0, g.y * 0.06 * (0.8 + 0.5 * wind), 0.0)).xyz);
    float day = clamp(dot(uSkyCol, vec3(0.33)) * 1.9, 0.0, 1.0);
    // shallow water near shores turns clear turquoise, deeper water darker and bluer
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.85, 1.05, 1.1) + vec3(0.02, 0.08, 0.07), clamp(vInfo.x * 0.55, 0.0, 0.55));
    diffuseColor.rgb *= 0.92 + 0.16 * wF(P * 0.004 + 4.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.88, 0.93), ice);
    // whitecaps on wind-driven crests (open water) and drifting foam bands along every shore
    float crest = smoothstep(0.62, 0.9, wF(Pw * 0.33 + uTime * vec2(0.22, 0.17))) * near * (vInfo.y > 0.5 ? 0.5 : 0.18) * wind * (1.0 - ice);
    float band = vInfo.x * smoothstep(0.35, 0.8, wF(P * 0.9 + vec2(uTime * 0.25, -uTime * 0.2))) * (0.5 + 0.5 * sin(vInfo.x * 8.0 - uTime * 1.2));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 0.98), clamp(crest + band * 0.55, 0.0, 0.75));`)
    .replace('#include <opaque_fragment>', `float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
    // sky reflection carries a soft horizon gradient and drifting cloud smudges
    float cl = smoothstep(0.45, 0.8, wF(vWP.xz * 0.012 + uTime * 0.01));
    vec3 refl = uSkyCol * (0.75 + 0.25 * fres) + (vec3(0.9, 0.93, 0.97) * 0.18 * cl) * day;
    outgoingLight = mix(outgoingLight, refl, fres * 0.7 * (1.0 - ice * 0.6));
    // sun glitter: tiny moving sparkles where the surface faces the light
    float sp = step(0.987, wH(floor(vWP.xz * 3.0 + vec2(uTime * 0.6, uTime * 0.4)) + floor(uTime * 2.0))) * near * day * (1.0 - ice);
    outgoingLight += vec3(1.0, 0.96, 0.86) * sp * 0.9;
    outgoingLight = mix(outgoingLight, outgoingLight * 0.7 + vec3(0.04, 0.05, 0.06), far * 0.2);
    diffuseColor.a = mix(diffuseColor.a, 1.0, max(fres, ice));
    #include <opaque_fragment>`);
};
// ground detail texture tiles seamlessly per tile (48 repeats per tile)
MAT.terrain.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = position.xz / ' + (TS / 48).toFixed(3) + ';\n#endif');
  // v5: break up texture repetition: the ground texture is blended with a rotated, larger copy of itself by a noise mask,
  // and a broad, slow brightness and hue variation runs across fields and hillsides
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
    vec2 ruv = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.43 + vec2(0.37, 0.11);
    float bm = smoothstep(0.35, 0.65, wn(vWPw.xz * 0.045) * 0.7 + wn(vWPw.xz * 0.17) * 0.3);
    vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, ruv), bm);
    float mac = wn(vWPw.xz * 0.006) * 0.6 + wn(vWPw.xz * 0.021) * 0.4;
    sampledDiffuseColor.rgb *= 0.86 + 0.28 * mac;
    sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sampledDiffuseColor.rgb * vec3(1.06, 1.0, 0.86), smoothstep(0.55, 0.8, wn(vWPw.xz * 0.004 + 9.0)));
    diffuseColor *= sampledDiffuseColor;
  #endif`);
};
weatherize(MAT.terrain, { frost: 1, clouds: true }); weatherize(MAT.roof, { lo: 0.55, hi: 0.8 }); weatherize(MAT.road, { snow: 0.35, puddles: true, clouds: true }); weatherize(MAT.plain, { snow: 0.8, clouds: true });

// cover codes: 0 none 1 water 2 forest 3 park 4 farm 5 urban 6 parking 7 sand 8 cemetery 9 golf 10 orchard 11 vineyard
// 12 industrial 13 commercial 14 residential 15 wetland 16 quarry/rock 17 sports pitch 18 construction 19 meadow
const COVC = [[0x7f8a4a, 0x9a8e55], [0x8a7a5c, 0x8a7a5c], [0x45462a, 0x56502c], [0x6f8a3e, 0x82964a], [0xb39a5a, 0x9c8c4a], [0x8c877c, 0x7f7a70], [0x6a6762, 0x5f5c57], [0xd8c89a, 0xc9b98a],
  [0x6f8f4a, 0x7c9a52], [0x5fa040, 0x78b450], [0x7a8a3a, 0x6a7a30], [0x8a8a3a, 0x7a6a3a], [0x8a8680, 0x7a7670], [0x9a948a, 0x8c867c], [0x7e9050, 0x8a9a5a], [0x6a7040, 0x5a6236],
  [0x9a948a, 0x847e74], [0x5e9a3c, 0x6aa848], [0x9a7a54, 0x8a6a48], [0x9aa050, 0x8a9448]].map(([a, b]) => [col(a), col(b)]);
const LITTER = col(0x8a5a2e), GREENUP = col(0x6aa83a), DORMANT = col(0xa8986a), PLOWED = col(0x6a5038);
const ROCK = col(0x7c7468), SNOW = col(0xf2f4f6), MUD = col(0x7a6a4a), STRATA = col(0x8a7c6a), FIELD2 = col(0x8a7a40);
export { COVC };

// ---------- tile ----------
// v4 overlay of extra real-world features: an index of which tiles have one, loaded once
let XIP = null;
function xtraIndex() { if (!XIP) XIP = (CFG.xtraIndex ? loadJSON(CFG.xtraIndex) : Promise.resolve(null)).then(a => new Set(a || [])); return XIP; }
const TILEIDX = CFG.meta ? loadJSON(CFG.meta).then(m => { if (m && m.index) CFG.tileSet = new Set(m.index); }) : Promise.resolve(); // custom packs list their tiles, so empty areas are not requested
export class Tile {
  constructor(tx, ty) { this.tx = tx; this.ty = ty; this.key = tx + ',' + ty; this.status = 'new'; this.level = 0; }
  async load() {
    this.status = 'loading'; await TILEIDX;
    const [data, hgt, x4] = await Promise.all([
      (CFG.tileSet && !CFG.tileSet.has(this.key)) ? Promise.resolve(null) : loadJSON(CFG.tiles.replace('{x}', this.tx).replace('{y}', this.ty)),
      loadTerrain(Z, this.tx, this.ty),
      xtraIndex().then(s => s.has(this.key) ? loadJSON(CFG.xtra.replace('{x}', this.tx).replace('{y}', this.ty)) : null),
    ]);
    this.x4 = x4 || null;
    this.data = data || {};
    this.raw = hgt; // 256x256 or null
    this.cover = new Uint8Array(G * G);
    if (this.data.c) { const c = this.data.c; let o = 0; for (let i = 0; i < c.length; i += 2) { this.cover.fill(c[i], o, o + c[i + 1]); o += c[i + 1]; } }
    const [lon, lat] = tileToLonLat(this.tx + 0.5, this.ty + 0.5); this.lon = lon; this.lat = lat;
    this.status = 'loaded';
  }
}
export class World {
  constructor(scene) {
    this.scene = scene; this.tiles = new Map(); this.ox = 0; this.oy = 0;
    this.root = new THREE.Group(); scene.add(this.root);
    this.queue = []; this.center = [0, 0]; this.listeners = [];
    this.ov = new Overview(this);
  }
  get(tx, ty) { return this.tiles.get(tx + ',' + ty); }
  // local coords <-> global tile fractions
  toLocal(fx, fy) { return [(fx - this.ox) * TS, (fy - this.oy) * TS]; }
  toGlobal(x, z) { return [x / TS + this.ox, z / TS + this.oy]; }
  setOrigin(ox, oy) {
    const dx = (this.ox - ox) * TS, dz = (this.oy - oy) * TS;
    this.ox = ox; this.oy = oy;
    for (const t of this.tiles.values()) if (t.group) t.group.position.set((t.tx - ox) * TS, 0, (t.ty - oy) * TS);
    this.ov.rebase();
    for (const f of this.listeners) f(dx, dz);
    return [dx, dz];
  }
  // height of terrain at local coords; NaN if unknown
  heightAt(x, z) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy, tx = Math.floor(fx), ty = Math.floor(fy);
    const t = this.get(tx, ty); if (!t || !t.hg) return NaN;
    return tileH(t, (fx - tx) * G, (fy - ty) * G);
  }
  coverAt(x, z) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy, tx = Math.floor(fx), ty = Math.floor(fy);
    const t = this.get(tx, ty); if (!t || !t.cover) return 0;
    const i = Math.min(G - 1, ((fx - tx) * G) | 0), j = Math.min(G - 1, ((fy - ty) * G) | 0);
    return t.cover[j * G + i];
  }
  waterLevelAt(x, z) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy, tx = Math.floor(fx), ty = Math.floor(fy);
    const t = this.get(tx, ty); if (!t || !t.wl) return NaN;
    const i = Math.min(G - 1, ((fx - tx) * G) | 0), j = Math.min(G - 1, ((fy - ty) * G) | 0);
    return t.wl[j * G + i];
  }
  // drivable surface: terrain or bridge deck within reach of cy
  surface(x, z, cy) {
    let y = this.heightAt(x, z), deck = false;
    if (isNaN(y)) return { y: NaN, deck };
    y += 0.12;
    if (this.floorAt) { const f = this.floorAt(x, z, cy); if (f !== null && f === f) return { y: f, deck: true }; }
    const fx = x / TS + this.ox, fy = z / TS + this.oy;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const t = this.get(Math.floor(fx) + dx, Math.floor(fy) + dy); if (!t || !t.decks) continue;
      const lx = x - (t.tx - this.ox) * TS, lz = z - (t.ty - this.oy) * TS;
      for (const s of t.decks) {
        if (lx < s.minx || lx > s.maxx || lz < s.minz || lz > s.maxz) continue;
        const r = segDist(lx, lz, s.ax, s.az, s.bx, s.bz); if (r.d > s.hw + 0.8) continue;
        const dyy = s.ay + (s.by - s.ay) * r.t;
        if (dyy > y && dyy <= cy + 2.2) { y = dyy; deck = true; }
      }
    }
    return { y, deck };
  }
  // nearest road piece (local coords) among loaded tiles
  nearestRoad(x, z, filter) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy; let best = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const t = this.get(Math.floor(fx) + dx, Math.floor(fy) + dy); if (!t || !t.rgrid) continue;
      const lx = x - (t.tx - this.ox) * TS, lz = z - (t.ty - this.oy) * TS;
      const cell = t.rgrid.get(((lx / 50) | 0) * 1000 + ((lz / 50) | 0)); if (!cell) continue;
      for (const s of cell) {
        if (filter && !filter(s.road)) continue;
        const r = segDist(lx, lz, s.ax, s.az, s.bx, s.bz);
        if (!best || r.d < best.d) best = { d: r.d, road: s.road, seg: s, x: r.x + (t.tx - this.ox) * TS, z: r.z + (t.ty - this.oy) * TS, tile: t };
      }
    }
    return best;
  }
  // building collision: push circle out of walls
  collide(x, z, rad, y) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy; let nx = x, nz = z, hit = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const t = this.get(Math.floor(fx) + dx, Math.floor(fy) + dy); if (!t) continue;
      const ox = (t.tx - this.ox) * TS, oz = (t.ty - this.oy) * TS;
      if (t.solids && t.solids.length) { // v6 round objects: trees, rocks, poles
        if (!t.sgrid) { t.sgrid = new Map(); for (const s of t.solids) { const k = ((s[0] / 16) | 0) * 1000 + ((s[1] / 16) | 0); let a = t.sgrid.get(k); if (!a) t.sgrid.set(k, a = []); a.push(s); } }
        const lx = nx - ox, lz = nz - oz, gi = (lx / 16) | 0, gj = (lz / 16) | 0;
        for (let i = gi - 1; i <= gi + 1; i++) for (let j = gj - 1; j <= gj + 1; j++) { const a = t.sgrid.get(i * 1000 + j); if (!a) continue;
          for (const s of a) { if (y > s[3] + 0.5) continue; const ddx = lx - s[0], ddz = lz - s[1], d = Math.hypot(ddx, ddz), R = s[2] + rad; if (d < R) { const ex = ddx / (d || 1), ez = ddz / (d || 1); nx = ox + s[0] + ex * R; nz = oz + s[1] + ez * R; hit = [ex, ez]; } } }
      }
      if (!t.bgrid) continue;
      const cell = t.bgrid.get((((nx - ox) / 16) | 0) * 1000 + (((nz - oz) / 16) | 0)); if (!cell) continue;
      for (const s of cell) {
        if (y > s[4] + 0.5) continue;
        const r = segDist(nx - ox, nz - oz, s[0], s[1], s[2], s[3]);
        if (r.d < rad) {
          const ex = (nx - ox - r.x) / (r.d || 1), ez = (nz - oz - r.z) / (r.d || 1);
          nx = ox + r.x + ex * rad; nz = oz + r.z + ez * rad; hit = [ex, ez];
        }
      }
    }
    if (this.extraSegs && this.extraSegs.length) for (const s of this.extraSegs) {
      if (y > s[4] + 0.5) continue;
      const r = segDist(nx, nz, s[0], s[1], s[2], s[3]);
      if (r.d < rad) { const ex = (nx - r.x) / (r.d || 1), ez = (nz - r.z) / (r.d || 1); nx = r.x + ex * rad; nz = r.z + ez * rad; hit = [ex, ez]; }
    }
    return { x: nx, z: nz, hit };
  }
  // stream tiles around a local point
  update(x, z) {
    const fx = x / TS + this.ox, fy = z / TS + this.oy, cx = Math.floor(fx), cy = Math.floor(fy);
    this.center = [cx, cy];
    const R = CFG.buildRadius, LR = R + 1;
    for (let dx = -LR; dx <= LR; dx++) for (let dy = -LR; dy <= LR; dy++) {
      const k = (cx + dx) + ',' + (cy + dy);
      if (!this.tiles.has(k)) { const t = new Tile(cx + dx, cy + dy); this.tiles.set(k, t); t.load(); }
    }
    for (const t of [...this.tiles.values()]) {
      const d = Math.max(Math.abs(t.tx - cx), Math.abs(t.ty - cy));
      if (d > LR + 1) { this.dispose(t); this.tiles.delete(t.key); continue; }
      const want = d <= CFG.nearRadius ? 2 : d <= R ? 1 : 0;
      if (t.status === 'loaded' && want > 0 && this.neighborsLoaded(t)) { t.status = 'ready'; this.prepare(t); }
      if (t.status === 'built' && want !== t.level) { t.wantLevel = want; if (!this.queue.includes(t)) this.queue.push(t); }
      if (t.status === 'ready' && want > 0 && !this.queue.includes(t)) { t.wantLevel = want; this.queue.push(t); }
    }
    // build nearest first, one per call
    this.queue.sort((a, b) => Math.max(Math.abs(a.tx - cx), Math.abs(a.ty - cy)) - Math.max(Math.abs(b.tx - cx), Math.abs(b.ty - cy)));
    const t = this.queue.shift();
    if (t && this.tiles.has(t.key)) {
      const d = Math.max(Math.abs(t.tx - cx), Math.abs(t.ty - cy));
      t.wantLevel = d <= CFG.nearRadius ? 2 : d <= R ? 1 : 0;
      this.build(t);
    }
    this.ov.update(fx, fy);
  }
  neighborsLoaded(t) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const n = this.get(t.tx + dx, t.ty + dy); if (!n || (n.status !== 'loaded' && n.status !== 'ready' && n.status !== 'built')) return false;
    }
    return true;
  }
  ready(x, z) { const h = this.heightAt(x, z); return !isNaN(h); }
  // terrain grid (65x65) with seamless edges taken from neighbours, water levels, carving
  prepare(t) {
    const raw = (tt, px, py) => tt && tt.raw ? tt.raw[Math.min(255, Math.max(0, py)) * 256 + Math.min(255, Math.max(0, px))] : 0;
    const g = new Float32Array(65 * 65);
    const r = this.get(t.tx + 1, t.ty), b = this.get(t.tx, t.ty + 1), rb = this.get(t.tx + 1, t.ty + 1);
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      let src = t, px = i * 4, py = j * 4;
      if (i === G && j === G) { src = rb; px = 0; py = 0; } else if (i === G) { src = r; px = 0; } else if (j === G) { src = b; py = 0; }
      if (!src || !src.raw) { src = t; px = Math.min(px, 255); py = Math.min(py, 255); }
      g[j * 65 + i] = raw(src, px, py);
    }
    // water: cover cells + sea + lake erie
    const [lon, lat] = tileToLonLat(t.tx + 0.5, t.ty + 0.5);
    const erie = lat > 41.35 && lat < 42.95 && lon > -83.6 && lon < -78.8;
    const wl = new Float32Array(G * G).fill(NaN); let anyW = false;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const a = g[j * 65 + i], b2 = g[j * 65 + i + 1], c = g[(j + 1) * 65 + i], d = g[(j + 1) * 65 + i + 1];
      const mn = Math.min(a, b2, c, d), mx = Math.max(a, b2, c, d);
      if (t.cover[j * G + i] === 1) { wl[j * G + i] = mn + 0.35; anyW = true; }
      else if (mx < 0.4) { wl[j * G + i] = 0.3; anyW = true; }
      else if (erie && mx < 174.3 && mn < 174.05) { wl[j * G + i] = 174.1; anyW = true; }
    }
    // carve interior vertices whose 4 cells are all water
    if (anyW) for (let j = 1; j < G; j++) for (let i = 1; i < G; i++) {
      const c0 = wl[(j - 1) * G + i - 1], c1 = wl[(j - 1) * G + i], c2 = wl[j * G + i - 1], c3 = wl[j * G + i];
      if (c0 === c0 && c1 === c1 && c2 === c2 && c3 === c3) g[j * 65 + i] = Math.min(g[j * 65 + i], Math.min(c0, c1, c2, c3) - 2.5);
    }
    // v4 fix: shore vertices (touching some water cells) are lowered just under the water, so the bank's high corners no
    // longer poke through the river as pale zigzag triangles; the height grid itself changes, so trees and roads follow
    if (anyW) for (let j = 1; j < G; j++) for (let i = 1; i < G; i++) { // tile-edge vertices are left alone so neighbouring tiles still meet
      let m = Infinity; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (a >= 0 && b >= 0 && a < G && b < G) { const l = wl[b * G + a]; if (l === l && l < m) m = l; }
      if (m < Infinity && m > 0.31) g[j * 65 + i] = Math.min(g[j * 65 + i], m - 0.15);
    }
    t.hg = g; t.wl = anyW ? wl : null;
  }
  dispose(t) {
    if (t.group) { this.root.remove(t.group); t.group.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); t.group = null; }
    for (const f of this.listeners) f.unload && f.unload(t);
    const i = this.queue.indexOf(t); if (i >= 0) this.queue.splice(i, 1);
    t.status = 'gone';
  }
  // ---------- mesh building ----------
  build(t) {
    const want = t.wantLevel;
    if (t.group) { this.root.remove(t.group); t.group.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); }
    if (want === 0) { t.group = null; t.level = 0; t.status = 'built'; return; }
    const grp = new THREE.Group(); grp.position.set((t.tx - this.ox) * TS, 0, (t.ty - this.oy) * TS);
    t.group = grp; this.root.add(grp);
    buildTerrain(t, grp);
    buildWater(t, grp);
    buildRoads(this, t, grp);
    buildBuildings(this, t, grp, want === 2);
    t.level = want; t.status = 'built';
    for (const f of this.onBuilt || []) f(t);
  }
}

export function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az; let t = ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1e-9);
  t = t < 0 ? 0 : t > 1 ? 1 : t; const x = ax + vx * t, z = az + vz * t;
  return { d: Math.hypot(px - x, pz - z), x, z, t };
}
// tile-local cell coords (0..64) → height, matching triangle split of the mesh
function tileH(t, fx, fz) {
  fx = Math.min(Math.max(fx, 0), G - 1e-4); fz = Math.min(Math.max(fz, 0), G - 1e-4);
  const i = fx | 0, j = fz | 0, dx = fx - i, dz = fz - j, k = j * 65 + i, g = t.hg;
  if (dx + dz < 1) return g[k] + (g[k + 1] - g[k]) * dx + (g[k + 65] - g[k]) * dz;
  return g[k + 66] + (g[k + 65] - g[k + 66]) * (1 - dx) + (g[k + 1] - g[k + 66]) * (1 - dz);
}
// height lookup across tile borders using world
export function Hw(world, t, lx, lz) {
  if (lx >= 0 && lz >= 0 && lx < TS && lz < TS) return tileH(t, lx / CELL, lz / CELL);
  const h = world.heightAt(lx + (t.tx - world.ox) * TS, lz + (t.ty - world.oy) * TS);
  return isNaN(h) ? tileH(t, lx / CELL, lz / CELL) : h;
}
export function WLw(world, t, lx, lz) { return world.waterLevelAt(lx + (t.tx - world.ox) * TS, lz + (t.ty - world.oy) * TS); }
export function coverOf(t, lx, lz) { const i = Math.min(G - 1, Math.max(0, (lx / CELL) | 0)), j = Math.min(G - 1, Math.max(0, (lz / CELL) | 0)); return t.cover[j * G + i]; }

// ----- terrain: cover colours, crop rows, banks, snow line, strata, elevation tint -----
function buildTerrain(t, grp) {
  const pos = new Float32Array(65 * 65 * 3), clr = new Float32Array(65 * 65 * 3), tmp = new THREE.Color(), g = t.hg;
  const late = ENV.month >= 10 || ENV.month <= 2;           // Nov–Mar: snow on the high ridges
  const snowLine = ENV.month === 10 ? 1050 : 900;
  const rowsAlongX = rnd(t.tx * 3.7 + t.ty) < 0.5;
  for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
    const k = j * 65 + i, h = g[k];
    pos[k * 3] = i * CELL; pos[k * 3 + 1] = h; pos[k * 3 + 2] = j * CELL;
    const ci = Math.min(G - 1, i), cj = Math.min(G - 1, j), cv = t.cover[cj * G + ci];
    const hx = g[j * 65 + Math.min(G, i + 1)] - g[j * 65 + Math.max(0, i - 1)], hz = g[Math.min(G, j + 1) * 65 + i] - g[Math.max(0, j - 1) * 65 + i];
    const slope = Math.hypot(hx, hz) / (2 * CELL), n = rnd(t.tx * 7.1 + t.ty * 3.3 + k);
    let c = cv;
    if (c === 0 && slope > 0.2) c = 2; // Appalachian hillsides are wooded
    const pal = COVC[c]; tmp.copy(pal[0]).lerp(pal[1], n);
    // farm fields: alternating crop strips
    if (c === 4 && ((rowsAlongX ? j : i) % 4 < 2)) tmp.lerp(FIELD2, 0.45);
    // elevation: higher ground browner and greyer, valley floors greener
    if (c === 0 || c === 3 || c === 19) { const e = Math.min(1, Math.max(0, (h - 250) / 700)); tmp.lerp(COVC[2][1], e * 0.35); }
    // the seasons on the ground: leaf litter under autumn woods, spring green-up, tan dormant grass in winter, ploughed fields
    const mo = ENV.month;
    if (c === 2 && (mo === 9 || mo === 10)) tmp.lerp(LITTER, mo === 10 ? 0.45 : 0.25);
    if ((c === 0 || c === 3 || c === 19 || c === 9 || c === 14) && (mo === 3 || mo === 4)) tmp.lerp(GREENUP, 0.3);
    if ((c === 0 || c === 3 || c === 19 || c === 14) && (mo === 11 || mo <= 1)) tmp.lerp(DORMANT, 0.4);
    if (c === 4 && (mo === 2 || mo === 3 || mo === 10) && rnd(t.tx * 1.3 + t.ty * 2.9 + (cj >> 2) * 7 + (ci >> 2)) < 0.5) tmp.lerp(PLOWED, 0.6);
    // mud and sand along river banks
    let nearW = false;
    if (t.wl) for (let dj = -1; dj <= 0 && !nearW; dj++) for (let di = -1; di <= 0; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < G && b < G && t.wl[b * G + a] === t.wl[b * G + a]) { nearW = true; break; } }
    if (nearW) tmp.copy(MUD).lerp(COVC[7][0], n * 0.4);
    // rock faces with horizontal strata on steep slopes
    if (slope > 0.6) { tmp.lerp(ROCK, Math.min(1, (slope - 0.6) * 2)); if (Math.floor(h / 4) % 2) tmp.lerp(STRATA, 0.3); }
    // snow dusting above the snow line in late autumn and winter, less on steep faces
    if (late && h > snowLine) tmp.lerp(SNOW, Math.min(0.85, (h - snowLine) / 250) * (1 - Math.min(1, slope)));
    tmp.multiplyScalar(0.9 + n * 0.15);
    clr[k * 3] = tmp.r; clr[k * 3 + 1] = tmp.g; clr[k * 3 + 2] = tmp.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(clr, 3));
  geo.setIndex(TERR_IDX); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, MAT.terrain); m.receiveShadow = true; grp.add(m);
}
const TERR_IDX = (() => {
  const a = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const p = j * 65 + i, b = p + 1, c = p + 65, d = c + 1; a.push(p, c, b, b, c, d); }
  return new THREE.BufferAttribute(new Uint16Array(a), 1);
})();

// ----- water: colour by body type, shoreline foam -----
const WTMP = new THREE.Color();
const WC = { sea: col(0x23506a), lake: col(0x2a5c78), river: col(0x2f6a66), foam: col(0xc8d8d4) };
function buildWater(t, grp) {
  if (!t.wl) return;
  const P = [], C = [], I = [], AI = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const l = t.wl[j * G + i]; if (l !== l) continue;
    const b = P.length / 3, x0 = i * CELL, z0 = j * CELL;
    P.push(x0, l, z0, x0 + CELL, l, z0, x0, l, z0 + CELL, x0 + CELL, l, z0 + CELL); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    const base = l < 1 ? WC.sea : Math.abs(l - 174.1) < 0.01 ? WC.lake : WC.river;
    // v4 fix: shoreline foam is blended per corner (only corners that touch land), so the shore fades smoothly
    // instead of showing a ring of pale 30 m squares
    for (const [vi, vj] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) {
      let land = 0; for (const [a, bb] of [[vi - 1, vj - 1], [vi, vj - 1], [vi - 1, vj], [vi, vj]]) if (a >= 0 && bb >= 0 && a < G && bb < G && t.wl[bb * G + a] !== t.wl[bb * G + a]) land++;
      const c = land ? WTMP.copy(base).lerp(WC.foam, 0.12 + land * 0.05) : base; C.push(c.r, c.g, c.b); AI.push(Math.min(1, land * 0.4), base === WC.river ? 0 : 1);
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(AI, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, MAT.water); m.receiveShadow = true; grp.add(m);
}

function decode(arr, start) {
  const pts = []; let x = arr[start], z = arr[start + 1]; pts.push([x / Q * TS, z / Q * TS]);
  for (let i = start + 2; i < arr.length; i += 2) { x += arr[i]; z += arr[i + 1]; pts.push([x / Q * TS, z / Q * TS]); }
  return pts;
}
export { decode };
export function resample(raw, step) {
  const pts = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const [ax, az] = raw[i], [bx, bz] = raw[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let s = 0; s < n; s++) pts.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n]);
  }
  pts.push(raw[raw.length - 1]); return pts;
}

// geometry accumulator
class Acc {
  constructor(uv) { this.P = []; this.C = []; this.I = []; this.U = uv ? [] : null; this.V = []; this.cv = 0; }
  quad(a, b, c, d, color, uv) { // a b on one edge, c d on the other
    const n = this.P.length / 3; this.P.push(...a, ...b, ...c, ...d); this.V.push(this.cv, this.cv, this.cv, this.cv);
    if (color) for (let q = 0; q < 4; q++) this.C.push(color.r, color.g, color.b);
    if (this.U) this.U.push(...(uv || [0, 0, 1, 0, 0, 1, 1, 1]));
    this.I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  tri(a, b, c, color) { const n = this.P.length / 3; this.P.push(...a, ...b, ...c); this.V.push(this.cv, this.cv, this.cv); if (color) for (let q = 0; q < 3; q++) this.C.push(color.r, color.g, color.b); if (this.U) this.U.push(0, 0, 1, 0, 0, 1); this.I.push(n, n + 1, n + 2); }
  mesh(mat, grp, cast = false, normals = true) {
    if (!this.I.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    if (this.C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (this.U) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    if (this.V.length === this.P.length / 3) g.setAttribute('fv', new THREE.Float32BufferAttribute(this.V, 1));
    g.setIndex(this.I); if (normals) g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = cast; grp.add(m); return m;
  }
}
export { Acc };
// offset a polyline sideways: returns array of [x,y,z]
function offsetLine(pts, ys, off, dy = 0) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    out.push([pts[i][0] - dz * off, ys[i] + dy, pts[i][1] + dx * off]);
  }
  return out;
}
// strip between two offsets, optionally dashed (dash, gap in metres)
function strip(acc, pts, ys, dist, o1, o2, dy, color, dash) {
  const A = offsetLine(pts, ys, o1, dy), B = offsetLine(pts, ys, o2, dy);
  for (let i = 0; i < pts.length - 1; i++) {
    if (dash && Math.floor(dist[i] / dash) % 2) continue;
    const L = dist[i + 1] - dist[i];
    acc.quad(A[i], B[i], A[i + 1], B[i + 1], color, acc.U ? [0, dist[i] / 4, 1, dist[i] / 4, 0, dist[i + 1] / 4, 1, dist[i + 1] / 4] : null);
  }
}
const LC = { white: col(0xe9e4da), yellow: col(0xe8b830), walk: col(0xb5b0a6), curb: col(0x9c978e), shoulder: col(0x8f8064), gravel: col(0x8c7f68), ballast: col(0x6a6056), tie: col(0x4a3a2a) };
const URBAN_COV = new Set([5, 12, 13, 14, 6]);
const POST_GEO = new THREE.BoxGeometry(0.15, 0.9, 0.15).translate(0, 0.45, 0);
const TIE_GEO = new THREE.BoxGeometry(2.6, 0.16, 0.25);

function buildRoads(world, t, grp) {
  const TR = new Acc(), R = new Acc(true), L = new Acc(), W = new Acc(), RL = new Acc(), GD = new Acc(), WD = new Acc(), WR = new Acc(), RA = new Acc(), RS = new Acc(), ST = new Acc();
  const piers = [], posts = [], ties = [];
  const cc = new THREE.Color();
  const urbanTile = (t.data.b || []).length > 250 || (t.data.p || []).length > 25;
  t.urban = urbanTile;
  t.decks = []; t.pieces = []; t.rgrid = new Map();
  const ends = new Map();
  for (const r of t.data.r || []) {
    const type = RT[r[0]] || 'road', flags = r[1], name = r[2], lanes = r[3] || 0, maxspeed = r[4] || 0, ref = r[5] || '';
    let [w, hex, rank] = roadStyle(type);
    if (lanes && DRIVE.has(type) && type !== 'track') w = Math.max(w, Math.min(lanes, 6) * 3.4 + 1);
    const hw = w / 2;
    const pts = resample(decode(r, 6), 6);
    const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = dist[dist.length - 1], lift = 0.1 + rank * 0.018;
    const bridge = flags & 1, unpaved = flags & 4, covered = flags & 8, oneway = !!(flags & 2);
    let ys;
    if (bridge) {
      const endH = p => { const wl = WLw(world, t, p[0], p[1]); return wl === wl ? wl + 8 : Hw(world, t, p[0], p[1]) + lift; };
      const h0 = endH(pts[0]), h1 = endH(pts[pts.length - 1]);
      ys = pts.map((p, i) => { const tt = total ? dist[i] / total : 0; const wl = WLw(world, t, p[0], p[1]); return Math.max(h0 + (h1 - h0) * tt, wl === wl ? wl + 8 : Hw(world, t, p[0], p[1]) + lift); });
    } else ys = pts.map(p => Hw(world, t, p[0], p[1]) + lift);
    const drive = DRIVE.has(type) && type !== 'track';
    cc.setHex(unpaved && drive ? 0x8a7a5e : hex);
    strip(R, pts, ys, dist, -hw, hw, 0, cc);
    const mid = pts[Math.floor(pts.length / 2)], urban = URBAN_COV.has(coverOf(t, mid[0], mid[1])) || urbanTile;
    const road = { type, name, ref, lanes, maxspeed, oneway, unpaved: !!unpaved, bridge: !!bridge, hw, pts, ys, dist, total, tile: t, urban };
    t.pieces.push(road);
    for (let i = 0; i < pts.length - 1; i++) {
      const s = { ax: pts[i][0], az: pts[i][1], bx: pts[i + 1][0], bz: pts[i + 1][1], ay: ys[i], by: ys[i + 1], hw, road, i };
      s.minx = Math.min(s.ax, s.bx) - hw - 1; s.maxx = Math.max(s.ax, s.bx) + hw + 1; s.minz = Math.min(s.az, s.bz) - hw - 1; s.maxz = Math.max(s.az, s.bz) + hw + 1;
      for (let gx = Math.floor(s.minx / 50); gx <= Math.floor(s.maxx / 50); gx++) for (let gz = Math.floor(s.minz / 50); gz <= Math.floor(s.maxz / 50); gz++) {
        const k = gx * 1000 + gz; let a = t.rgrid.get(k); if (!a) t.rgrid.set(k, a = []); a.push(s);
      }
      if (bridge) t.decks.push(s);
    }
    if (drive && !unpaved) {
      const major = /motorway|trunk|primary/.test(type);
      // edge lines on major roads
      if (major || type === 'secondary') { strip(L, pts, ys, dist, -hw + 0.25, -hw + 0.4, 0.03, LC.white); strip(L, pts, ys, dist, hw - 0.4, hw - 0.25, 0.03, LC.white); }
      // centre: double yellow on two-way major roads, dashed yellow on others, dashed white lane lines
      if (!oneway && w >= 6.5) {
        if (major || type === 'secondary') { strip(L, pts, ys, dist, -0.25, -0.12, 0.03, LC.yellow); strip(L, pts, ys, dist, 0.12, 0.25, 0.03, LC.yellow); }
        else strip(L, pts, ys, dist, -0.08, 0.08, 0.03, LC.yellow, 4.5);
      }
      const perDir = oneway ? lanes : Math.floor(lanes / 2);
      if (perDir >= 2) {
        const lw = oneway ? w / lanes : hw / perDir;
        for (let k = 1; k < perDir; k++) {
          const o = oneway ? -hw + k * lw : k * lw;
          strip(L, pts, ys, dist, o - 0.08, o + 0.08, 0.03, LC.white, 4.5);
          if (!oneway) strip(L, pts, ys, dist, -o - 0.08, -o + 0.08, 0.03, LC.white, 4.5);
        }
      }
      if (!bridge) {
        // raised sidewalks with curbs in towns, gravel shoulders in the country
        if ((urban || flags & 16) && !/motorway|trunk/.test(type) && type !== 'service') {
          strip(W, pts, ys, dist, hw + 0.25, hw + 2.1, 0.15, LC.walk); strip(W, pts, ys, dist, -hw - 2.1, -hw - 0.25, 0.15, LC.walk);
          strip(W, pts, ys, dist, hw, hw + 0.25, 0.15, LC.curb); strip(W, pts, ys, dist, -hw - 0.25, -hw, 0.15, LC.curb);
        } else if (!urban && rank >= 2) {
          strip(GD, pts, ys, dist, hw, hw + 1.3, -0.04, LC.shoulder); strip(GD, pts, ys, dist, -hw - 1.3, -hw, -0.04, LC.shoulder);
        }
      }
      // guardrails along motorways and trunk roads
      if (/motorway|trunk/.test(type) && !bridge && t.wantLevel === 2) for (let d = 0; d < total; d += 4) { const [x, z, dx, dz, y] = alongPts(pts, dist, ys, d); for (const s of oneway ? [1, -1] : [1, -1]) posts.push([x - dz * (hw + 1.6) * s, y - 0.1, z + dx * (hw + 1.6) * s]); }
    }
    // junction fill discs at road ends
    if (drive) for (const e of [0, pts.length - 1]) {
      const p = pts[e], key = Math.round(p[0]) + ',' + Math.round(p[1]);
      if (p[0] <= 0.5 || p[1] <= 0.5 || p[0] >= TS - 0.5 || p[1] >= TS - 0.5) continue;
      const o = ends.get(key); if (!o || o.hw < hw) ends.set(key, { p, y: ys[e], hw, c: cc.clone() });
    }
    if (bridge) {
      const Ls = offsetLine(pts, ys, -hw), Rs = offsetLine(pts, ys, hw);
      for (let i = 0; i < pts.length - 1; i++) for (const E of [Ls, Rs]) {
        const a = E[i], b = E[i + 1];
        RA.quad(a, b, [a[0], a[1] + 1.0, a[2]], [b[0], b[1] + 1.0, b[2]]);
        GD.quad([a[0], a[1] - 1.4, a[2]], [b[0], b[1] - 1.4, b[2]], a, b, LC.curb);
      }
      for (let i = 0; i < pts.length - 1; i++) GD.quad([Ls[i][0], Ls[i][1] - 1.4, Ls[i][2]], [Rs[i][0], Rs[i][1] - 1.4, Rs[i][2]], [Ls[i + 1][0], Ls[i + 1][1] - 1.4, Ls[i + 1][2]], [Rs[i + 1][0], Rs[i + 1][1] - 1.4, Rs[i + 1][2]], LC.curb);
      if (t.wantLevel === 2) for (let d = 0; d < total; d += 3) { const [x, z, dx, dz, y] = alongPts(pts, dist, ys, d); posts.push([x - dz * hw, y, z + dx * hw], [x + dz * hw, y, z - dx * hw]); }
      for (let i = 0; i < pts.length; i += 5) {
        const gnd = Hw(world, t, pts[i][0], pts[i][1]), wl = WLw(world, t, pts[i][0], pts[i][1]);
        const base = wl === wl ? Math.min(gnd, wl) : gnd; if (ys[i] - base > 3) piers.push([pts[i][0], ys[i] - 1.4, pts[i][1], base]);
      }
      const midW = pts[Math.floor(pts.length / 2)], wlm = WLw(world, t, midW[0], midW[1]);
      if (!covered && total > 140 && t.wantLevel === 2 && wlm === wlm && rnd(pts[0][0] + pts[0][1]) < 0.6) { // steel through-truss over the river
        const Lt = offsetLine(pts, ys, -hw - 0.3), Rt = offsetLine(pts, ys, hw + 0.3), TH = 7;
        for (const E of [Lt, Rt]) for (let i = 0; i < pts.length - 1; i++) {
          const a = E[i], b = E[i + 1], ux = (b[0] - a[0]), uz = (b[2] - a[2]), L0 = Math.hypot(ux, uz) || 1, ex = ux / L0 * 0.25, ez = uz / L0 * 0.25;
          TR.quad([a[0], a[1] + TH - 0.3, a[2]], [b[0], b[1] + TH - 0.3, b[2]], [a[0], a[1] + TH + 0.3, a[2]], [b[0], b[1] + TH + 0.3, b[2]]);
          TR.quad([a[0] - ex, a[1] + 0.6, a[2] - ez], [a[0] + ex, a[1] + 0.6, a[2] + ez], [a[0] - ex, a[1] + TH, a[2] - ez], [a[0] + ex, a[1] + TH, a[2] + ez]);
          TR.quad([a[0] - ex, a[1] + 0.6, a[2] - ez], [a[0] + ex, a[1] + 0.6, a[2] + ez], [b[0] - ex, b[1] + TH, b[2] - ez], [b[0] + ex, b[1] + TH, b[2] + ez]);
        }
        for (let i = 0; i < pts.length; i += 2) TR.quad([Lt[i][0], Lt[i][1] + TH, Lt[i][2]], [Rt[i][0], Rt[i][1] + TH, Rt[i][2]], [Lt[i][0], Lt[i][1] + TH + 0.4, Lt[i][2]], [Rt[i][0], Rt[i][1] + TH + 0.4, Rt[i][2]]);
      }
      if (covered) { // red wooden covered bridge with a gable roof
        const Lw = offsetLine(pts, ys, -hw - 0.2), Rw = offsetLine(pts, ys, hw + 0.2);
        for (let i = 0; i < pts.length - 1; i++) {
          for (const E of [Lw, Rw]) WD.quad(E[i], E[i + 1], [E[i][0], E[i][1] + 3.6, E[i][2]], [E[i + 1][0], E[i + 1][1] + 3.6, E[i + 1][2]]);
          const ri = [pts[i][0], ys[i] + 5.2, pts[i][1]], ri1 = [pts[i + 1][0], ys[i + 1] + 5.2, pts[i + 1][1]];
          WR.quad([Lw[i][0], Lw[i][1] + 3.6, Lw[i][2]], [Lw[i + 1][0], Lw[i + 1][1] + 3.6, Lw[i + 1][2]], ri, ri1, col(0x4a4440));
          WR.quad([Rw[i][0], Rw[i][1] + 3.6, Rw[i][2]], [Rw[i + 1][0], Rw[i + 1][1] + 3.6, Rw[i + 1][2]], ri, ri1, col(0x4a4440));
        }
      }
    }
  }
  for (const e of ends.values()) { // 12-sided disc
    const n = 12, c = [e.p[0], e.y + 0.005, e.p[1]];
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
      R.tri(c, [e.p[0] + Math.cos(a1) * e.hw, e.y + 0.005, e.p[1] + Math.sin(a1) * e.hw], [e.p[0] + Math.cos(a0) * e.hw, e.y + 0.005, e.p[1] + Math.sin(a0) * e.hw], e.c);
    }
  }
  // railways: ballast bed, two steel rails, sleepers (trams: rails only)
  t.rails = [];
  for (const r of t.data.l || []) {
    const tram = r[0] & 4, pts = resample(decode(r, 1), 6);
    const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const ys = pts.map(p => Hw(world, t, p[0], p[1]) + (tram ? 0.2 : 0.3));
    if (!tram) strip(RL, pts, ys, dist, -1.7, 1.7, -0.1, LC.ballast);
    strip(RS, pts, ys, dist, -0.78, -0.68, 0.12, null); strip(RS, pts, ys, dist, 0.68, 0.78, 0.12, null);
    if (!tram && t.wantLevel === 2) for (let d = 0; d < dist[dist.length - 1]; d += 0.9) { const [x, z, dx, dz, y] = alongPts(pts, dist, ys, d); ties.push([x, y, z, Math.atan2(dx, dz)]); }
    t.rails.push({ pts, ys, dist, total: dist[dist.length - 1], main: !!(r[0] & 2), tram: !!tram, tile: t });
  }
  // streams and rivers without area polygons; rapids where the water drops fast
  for (const v of t.data.v || []) {
    const pts = resample(decode(v, 2), 8), hw = v[0] === 0 ? 6 : v[0] === 2 ? 5 : 1.4;
    const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const ys = pts.map(p => { const wl = WLw(world, t, p[0], p[1]); return wl === wl ? wl + 0.02 : Hw(world, t, p[0], p[1]) + 0.06; });
    const Ls = offsetLine(pts, ys, -hw), Rs = offsetLine(pts, ys, hw);
    for (let i = 0; i < pts.length - 1; i++) {
      const drop = Math.abs(ys[i] - ys[i + 1]) / Math.max(1, dist[i + 1] - dist[i]);
      const c = WC.river.clone().lerp(WC.foam, Math.min(0.7, drop * 6));
      ST.quad(Ls[i], Rs[i], Ls[i + 1], Rs[i + 1], c);
    }
  }
  ST.mesh(MAT.water, grp); RL.mesh(MAT.plain, grp); RS.mesh(MAT.steel, grp);
  R.mesh(MAT.road, grp); L.mesh(MAT.line, grp); W.mesh(MAT.plain, grp); GD.mesh(MAT.plain, grp);
  const rail = RA.mesh(MAT.bridge, grp, true);
  WD.mesh(MAT.wood, grp, true); WR.mesh(MAT.plain, grp, true); TR.mesh(MAT.truss, grp, true);
  const inst = (geo, mat, list, fn) => {
    if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); im.userData.shared = true; const M = new THREE.Matrix4();
    list.forEach((p, i) => { fn(M, p); im.setMatrixAt(i, M); }); im.castShadow = true; im.receiveShadow = true; grp.add(im);
  };
  inst(PIER_GEO, MAT.pier, piers, (M, p) => { const h = p[1] - p[3]; M.makeScale(2.2, h, 2.2).setPosition(p[0], p[3] + h / 2, p[2]); });
  inst(POST_GEO, MAT.steel, posts, (M, p) => M.makeTranslation(p[0], p[1], p[2]));
  inst(TIE_GEO, new THREE.MeshLambertMaterial({ color: 0x4a3a2a }), ties, (M, p) => M.makeRotationY(p[3]).setPosition(p[0], p[1] + 0.02, p[2]));
}
export function alongPts(pts, dist, ys, s) {
  let lo = 0, hi = dist.length - 1; s = Math.max(0, Math.min(dist[hi], s));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dist[m] <= s) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], seg = (dist[hi] - dist[lo]) || 1, f = (s - dist[lo]) / seg;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg, ys[lo] + (ys[hi] - ys[lo]) * f];
}
const PIER_GEO = new THREE.BoxGeometry(1, 1, 1);

// ----- buildings -----
const AWN = [0x2a5a3a, 0x8a1a1a, 0x1a3a6a, 0xc8a030, 0x3a3a3a, 0x6a2a4a].map(col);
const PAL = [0x9c4a3a, 0xb06a4c, 0xc9b79a, 0xd8d0c0, 0x8f8a82, 0xa89a7c, 0xe6dfd0, 0x7a5546, 0xb8a58a].map(col);
const BRICK = [0x8e3e2e, 0xa04a34, 0x7a3a2c, 0xb05a40, 0x94503a].map(col);
const HOUSE = [0xe8e2d4, 0xd9c9a3, 0xb9c4c9, 0xc9a58c, 0xf0ece2, 0x9fae9a, 0xd6b48f, 0xa8b8c8, 0xe0d0b0, 0xc8d0b8].map(col);
const BARN = [0x8e2f22, 0x9a3a28, 0x7a6a58, 0xa8a49a].map(col);
// v4 regional barns: black-painted tobacco barns across Kentucky's burley belt and Southern Maryland, white dairy barns in
// northern Pennsylvania and Ohio's dairy counties, classic barn red in Pennsylvania Dutch country, weathered grey in the mountains
// v4: OSM outlines of structures that life3.js models properly (telescope dish, columns, lighthouse, star, bat, statue)
// are skipped so they don't stand as a plain extruded block over the model: [lon, lat, radius m]
const MODELLED = [[-79.83973, 38.4332, 75], [-76.43591, 38.89898, 18], [-82.8113, 41.65411, 14], [-76.61569, 39.29763, 8], [-79.9325, 37.2513, 30], [-85.7636, 38.2572, 6], [-82.13852, 38.84257, 4]];
const BARN_BLACK = col(0x1c1b1a), BARN_WHITE = col(0xeeebe2), BARN_RED = col(0x9a2a1e), BARN_GREY = col(0x7a7268);
function barnColour(t, seed, pick) {
  const lon = t.lon, lat = t.lat, r = rnd(seed * 9.7);
  if (lat < 38.75 && lat > 36.6 && lon < -83.2 && lon > -89.5 && !(lon > -82.6)) return r < 0.6 ? BARN_BLACK : pick(BARN);   // Kentucky burley
  if (lon > -77.1 && lon < -76.3 && lat > 38.1 && lat < 38.8) return r < 0.5 ? BARN_BLACK : pick(BARN);                 // Southern Maryland tobacco barns
  if (lon > -76.6 && lon < -75.4 && lat > 39.8 && lat < 40.7) return r < 0.7 ? BARN_RED : BARN_WHITE;                   // PA Dutch red
  if (lat > 41.4 && lon < -75.5) return r < 0.45 ? BARN_WHITE : pick(BARN);                                               // northern dairy barns
  if (t.hg && t.hg[32 * 65 + 32] > 700) return r < 0.4 ? BARN_GREY : pick(BARN);                                         // weathered mountain barns
  return pick(BARN);
}
const CIVIC = { school: 0xc8a070, university: 0xb88a68, college: 0xb88a68, hospital: 0xe8e8e4, government: 0xd8d0c0, civic: 0xd8d0c0, public: 0xd8d0c0, church: 0xd0c8b8, chapel: 0xd0c8b8, cathedral: 0xb8b0a0, fire_station: 0xb84a38, train_station: 0xa8806a };
const ROOF = [0x9a948c, 0x8a6a5c, 0x7d8288, 0xb0a898, 0x5c5a58].map(col);
const HOUSEROOF = [0x4a4a4e, 0x5a4038, 0x3e4a5a, 0x6a5a50, 0x2e3236, 0x7a3a2a].map(col);
const MATCOL = { brick: BRICK, stone: [0xb0a898, 0x9a9488].map(col), wood: [0xc8b090, 0xa08060].map(col), concrete: [0xb8b4ac, 0xa8a49c].map(col), metal: [0xa0a4a8, 0x8a9096].map(col), glass: [0x8aa8c0].map(col) };
const SMALL = new Set(['garage', 'garages', 'shed', 'carport', 'roof', 'hut', 'kiosk']);
const HOUSES = new Set(['house', 'detached', 'semidetached_house', 'residential', 'terrace', 'bungalow', 'cabin', 'farm']);
const FARM = new Set(['barn', 'farm_auxiliary', 'stable', 'cowshed', 'greenhouse']);
const SHOPS = new Set(['retail', 'commercial', 'supermarket', 'shop', 'kiosk', 'hotel']);
const INDUSTRIAL = new Set(['industrial', 'warehouse', 'manufacture', 'factory', 'storage_tank', 'hangar', 'service']);
const CHURCH = new Set(['church', 'chapel', 'cathedral', 'mosque', 'synagogue', 'temple']);
function parseColour(s) { if (!s) return null; try { const c = new THREE.Color(); c.setStyle(s.replace(/_/g, '')); return c; } catch (e) { return null; } }
// minimum-area rectangle by testing 36 orientations
function obb(p) {
  let best = null;
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const q of p) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
    const ar = (x1 - x0) * (z1 - z0); if (!best || ar < best.ar) best = { ar, a, x0, x1, z0, z1 };
  }
  const { a, x0, x1, z0, z1 } = best, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [u * c - v * s, u * s + v * c];
  const long = x1 - x0 >= z1 - z0;
  return { P, x0, x1, z0, z1, long, len: Math.max(x1 - x0, z1 - z0), wid: Math.min(x1 - x0, z1 - z0), area: best.ar };
}
// ---- v4 building detail helpers (all go into the plain vertex-coloured batch)
function boxQ(acc, x, y, z, w, h, d, ry, color) {
  const c = Math.cos(ry), sn = Math.sin(ry), P = (u, v, ww) => [x + u * c + ww * sn, y + v, z - u * sn + ww * c];
  const hw = w / 2, hd = d / 2;
  acc.quad(P(-hw, 0, hd), P(hw, 0, hd), P(-hw, h, hd), P(hw, h, hd), color); acc.quad(P(hw, 0, -hd), P(-hw, 0, -hd), P(hw, h, -hd), P(-hw, h, -hd), color);
  acc.quad(P(-hw, 0, -hd), P(-hw, 0, hd), P(-hw, h, -hd), P(-hw, h, hd), color); acc.quad(P(hw, 0, hd), P(hw, 0, -hd), P(hw, h, hd), P(hw, h, -hd), color);
  acc.quad(P(-hw, h, hd), P(hw, h, hd), P(-hw, h, -hd), P(hw, h, -hd), color);
}
// a quad flat against a wall edge a->d at distance s along it, width w, from y0 to y1, pushed out by off
function wallPanel(acc, a, d, s, w, y0, y1, off, color) {
  const L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, ux = (d[0] - a[0]) / L, uz = (d[1] - a[1]) / L, nx = uz, nz = -ux;
  const p0 = [a[0] + ux * (s - w / 2) + nx * off, a[1] + uz * (s - w / 2) + nz * off], p1 = [a[0] + ux * (s + w / 2) + nx * off, a[1] + uz * (s + w / 2) + nz * off];
  acc.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], color);
}
const CONCC = col(0xb8b2a6), DOORC = [0x3a2418, 0x8a1e1e, 0x1e3a2a, 0x1e2a4a, 0x2a2a2a, 0xf0ece4].map(col), TRIM = col(0xf2f0ea), IRON = col(0x1c1c1e), STONEC = col(0xcfc8b8), BARNTRIM = col(0xf4f2ec), ACU = col(0xd8d8d2);
function nearestRoadPt(t, x, z, maxd = 60) {
  let best = null;
  for (let gx = Math.floor((x - maxd) / 50); gx <= Math.floor((x + maxd) / 50); gx++) for (let gz = Math.floor((z - maxd) / 50); gz <= Math.floor((z + maxd) / 50); gz++)
    for (const sg of t.rgrid ? t.rgrid.get(gx * 1000 + gz) || [] : []) { if (!DRIVE.has(sg.road.type)) continue; const r = segDist(x, z, sg.ax, sg.az, sg.bx, sg.bz); if (r.d < maxd && (!best || r.d < best.d)) best = { d: r.d, x: r.x, z: r.z }; }
  return best;
}
// pick the footprint edge whose outside faces the road: returns [a, d, len]
function frontEdge(p, cx, cz, road) {
  let best = null, bs = -2;
  for (let i = 0; i < p.length; i++) { const a = p[i], d = p[(i + 1) % p.length], L = Math.hypot(d[0] - a[0], d[1] - a[1]); if (L < 3) continue; const nx = (d[1] - a[1]) / L, nz = -(d[0] - a[0]) / L, mx = (a[0] + d[0]) / 2, mz = (a[1] + d[1]) / 2, rx = road.x - mx, rz = road.z - mz, rl = Math.hypot(rx, rz) || 1, sc = (nx * rx + nz * rz) / rl + Math.min(L, 12) / 40; if (sc > bs) { bs = sc; best = [a, d, L]; } }
  return best;
}
function buildBuildings(world, t, grp, full) {
  const acc = { wall: new Acc(true), brick: new Acc(true), store: new Acc(true), siding: new Acc(true), metal: new Acc(true), glass: new Acc(true), plain: new Acc(), roof: new Acc(true) };
  t.bgrid = new Map(); t.buildingCount = 0; t.roofSpots = []; t.spires = []; t.chimneys = []; t.houses = []; t.farms = [];
  const list = t.data.b || [];
  const pows = new Set((t.data.p || []).filter(p => p[3] === 'place_of_worship').map(p => Math.round(p[0] / 64) + ',' + Math.round(p[1] / 64)));
  list.forEach((b, bi) => {
    let p = decode(b, 8);
    if (p.length < 3) return;
    let area = 0; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; area += a[0] * c[1] - c[0] * a[1]; }
    if (area > 0) p.reverse(); area = Math.abs(area / 2);
    const tagged = b[0] > 0;
    if (!full && area < 500 && !tagged) return;
    { const [blon, blat] = tileToLonLat(t.tx + (p[0][0]) / TS, t.ty + (p[0][1]) / TS); if (MODELLED.some(m => Math.abs(blon - m[0]) * 86000 < m[2] && Math.abs(blat - m[1]) * 111000 < m[2])) return; }
    const seed = t.tx * 13.7 + t.ty * 7.3 + bi, r0 = rnd(seed + 0.5);
    const kind = b[1], levels = b[2], roofShape = b[3], wallC = parseColour(b[4]), roofC = parseColour(b[5]), material = b[6], use = b[7];
    let cx = 0, cz = 0; for (const q of p) { cx += q[0]; cz += q[1]; } cx /= p.length; cz /= p.length;
    const cov = coverOf(t, cx, cz);
    const isHouse = HOUSES.has(kind) || (area < 220 && !tagged && !INDUSTRIAL.has(kind) && cov !== 12 && cov !== 13);
    const isFarm = FARM.has(kind) || (kind === 'yes' && (cov === 4 || cov === 19) && area > 120);
    const industrial = INDUSTRIAL.has(kind) || (cov === 12 && !isHouse && !tagged);
    const isChurch = CHURCH.has(kind) || pows.has(Math.round(cx / TS * Q / 64) + ',' + Math.round(cz / TS * Q / 64)) || use === 'place_of_worship';
    let h = b[0] / 10;
    if (!h) {
      if (levels) h = levels * 3.2 + 1;
      else if (SMALL.has(kind)) h = 3 + r0;
      else if (isFarm) h = 6 + r0 * 4;
      else if (isHouse) h = 5.5 + r0 * 2.5;
      else if (kind === 'apartments') h = 10 + r0 * 10;
      else if (industrial) h = 7 + r0 * 5;
      else h = Math.min(7 + r0 * 9 + area / 400, 30);
    }
    let gmin = 1e9, gmax = -1e9;
    for (const q of p) { const hh = Hw(world, t, q[0], q[1]); gmin = Math.min(gmin, hh); gmax = Math.max(gmax, hh); }
    const y0 = gmin - 1, y1 = gmax + h, floors = Math.max(1, levels || Math.round(h / 3.4));
    // colour: tag > material > civic use > kind palettes
    const pick = arr => arr[Math.floor(rnd(seed * 3.1) * arr.length)];
    let c = wallC || (MATCOL[material] ? pick(MATCOL[material]) : null) || (CIVIC[kind] ? col(CIVIC[kind]) : null)
      || (isFarm ? barnColour(t, seed, pick) : isHouse ? pick(HOUSE) : industrial ? col(0xa8acb0) : (rnd(seed * 5.3) < 0.45 ? pick(BRICK) : pick(PAL)));
    c = c.clone().multiplyScalar(0.9 + r0 * 0.2);
    // pick facade material
    const glassy = material === 'glass' || h > 45;
    const brickish = !glassy && (material === 'brick' || BRICK.some(x => Math.abs(x.r - c.r) < 0.02 && Math.abs(x.g - c.g) < 0.02));
    const shopfront = !isHouse && !industrial && !glassy && (SHOPS.has(kind) || !!use || (t.urban && floors >= 2 && cov !== 14));
    const facade = glassy ? acc.glass : industrial || isFarm ? acc.metal : isHouse ? acc.siding : brickish ? acc.brick : acc.wall;
    const ground = shopfront ? Math.min(4.5, h - 1) : 0;
    { const rv = rnd(seed * 7.7), urbanOld = t.urban && floors >= 2 && floors <= 6;
      facade.cv = facade === acc.brick ? (floors >= 3 && (industrial || cov === 12) ? 2 : t.lat < 39.4 && t.lon > -76.8 && t.lat > 39.2 && floors <= 3 ? 3 : rv < 0.55 ? 0 : rv < 0.85 ? 1 : 3)
        : facade === acc.wall ? (CIVIC[kind] || isChurch ? 1 : h > 22 ? (rv < 0.5 ? 3 : 2) : urbanOld && rv < 0.4 ? 1 : rv < 0.75 ? 0 : 2)
        : facade === acc.siding ? Math.floor(rv * 4) : facade === acc.glass ? Math.floor(rv * 4)
        : facade === acc.metal ? (isFarm ? 2 : area > 3000 ? 1 : rv < 0.5 ? 0 : 3) : 0;
      acc.store.cv = /car|repair|tyre|tire|garage/.test(use || '') ? 3 : area > 1500 || kind === 'supermarket' ? 1 : brickish ? 2 : 0;
      acc.roof.cv = isFarm ? 2 : isHouse ? (rv < 0.12 ? 2 : rv > 0.9 && t.urban ? 1 : 0) : 3; }
    let u = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], d = p[(i + 1) % p.length], Ln = Math.hypot(d[0] - a[0], d[1] - a[1]);
      const u1 = u + Ln / (isHouse ? 8 : 12), gy = gmax + ground - (gmax - y0) * 0;
      if (shopfront) {
        acc.store.quad([a[0], y0, a[1]], [d[0], y0, d[1]], [a[0], gmax + ground, a[1]], [d[0], gmax + ground, d[1]], c, [u, 0, u1, 0, u, (gmax + ground - y0) / 5, u1, (gmax + ground - y0) / 5]);
        const fl = (y1 - gy) / 3.4 / 4;
        facade.quad([a[0], gy, a[1]], [d[0], gy, d[1]], [a[0], y1, a[1]], [d[0], y1, d[1]], c, [u, 0, u1, 0, u, fl, u1, fl]);
      } else {
        const vv = isHouse ? (h < 6.6 ? Math.min((y1 - y0) / 8, 0.62) : (y1 - y0) / 8) : floors / 4 * (y1 - y0) / Math.max(1, h);
        facade.quad([a[0], y0, a[1]], [d[0], y0, d[1]], [a[0], y1, a[1]], [d[0], y1, d[1]], c, [u, 0, u1, 0, u, vv, u1, vv]);
      }
      // darker plinth band
      if (full && shopfront && Ln > 4 && rnd(seed * 2.7) < 0.55) { const ac = AWN[Math.floor(rnd(seed * 6.1) * AWN.length)], ox = (d[1] - a[1]) / Ln * 1.5, oz = -(d[0] - a[0]) / Ln * 1.5, ay = gmax + ground - 0.2; acc.plain.quad([a[0], ay, a[1]], [d[0], ay, d[1]], [a[0] + ox, ay - 0.7, a[1] + oz], [d[0] + ox, ay - 0.7, d[1] + oz], ac); }
      if (full && !glassy) { const pc = c.clone().multiplyScalar(0.6), nx = (d[1] - a[1]) / (Ln || 1) * 0.06, nz = -(d[0] - a[0]) / (Ln || 1) * 0.06; acc.plain.quad([a[0] + nx, y0, a[1] + nz], [d[0] + nx, y0, d[1] + nz], [a[0] + nx, gmax + 0.6, a[1] + nz], [d[0] + nx, gmax + 0.6, d[1] + nz], pc); }
      if (full && !isHouse && !glassy && !industrial && !isFarm && Ln > 3) {
        // projecting cornice at the roofline, heavier on older brick and stone fronts
        const ox = (d[1] - a[1]) / Ln, oz = -(d[0] - a[0]) / Ln, big = (facade === acc.brick && facade.cv !== 2) || (facade === acc.wall && facade.cv === 1), pr = big ? 0.75 : 0.35, cc = big ? STONEC : c.clone().multiplyScalar(1.12);
        acc.plain.quad([a[0], y1 - 0.15, a[1]], [d[0], y1 - 0.15, d[1]], [a[0] + ox * pr, y1 - 0.15, a[1] + oz * pr], [d[0] + ox * pr, y1 - 0.15, d[1] + oz * pr], cc);
        acc.plain.quad([a[0] + ox * pr, y1 - (big ? 0.9 : 0.5), a[1] + oz * pr], [d[0] + ox * pr, y1 - (big ? 0.9 : 0.5), d[1] + oz * pr], [a[0] + ox * pr, y1 - 0.15, a[1] + oz * pr], [d[0] + ox * pr, y1 - 0.15, d[1] + oz * pr], cc);
        if (big) acc.plain.quad([a[0], y1 - 0.9, a[1]], [d[0], y1 - 0.9, d[1]], [a[0] + ox * pr, y1 - 0.9, a[1] + oz * pr], [d[0] + ox * pr, y1 - 0.9, d[1] + oz * pr], cc.clone().multiplyScalar(0.7));
        // a stone belt course above the shopfronts
        if (shopfront) { const yb = gmax + ground + 0.05; acc.plain.quad([a[0] + ox * 0.25, yb, a[1] + oz * 0.25], [d[0] + ox * 0.25, yb, d[1] + oz * 0.25], [a[0] + ox * 0.25, yb + 0.35, a[1] + oz * 0.25], [d[0] + ox * 0.25, yb + 0.35, d[1] + oz * 0.25], STONEC); }
        // window air conditioners on older apartment blocks, lined up with the texture's windows (3 m bays)
        if ((kind === 'apartments' || cov === 14 || (t.urban && floors <= 6)) && floors >= 2 && floors <= 10 && (facade === acc.brick || facade === acc.wall) && facade.cv !== 2) {
          const base = shopfront ? gy : y0, fh = shopfront ? 3.4 : h / floors, g0 = (u - u1 + u1) * 12 - (u1 - u) * 12 * 0 ;
          const start = u * 12 - (u1 - u) * 0; let j0 = Math.ceil((start - 1.5) / 3);
          for (let j = j0; 3 * j + 1.5 < start + Ln - 0.6; j++) { const sAlong = 3 * j + 1.5 - start; if (sAlong < 0.6) continue;
            for (let f = shopfront ? 0 : 1; f < floors - (shopfront ? 1 : 0); f++) if (rnd(seed * 3.3 + j * 7.1 + f * 13.7 + i) < 0.07) {
              const yy = base + f * fh + fh * 0.19 - 0.25, px = a[0] + (d[0] - a[0]) / Ln * sAlong + ox * 0.3, pz = a[1] + (d[1] - a[1]) / Ln * sAlong + oz * 0.3;
              if (yy < y1 - 1) boxQ(acc.plain, px, yy, pz, 0.7, 0.45, 0.55, Math.atan2(ox, oz), ACU); } }
        }
      }
      if (full && glassy && Ln > 3) { const ox = (d[1] - a[1]) / Ln * 0.08, oz = -(d[0] - a[0]) / Ln * 0.08; acc.plain.quad([a[0] + ox, y1 - 2.2, a[1] + oz], [d[0] + ox, y1 - 2.2, d[1] + oz], [a[0] + ox, y1 + 0.3, a[1] + oz], [d[0] + ox, y1 + 0.3, d[1] + oz], c.clone().multiplyScalar(0.45)); }
      u = u1;
      const s = [a[0], a[1], d[0], d[1], y1];
      for (let gx = Math.floor(Math.min(a[0], d[0]) / 16); gx <= Math.floor(Math.max(a[0], d[0]) / 16); gx++)
        for (let gz = Math.floor(Math.min(a[1], d[1]) / 16); gz <= Math.floor(Math.max(a[1], d[1]) / 16); gz++) {
          const k = gx * 1000 + gz; let arr = t.bgrid.get(k); if (!arr) t.bgrid.set(k, arr = []); arr.push(s);
        }
    }
    // roofs: pitched gable or hipped for houses, barns and tagged shapes; flat otherwise
    const rc = roofC || (isHouse || isFarm ? pick(HOUSEROOF) : pick(ROOF));
    const box = (isHouse || isFarm || /gabled|hipped|pyramidal|gambrel|mansard/.test(roofShape)) && roofShape !== 'flat' && p.length <= 12 && area < 1500 ? obb(p) : null;
    if (box && box.area < area * 1.6) {
      const { P, x0, x1, z0, z1, long } = box, rh = Math.min(6, box.wid * (isFarm ? 0.45 : 0.35));
      const hip = roofShape === 'hipped' || roofShape === 'pyramidal' || (isHouse && !roofShape && rnd(seed * 9) < 0.35);
      const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, inset = hip ? box.wid / 2 : 0;
      // eaves overhang the walls (all round on hipped roofs, along the eaves on gables)
      const ov = isHouse ? 0.45 : isFarm ? 0.35 : 0.25, ex = hip ? ov : long ? 0.12 : ov, ez = hip ? ov : long ? ov : 0.12;
      const c4 = [P(x0 - ex, z0 - ez), P(x1 + ex, z0 - ez), P(x1 + ex, z1 + ez), P(x0 - ex, z1 + ez)].map(q => [q[0], y1 - 0.12, q[1]]);
      const r1 = long ? P(x0 + inset, zm) : P(xm, z0 + inset), r2 = long ? P(x1 - inset, zm) : P(xm, z1 - inset);
      const R1 = [r1[0], y1 + rh, r1[1]], R2 = [r2[0], y1 + rh, r2[1]];
      // walls under the box edges might differ from footprint; cover with eave cap
      if (long) { acc.roof.quad(c4[0], c4[1], R1, R2, rc, [0, 0, box.len / 4, 0, 0, rh / 2, box.len / 4, rh / 2]); acc.roof.quad(c4[3], c4[2], R1, R2, rc, [0, 0, box.len / 4, 0, 0, rh / 2, box.len / 4, rh / 2]); }
      else { acc.roof.quad(c4[1], c4[2], R1, R2, rc, [0, 0, box.len / 4, 0, 0, rh / 2, box.len / 4, rh / 2]); acc.roof.quad(c4[0], c4[3], R1, R2, rc, [0, 0, box.len / 4, 0, 0, rh / 2, box.len / 4, rh / 2]); }
      const endA = long ? [c4[0], c4[3]] : [c4[0], c4[1]], endB = long ? [c4[1], c4[2]] : [c4[3], c4[2]];
      if (hip) { acc.roof.tri(endA[0], endA[1], R1, rc); acc.roof.tri(endB[0], endB[1], R2, rc); }
      else { acc.plain.tri(endA[0], endA[1], R1, c); acc.plain.tri(endB[0], endB[1], R2, c); }
      // flat ceiling so nothing shows through from above
      const tris = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []);
      for (const tr of tris) acc.plain.tri([p[tr[0]][0], y1 - 0.02, p[tr[0]][1]], [p[tr[1]][0], y1 - 0.02, p[tr[1]][1]], [p[tr[2]][0], y1 - 0.02, p[tr[2]][1]], rc);
      if (full && (isHouse || isFarm)) {
        // fascia boards and gutters along the eaves
        const fc = isFarm ? BARNTRIM : TRIM;
        for (let e = 0; e < 4; e++) { const A = c4[e], B = c4[(e + 1) % 4], eave = hip || (long ? e % 2 === 0 : e % 2 === 1); if (!eave) continue; acc.plain.quad([A[0], A[1] - 0.28, A[2]], [B[0], B[1] - 0.28, B[2]], [A[0], A[1] + 0.02, A[2]], [B[0], B[1] + 0.02, B[2]], fc); }
        // downspouts at the corners
        if (isHouse) for (const [qx, qz] of [[x0, z0], [x1, z1]]) { const q = P(qx, qz); boxQ(acc.plain, q[0], y0 + 1, q[1], 0.12, y1 - y0 - 1.2, 0.12, 0, TRIM); }
        const road = t.rgrid ? nearestRoadPt(t, cx, cz) : null, fe = road ? frontEdge(p, cx, cz, road) : null;
        if (isHouse && fe && fe[2] > 4) {
          // front door with frame, a stoop and steps up from the ground
          const [a2, d2, L2] = fe, sm = L2 / 2 + (rnd(seed * 6.6) - 0.5) * Math.min(3, L2 * 0.3), dc = DOORC[Math.floor(rnd(seed * 8.1) * DOORC.length)], fy = gmax + 0.45;
          wallPanel(acc.plain, a2, d2, sm, 1.35, fy, fy + 2.4, 0.05, TRIM); wallPanel(acc.plain, a2, d2, sm, 1.0, fy, fy + 2.15, 0.08, dc);
          wallPanel(acc.plain, a2, d2, sm + 0.32, 0.08, fy + 1.0, fy + 1.1, 0.12, col(0xc8a040));
          const ux = (d2[0] - a2[0]) / L2, uz = (d2[1] - a2[1]) / L2, nx = uz, nz = -ux, sx = a2[0] + ux * sm, sz = a2[1] + uz * sm, ry = Math.atan2(nx, nz);
          boxQ(acc.plain, sx + nx * 0.7, gmin - 0.3, sz + nz * 0.7, 1.8, fy - gmin + 0.3, 1.4, ry, CONCC);
          boxQ(acc.plain, sx + nx * 1.6, gmin - 0.3, sz + nz * 1.6, 1.6, (fy - gmin) * 0.5 + 0.3, 0.5, ry, CONCC);
          // shutters' lamp beside the door
          wallPanel(acc.plain, a2, d2, sm - 0.95, 0.18, fy + 1.7, fy + 2.0, 0.12, IRON);
        }
        if (isFarm && fe && fe[2] > 8 && box.area > 120) {
          // barn: big sliding doors with a white X, a hay-loft door and a ventilator on the ridge
          const [a2, d2, L2] = fe, sm = L2 / 2, dh = Math.min(4.2, (y1 - gmax) * 0.7), dw = Math.min(5, L2 * 0.35), fy = gmax + 0.02, dc = c.clone().multiplyScalar(0.75);
          wallPanel(acc.plain, a2, d2, sm, dw + 0.4, fy, fy + dh + 0.25, 0.05, BARNTRIM); wallPanel(acc.plain, a2, d2, sm, dw, fy, fy + dh, 0.08, dc);
          const ux = (d2[0] - a2[0]) / L2, uz = (d2[1] - a2[1]) / L2, nx = uz * 0.1, nz = -ux * 0.1;
          for (const sg of [-1, 1]) { const ax = a2[0] + ux * (sm - dw / 2), az = a2[1] + uz * (sm - dw / 2), bx2 = a2[0] + ux * (sm + dw / 2), bz2 = a2[1] + uz * (sm + dw / 2);
            const yA = sg > 0 ? fy : fy + dh, yB = sg > 0 ? fy + dh : fy;
            acc.plain.quad([ax + nx, yA, az + nz], [ax + nx + ux * 0.25, yA, az + nz + uz * 0.25], [bx2 + nx - ux * 0.25, yB, bz2 + nz - uz * 0.25], [bx2 + nx, yB, bz2 + nz], BARNTRIM); }
          if (y1 - gmax > dh + 2.5) wallPanel(acc.plain, a2, d2, sm, 1.6, fy + dh + 1, fy + dh + 2.4, 0.08, dc);
          const mid = P((x0 + x1) / 2, (z0 + z1) / 2); boxQ(acc.plain, mid[0], y1 + rh - 0.3, mid[1], 1.4, 1.5, 1.4, 0, BARNTRIM); boxQ(acc.plain, mid[0], y1 + rh + 1.2, mid[1], 1.7, 0.2, 1.7, 0, col(0x4a4a4e));
        }
      }
      if (isHouse && full && rnd(seed * 4.4) < 0.55) t.chimneys.push([P(x0 + (x1 - x0) * 0.75, z0 + (z1 - z0) * 0.3), y1 + rh * 0.6]);
      if (isHouse) t.houses.push({ x: cx, z: cz, y: gmin, area, P, box, top: y1, seed });
      if (isFarm) t.farms.push({ x: cx, z: cz, y: gmin, area, h: y1 + rh, seed });
    } else {
      let tris; try { tris = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q[0], q[1])), []); } catch (e) { tris = []; }
      const R = acc.roof, rb = R.P.length / 3;
      for (const q of p) { R.P.push(q[0], y1, q[1]); R.C.push(rc.r, rc.g, rc.b); R.U.push(q[0] / 6, q[1] / 6); R.V.push(3); }
      for (const tr of tris) {
        const a = p[tr[0]], b2 = p[tr[1]], c2 = p[tr[2]], cy = (b2[1] - a[1]) * (c2[0] - a[0]) - (b2[0] - a[0]) * (c2[1] - a[1]);
        if (cy > 0) R.I.push(rb + tr[0], rb + tr[1], rb + tr[2]); else R.I.push(rb + tr[0], rb + tr[2], rb + tr[1]);
      }
      if (full && !isHouse && area > 150 && !SMALL.has(kind)) { const pc = rc.clone().multiplyScalar(0.8); for (let i = 0; i < p.length; i++) { const a = p[i], d = p[(i + 1) % p.length]; acc.plain.quad([a[0], y1 - 0.05, a[1]], [d[0], y1 - 0.05, d[1]], [a[0], y1 + 0.9, a[1]], [d[0], y1 + 0.9, d[1]], c.clone().multiplyScalar(0.85)); } }
      if (full && area > 600 && !isHouse) t.roofSpots.push({ x: cx, z: cz, y: y1, area, n: Math.min(6, 1 + Math.floor(area / 900)), seed });
      if (isHouse) t.houses.push({ x: cx, z: cz, y: gmin, area, top: y1, seed });
      if (isFarm) t.farms.push({ x: cx, z: cz, y: gmin, area, h: y1, seed });
    }
    if (full && (isChurch || (facade === acc.brick && t.urban && floors >= 3 && floors <= 7 && !shopfront && rnd(seed * 5.9) < 0.3)) && t.rgrid) {
      const road = nearestRoadPt(t, cx, cz), fe = road ? frontEdge(p, cx, cz, road) : null;
      if (fe && isChurch) { const [a2, d2, L2] = fe, sm = L2 / 2; wallPanel(acc.plain, a2, d2, sm, 3.0, gmax, gmax + 4.2, 0.06, STONEC); wallPanel(acc.plain, a2, d2, sm, 2.4, gmax, gmax + 3.6, 0.1, DOORC[1]); wallPanel(acc.plain, a2, d2, sm, 0.06, gmax, gmax + 3.6, 0.12, col(0x2a1a12)); }
      else if (fe) {
        // fire escape on a side wall: a platform and railing at each floor with stairs between
        let side = null, bl = 0; for (let i = 0; i < p.length; i++) { const a2 = p[i], d2 = p[(i + 1) % p.length], L2 = Math.hypot(d2[0] - a2[0], d2[1] - a2[1]); if (a2 === fe[0] || L2 < 6) continue; if (L2 > bl) { bl = L2; side = [a2, d2, L2]; } }
        if (side) { const [a2, d2, L2] = side, ux = (d2[0] - a2[0]) / L2, uz = (d2[1] - a2[1]) / L2, nx = uz, nz = -ux, sm = L2 * 0.5, fh = h / floors, ry = Math.atan2(nx, nz);
          for (let f = 1; f < floors; f++) { const yy = y0 + f * fh + 0.05, px = a2[0] + ux * sm + nx * 0.65, pz = a2[1] + uz * sm + nz * 0.65;
            boxQ(acc.plain, px, yy, pz, 4.2, 0.08, 1.3, ry, IRON); boxQ(acc.plain, px + nx * 0.62, yy + 0.95, pz + nz * 0.62, 4.2, 0.06, 0.05, ry, IRON);
            for (const e of [-2.05, 2.05]) boxQ(acc.plain, px + ux * e + nx * 0.62, yy, pz + uz * e + nz * 0.62, 0.05, 1.0, 0.05, ry, IRON);
            if (f < floors - 1) { const s0 = sm - 1.6, s1 = sm + 1.2; acc.plain.quad([a2[0] + ux * s0 + nx * 0.3, yy, a2[1] + uz * s0 + nz * 0.3], [a2[0] + ux * s0 + nx * 0.95, yy, a2[1] + uz * s0 + nz * 0.95], [a2[0] + ux * s1 + nx * 0.3, yy + fh, a2[1] + uz * s1 + nz * 0.3], [a2[0] + ux * s1 + nx * 0.95, yy + fh, a2[1] + uz * s1 + nz * 0.95], IRON); } } }
      }
    }
    if (isChurch && full) t.spires.push({ x: p[0][0] * 0.3 + cx * 0.7, z: p[0][1] * 0.3 + cz * 0.7, y: y1, h: Math.min(18, 6 + h * 0.8) });
    t.buildingCount++;
  });
  for (const [k, a] of Object.entries(acc)) {
    const m = a.mesh(MAT[k] || MAT.plain, grp, true, k !== 'roof' || true);
  }
}

// ---------- far terrain (z10) ----------
class Overview {
  constructor(world) {
    this.world = world; this.tiles = new Map(); this.Z = 10;
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.hole = { value: new THREE.Vector4(0, 0, 0, 0) };
    this.mat.onBeforeCompile = sh => {
      sh.uniforms.hole = this.hole;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 hole;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp0 = modelMatrix * vec4(position,1.0);\nif (wp0.x > hole.x && wp0.x < hole.z && wp0.z > hole.y && wp0.z < hole.w) transformed.y -= 400.0;\nvHaze = smoothstep(3000.0, 26000.0, length(wp0.xz - cameraPosition.xz));');
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHaze;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHaze;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.52, 0.66), vHaze * 0.55);');
    };
  }
  update(fx, fy) {
    const s = 1 << (Z - this.Z), cx = Math.floor(fx / s), cy = Math.floor(fy / s);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const k = (cx + dx) + ',' + (cy + dy);
      if (!this.tiles.has(k)) { const o = { x: cx + dx, y: cy + dy, mesh: null }; this.tiles.set(k, o); this.load(o); }
    }
    for (const [k, o] of this.tiles) if (Math.max(Math.abs(o.x - cx), Math.abs(o.y - cy)) > 2) { if (o.mesh) { this.world.root.remove(o.mesh); o.mesh.geometry.dispose(); } this.tiles.delete(k); }
    const w = this.world, R = CFG.buildRadius, [ccx, ccy] = w.center;
    this.hole.value.set((ccx - R - w.ox) * TS + 30, (ccy - R - w.oy) * TS + 30, (ccx + R + 1 - w.ox) * TS - 30, (ccy + R + 1 - w.oy) * TS - 30);
  }
  async load(o) {
    const h = await loadTerrain(this.Z, o.x, o.y); if (!h || this.tiles.get(o.x + ',' + o.y) !== o) return;
    const S = 128, s = 1 << (Z - this.Z), size = TS * s, step = 256 / S, cellM = size / S;
    const pos = new Float32Array((S + 1) * (S + 1) * 3), clr = new Float32Array(pos.length), tmp = new THREE.Color();
    const late = ENV.month >= 10 || ENV.month <= 2, snowLine = ENV.month === 10 ? 1050 : 900;
    const hv = (i, j) => h[Math.min(255, j * step) * 256 + Math.min(255, i * step)];
    for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) {
      const k = j * (S + 1) + i, y0 = hv(i, j), ll = tileToLonLat(o.x + i / S, o.y + j / S, this.Z), erie = ll[1] > 41.4 && ll[1] < 42.95 && ll[0] > -83.6 && ll[0] < -78.8 && y0 < 174.4, water = y0 < 0.4 || erie, y = erie ? 174.1 + 3 : y0;
      pos[k * 3] = i / S * size; pos[k * 3 + 1] = water ? -2 : y - 3; pos[k * 3 + 2] = j / S * size;
      const n = rnd(o.x * 31 + o.y * 17 + k);
      const slope = Math.hypot(hv(i + 1, j) - hv(Math.max(0, i - 1), j), hv(i, j + 1) - hv(i, Math.max(0, j - 1))) / (2 * cellM);
      if (water) tmp.setHex(erie ? 0x2a5c78 : 0x23506a);
      else {
        // valleys farmland/grass, slopes forest with dark speckle, high ground browner
        tmp.copy(COVC[2][0]).lerp(COVC[0][0], slope < 0.06 ? 0.75 : 0.25 + n * 0.25);
        if (n > 0.8) tmp.multiplyScalar(0.8);
        const e = Math.min(1, Math.max(0, (y - 300) / 700)); tmp.lerp(COVC[2][1], e * 0.4);
        if (late && y > snowLine) tmp.lerp(SNOW, Math.min(0.8, (y - snowLine) / 250));
      }
      clr[k * 3] = tmp.r; clr[k * 3 + 1] = tmp.g; clr[k * 3 + 2] = tmp.b;
    }
    const idx = []; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(clr, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, this.mat); m.receiveShadow = false; o.mesh = m; this.place(o); this.world.root.add(m);
  }
  place(o) { const s = 1 << (Z - this.Z); if (o.mesh) o.mesh.position.set((o.x * s - this.world.ox) * TS, 0, (o.y * s - this.world.oy) * TS); }
  rebase() { for (const o of this.tiles.values()) this.place(o); }
}
