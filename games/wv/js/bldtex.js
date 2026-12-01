// v4 building textures: each material is an atlas of four facade styles side by side (256 px each).
// Colour maps keep the wall area in the alpha channel so only the wall takes the building's colour;
// frames, glass, sills and doors keep their own colours. Bump maps give mortar, sills and frames depth.
import * as THREE from './three.module.min.js';

const R = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function canv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; }
// three canvases drawn together: colour (alpha = wall tint mask), height (bump), lit windows (emissive)
function atlas(w, h, drawVariant) {
  const [cc, c] = canv(w * 4, h), [hc, hx] = canv(w * 4, h), [lc, l] = canv(w * 4, h);
  l.fillStyle = '#000'; l.fillRect(0, 0, w * 4, h); hx.fillStyle = '#808080'; hx.fillRect(0, 0, w * 4, h);
  for (let v = 0; v < 4; v++) { for (const x of [c, hx, l]) { x.save(); x.beginPath(); x.rect(v * w, 0, w, h); x.clip(); x.translate(v * w, 0); } drawVariant(v, c, hx, l, w, h); for (const x of [c, hx, l]) x.restore(); }
  // wall pixels (alpha 255 drawn as "wall") vs fixed-colour parts: we draw fixed parts with alpha 254 via globalAlpha trick below
  return { map: tex(cc), bump: tex(hc, false), lit: tex(lc) };
}
// paint helpers: "wall" paint keeps alpha 1 (tinted), "fixed" parts use alpha 0 marker colours applied after
const WALL = (x, g, a, b, w, h) => { x.fillStyle = `rgba(${g},${g},${g},1)`; x.fillRect(a, b, w, h); };
function fixed(x, col, a, b, w, h) { x.save(); x.globalCompositeOperation = 'source-over'; x.fillStyle = col; x.fillRect(a, b, w, h); x.restore(); }
// mark a rect as untinted by writing alpha 0.004 (1/255) — the shader treats alpha < 0.5 as fixed colour
function untint(x, colr, a, b, w, h) { x.save(); x.globalCompositeOperation = 'copy'; x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = colr.replace('rgb(', 'rgba(').replace(')', ',0.2)'); x.fillRect(a, b, w, h); x.restore(); }
const hexA = (hex, a = 0.2) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function fx(x, hex, a, b, w, h) { x.save(); x.globalCompositeOperation = 'copy'; x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = hexA(hex); x.fillRect(a, b, w, h); x.restore(); }
function hRect(hx, v, a, b, w, h) { hx.fillStyle = `rgb(${v},${v},${v})`; hx.fillRect(a, b, w, h); }
const glassGrad = (x, a, b, w, h, tint = [70, 90, 110]) => { // glass: sky reflection fading down, kept untinted
  for (let i = 0; i < h; i++) { const k = i / h, r = tint[0] + 70 * (1 - k), g = tint[1] + 70 * (1 - k), bb = tint[2] + 60 * (1 - k); fx(x, '#' + [r, g, bb].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join(''), a, b + i, w, 1); }
};
function curtains(x, a, b, w, h, k) { const t = k % 5; if (t === 0) fx(x, '#e8e0cc', a, b, w * 0.22, h); if (t === 1) { fx(x, '#e8e0cc', a, b, w * 0.2, h); fx(x, '#e8e0cc', a + w * 0.8, b, w * 0.2, h); } if (t === 2) fx(x, '#d8d4cc', a, b, w, h * 0.35); if (t === 3) for (let i = 0; i < h; i += 3) fx(x, '#c8c0b0', a, b + i, w, 1); }
function litWin(l, a, b, w, h) { if (R() < 0.42) { const warm = R() < 0.75; const g = l.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, warm ? '#ffcf80' : '#cfe0ff'); g.addColorStop(1, warm ? '#ffe8b8' : '#e8f0ff'); l.fillStyle = g; l.fillRect(a, b, w, h); if (R() < 0.4) { l.fillStyle = 'rgba(0,0,0,.55)'; l.fillRect(a + w * (R() < 0.5 ? 0 : 0.6), b, w * 0.4, h); } } }
// a sash window with frame, muntins, sill and lintel; s = style flags
function windowAt(c, hx, l, a, b, w, h, s = {}) {
  const fr = s.frame || '#f0ede6', k = Math.floor(R() * 9);
  if (s.lintel) { fx(c, s.lintel, a - 3, b - 6, w + 6, 6); hRect(hx, 170, a - 3, b - 6, w + 6, 6); }
  if (s.arch) { c.save(); c.globalCompositeOperation = 'copy'; c.fillStyle = hexA(s.archCol || '#c8bca8'); c.beginPath(); c.ellipse(a + w / 2, b + 2, w / 2 + 3, w / 3 + 3, 0, Math.PI, 0); c.fill(); c.restore(); hx.fillStyle = '#aaa'; hx.beginPath(); hx.ellipse(a + w / 2, b + 2, w / 2 + 3, w / 3 + 3, 0, Math.PI, 0); hx.fill(); }
  fx(c, fr, a, b, w, h); hRect(hx, 150, a, b, w, h);
  const ib = 2, gx = a + ib, gy = b + ib, gw = w - ib * 2, gh = h - ib * 2;
  glassGrad(c, gx, gy, gw, gh, s.glass); curtains(c, gx, gy, gw, gh, k); hRect(hx, 40, gx, gy, gw, gh);
  if (s.sash !== false) { fx(c, fr, a, b + h / 2 - 1, w, 2); hRect(hx, 130, a, b + h / 2 - 1, w, 2); }
  if (s.muntin) { fx(c, fr, a + w / 2 - 0.5, b, 1, h); fx(c, fr, a, b + h / 4, w, 1); fx(c, fr, a, b + h * 3 / 4, w, 1); }
  if (s.shutter) { fx(c, s.shutter, a - w * 0.42, b, w * 0.38, h); fx(c, s.shutter, a + w * 1.04, b, w * 0.38, h); for (let i = b + 2; i < b + h; i += 3) { fx(c, '#00000033'.slice(0, 7) === '#000000' ? '#1a1a1a' : s.shutter, a - w * 0.42, i, w * 0.38, 1); } hRect(hx, 160, a - w * 0.42, b, w * 0.38, h); hRect(hx, 160, a + w * 1.04, b, w * 0.38, h); }
  if (s.sill !== false) { fx(c, s.sillCol || '#d8d2c4', a - 3, b + h, w + 6, 4); hRect(hx, 220, a - 3, b + h, w + 6, 3); hRect(hx, 60, a - 3, b + h + 3, w + 6, 2); }
  litWin(l, gx, gy, gw, gh);
}
// ------------------------------------------------------------ brick: running bond with per-brick shade
function brickField(c, hx, w, h, base = 205) {
  WALL(c, 235, 0, 0, w, h); hRect(hx, 110, 0, 0, w, h);
  for (let r = 0; r < h / 4; r++) for (let i = -1; i < w / 12 + 1; i++) {
    const x0 = i * 12 + (r % 2) * 6, g = base + (R() - 0.5) * 50 | 0;
    c.fillStyle = `rgba(${g},${g * 0.97 | 0},${g * 0.95 | 0},1)`; c.fillRect(x0, r * 4, 11, 3); hRect(hx, 150 + (R() * 20 | 0), x0, r * 4, 11, 3);
  }
}
export function makeBuildingTextures() {
  // ---------------- brick (4 floors × 4 bays per 256 px tile)
  const brick = atlas(256, 256, (v, c, hx, l, w, h) => {
    brickField(c, hx, w, h, [205, 190, 215, 200][v]);
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
      const a = q * 64 + 18, b = r * 64 + 14;
      if (v === 0) windowAt(c, hx, l, a, b, 28, 38, { lintel: '#d8d0c0' });
      else if (v === 1) windowAt(c, hx, l, a + 1, b + 4, 26, 36, { arch: true, archCol: '#b8a890', sillCol: '#c8c0b0' });
      else if (v === 2) windowAt(c, hx, l, a - 8, b, 44, 40, { frame: '#3a3e42', muntin: true, sash: false, glass: [50, 60, 66] });
      else windowAt(c, hx, l, a + 2, b + 2, 24, 36, { shutter: '#1e2a22', lintel: '#e8e0d0' });
    }
    // floor bands and a dentil course under each floor line on the older styles
    if (v === 1 || v === 3) for (let r = 0; r < 4; r++) { fx(c, '#c8bca8', 0, r * 64 + 62, w, 2); hRect(hx, 200, 0, r * 64 + 62, w, 2); }
  });
  // ---------------- wall: stone/stucco office and civic facades
  const wall = atlas(256, 256, (v, c, hx, l, w, h) => {
    WALL(c, 240, 0, 0, w, h); hRect(hx, 128, 0, 0, w, h);
    for (let i = 0; i < 2200; i++) { const g = 225 + R() * 30 | 0; c.fillStyle = `rgba(${g},${g},${g},1)`; c.fillRect(R() * w, R() * h, 2, 2); }
    if (v === 0) { for (let r = 0; r < h; r += 16) { c.fillStyle = 'rgba(200,200,200,1)'; c.fillRect(0, r, w, 1); hRect(hx, 90, 0, r, w, 1); } for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) windowAt(c, hx, l, q * 64 + 16, r * 64 + 12, 32, 40, { lintel: '#d8d4cc', frame: '#dcd8d0' }); }
    if (v === 1) for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { windowAt(c, hx, l, q * 64 + 12, r * 64 + 10, 16, 44, { arch: true, sash: true, frame: '#e8e4dc' }); windowAt(c, hx, l, q * 64 + 36, r * 64 + 10, 16, 44, { arch: true, frame: '#e8e4dc' }); }
    if (v === 2) for (let r = 0; r < 4; r++) { fx(c, '#8a96a0', 0, r * 64 + 16, w, 30); const b = r * 64 + 18; for (let q = 0; q < 8; q++) { glassGrad(c, q * 32 + 2, b, 28, 26, [60, 80, 96]); litWin(l, q * 32 + 2, b, 28, 26); } hRect(hx, 60, 0, b, w, 26); fx(c, '#5a6670', 0, r * 64 + 46, w, 3); }
    if (v === 3) { for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { const a = q * 64 + 4, b = r * 64 + 6; fx(c, '#4a5258', a, b, 56, 50); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { glassGrad(c, a + 2 + i * 27, b + 2 + j * 23, 25, 21, [48, 66, 80]); litWin(l, a + 2 + i * 27, b + 2 + j * 23, 25, 21); } hRect(hx, 50, a, b, 56, 50); } }
  });
  // ---------------- siding for houses: 8 m × 8 m per tile, ground floor and upper floor windows
  const siding = atlas(256, 256, (v, c, hx, l, w, h) => {
    WALL(c, 245, 0, 0, w, h);
    if (v === 2) { for (let r = 0; r < h; r += 6) for (let i = 0; i < w; i += 8) { const g = 225 + R() * 28 | 0; c.fillStyle = `rgba(${g},${g},${g},1)`; c.fillRect(i + (r / 6 % 2) * 4, r, 7, 5); hRect(hx, 120 + R() * 30, i + (r / 6 % 2) * 4, r, 7, 5); } }
    else if (v === 3) { for (let i = 0; i < w; i += 12) { c.fillStyle = 'rgba(205,205,205,1)'; c.fillRect(i, 0, 3, h); hRect(hx, 190, i, 0, 3, h); } }
    else for (let r = 0; r < h; r += 7) { c.fillStyle = 'rgba(200,200,200,1)'; c.fillRect(0, r + 5, w, 2); hRect(hx, 80, 0, r + 5, w, 2); hRect(hx, 170, 0, r, w, 2); }
    // corner boards
    fx(c, '#f2f0ea', 0, 0, 3, h); fx(c, '#f2f0ea', w - 3, 0, 3, h);
    const sty = [{ shutter: '#2a3a2e' }, { frame: '#f4f2ec' }, { frame: '#f4f2ec', shutter: '#5a3a2a' }, { frame: '#e8e4dc', shutter: '#1e2a3a' }][v];
    for (const b of [44, 148]) for (const a of [44, 180]) windowAt(c, hx, l, a, h - b - 46, 30, 44, { ...sty, muntin: v === 2 });
    // upper storey: 3.2 m band (h-148-46 ... ) plus a small gable vent texture near the top
    windowAt(c, hx, l, 116, h - 148 - 46, 24, 36, { ...sty });
  });
  // ---------------- shopfronts: 5 m tall ground floor
  const store = atlas(256, 128, (v, c, hx, l, w, h) => {
    WALL(c, 230, 0, 0, w, h); hRect(hx, 140, 0, 0, w, h);
    const band = ['#2a3a48', '#1a1a1a', '#5a2a22', '#2a4a3a'][v];
    fx(c, band, 0, 14, w, 20); hRect(hx, 190, 0, 14, w, 20); fx(c, '#e8e4dc', 0, 34, w, 3);
    if (v === 0 || v === 2) {
      for (const [a, ww] of [[10, 92], [154, 92]]) { fx(c, '#3a3e42', a - 2, 44, ww + 4, 72); glassGrad(c, a, 46, ww, 56, [40, 56, 66]); fx(c, '#3a3e42', a, 72, ww, 2); fx(c, '#4a4a4c', a, 102, ww, 14); hRect(hx, 40, a, 46, ww, 56); l.fillStyle = '#ffe2a8'; l.fillRect(a, 46, ww, 56); }
      fx(c, '#3a2a1e', 108, 50, 40, 70); glassGrad(c, 114, 56, 28, 36, [40, 50, 56]); l.fillStyle = '#ffe8b8'; l.fillRect(114, 56, 28, 36); fx(c, '#c8a040', 136, 86, 3, 8); hRect(hx, 30, 108, 50, 40, 70);
      if (v === 2) { WALL(c, 200, 0, 40, 8, 88); WALL(c, 200, w - 8, 40, 8, 88); WALL(c, 200, 102, 40, 6, 88); WALL(c, 200, 148, 40, 6, 88); }
    } else if (v === 1) {
      fx(c, '#9aa0a4', 0, 40, w, 88); for (let q = 0; q < 6; q++) { const a = 4 + q * 42; glassGrad(c, a, 42, 38, 80, [36, 50, 58]); l.fillStyle = '#fff0c8'; l.fillRect(a, 42, 38, 80); } hRect(hx, 40, 0, 42, w, 84); fx(c, '#2a2a2a', 8, 60, 30, 66);
    } else {
      fx(c, '#a8acb0', 20, 44, 150, 84); for (let r = 44; r < 128; r += 5) fx(c, '#8a8e92', 20, r, 150, 1); hRect(hx, 100, 20, 44, 150, 84);
      fx(c, '#3a3e42', 190, 50, 40, 78); glassGrad(c, 196, 56, 28, 30, [40, 50, 56]); l.fillStyle = '#ffe8b8'; l.fillRect(196, 56, 28, 30);
    }
    l.fillStyle = '#fff3d0'; l.fillRect(0, 14, w, 20);
  });
  // ---------------- glass towers
  const glass = atlas(128, 128, (v, c, hx, l, w, h) => {
    const tint = [[80, 120, 150], [70, 120, 110], [90, 80, 60], [150, 160, 170]][v];
    glassGrad(c, 0, 0, w, h, tint); for (let i = 0; i < 6; i++) { c.save(); c.globalCompositeOperation = 'copy'; c.fillStyle = 'rgba(255,255,255,0.2)'; c.globalAlpha = 1; c.restore(); }
    const mul = ['#c8d4de', '#b8c8c0', '#3a2e22', '#dfe4e8'][v];
    for (let i = 0; i < w; i += 32) { fx(c, mul, i, 0, 3, h); hRect(hx, 180, i, 0, 3, h); } for (let j = 0; j < h; j += 32) { fx(c, mul, 0, j, w, v === 1 ? 8 : 3); hRect(hx, 180, 0, j, w, 3); }
    if (v === 3) for (let i = 16; i < w; i += 32) { fx(c, '#e8ecef', i, 0, 2, h); hRect(hx, 230, i, 0, 2, h); }
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) if (R() < 0.5) { l.fillStyle = R() < 0.8 ? '#ffe9b8' : '#d8e8ff'; l.fillRect(q * 32 + 3, r * 32 + 4, 29, 27); }
  });
  // ---------------- metal / barns / block
  const metal = atlas(128, 128, (v, c, hx, l, w, h) => {
    if (v === 0) for (let i = 0; i < w; i++) { const g = 200 + (i % 8 < 4 ? 40 : 0); WALL(c, g, i, 0, 1, h); hRect(hx, i % 8 < 4 ? 200 : 80, i, 0, 1, h); }
    if (v === 1) { WALL(c, 230, 0, 0, w, h); for (let i = 0; i < w; i += 16) { WALL(c, 190, i, 0, 3, h); hRect(hx, 220, i, 0, 3, h); } for (let j = 30; j < h; j += 40) { WALL(c, 205, 0, j, w, 2); } }
    if (v === 2) { WALL(c, 225, 0, 0, w, h); for (let i = 0; i < w; i += 10) { WALL(c, 185, i, 0, 2, h); hRect(hx, 210, i, 0, 2, h); } for (let i = 0; i < 400; i++) { const g = 200 + R() * 40 | 0; c.fillStyle = `rgba(${g},${g},${g},1)`; c.fillRect(R() * w, R() * h, 1, 4); } fx(c, '#f2f0ea', 0, h - 6, w, 6); }
    if (v === 3) { WALL(c, 230, 0, 0, w, h); for (let r = 0; r < h; r += 10) for (let i = 0; i < w; i += 20) { const x0 = i + (r / 10 % 2) * 10; WALL(c, 200, x0, r, 1, 10); WALL(c, 200, 0, r, w, 1); hRect(hx, 90, x0, r, 1, 10); hRect(hx, 90, 0, r, w, 1); } }
    for (let i = 0; i < 30; i++) { const x0 = R() * w; c.fillStyle = 'rgba(120,90,60,0.25)'; if (v === 0) c.fillRect(x0, 0, 2, R() * h * 0.6); }
    fx(c, '#55595c', 0, h - 3, w, 3);
  });
  // ---------------- roofs: asphalt shingles, slate, standing-seam metal, gravel membrane
  const roof = atlas(128, 128, (v, c, hx, l, w, h) => {
    WALL(c, 235, 0, 0, w, h); hRect(hx, 128, 0, 0, w, h);
    if (v === 0 || v === 1) { const rh = v ? 10 : 8, tw = v ? 12 : 16; for (let r = 0; r < h; r += rh) for (let i = -tw; i < w; i += tw) { const x0 = i + ((r / rh) % 2) * tw / 2, g = (v ? 200 : 215) + (R() - 0.5) * 50 | 0; c.fillStyle = `rgba(${g},${g},${g},1)`; c.fillRect(x0, r, tw - 1, rh - 1); hRect(hx, 140, x0, r, tw - 1, rh - 2); hRect(hx, 60, x0, r + rh - 2, tw - 1, 2); } }
    if (v === 2) for (let i = 0; i < w; i += 16) { WALL(c, 205, i, 0, 2, h); hRect(hx, 230, i, 0, 2, h); }
    if (v === 3) for (let i = 0; i < 2600; i++) { const g = 170 + R() * 80 | 0; c.fillStyle = `rgba(${g},${g},${g},1)`; c.fillRect(R() * w, R() * h, 1.5, 1.5); hRect(hx, 100 + R() * 60, R() * w, R() * h, 1, 1); }
  });
  return { brick, wall, siding, store, glass, metal, roof };
}

// make a material sample its map, emissive and bump maps from a 4-style atlas chosen per vertex (attribute fv)
export function atlasize(mat, opts = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fv;\nvarying float vFv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFv = fv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vFv; float tintM = 1.0;
vec4 atlT(sampler2D s, vec2 uv) { vec2 a = vec2((fract(uv.x) + floor(vFv + 0.5)) * 0.25, uv.y); return textureGrad(s, a, dFdx(uv) * vec2(0.25, 1.0), dFdy(uv) * vec2(0.25, 1.0)); }`)
      .replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', 'vec4 sampledDiffuseColor = atlT( map, vMapUv ); tintM = step(0.5, sampledDiffuseColor.a); sampledDiffuseColor.a = 1.0;')
      .replace('texture2D( emissiveMap, vEmissiveMapUv )', 'atlT( emissiveMap, vEmissiveMapUv )')
      .replace(/texture2D\( bumpMap, /g, 'atlT( bumpMap, ')
      .replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb *= mix(vec3(1.0), vColor, tintM);\n#endif');
  };
  mat.needsUpdate = true; return mat;
}
