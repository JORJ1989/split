// Context-aware life: trees, street furniture, landmarks, traffic, trains, boats, planes, people and wildlife.
// Everything here is chosen from what the map says is at a place: land cover, mapped props, POIs, road class,
// region (coalfields, Amish country, horse country, elk range, coast, Lake Erie), elevation, season and time of day.
import { makeFall } from './water6.js';
import * as THREE from './three.module.min.js';
import { TS, CFG, G, CELL, DRIVE, WALK, rnd, segDist, ENV, PROPS, decode, resample, Hw, coverOf, weatherize } from './world.js';
import { decorateMore, update2, plateMat, teamAt, breedAt, ponyLand, openNow, T2 } from './life2.js';
import { decorateV4, update3 } from './life3.js';
export { openNow };

const col = h => new THREE.Color(h);
export const HOOKS = { decorate: null, roadFx: null };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const basic = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
const Q = 4096;
if (!ENV.windU) ENV.windU = { value: 1 };

// ---------------------------------------------------------------- regions
const REG = {
  coal: [[-82.65, 37.2, -80.8, 38.55], [-83.9, 36.75, -82.0, 38.1], [-83.1, 36.8, -81.6, 37.45], [-80.6, 39.3, -79.6, 40.0], [-76.9, 40.4, -75.6, 41.0]],
  amish: [[-82.15, 40.4, -81.6, 40.8], [-77.85, 40.5, -77.35, 40.78], [-76.5, 39.85, -75.85, 40.2], [-81.35, 41.35, -80.95, 41.65], [-79.5, 39.55, -79.2, 39.72], [-80.5, 40.95, -80.2, 41.3]],
  horse: [[-84.8, 37.85, -84.15, 38.4]],
  elk: [[-83.7, 37.0, -82.4, 37.8], [-78.7, 41.15, -77.9, 41.65], [-82.4, 36.95, -81.9, 37.35], [-82.3, 37.6, -81.6, 38.0]],
  bay: [[-77.4, 36.5, -75.0, 39.65]],
  erie: [[-83.6, 41.35, -78.8, 42.95]],
  bigcity: [[-80.1, 40.38, -79.9, 40.5], [-75.3, 39.88, -75.05, 40.05], [-83.1, 39.9, -82.9, 40.03], [-81.75, 41.44, -81.6, 41.53], [-85.85, 38.18, -85.65, 38.3],
    [-76.7, 39.25, -76.53, 39.35], [-77.5, 37.5, -77.38, 37.58], [-84.55, 38.0, -84.45, 38.08], [-81.68, 38.32, -81.59, 38.38], [-77.15, 38.8, -77.0, 38.95]],
};
const inReg = (t, k) => REG[k].some(b => t.lon >= b[0] && t.lat >= b[1] && t.lon <= b[2] && t.lat <= b[3]);
export function regionFlags(t) {
  if (t.reg) return t.reg;
  const h = t.hg ? t.hg[32 * 65 + 32] : 0;
  t.reg = { coal: inReg(t, 'coal'), amish: inReg(t, 'amish'), horse: inReg(t, 'horse'), elk: inReg(t, 'elk'), bay: inReg(t, 'bay'), erie: inReg(t, 'erie'), city: inReg(t, 'bigcity'), mtn: h > 550, high: h > 1000, h };
  return t.reg;
}
export const season = () => { const m = ENV.month, d = ENV.day || new Date().getDate(); return { m, xmas: m === 11 || (m === 10 && d >= 24), fall: m >= 8 && m <= 10, bare: m === 11 || m <= 2 || (m === 10 && d > 15), spring: m === 3 || m === 4, summer: m >= 5 && m <= 7, oct: m === 9, winter: m === 11 || m <= 1 }; };

// ---------------------------------------------------------------- templates
// a template is merged non-indexed geometry with baked colours and a sway weight per vertex; white parts take a tint
function part(geo, color, sway = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, c = new Float32Array(n * 3), s = new Float32Array(n), cc = col(color);
  for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; s[i] = sway ? Math.max(0, g.attributes.position.getY(i)) * sway : 0; }
  return { pos: g.attributes.position.array, nor: g.attributes.normal.array, col: c, sw: s, n };
}
function T(...parts) {
  const n = parts.reduce((a, p) => a + p.n, 0), o = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), sw: new Float32Array(n), n };
  let k = 0; for (const p of parts) { o.pos.set(p.pos, k * 3); o.nor.set(p.nor, k * 3); o.col.set(p.col, k * 3); o.sw.set(p.sw, k); k += p.n; }
  return o;
}
const bx = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r1, r2, h, s, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r1, r2, h, s).translate(x, y, z);
const cone = (r, h, s, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, s).translate(x, y, z);
const sph = (r, x = 0, y = 0, z = 0, d = 0) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z);
const rx = (g, a) => g.rotateX(a), rz = (g, a) => g.rotateZ(a);
const WOOD = 0x6a4a2e, STEEL = 0x7d8185, DARKS = 0x3a3d40, WHITE = 0xfdfdfd, CONC = 0xb0aca4, RED = 0xb8261e, GRN = 0x2e6a3a, BLUE = 0x2a4f8a, PAINT = 0xeeeeea;
const TPL = {
  // trees: crowns sway, trunks do not (white = tinted per tree by species and season)
  crown: T(part(new THREE.IcosahedronGeometry(1, 0).scale(3.2, 4, 3.2).translate(0, 6, 0), WHITE, 0.06)),
  crownRound: T(part(new THREE.IcosahedronGeometry(1, 1).scale(2.2, 2, 2.2).translate(0, 3.2, 0), WHITE, 0.08)),
  trunk: T(part(new THREE.CylinderGeometry(0.25, 0.38, 3.4, 5, 1, true).translate(0, 1.7, 0), 0x4a3a2a)),
  farCrown: T(part(new THREE.OctahedronGeometry(1, 0).scale(3.4, 5, 3.4).translate(0, 5.5, 0), WHITE, 0.04)),
  farCone: T(part(new THREE.ConeGeometry(2.8, 11, 5, 1, true).translate(0, 6, 0), WHITE, 0.03)),
  farBare: T(part(new THREE.ConeGeometry(2.2, 8, 4, 1, true).translate(0, 5, 0), 0x5e5046, 0.03)),
  conifer: T(part(cone(2.8, 6, 7, 0, 4.5, 0), WHITE, 0.05), part(cone(2.0, 5, 7, 0, 8, 0), WHITE, 0.05), part(cyl(0.2, 0.3, 2, 5, 0, 1, 0), 0x3a2a1e)),
  spruce: T(part(cone(1.6, 7, 6, 0, 5, 0), WHITE, 0.04), part(cone(1.2, 6, 6, 0, 9.5, 0), WHITE, 0.04), part(cyl(0.18, 0.26, 2, 5, 0, 1, 0), 0x3a2a1e)),
  bare: T(part(new THREE.CylinderGeometry(0.18, 0.4, 7, 5, 1, true).translate(0, 3.5, 0), 0x5a4c40, 0.03),
    ...[[0.7, 0.9, 6, 0], [-0.8, -0.9, 5.4, 0.3], [0.9, 0, 6.5, 0.8], [-0.6, 0.3, 6.8, -0.7]].map(([a, ox, oy, oz]) => part(new THREE.CylinderGeometry(0.06, 0.12, 3, 3, 1, true).rotateZ(a).rotateX(oz * 0.8).translate(ox, oy, oz), 0x5a4c40, 0.06))),
  // v4 species: sycamores (pale mottled bark, white upper limbs in winter) along rivers; loblolly pines with tall bare trunks on the coastal plain
  sycamore: T(part(new THREE.IcosahedronGeometry(1, 1).scale(4.2, 3.6, 4.2).translate(0, 8.2, 0), WHITE, 0.06), part(cyl(0.3, 0.5, 6.5, 6, 0, 3.25, 0), 0xc9c2b0),
    part(rz(cyl(0.12, 0.2, 3.4, 4), 0.7).translate(1.0, 6.6, 0), 0xe8e4d8), part(rz(cyl(0.1, 0.18, 3.0, 4), -0.8).translate(-0.9, 6.8, 0.3), 0xe8e4d8)),
  sycamoreBare: T(part(cyl(0.3, 0.5, 6.5, 6, 0, 3.25, 0), 0xc9c2b0),
    ...[[0.7, 1.1, 7.2, 0], [-0.8, -1.0, 7.0, 0.4], [0.5, 0.3, 8.4, -0.9], [-0.4, -0.2, 8.6, 0.9], [1.1, 1.6, 8.0, 0.6]].map(([a, ox, oy, oz]) => part(new THREE.CylinderGeometry(0.06, 0.14, 4, 3, 1, true).rotateZ(a).rotateX(oz * 0.6).translate(ox, oy, oz), 0xf0ede4, 0.05))),
  loblolly: T(part(cyl(0.22, 0.36, 11, 6, 0, 5.5, 0), 0x5a4232), part(new THREE.IcosahedronGeometry(1, 0).scale(2.8, 2.0, 2.8).translate(0, 12.2, 0), WHITE, 0.05),
    part(new THREE.IcosahedronGeometry(1, 0).scale(2.0, 1.4, 2.0).translate(0.8, 10.6, -0.5), WHITE, 0.05)),
  snag: T(part(cyl(0.15, 0.35, 6, 5, 0, 3, 0), 0x8a8478), part(rz(cyl(0.05, 0.09, 1.8, 4), 1.1).translate(0.6, 4.5, 0), 0x8a8478)),
  bush: T(part(new THREE.IcosahedronGeometry(1, 0).scale(1.2, 0.9, 1.2).translate(0, 0.6, 0), WHITE, 0.1)),
  reeds: T(...[[0, 0], [0.3, 0.2], [-0.25, 0.3], [0.1, -0.3], [-0.3, -0.2]].map(([x, z]) => part(cyl(0.03, 0.04, 1.6, 3, x, 0.8, z), 0x8a8a4a, 0.25)), part(cyl(0.06, 0.06, 0.3, 4, 0, 1.5, 0), 0x5a3a22, 0.25)),
  flower: T(part(bx(0.25, 0.25, 0.25, 0, 0.4, 0), WHITE, 0.4), part(cyl(0.02, 0.02, 0.4, 3, 0, 0.2, 0), 0x4a7a3a)),
  rock: T(part(new THREE.DodecahedronGeometry(1, 0).scale(1.2, 0.7, 1).translate(0, 0.3, 0), 0x8a857c)),
  // farm
  bale: T(part(rz(cyl(0.8, 0.8, 1.3, 10), Math.PI / 2).translate(0, 0.8, 0), 0xc9a95a)),
  baleWrap: T(part(rz(cyl(0.8, 0.8, 1.3, 10), Math.PI / 2).translate(0, 0.8, 0), 0xf0f0ec)),
  shock: T(part(cone(0.7, 2.2, 6, 0, 1.1, 0), 0xc0a060, 0.05)),
  pumpkin: T(part(new THREE.IcosahedronGeometry(0.3, 0).scale(1, 0.75, 1).translate(0, 0.25, 0), 0xe07a1a), part(cyl(0.04, 0.04, 0.12, 4, 0, 0.5, 0), 0x3a5a2a)),
  silo: T(part(cyl(3, 3, 16, 14, 0, 8, 0), 0xd8d4c8), part(new THREE.IcosahedronGeometry(3, 1).scale(1, 0.6, 1).translate(0, 16, 0), 0x9aa0a4)),
  siloBlue: T(part(cyl(2.8, 2.8, 18, 14, 0, 9, 0), 0x2a3e5e), part(new THREE.IcosahedronGeometry(2.8, 1).scale(1, 0.6, 1).translate(0, 18, 0), 0x2a3e5e)),
  vineRow: T(part(bx(0.6, 1.4, 6, 0, 0.7, 0), 0x4e6a2a, 0.05), part(bx(0.1, 1.8, 0.1, 0, 0.9, 2.9), WOOD), part(bx(0.1, 1.8, 0.1, 0, 0.9, -2.9), WOOD)),
  // cemetery
  stone: T(part(bx(0.7, 0.9, 0.2, 0, 0.45, 0), 0x9a9890)),
  stoneRound: T(part(bx(0.7, 0.6, 0.2, 0, 0.3, 0), 0x8a8880), part(rx(cyl(0.35, 0.35, 0.2, 10), Math.PI / 2).translate(0, 0.6, 0), 0x8a8880)),
  obelisk: T(part(bx(0.9, 0.5, 0.9, 0, 0.25, 0), 0x9a968c), part(cyl(0.22, 0.38, 3.2, 4, 0, 2.1, 0), 0xa8a49a), part(cone(0.25, 0.4, 4, 0, 3.9, 0), 0xa8a49a)),
  // golf, pitches
  pin: T(part(cyl(0.03, 0.03, 2.2, 4, 0, 1.1, 0), PAINT), part(bx(0.02, 0.4, 0.55, 0, 1.95, 0.28), 0xd82a2a, 0.3)),
  goal: T(part(bx(0.12, 2.4, 0.12, -3.6, 1.2, 0), PAINT), part(bx(0.12, 2.4, 0.12, 3.6, 1.2, 0), PAINT), part(bx(7.3, 0.12, 0.12, 0, 2.4, 0), PAINT)),
  backstop: T(part(bx(10, 4, 0.06, 0, 2, 0), 0x6a6e72), part(bx(0.15, 4, 0.15, -5, 2, 0), STEEL), part(bx(0.15, 4, 0.15, 5, 2, 0), STEEL)),
  floodPole: T(part(cyl(0.25, 0.35, 22, 6, 0, 11, 0), STEEL), part(bx(3, 1.4, 0.4, 0, 22, 0), DARKS)),
  floodLamp: T(part(bx(2.8, 1.2, 0.1, 0, 22, 0.25), 0xfff6e0)),
  sandTrap: T(part(cyl(4, 4.5, 0.06, 12, 0, 0.03, 0).scale(1.4, 1, 0.8), 0xe0d0a0)),
  // street furniture
  sigPole: T(part(cyl(0.16, 0.2, 6.6, 8, 0, 3.3, 0), 0x55595d)),
  sigHead: T(part(bx(0.55, 1.4, 0.55, 0, 0, 0), 0x2b2b26)),
  stop: T(part(cyl(0.04, 0.04, 2.3, 4, 0, 1.15, 0), STEEL), part(rx(cyl(0.38, 0.38, 0.04, 8), Math.PI / 2).rotateZ(Math.PI / 8).translate(0, 2.3, 0.03), RED), part(rx(cyl(0.41, 0.41, 0.03, 8), Math.PI / 2).rotateZ(Math.PI / 8).translate(0, 2.3, 0), PAINT)),
  yield: T(part(cyl(0.04, 0.04, 2.2, 4, 0, 1.1, 0), STEEL), part(rx(cyl(0.5, 0.5, 0.04, 3), Math.PI / 2).rotateZ(Math.PI).translate(0, 2.2, 0.03), RED), part(rx(cyl(0.3, 0.3, 0.05, 3), Math.PI / 2).rotateZ(Math.PI).translate(0, 2.25, 0.05), PAINT)),
  shelter: T(part(bx(3.2, 0.1, 1.6, 0, 2.5, 0), 0x3a5a7a), part(bx(3.2, 2.4, 0.06, 0, 1.25, -0.75), 0x9ab0c0), part(bx(0.06, 2.4, 1.5, -1.6, 1.25, 0), 0x9ab0c0),
    part(bx(2.2, 0.08, 0.45, 0, 0.5, -0.45), WOOD), part(cyl(0.04, 0.04, 2.8, 4, 2.1, 1.4, 0.6), STEEL), part(bx(0.5, 0.5, 0.04, 2.1, 2.7, 0.6), BLUE)),
  busSign: T(part(cyl(0.04, 0.04, 2.8, 4, 0, 1.4, 0), STEEL), part(bx(0.5, 0.6, 0.04, 0, 2.6, 0), BLUE)),
  lampPost: T(part(cyl(0.08, 0.12, 7.5, 6, 0, 3.75, 0), 0x4a4e52), part(bx(0.1, 0.1, 1.6, 0, 7.4, 0.8), 0x4a4e52)),
  lampHead: T(part(bx(0.45, 0.18, 0.8, 0, 7.3, 1.5), 0xfff0c8)),
  lampOld: T(part(cyl(0.07, 0.12, 4, 6, 0, 2, 0), 0x1e2a22), part(cyl(0.2, 0.25, 0.1, 6, 0, 4.0, 0), 0x1e2a22)),
  lampOldHead: T(part(cyl(0.18, 0.12, 0.6, 6, 0, 4.35, 0), 0xfff0c8)),
  mile: T(part(bx(0.25, 1.0, 0.06, 0, 0.9, 0), 0x2a6a3a), part(cyl(0.025, 0.025, 1.2, 4, 0, 0.6, -0.04), STEEL)),
  bench: T(part(bx(1.6, 0.06, 0.45, 0, 0.45, 0), WOOD), part(bx(1.6, 0.4, 0.05, 0, 0.75, -0.22), WOOD), part(bx(0.06, 0.45, 0.45, -0.7, 0.22, 0), 0x2a2a2a), part(bx(0.06, 0.45, 0.45, 0.7, 0.22, 0), 0x2a2a2a)),
  picnic: T(part(bx(1.8, 0.06, 0.8, 0, 0.75, 0), WOOD), part(bx(1.8, 0.05, 0.3, 0, 0.45, 0.6), WOOD), part(bx(1.8, 0.05, 0.3, 0, 0.45, -0.6), WOOD), part(bx(0.08, 0.75, 1.5, -0.7, 0.37, 0), WOOD), part(bx(0.08, 0.75, 1.5, 0.7, 0.37, 0), WOOD)),
  bin: T(part(cyl(0.3, 0.27, 0.9, 8, 0, 0.45, 0), 0x2e4a32)),
  mailbox: T(part(bx(0.55, 0.9, 0.55, 0, 0.75, 0), 0x2a4a8a), part(rz(cyl(0.275, 0.275, 0.55, 10), Math.PI / 2).translate(0, 1.2, 0), 0x2a4a8a), part(bx(0.06, 0.3, 0.06, -0.2, 0.15, 0), DARKS), part(bx(0.06, 0.3, 0.06, 0.2, 0.15, 0), DARKS)),
  ruralBox: T(part(cyl(0.05, 0.05, 1.1, 4, 0, 0.55, 0), WOOD), part(bx(0.25, 0.25, 0.5, 0, 1.2, 0), 0x6a6e72), part(bx(0.02, 0.12, 0.08, 0.14, 1.32, -0.1), RED)),
  fountain: T(part(cyl(2.2, 2.4, 0.6, 16, 0, 0.3, 0), CONC), part(cyl(1.9, 1.9, 0.05, 16, 0, 0.55, 0), 0x3a7a9a), part(cyl(0.25, 0.35, 1.4, 8, 0, 1.1, 0), CONC), part(cyl(0.08, 0.35, 1.2, 8, 0, 2.3, 0), 0xc8e0f0, 0.02)),
  water: T(part(cyl(0.18, 0.22, 0.95, 6, 0, 0.47, 0), 0x6a6e72), part(cyl(0.25, 0.2, 0.1, 6, 0, 1.0, 0), 0x6a6e72)),
  bikes: T(...[-0.9, -0.3, 0.3, 0.9].map(x => part(new THREE.TorusGeometry(0.38, 0.03, 4, 10, Math.PI).translate(x, 0, 0), STEEL))),
  phone: T(part(bx(0.9, 2.3, 0.9, 0, 1.15, 0), 0x9a9ea2), part(bx(0.92, 0.25, 0.92, 0, 2.2, 0), BLUE)),
  vend: T(part(bx(0.9, 1.8, 0.75, 0, 0.9, 0), 0xc23b2e)),
  vendFront: T(part(bx(0.6, 1.1, 0.02, 0, 1.15, 0.39), 0xfff2d0)),
  hydrant: T(part(cyl(0.14, 0.16, 0.65, 6, 0, 0.32, 0), 0xc8281e), part(sph(0.15, 0, 0.68, 0, 0), 0xe8c020), part(rz(cyl(0.05, 0.05, 0.45, 6), Math.PI / 2).translate(0, 0.45, 0), 0xc8281e)),
  swing: T(part(rz(cyl(0.05, 0.05, 2.6, 4), 0.25).translate(-2, 1.2, 0.5), 0x2a6aa8), part(rz(cyl(0.05, 0.05, 2.6, 4), -0.25).translate(-2, 1.2, -0.5), 0x2a6aa8),
    part(rz(cyl(0.05, 0.05, 2.6, 4), 0.25).translate(2, 1.2, 0.5), 0x2a6aa8), part(rz(cyl(0.05, 0.05, 2.6, 4), -0.25).translate(2, 1.2, -0.5), 0x2a6aa8),
    part(rz(cyl(0.06, 0.06, 4.2, 6), Math.PI / 2).translate(0, 2.45, 0), 0x2a6aa8), part(bx(0.5, 0.05, 0.2, -0.8, 0.5, 0), 0x2a2a2a), part(bx(0.5, 0.05, 0.2, 0.8, 0.5, 0), 0x2a2a2a),
    part(bx(0.02, 1.95, 0.02, -0.8, 1.48, 0), STEEL), part(bx(0.02, 1.95, 0.02, 0.8, 1.48, 0), STEEL)),
  slide: T(part(bx(0.7, 0.06, 3.4, 0, 0, 0).rotateX(0.55).translate(0, 1.1, 0), 0xe8b830), part(bx(0.7, 1.8, 0.7, 0, 0.9, -1.9), 0xc23b2e), part(bx(0.6, 0.08, 0.6, 0, 1.85, -1.9), 0x2a6aa8)),
  firepit: T(part(rx(new THREE.TorusGeometry(0.6, 0.15, 5, 10), Math.PI / 2).translate(0, 0.12, 0), 0x6a645c)),
  embers: T(part(cone(0.35, 0.6, 5, 0, 0.3, 0), 0xff8a2a)),
  // power and industry
  pylon: T(part(cyl(0.6, 2.6, 28, 4, 0, 14, 0).rotateY(Math.PI / 4), 0x8c9094), part(bx(14, 0.5, 0.6, 0, 24, 0), 0x8c9094), part(bx(10, 0.5, 0.6, 0, 28, 0), 0x8c9094), part(cone(0.6, 3, 4, 0, 29.5, 0).rotateY(Math.PI / 4), 0x8c9094)),
  upole: T(part(new THREE.CylinderGeometry(0.13, 0.17, 10, 5, 1, true).translate(0, 5, 0), 0x5a4632), part(bx(2.2, 0.12, 0.12, 0, 9.4, 0), 0x5a4632), part(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 6, 1, true).translate(0.4, 8.4, 0.3), 0x8a8e92)),
  turbTower: T(part(cyl(1.4, 2.4, 80, 12, 0, 40, 0), 0xf2f2ee), part(bx(2.4, 2.6, 8, 0, 81, -1.5), 0xf2f2ee)),
  blades: T(...[0, 1, 2].map(k => part(bx(1.4, 38, 0.3, 0, 19, 0).rotateZ(k * Math.PI * 2 / 3), 0xf6f6f2)), part(sph(1.3, 0, 0, 0, 1), 0xf6f6f2)),
  solar: T(...[-3.2, 0, 3.2].map(x => part(bx(3, 0.08, 1.8, x, 0, 0).rotateX(-0.5).translate(0, 1.3, 0), 0x1e2a4a)), part(bx(9.6, 0.1, 0.1, 0, 0.8, 0), STEEL)),
  wtower: T(...[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([x, z]) => part(cyl(0.3, 0.4, 24, 6, x, 12, z), 0xa8acb0)), part(cyl(0.9, 0.9, 24, 8, 0, 12, 0), 0xa8acb0),
    part(new THREE.IcosahedronGeometry(6, 2).scale(1, 0.75, 1).translate(0, 28, 0), 0xdcdcd6)),
  mast: T(part(cyl(0.3, 1.6, 90, 3, 0, 45, 0), 0xc23b2e), ...[15, 45, 75].map(y => part(cyl(0.6, 0.9, 10, 3, 0, y, 0), PAINT))),
  well: T(part(bx(1.2, 3.2, 0.6, 0, 1.6, 0), 0x5a5e62), part(bx(3, 0.6, 1.4, -1, 0.3, 0), 0x5a5e62)),
  beam: T(part(bx(6.5, 0.45, 0.4, 0.5, 0, 0), 0xc8a020), part(bx(0.5, 1.6, 0.6, 3.6, -0.6, 0), 0xc8a020), part(bx(1.2, 0.9, 0.5, -2.8, -0.2, 0), 0x3a3d40)),
  flagPole: T(part(cyl(0.06, 0.09, 10, 6, 0, 5, 0), 0xd8d8d4), part(sph(0.15, 0, 10.1, 0, 0), 0xd8b830)),
  lighthouse: T(part(cyl(2.0, 3.2, 22, 14, 0, 11, 0), PAINT), part(cyl(2.05, 3.0, 4, 14, 0, 12, 0), RED), part(cyl(1.8, 1.8, 0.4, 12, 0, 22.2, 0), 0x2a2a2a), part(cone(1.8, 2, 12, 0, 25.2, 0), 0x2a2a2a)),
  lightRoom: T(part(cyl(1.4, 1.4, 2.2, 10, 0, 23.4, 0), 0xfff0b0)),
  tank: T(part(cyl(9, 9, 10, 20, 0, 5, 0), 0xdcdcd4), part(cone(9.2, 1.2, 20, 0, 10.6, 0), 0xc8c8c0)),
  chimney: T(part(cyl(1.4, 2.2, 45, 12, 0, 22.5, 0), 0x9a4a3a), part(cyl(1.5, 1.5, 2, 12, 0, 44, 0), 0x2a2a2a)),
  windTower: T(part(cyl(1.6, 3, 12, 8, 0, 6, 0), 0xd8d0c0), part(cone(2, 3, 8, 0, 13.5, 0), 0x6a4a3a)),
  sails: T(...[0, 1, 2, 3].map(k => part(bx(1.4, 8, 0.12, 0, 4.2, 0).rotateZ(k * Math.PI / 2), 0xe8e0d0))),
  billboard: T(part(bx(0.4, 7, 0.4, -3.5, 3.5, 0), STEEL), part(bx(0.4, 7, 0.4, 3.5, 3.5, 0), STEEL), part(bx(9.5, 0.15, 1.2, 0, 4.4, 0.4), STEEL)),
  memorial: T(part(bx(1.6, 0.4, 1.6, 0, 0.2, 0), 0x8a867c), part(bx(0.9, 1.4, 0.35, 0, 1.1, 0), 0x6a665e), part(bx(0.7, 0.4, 0.02, 0, 1.2, 0.18), 0x9a7a3a)),
  tent: T(part(cone(1.6, 1.7, 4, 0, 0.85, 0).rotateY(Math.PI / 4).scale(1, 1, 1.4), WHITE)),
  scope: T(part(cyl(0.06, 0.06, 1.2, 6, 0, 0.6, 0), STEEL), part(rx(cyl(0.1, 0.12, 0.5, 8), 1.4).translate(0, 1.3, 0), 0x2a6a4a), part(bx(3, 0.06, 0.06, 0, 1.0, -0.6), STEEL), part(bx(3, 0.06, 0.06, 0, 0.5, -0.6), STEEL)),
  art: T(part(new THREE.TorusKnotGeometry(0.8, 0.22, 40, 6).translate(0, 2.2, 0), 0xc87a2a), part(bx(1.2, 0.8, 1.2, 0, 0.4, 0), CONC)),
  gate: T(part(bx(0.25, 1.4, 0.25, -2.2, 0.7, 0), WOOD), part(bx(0.25, 1.4, 0.25, 2.2, 0.7, 0), WOOD), part(bx(4.2, 0.1, 0.08, 0, 1.0, 0), PAINT), part(bx(4.2, 0.1, 0.08, 0, 0.6, 0), PAINT)),
  crossbuck: T(part(cyl(0.07, 0.07, 3.8, 6, 0, 1.9, 0), PAINT), part(bx(1.5, 0.25, 0.03, 0, 0, 0).rotateZ(0.6).translate(0, 3.4, 0), PAINT), part(bx(1.5, 0.25, 0.03, 0, 0, 0).rotateZ(-0.6).translate(0, 3.4, 0), PAINT), part(bx(1.1, 0.15, 0.1, 0, 2.6, 0), 0x2a2a2a)),
  // roofs and houses
  spire: T(part(bx(1, 1, 1, 0, 0.5, 0), 0xd8d0c0), part(cone(0.75, 1, 4, 0, 1.5, 0).rotateY(Math.PI / 4), 0x4a4e52), part(bx(0.05, 0.5, 0.05, 0, 2.25, 0), 0xd8b830), part(bx(0.28, 0.05, 0.05, 0, 2.38, 0), 0xd8b830)),
  hchim: T(part(bx(0.7, 2, 0.7, 0, 1, 0), 0x8a3e30), part(bx(0.85, 0.15, 0.85, 0, 2, 0), 0x5a5a58)),
  hvac: T(part(bx(1.8, 1.1, 1.3, 0, 0.55, 0), 0xb8bcc0), part(cyl(0.5, 0.5, 0.06, 10, 0, 1.12, 0), 0x3a3d40)),
  vent: T(part(cyl(0.3, 0.3, 1.2, 8, 0, 0.6, 0), 0x9a9ea2), part(cone(0.45, 0.4, 8, 0, 1.4, 0), 0x9a9ea2)),
  rooftank: T(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(bx(0.15, 2, 0.15, x, 1, z), DARKS)), part(cyl(1.6, 1.6, 3, 10, 0, 3.5, 0), 0x7a5a3a), part(cone(1.7, 1, 10, 0, 5.5, 0), 0x5a4a3a)),
  dish: T(part(cyl(0.03, 0.03, 0.6, 4, 0, 0.3, 0), DARKS), part(rx(cyl(0.4, 0.05, 0.12, 10), -0.9).translate(0, 0.65, 0.05), 0xd8d8d4)),
  propane: T(part(rz(cyl(0.5, 0.5, 2.2, 10), Math.PI / 2).translate(0, 0.8, 0), 0xeeeeea), part(sph(0.5, 1.1, 0.8, 0, 1), 0xeeeeea), part(sph(0.5, -1.1, 0.8, 0, 1), 0xeeeeea), part(bx(2, 0.3, 0.4, 0, 0.15, 0), CONC)),
  hoop: T(part(cyl(0.06, 0.06, 3, 6, 0, 1.5, 0), DARKS), part(bx(1.2, 0.8, 0.05, 0, 3.1, 0.3), PAINT), part(rx(new THREE.TorusGeometry(0.23, 0.02, 4, 10), Math.PI / 2).translate(0, 2.9, 0.55), 0xe05a1a)),
  woodpile: T(...[0, 1, 2].map(k => part(rz(cyl(0.12, 0.12, 2.2, 5), Math.PI / 2).translate(0, 0.15 + k * 0.22, 0), 0x7a5a3a)), ...[0, 1].map(k => part(rz(cyl(0.12, 0.12, 2.2, 5), Math.PI / 2).translate(0, 0.26 + k * 0.22, 0.22), 0x8a6a48))),
  pool: T(part(cyl(2.4, 2.4, 1.2, 16, 0, 0.6, 0), 0x6a9ac0), part(cyl(2.3, 2.3, 0.05, 16, 0, 1.15, 0), 0x4ab0d8)),
  trampoline: T(part(cyl(1.8, 1.8, 0.1, 14, 0, 0.9, 0), 0x1a1a1a), ...[0, 1, 2, 3].map(k => part(cyl(0.04, 0.04, 0.9, 4, Math.cos(k * 1.57) * 1.7, 0.45, Math.sin(k * 1.57) * 1.7), STEEL))),
  snowman: T(part(sph(0.55, 0, 0.5, 0, 1), PAINT), part(sph(0.4, 0, 1.25, 0, 1), PAINT), part(sph(0.28, 0, 1.8, 0, 1), PAINT), part(cone(0.06, 0.3, 4, 0, 0, 0).rotateX(1.5).translate(0, 1.8, 0.3), 0xe07a1a)),
  wreath: T(part(new THREE.TorusGeometry(0.35, 0.1, 5, 12), 0x2a5a2a), part(bx(0.15, 0.12, 0.05, 0, -0.3, 0.08), 0xc82a2a)),
  xtree: T(part(cone(1, 2.6, 8, 0, 1.6, 0), 0x2a5a2a), part(bx(0.15, 0.3, 0.15, 0, 0.15, 0), 0x5a3a22)),
  // vehicles parked as static props (white body takes the paint colour)
  parked: T(part(bx(1.9, 0.8, 4.4, 0, 0.75, 0), WHITE), part(bx(1.7, 0.6, 2.2, 0, 1.45, -0.2), 0x1f2f38), ...[[-0.9, 1.4], [0.9, 1.4], [-0.9, -1.4], [0.9, -1.4]].map(([x, z]) => part(rz(cyl(0.38, 0.38, 0.3, 8), Math.PI / 2).translate(x, 0.38, z), 0x1d1f21))),
  parkedTruck: T(part(bx(2.0, 0.9, 5.4, 0, 0.95, 0), WHITE), part(bx(1.9, 0.8, 2.0, 0, 1.8, 0.5), WHITE), part(bx(1.92, 0.6, 1.6, 0, 1.85, 0.6), 0x1f2f38), ...[[-0.95, 1.7], [0.95, 1.7], [-0.95, -1.7], [0.95, -1.7]].map(([x, z]) => part(rz(cyl(0.45, 0.45, 0.3, 8), Math.PI / 2).translate(x, 0.45, z), 0x1d1f21))),
  // industry, construction, quarry, coal
  container: T(part(bx(2.4, 2.6, 12, 0, 1.3, 0), WHITE)),
  cone: T(part(cone(0.18, 0.7, 8, 0, 0.35, 0), 0xe86a1a), part(bx(0.4, 0.04, 0.4, 0, 0.02, 0), 0x2a2a2a)),
  barrier: T(part(bx(2, 0.8, 0.5, 0, 0.4, 0), 0xe8e4dc), part(bx(2, 0.15, 0.52, 0, 0.6, 0), 0xe86a1a)),
  craneMast: T(part(bx(1.6, 50, 1.6, 0, 25, 0), 0xe8b830), part(bx(1.2, 1.2, 50, 0, 50.6, 12), 0xe8b830), part(bx(3, 3, 3, 0, 49, -10), 0x5a5e62), part(bx(2.5, 2, 2.5, 0, 52, 0), 0xe8b830)),
  excav: T(part(bx(2.6, 0.8, 3.6, 0, 0.4, 0), 0x2a2a2a), part(bx(2.4, 1.4, 2.4, 0, 1.5, -0.3), 0xe8b830), part(bx(0.5, 0.5, 4, 0, 0, 0).rotateX(-0.5).translate(0.6, 2.6, 2.2), 0xe8b830)),
  dump: T(part(bx(3, 1.8, 3, 0, 1.6, 3), 0xe8b830), part(bx(3.4, 2.2, 5.5, 0, 2.2, -1.4), 0xd8a820), ...[[-1.5, 2.6], [1.5, 2.6], [-1.5, -2.4], [1.5, -2.4]].map(([x, z]) => part(rz(cyl(0.9, 0.9, 0.7, 10), Math.PI / 2).translate(x, 0.9, z), 0x1d1f21))),
  coalPile: T(part(cone(14, 9, 9, 0, 4.5, 0), 0x1e1e20)),
  rockPile: T(part(cone(10, 6, 7, 0, 3, 0), 0x8a8276)),
  conveyor: T(part(bx(1.6, 1.2, 40, 0, 0, 0).rotateX(-0.35).translate(0, 8, 0), 0x6a6e72), part(bx(0.6, 14, 0.6, 0, 7, 16), 0x5a5e62)),
  tipple: T(part(bx(10, 14, 8, 0, 10, 0), 0x5a4c40), ...[[-4, -3], [4, -3], [-4, 3], [4, 3]].map(([x, z]) => part(bx(0.6, 4, 0.6, x, 2, z), 0x3a3d40)), part(bx(10.4, 0.6, 8.4, 0, 17.3, 0), 0x3a3d40)),
  helipad: T(part(cyl(9, 9, 0.12, 24, 0, 0.06, 0), 0x6a6a68), part(bx(1, 0.02, 6, -2, 0.13, 0), PAINT), part(bx(1, 0.02, 6, 2, 0.13, 0), PAINT), part(bx(3, 0.02, 1, 0, 0.13, 0), PAINT)),
  windsock: T(part(cyl(0.06, 0.06, 6, 6, 0, 3, 0), STEEL), part(rx(cyl(0.35, 0.15, 2, 8), Math.PI / 2).translate(0, 5.8, 1.1), 0xe86a1a, 0.4)),
  bunting: T(...[0, 1, 2, 3, 4, 5].map(k => part(cone(0.18, 0.4, 3, 0, 0, 0).rotateZ(Math.PI).translate(-2.5 + k, 3.8, 0), [0xc82a2a, 0xeeeeee, 0x2a4a9a][k % 3])), part(cyl(0.05, 0.05, 4, 4, -3, 2, 0), STEEL), part(cyl(0.05, 0.05, 4, 4, 3, 2, 0), STEEL)),
  canoe: T(part(bx(0.8, 0.35, 4.6, 0, 0.18, 0), 0xc23b2e)),
  dock: T(part(bx(2.2, 0.25, 14, 0, 0.5, 0), 0x8a6a48), ...[-6, -2, 2, 6].map(z => part(cyl(0.15, 0.15, 3, 5, 1.1, -0.5, z), 0x5a4632))),
  cairn: T(part(cone(1.2, 1.4, 6, 0, 0.7, 0), 0x8a857c), part(bx(0.15, 1, 0.15, 0, 1.6, 0), WOOD), part(bx(0.8, 0.4, 0.05, 0, 1.9, 0), 0x6a4a2e)),
  cascade: T(part(bx(6, 14, 0.4, 0, 7, 0), 0xdde8ee)),
  crate: T(part(bx(0.8, 0.5, 0.6, 0, 0.25, 0), 0x9a7a4a), part(bx(0.7, 0.1, 0.5, 0, 0.5, 0), 0xc83a2a)),
  stand: T(part(bx(4, 0.15, 2.4, 0, 2.4, 0), 0x6a4a2e), part(bx(0.15, 2.4, 0.15, -1.9, 1.2, -1.1), WOOD), part(bx(0.15, 2.4, 0.15, 1.9, 1.2, -1.1), WOOD), part(bx(0.15, 2.4, 0.15, -1.9, 1.2, 1.1), WOOD), part(bx(0.15, 2.4, 0.15, 1.9, 1.2, 1.1), WOOD), part(bx(3.6, 0.9, 1, 0, 0.45, 0.6), WOOD)),
  liftTower: T(part(cyl(0.4, 0.6, 12, 8, 0, 6, 0), 0x5a5e62), part(bx(5, 0.4, 0.5, 0, 12, 0), 0x5a5e62)),
  umbrella: T(part(cyl(0.03, 0.03, 2.2, 4, 0, 1.1, 0), PAINT), part(cone(1.2, 0.5, 8, 0, 2.3, 0), WHITE, 0.05)),
  pallet: T(part(bx(1.2, 0.15, 1, 0, 0.07, 0), 0x9a7a4a), part(bx(1, 0.9, 0.8, 0, 0.6, 0), 0x8a6a40)),
  pump: T(part(bx(0.8, 1.7, 1.2, 0, 0.85, 0), 0xe8e4dc), part(bx(0.85, 0.3, 1.25, 0, 1.75, 0), WHITE)),
  island: T(part(bx(1.4, 0.2, 5, 0, 0.1, 0), CONC)),
  plane: T(part(cyl(0.6, 0.5, 7, 8, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 1.4, 0), 0xf0f0ec), part(bx(10, 0.15, 1.4, 0, 1.9, 0.6), 0xf0f0ec), part(bx(3.4, 0.12, 0.9, 0, 1.6, -3.2), 0xf0f0ec), part(bx(0.12, 1.4, 1.0, 0, 2.2, -3.3), 0xc82a2a), part(bx(1.0, 0.5, 1.2, 0, 2.0, 1.4), 0x1f2f38), part(cyl(0.08, 0.08, 1.2, 4, 0, 0.6, 1.8), DARKS), part(cyl(0.08, 0.08, 1.2, 4, 1.3, 0.6, 0), DARKS), part(cyl(0.08, 0.08, 1.2, 4, -1.3, 0.6, 0), DARKS)),
  boatHull: T(part(bx(2.2, 0.8, 6, 0, 0.3, 0), WHITE), part(cone(1.1, 1.6, 4, 0, 0, 0).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(1, 0.55, 1).translate(0, 0.3, 3.8), WHITE), part(bx(1.4, 0.9, 1.6, 0, 1.1, 0.2), 0xe8e4dc), part(bx(1.42, 0.35, 1.0, 0, 1.3, 0.6), 0x1f2f38)),
};

// v4 street-furniture detail: richer versions of the everyday objects you pass hundreds of times a drive
{
  const YEL = 0xe8c020, BLK = 0x1c1c1e, INS = 0x7a8a7a, GLASSY = 0x6a8a9a;
  const face = (fn) => [[0, 1], [0, -1], [1, 0], [-1, 0]].flatMap(([fx, fz]) => fn(fx, fz));
  // traffic signals: black backplates with a yellow reflective border on every face, and a sun visor over each lens
  TPL.sigHead = T(part(bx(0.55, 1.4, 0.55, 0, 0, 0), 0x2b2b26),
    ...face((fx, fz) => [part(bx(fx ? 0.02 : 0.92, 1.78, fz ? 0.02 : 0.92, fx * 0.262, 0, fz * 0.262), YEL), part(bx(fx ? 0.02 : 0.84, 1.7, fz ? 0.02 : 0.84, fx * 0.266, 0, fz * 0.266), BLK),
      ...[0.42, 0, -0.42].map(dy => part(bx(fx ? 0.24 : 0.34, 0.04, fz ? 0.24 : 0.34, fx * 0.42, dy + 0.18, fz * 0.42), BLK))]),
    part(cyl(0.05, 0.05, 0.5, 5, 0, 0.95, 0), BLK));
  // signal poles: concrete footing, pedestrian push-button box and a control cabinet bolt ring
  TPL.sigPole = T(part(cyl(0.16, 0.2, 6.6, 8, 0, 3.3, 0), 0x55595d), part(cyl(0.34, 0.38, 0.3, 8, 0, 0.15, 0), CONC), part(cyl(0.24, 0.24, 0.12, 8, 0, 0.36, 0), 0x45494d),
    part(bx(0.14, 0.22, 0.1, 0, 1.1, 0.2), YEL), part(bx(0.2, 0.2, 0.02, 0, 1.6, 0.21), 0xf0f0ea));
  // cobra-head street lights: grey tapered housing over the glowing lens, a mast-arm bracket and a footing
  TPL.lampPost = T(part(cyl(0.08, 0.13, 7.5, 6, 0, 3.75, 0), 0x6a6e72), part(bx(0.1, 0.1, 1.6, 0, 7.4, 0.8), 0x6a6e72), part(cyl(0.22, 0.26, 0.35, 6, 0, 0.17, 0), CONC),
    part(bx(0.5, 0.2, 0.95, 0, 7.48, 1.55), 0x8a8e92), part(bx(0.36, 0.12, 0.3, 0, 7.55, 2.05), 0x8a8e92), part(bx(0.04, 0.5, 0.04, 0, 7.15, 0.2), 0x6a6e72));
  // wooden utility poles: crossarm with glass insulators, a lower neutral arm, a pole-top pin and a transformer can
  TPL.upole = T(part(new THREE.CylinderGeometry(0.13, 0.17, 10, 5, 1, true).translate(0, 5, 0), 0x5a4632), part(bx(2.2, 0.12, 0.12, 0, 9.4, 0), 0x5a4632),
    ...[-0.95, -0.35, 0.95].map(x => part(cyl(0.05, 0.07, 0.22, 5, x, 9.57, 0), INS)), part(cyl(0.05, 0.07, 0.25, 5, 0, 10.1, 0), INS),
    part(bx(1.1, 0.1, 0.1, 0, 7.6, 0), 0x5a4632), ...[-0.45, 0.45].map(x => part(cyl(0.05, 0.06, 0.16, 5, x, 7.72, 0), BLK)),
    part(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 6, 1, true).translate(0.4, 8.4, 0.3), 0x8a8e92), part(cyl(0.3, 0.3, 0.04, 6, 0.4, 8.86, 0.3), 0x8a8e92), part(bx(0.06, 0.06, 0.3, 0.2, 8.5, 0.15), 0x6a6e72));
  // transmission pylons: hanging insulator strings under each arm
  TPL.pylon = T(...TPL.pylon.parts ? TPL.pylon.parts : [part(cyl(0.6, 2.6, 28, 4, 0, 14, 0).rotateY(Math.PI / 4), 0x8c9094), part(bx(14, 0.5, 0.6, 0, 24, 0), 0x8c9094), part(bx(10, 0.5, 0.6, 0, 28, 0), 0x8c9094), part(cone(0.6, 3, 4, 0, 29.5, 0).rotateY(Math.PI / 4), 0x8c9094)],
    ...[[-6.5, 24], [6.5, 24], [-4.5, 28], [4.5, 28]].map(([x, y]) => part(cyl(0.16, 0.16, 2.0, 6, x, y - 1.2, 0), GLASSY)));
  // fire hydrants: big pumper nozzle, hose caps on both sides, bonnet nut and a reflective marker flag
  TPL.hydrant = T(part(cyl(0.14, 0.16, 0.65, 6, 0, 0.32, 0), 0xc8281e), part(sph(0.15, 0, 0.68, 0, 0), 0xe8c020), part(cyl(0.05, 0.05, 0.1, 5, 0, 0.84, 0), 0xe8c020),
    part(rz(cyl(0.05, 0.05, 0.45, 6), Math.PI / 2).translate(0, 0.45, 0), 0xc8281e), part(rx(cyl(0.08, 0.08, 0.16, 6), Math.PI / 2).translate(0, 0.42, 0.16), 0xe8c020),
    part(cyl(0.2, 0.2, 0.05, 6, 0, 0.03, 0), 0xc8281e), part(cyl(0.012, 0.012, 1.3, 3, 0.18, 0.9, 0), 0x2a2a2a), part(bx(0.02, 0.14, 0.14, 0.18, 1.5, 0.07), 0xe85a20));
  // park benches with arm rests and a centre leg; litter bins with a lid ring and a dark liner
  TPL.bench = T(part(bx(1.6, 0.06, 0.45, 0, 0.45, 0), WOOD), part(bx(1.6, 0.4, 0.05, 0, 0.75, -0.22), WOOD), part(bx(1.6, 0.07, 0.05, 0, 0.62, -0.2), WOOD),
    ...[-0.7, 0, 0.7].map(x => part(bx(0.06, 0.45, 0.45, x, 0.22, 0), 0x2a2a2a)), ...[-0.78, 0.78].map(x => part(bx(0.06, 0.05, 0.42, x, 0.66, 0), 0x2a2a2a)));
  TPL.bin = T(part(cyl(0.3, 0.27, 0.9, 8, 0, 0.45, 0), 0x2e4a32), part(cyl(0.33, 0.33, 0.06, 8, 0, 0.92, 0), 0x2e4a32), part(cyl(0.26, 0.26, 0.02, 8, 0, 0.94, 0), 0x1a1a1a),
    ...[0, 1, 2, 3].map(i => part(bx(0.04, 0.8, 0.02, Math.sin(i * 1.57) * 0.3, 0.45, Math.cos(i * 1.57) * 0.3).rotateY(i * 1.57), 0x24402a)));
  // bus stop signs with a route-schedule holder; the old-style post lamps get a finial
  TPL.busSign = T(part(cyl(0.04, 0.04, 2.8, 4, 0, 1.4, 0), STEEL), part(bx(0.5, 0.6, 0.04, 0, 2.6, 0), BLUE), part(bx(0.46, 0.08, 0.05, 0, 2.27, 0), PAINT), part(bx(0.3, 0.45, 0.06, 0, 1.45, 0.03), 0x2a2a2a));
  TPL.lampOld = T(part(cyl(0.07, 0.12, 4, 6, 0, 2, 0), 0x1e2a22), part(cyl(0.2, 0.25, 0.1, 6, 0, 4.0, 0), 0x1e2a22), part(cyl(0.2, 0.26, 0.5, 6, 0, 0.25, 0), 0x1e2a22),
    part(cyl(0.14, 0.2, 0.1, 6, 0, 4.7, 0), 0x1e2a22), part(cone(0.05, 0.22, 5, 0, 4.86, 0), 0x1e2a22));
  // conifers get a third tier and a ragged leader; silos get hoop bands and an unloader chute
  TPL.conifer = T(part(cone(2.8, 6, 7, 0, 4.5, 0), WHITE, 0.05), part(cone(2.2, 5, 7, 0, 7.2, 0), WHITE, 0.05), part(cone(1.4, 4, 7, 0, 9.8, 0), WHITE, 0.05), part(cyl(0.2, 0.3, 2, 5, 0, 1, 0), 0x3a2a1e));
  TPL.silo = T(part(cyl(3, 3, 16, 14, 0, 8, 0), 0xd8d4c8), part(new THREE.IcosahedronGeometry(3, 1).scale(1, 0.6, 1).translate(0, 16, 0), 0x9aa0a4),
    ...[3, 6.5, 10, 13.5].map(y => part(cyl(3.04, 3.04, 0.12, 14, 0, y, 0), 0xa8a49a)), part(bx(0.6, 15, 0.6, 0, 8, 3.1), 0xb8b4a8));
}

// ---------------------------------------------------------------- batching: one draw call per material per tile
class Batch0 {
  constructor() { this.P = []; this.N = []; this.C = []; this.S = []; }
  add(tpl, x, y, z, ryA = 0, s = 1, sy = s, tint = null, sz = s) {
    const c = Math.cos(ryA), sn = Math.sin(ryA), p = tpl.pos, n = tpl.nor, cc = tpl.col;
    for (let i = 0; i < tpl.n; i++) {
      const px = p[i * 3] * s, py = p[i * 3 + 1] * sy, pz = p[i * 3 + 2] * sz;
      this.P.push(x + px * c + pz * sn, y + py, z - px * sn + pz * c);
      const nx = n[i * 3], nz = n[i * 3 + 2]; this.N.push(nx * c + nz * sn, n[i * 3 + 1], -nx * sn + nz * c);
      if (tint && cc[i * 3] > 0.97 && cc[i * 3 + 1] > 0.97 && cc[i * 3 + 2] > 0.97) this.C.push(tint.r, tint.g, tint.b);
      else this.C.push(cc[i * 3], cc[i * 3 + 1], cc[i * 3 + 2]);
      this.S.push(tpl.sw[i] * sy);
    }
  }
  quad(a, b, c, d, color) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    for (const v of [a, c, b, b, c, d]) { this.P.push(v[0], v[1], v[2]); this.N.push(nx, ny, nz); this.C.push(color.r, color.g, color.b); this.S.push(0); }
  }
  mesh(mat, grp, shadow) {
    if (!this.P.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.S, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; grp.add(m); return m;
  }
}
// split into 4x4 chunks per tile so the camera and the shadow pass can skip what they cannot see
const CH = 4;
class Batch {
  constructor() { this.c = new Map(); }
  get(x, z) { const k = Math.min(CH - 1, Math.max(0, Math.floor(x / TS * CH))) * CH + Math.min(CH - 1, Math.max(0, Math.floor(z / TS * CH))); let b = this.c.get(k); if (!b) this.c.set(k, b = new Batch0()); return b; }
  add(tpl, x, y, z, ...rest) { this.get(x, z).add(tpl, x, y, z, ...rest); }
  quad(a, b, c, d, color) { this.get(a[0], a[2]).quad(a, b, c, d, color); }
  mesh(mat, grp, shadow = true) { for (const b of this.c.values()) b.mesh(mat, grp, shadow); }
}
// materials: props, swaying foliage, things that glow at night, blinking warning lights, traffic signals
const PM = {
  prop: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  sway: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  wire: new THREE.LineBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.7 }),
  rxOn: basic(0xff2a1a), rxOff: basic(0x3a0a08), blink: basic(0x3a0a08),
  smoke: new THREE.MeshLambertMaterial({ color: 0xe6e6e6, transparent: true, opacity: 0.24, depthWrite: false }),
  beam: new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
  xmas: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
PM.sway.onBeforeCompile = sh => {
  sh.uniforms.uTime = ENV.time; sh.uniforms.uWind = ENV.windU;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float uTime;\nuniform float uWind;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = position.x * 0.07 + position.z * 0.05;\ntransformed.x += sin(uTime * 1.6 + ph) * sway * uWind;\ntransformed.z += cos(uTime * 1.3 + ph * 1.3) * sway * uWind * 0.6;');
};
weatherize(PM.sway, { lo: 0.25, hi: 0.75, snow: 0.85 }); weatherize(PM.prop, { lo: 0.6, hi: 0.9, snow: 0.8 });
// signal lamps: group A faces north/south traffic, B east/west; six shared materials driven by one 30 s cycle
const SIGM = { Ar: basic(0x300808), Ay: basic(0x302808), Ag: basic(0x083008), Br: basic(0x300808), By: basic(0x302808), Bg: basic(0x083008) };
export function signalState(group, t = performance.now() / 1000) { const k = ((t % 30) - (group === 'A' ? 0 : 15) + 30) % 30; return k < 12 ? 'g' : k < 15 ? 'y' : 'r'; }
const DIM = { r: col(0x2a0606), y: col(0x2a2006), g: col(0x062a08) }, LIT = { r: col(0xff2a1a), y: col(0xffb020), g: col(0x30ff70) };

// ---------------------------------------------------------------- canvas textures for signs
const texCache = new Map();
function textTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t);
  if (texCache.size > 300) { const k = texCache.keys().next().value, old = texCache.get(k); for (const e of ['', 'e']) { const sm = signMats.get(old.uuid + e); if (sm) { sm.dispose(); signMats.delete(old.uuid + e); const gi = GLOW_SIGNS.indexOf(sm); if (gi >= 0) GLOW_SIGNS.splice(gi, 1); } } old.dispose(); texCache.delete(k); }
  return t;
}
const fitText = (x, s, maxW, size, font = 'Archivo, system-ui, sans-serif', weight = 700) => { let f = size; do { x.font = `${weight} ${f}px ${font}`; f -= 2; } while (x.measureText(s).width > maxW && f > 10); };
const PLANE = new THREE.PlaneGeometry(1, 1);
// v4 fix: signs are double-sided, so seen from behind their lettering read mirrored. Back faces now flip the texture so text reads correctly from both sides.
function unmirror(m) {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n vec2 uvF = gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y);\n vec4 sampledDiffuseColor = texture2D( map, uvF );\n diffuseColor *= sampledDiffuseColor;\n#endif'); };
  m.customProgramCacheKey = () => 'unmirror'; return m;
}
function signPlane(tex, w, h, x, y, z, ryA, grp, emissive = false) {
  const m = new THREE.Mesh(PLANE, unmirror(emissive ? new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
  m.scale.set(w, h, 1); m.position.set(x, y, z); m.rotation.y = ryA; m.userData.shared = true; grp.add(m); return m;
}
const greenSign = (txt, sub) => textTex('g|' + txt + '|' + sub, 512, 160, (x, w, h) => {
  x.fillStyle = '#1f6a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
  x.fillStyle = '#fff'; x.textAlign = 'center'; fitText(x, txt, w - 50, 64); x.fillText(txt, w / 2, sub ? 80 : 100); if (sub) { fitText(x, sub, w - 60, 34, undefined, 500); x.fillText(sub, w / 2, 132); }
});
const shieldTex = ref => textTex('s|' + ref, 256, 256, (x, w, h) => {
  const inter = /^I[ -]?\d/.test(ref), us = /^US[ -]?\d/.test(ref), num = ref.replace(/^(I|US|SR|WV|PA|OH|KY|VA|MD|CR)[ -]?/, '').split(/[;\s]/)[0];
  if (inter) {
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(20, 30); x.quadraticCurveTo(128, -10, 236, 30); x.quadraticCurveTo(250, 170, 128, 250); x.quadraticCurveTo(6, 170, 20, 30); x.fill();
    x.fillStyle = '#c8281e'; x.fillRect(28, 34, 200, 46); x.fillStyle = '#1f3f8a'; x.beginPath(); x.moveTo(26, 86); x.lineTo(230, 86); x.quadraticCurveTo(232, 168, 128, 238); x.quadraticCurveTo(24, 168, 26, 86); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; fitText(x, num, 170, 100); x.fillText(num, 128, 190);
  } else if (us) { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(30, 20); x.lineTo(226, 20); x.quadraticCurveTo(240, 140, 128, 236); x.quadraticCurveTo(16, 140, 30, 20); x.fill(); x.fillStyle = '#111'; x.textAlign = 'center'; fitText(x, num, 170, 110); x.fillText(num, 128, 160); }
  else if (/^PA[ -]?\d/.test(ref)) { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(40, 20); x.lineTo(216, 20); x.lineTo(236, 70); x.lineTo(200, 236); x.lineTo(56, 236); x.lineTo(20, 70); x.closePath(); x.fill(); x.fillStyle = '#111'; x.textAlign = 'center'; fitText(x, num, 160, 100); x.fillText(num, 128, 175); }
  else if (/^(CR|County)/i.test(ref)) { x.clearRect(0, 0, w, h); x.fillStyle = '#1f4f9a'; x.beginPath(); x.moveTo(30, 40); x.lineTo(128, 14); x.lineTo(226, 40); x.lineTo(226, 236); x.lineTo(30, 236); x.closePath(); x.fill(); x.fillStyle = '#f2c230'; x.textAlign = 'center'; x.font = '700 30px Archivo, sans-serif'; x.fillText('COUNTY', 128, 80); fitText(x, num, 170, 100); x.fillText(num, 128, 195); }
  else { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = '#111'; x.textAlign = 'center'; fitText(x, num || ref, 190, 110); x.fillText(num || ref, 128, 165); }
});
const nameTex = (txt, bg, fg) => textTex('n|' + txt + bg + fg, 512, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; fitText(x, txt, w - 30, 70); x.fillText(txt, w / 2, 88); });
const limitTex = mph => textTex('lim|' + mph, 128, 160, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#111'; x.textAlign = 'center'; x.font = '700 22px Archivo, sans-serif'; x.fillText('SPEED', 64, 38); x.fillText('LIMIT', 64, 62); x.font = '800 70px Archivo, sans-serif'; x.fillText(mph, 64, 136); });
const flagTex = () => textTex('usflag', 128, 68, (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#fff' : '#b22234'; x.fillRect(0, i * h / 13, w, h / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.4, h * 7 / 13); x.fillStyle = '#fff'; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) x.fillRect(4 + c * 8, 3 + r * 7, 2, 2); });
const quiltTex = seed => textTex('q' + (seed % 6), 128, 128, (x, w) => {
  const pal = [['#c82a2a', '#f0e6d0', '#2a5a8a'], ['#e8b830', '#2a6a3a', '#f0e6d0'], ['#6a2a6a', '#f0e6d0', '#c86a2a'], ['#2a4a8a', '#e8d8b0', '#c82a2a'], ['#3a7a3a', '#f0e0c0', '#8a3a2a'], ['#d85a2a', '#f8f0e0', '#2a2a2a']][seed % 6];
  x.fillStyle = pal[1]; x.fillRect(0, 0, w, w); x.fillStyle = pal[0]; x.beginPath(); x.moveTo(64, 8); x.lineTo(120, 64); x.lineTo(64, 120); x.lineTo(8, 64); x.fill();
  x.fillStyle = pal[2]; x.fillRect(44, 44, 40, 40); x.fillStyle = pal[1]; x.fillRect(56, 56, 16, 16); x.strokeStyle = '#2a2a2a'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, w - 6);
});
// PA Dutch hex signs: rosettes and distelfink-style stars on a painted disc
const hexTex = seed => textTex('hx' + (seed % 6), 128, 128, (x, w) => {
  const pal = [['#c82a2a', '#2a4a9a', '#f2c230'], ['#2a6a3a', '#c82a2a', '#f2c230'], ['#2a4a9a', '#c82a2a', '#f0e6d0'], ['#c82a2a', '#2a2a2a', '#f2c230'], ['#e8a020', '#2a4a9a', '#c82a2a'], ['#2a6a3a', '#2a4a9a', '#f2c230']][seed % 6];
  x.clearRect(0, 0, w, w); x.fillStyle = '#f4efe2'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = pal[0]; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke();
  const pts = 6 + (seed % 3) * 2; for (let i = 0; i < pts; i++) { const a = i / pts * Math.PI * 2; x.fillStyle = i % 2 ? pal[1] : pal[0]; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a - 0.22) * 22, 64 + Math.sin(a - 0.22) * 22); x.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); x.lineTo(64 + Math.cos(a + 0.22) * 22, 64 + Math.sin(a + 0.22) * 22); x.fill(); }
  x.fillStyle = pal[2]; x.beginPath(); x.arc(64, 64, 11, 0, 7); x.fill();
});
const mailPouchTex = () => textTex('mailpouch', 512, 184, (x, w, h) => {
  x.fillStyle = '#1b1a18'; x.fillRect(0, 0, w, h); x.textAlign = 'center';
  x.fillStyle = '#f2f0e8'; x.font = "700 30px Archivo, sans-serif"; x.fillText('CHEW', w / 2, 36);
  x.fillStyle = '#f2c230'; fitText(x, 'MAIL POUCH', w - 40, 74, "'Archivo Black', sans-serif", 400); x.fillText('MAIL POUCH', w / 2, 108);
  x.fillStyle = '#f2f0e8'; x.font = "700 34px Archivo, sans-serif"; x.fillText('TOBACCO', w / 2, 146);
  x.font = "italic 500 20px Georgia, serif"; x.fillText('Treat Yourself to the Best', w / 2, 174);
});
const ADS_RURAL = ['FIREWORKS NEXT EXIT', 'FRESH PEACHES 2 MI', 'COUNTRY HAM', 'LIVE BAIT · ICE', 'ANTIQUES & FLEA MARKET', 'CABINS FOR RENT', 'HUNTING SUPPLY', 'HOMEMADE FUDGE', 'PUMPKIN PATCH', 'TRUCK STOP 24 HR'];
const ADS_CITY = ['INJURY? CALL NOW', 'NEW HOMES FROM $199K', 'LOCAL NEWS AT 6', 'ROOFING · SIDING', 'GAME DAY SATURDAY', 'COMMUNITY COLLEGE', 'BREAKFAST ALL DAY', 'BANKING MADE LOCAL'];
const ADS_COAL = ['COAL KEEPS THE LIGHTS ON', 'MINE SAFETY FIRST', 'MINERS WELCOME', 'BLACK LUNG CLINIC'];
const ADS_AMISH = ['QUILTS · JAMS · BREAD', 'FURNITURE SHOP AHEAD', 'SHARE THE ROAD · BUGGIES', 'FRESH EGGS'];
const adTex = (s, i) => textTex('ad|' + s, 512, 128, (x, w, h) => { const bg = ['#1f3f6a', '#c83a2a', '#2a6a3a', '#f0e6d0', '#3a2a5a', '#e8b830'][i % 6]; x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = bg === '#f0e6d0' || bg === '#e8b830' ? '#1a1a1a' : '#fff'; x.textAlign = 'center'; fitText(x, s, w - 40, 64, 'Impact, Archivo, sans-serif'); x.fillText(s, w / 2, 86); });

// ---------------------------------------------------------------- brand colours for fuel canopies (canopy, trim)
const BRAND = [[/sheetz/i, 0xc8102e, 0xffffff], [/shell/i, 0xffd100, 0xdd1d21], [/exxon|mobil/i, 0xffffff, 0xd52b1e], [/\bbp\b|amoco/i, 0x007a33, 0xffe600], [/marathon/i, 0x1a3d7c, 0xe31837],
  [/speedway/i, 0xffffff, 0xd71920], [/getgo|giant eagle/i, 0xd02030, 0xffffff], [/wawa/i, 0xc8102e, 0xf6b619], [/sunoco/i, 0x003a70, 0xffd200], [/citgo/i, 0xffffff, 0x1a3d7c], [/go-?mart/i, 0x00539b, 0xffffff],
  [/7-?eleven/i, 0xffffff, 0x00833e], [/circle k/i, 0xda291c, 0xffffff], [/valero/i, 0xffffff, 0x0054a6], [/royal farms/i, 0x1a1a1a, 0xffd200], [/pilot|flying j/i, 0xd71920, 0xffffff], [/love'?s/i, 0xe31837, 0xffd200],
  [/kroger/i, 0x134a9e, 0xffffff], [/rutter/i, 0x0a3a80, 0xffffff], [/turkey hill/i, 0xc8102e, 0xffffff], [/uni-?mart|par mar/i, 0x0a3a80, 0xe31837]];
const brandOf = s => { for (const [re, a, b] of BRAND) if (re.test(s || '')) return [a, b]; return null; };

// ---------------------------------------------------------------- vehicles
const WHEEL = (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 10); g.rotateZ(Math.PI / 2); return g; })();
export const VM = {
  glass: new THREE.MeshPhongMaterial({ color: 0x1f2f38, shininess: 80 }), dark: lam(0x1d1f21), chrome: new THREE.MeshPhongMaterial({ color: 0xc8ccd0, shininess: 90 }),
  head: basic(0xfff1c8), tail: basic(0x801010), blinkR: basic(0x400000), blinkB: basic(0x000040), amber: basic(0x804a00), white: lam(0xf0f0ea), coal: lam(0x151516), log: lam(0x7a5a3a),
  horse: lam(0x4a3020), buggy: lam(0x1a1a1c), rider: lam(0x2a2a2e), beam: new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
};
const PLATE_GEO = new THREE.PlaneGeometry(0.52, 0.26);
const BEAM_GEO = (() => { const g = new THREE.ConeGeometry(3.2, 16, 10, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0.6, 8 + 2); return g; })();
function bxm(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; }
// most cars carry local plates, some come from a neighbouring state
// body, stripe, roof colours: schemes inspired by each state police fleet
const TROOPER = { WV: [0x24324e, 0xc8a040], VA: [0x8e949a, 0x1e2a4a, 0x1e2a4a], PA: [0xa9adb2, 0x1e3a7a], OH: [0x9ea2a6, 0x2a2a2e], KY: [0x7d8288, 0x1e3a7a], MD: [0xc6b48a, 0x1a1a1a] };
const NEIGH = { WV: ['VA', 'PA', 'OH', 'KY', 'MD'], VA: ['MD', 'WV', 'KY'], PA: ['OH', 'MD', 'WV'], OH: ['PA', 'KY', 'WV'], KY: ['OH', 'WV', 'VA'], MD: ['PA', 'VA', 'WV'] };
const ABBR2 = { 'West Virginia': 'WV', Virginia: 'VA', Pennsylvania: 'PA', Ohio: 'OH', Kentucky: 'KY', Maryland: 'MD' };
// Amish buggy tops differ by community: grey in Lancaster County, black in Holmes County and most of Ohio, and in
// Pennsylvania's Big Valley the Byler yellow-tops and Nebraska white-tops
function buggyTop(t) {
  if (t.lon > -76.5 && t.lon < -75.85 && t.lat > 39.85 && t.lat < 40.2) return 0x8c8e90;
  if (t.lon > -77.85 && t.lon < -77.35 && t.lat > 40.5 && t.lat < 40.78) return Math.random() < 0.55 ? 0xd8c25a : 0xecebe4;
  return 0x1a1a1c;
}
function plateState(st) { const a = ABBR2[st] || st, n = NEIGH[a]; return n && Math.random() < 0.15 ? n[Math.floor(Math.random() * n.length)] : st; }
export function makeVehicle(kind, color, plate) {
  const g = new THREE.Group(), body = lam(color), tail = VM.tail.clone(); g.userData.tail = tail; g.userData.wheels = [];
  const wheels = (z0, z1, w = 0.95, r = 0.42) => { for (const z of [z0, z1]) for (const x of [-w, w]) { const c = new THREE.Mesh(WHEEL, VM.dark); c.position.set(x, r, z); c.scale.setScalar(r / 0.42); c.userData.r = r; g.add(c); g.userData.wheels.push(c); } };
  const lights = (len, y = 0.9, w = 0.75) => { for (const s of [-1, 1]) g.add(bxm(0.35, 0.18, 0.06, VM.head, s * w, y, len / 2 + 0.02), bxm(0.32, 0.18, 0.06, tail, s * w, y, -len / 2 - 0.02)); if (plate) { const pl = new THREE.Mesh(PLATE_GEO, plateMat(plate)); pl.position.set(0, y - 0.25, -len / 2 - 0.04); pl.rotation.y = Math.PI; pl.userData.shared = true; g.add(pl); } const b = new THREE.Mesh(BEAM_GEO, VM.beam); b.position.z = len / 2 - 2; b.position.y = y - 0.6; g.add(b); };
  const bar = (y, z = 0) => { g.add(bxm(0.55, 0.16, 0.3, VM.blinkR, -0.32, y, z), bxm(0.55, 0.16, 0.3, VM.blinkB, 0.32, y, z)); g.userData.siren = true; };
  let len = 4.6;
  switch (kind) {
    case 'semi': case 'tanker': case 'logging': case 'carhauler':
      g.add(bxm(2.4, 2.6, 2.6, body, 0, 1.9, 6.2), bxm(2.3, 0.9, 1.0, VM.glass, 0, 2.6, 7.3), bxm(0.25, 1.4, 0.25, VM.chrome, 1.05, 3.6, 5.1), bxm(0.25, 1.4, 0.25, VM.chrome, -1.05, 3.6, 5.1));
      if (kind === 'semi') g.add(bxm(2.5, 3.0, 11, lam([0xe8e6e0, 0xd8d4cc, 0x9aa0a4, 0x2a4a8a, 0xc8c0b0][Math.floor(Math.random() * 5)]), 0, 2.2, -1.5));
      if (kind === 'tanker') { const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 10, 14).rotateX(Math.PI / 2), VM.chrome); tk.position.set(0, 2.0, -1.5); g.add(tk); }
      if (kind === 'logging') { g.add(bxm(2.2, 0.3, 10, VM.dark, 0, 1.0, -1.5)); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 9.5, 7).rotateX(Math.PI / 2), VM.log); l.position.set(-0.75 + (i % 3) * 0.75, 1.5 + Math.floor(i / 3) * 0.55, -1.5); g.add(l); } }
      if (kind === 'carhauler') { g.add(bxm(2.4, 0.2, 11, VM.dark, 0, 1.2, -1.5), bxm(2.4, 0.2, 11, VM.dark, 0, 3.0, -1.5)); for (let i = 0; i < 3; i++) for (const y of [1.3, 3.1]) g.add(bxm(1.8, 0.9, 3.2, lam([0xc82a2a, 0xeeeeee, 0x2a2a2a, 0x8a9096, 0x2a4a8a][(i * 2 + (y > 2 ? 1 : 0)) % 5]), 0, y + 0.5, -5.2 + i * 3.6)); }
      // v4: chrome fuel tanks, sleeper box, air horns, mud flaps and a grille
      g.add(bxm(0.55, 0.55, 1.2, VM.chrome, 1.05, 0.85, 3.4), bxm(0.55, 0.55, 1.2, VM.chrome, -1.05, 0.85, 3.4), bxm(2.4, 2.2, 1.4, body, 0, 2.1, 4.4), bxm(0.1, 0.1, 0.5, VM.chrome, 0.5, 3.35, 6.6),
        bxm(0.5, 0.7, 0.04, VM.dark, 1.0, 0.6, -6.6), bxm(0.5, 0.7, 0.04, VM.dark, -1.0, 0.6, -6.6), bxm(1.6, 1.3, 0.05, VM.chrome, 0, 1.5, 7.52));
      wheels(6.2, 4.8, 1.05, 0.5); wheels(-4.5, -6, 1.05, 0.5); len = 15; lights(15, 1.2, 1.0); break;
    case 'coal': // dump truck with a heaped black load, coalfields only
      g.add(bxm(2.4, 2.4, 2.4, body, 0, 1.8, 3.4), bxm(2.3, 0.8, 0.9, VM.glass, 0, 2.4, 4.5), bxm(2.5, 1.8, 5.6, lam(0x8a8e92), 0, 2.0, -1.0));
      { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.0, 4).rotateY(Math.PI / 4).scale(1, 1, 2.2), VM.coal); c.position.set(0, 3.3, -1.0); g.add(c); }
      wheels(3.4, -1.0, 1.05, 0.5); wheels(-2.6, -2.6, 1.05, 0.5); len = 9; lights(9, 1.2, 1.0); break;
    case 'bus': case 'schoolbus':
      g.add(bxm(2.5, 2.8, 12, body, 0, 1.8, 0), bxm(2.52, 0.9, 11.5, VM.glass, 0, 2.3, 0));
      if (kind === 'schoolbus') g.add(bxm(2.4, 1.4, 1.4, body, 0, 1.3, 6.6), bxm(2.54, 0.12, 12, VM.dark, 0, 1.4, 0), bxm(0.25, 0.2, 0.1, VM.amber, -0.9, 3.1, 6.02), bxm(0.25, 0.2, 0.1, VM.amber, 0.9, 3.1, 6.02),
        // v4: black rub rails, folded stop arm, roof hatches, crossing arm on the front bumper and a black bumper
        bxm(2.54, 0.1, 12, VM.dark, 0, 0.95, 0), bxm(2.54, 0.1, 12, VM.dark, 0, 1.75, 0), bxm(0.05, 0.5, 0.5, lam(0xc8281e), -1.3, 2.0, 4.6), bxm(0.8, 0.08, 0.8, VM.dark, 0, 3.22, 2), bxm(0.8, 0.08, 0.8, VM.dark, 0, 3.22, -3),
        bxm(2.5, 0.25, 0.2, VM.dark, 0, 0.6, 7.35), bxm(0.08, 0.08, 1.4, lam(0xe8c020), 0.9, 0.62, 7.6));
      else g.add(bxm(2.2, 0.35, 0.06, VM.head, 0, 3.0, 6.02), bxm(2.54, 0.3, 12, lam(0x2a2e34), 0, 0.55, 0), bxm(0.06, 0.4, 0.35, VM.dark, 1.3, 2.8, 5.8), bxm(0.06, 0.4, 0.35, VM.dark, -1.3, 2.8, 5.8)); // city bus: lit destination sign, skirt, mirrors
      wheels(4, -4, 1.1, 0.5); len = kind === 'schoolbus' ? 13 : 12; lights(12, 0.9, 0.95); break;
    case 'mail':
      g.add(bxm(1.9, 1.9, 4.2, VM.white, 0, 1.25, -0.2), bxm(1.8, 0.7, 0.7, VM.glass, 0, 1.6, 1.8), bxm(1.95, 0.25, 4.25, lam(0x2a4a8a), 0, 0.9, -0.2), bxm(1.96, 0.08, 4.25, lam(0xc8281e), 0, 1.06, -0.2)); wheels(1.4, -1.4); len = 4.4; lights(4.4); break; // v4: red pinstripe on the mail truck
    case 'box': case 'garbage':
      g.add(bxm(2.2, 2.2, 2.2, body, 0, 1.5, 2.6), bxm(2.1, 0.8, 0.8, VM.glass, 0, 2.0, 3.5), bxm(2.4, 2.8, 5, kind === 'garbage' ? lam(0x2e6a3a) : lam(0xf0ede6), 0, 1.9, -1.2));
      wheels(2.6, -2.5, 1.0, 0.48); len = 8; lights(8, 1.0, 0.9); break;
    case 'van':
      g.add(bxm(2.0, 2.1, 5.4, body, 0, 1.35, 0), bxm(1.9, 0.7, 0.6, VM.glass, 0, 1.8, 2.5)); wheels(1.8, -1.8); len = 5.4; lights(5.4); break;
    case 'pickup':
      g.add(bxm(2.0, 0.9, 5.4, body, 0, 0.95, 0), bxm(1.9, 0.8, 2.0, body, 0, 1.8, 0.5), bxm(1.92, 0.6, 1.6, VM.glass, 0, 1.85, 0.6));
      // v4: open bed with a dark liner and tailgate edge, chrome grille, step bumper, wing mirrors
      g.add(bxm(1.7, 0.08, 2.3, VM.dark, 0, 1.42, -1.4), bxm(1.0, 0.5, 0.05, VM.chrome, 0, 1.05, 2.72), bxm(2.0, 0.2, 0.2, VM.chrome, 0, 0.5, -2.75), bxm(2.35, 0.12, 0.12, body, 0, 1.75, 1.45));
      wheels(1.8, -1.7, 0.95, 0.45); len = 5.6; lights(5.4); break;
    case 'rv':
      g.add(bxm(2.5, 3.0, 10, lam(0xf0ece2), 0, 1.9, 0), bxm(2.52, 0.4, 10, body, 0, 1.4, 0), bxm(2.3, 0.9, 0.4, VM.glass, 0, 2.4, 4.95)); wheels(3.2, -3.2, 1.1, 0.5); len = 10; lights(10, 1.0, 1.0); break;
    case 'tractor':
      g.add(bxm(1.4, 1.2, 2.6, lam(Math.random() < 0.5 ? 0x3f7a2a : 0xc8281e), 0, 1.3, 0.6), bxm(1.5, 1.6, 1.4, VM.glass, 0, 2.4, -0.4), bxm(0.3, 0.2, 0.3, VM.amber, 0, 3.25, -0.4));
      for (const [x, z, r] of [[-1, -0.8, 0.9], [1, -0.8, 0.9], [-0.8, 1.4, 0.5], [0.8, 1.4, 0.5]]) { const c = new THREE.Mesh(WHEEL, VM.dark); c.position.set(x, r, z); c.scale.setScalar(r / 0.42); g.add(c); }
      len = 4; break;
    case 'buggy': // horse and buggy with the orange slow-moving-vehicle triangle; v4: top colour follows the community (grey Lancaster, black Holmes County, yellow/white Big Valley)
      g.add(bxm(1.5, 1.6, 2.4, color ? lam(color) : VM.buggy, 0, 1.5, -0.8), bxm(0.6, 1.0, 2.0, VM.horse, 0, 1.6, 2.2), bxm(0.35, 0.6, 0.6, VM.horse, 0, 2.3, 3.3));
      for (const [x, z] of [[-0.2, 1.5], [0.2, 1.5], [-0.2, 2.9], [0.2, 2.9]]) g.add(bxm(0.14, 1.1, 0.14, VM.horse, x, 0.55, z));
      { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), VM.amber); c.position.set(0, 1.2, -2.05); g.add(c); }
      wheels(-0.3, -1.6, 0.8, 0.6); len = 5.5; break;
    case 'moto':
      g.add(bxm(0.4, 0.5, 1.9, body, 0, 0.75, 0), bxm(0.45, 0.7, 0.4, VM.rider, 0, 1.4, -0.1), bxm(0.3, 0.3, 0.3, VM.dark, 0, 1.9, 0));
      for (const z of [0.75, -0.75]) { const c = new THREE.Mesh(WHEEL, VM.dark); c.position.set(0, 0.36, z); c.scale.set(0.3, 0.86, 0.86); g.add(c); }
      g.add(bxm(0.2, 0.15, 0.06, VM.head, 0, 1.0, 0.97), bxm(0.2, 0.12, 0.06, VM.tail, 0, 0.9, -0.97)); len = 2.2; break;
    case 'fire':
      g.add(bxm(2.5, 2.6, 3.2, body, 0, 1.8, 3.6), bxm(2.4, 0.9, 1.0, VM.glass, 0, 2.4, 5.0), bxm(2.5, 2.4, 6.5, body, 0, 1.7, -1.5), bxm(0.5, 0.25, 9, VM.chrome, 0, 3.2, -0.5)); bar(3.2, 4.2);
      // v4: white cab roof, compartment doors in chrome, hose bed and a reflective stripe
      g.add(bxm(2.52, 0.12, 3.2, VM.white, 0, 3.12, 3.6), bxm(2.54, 1.4, 5.8, VM.chrome, 0, 1.4, -1.5), bxm(2.56, 0.14, 10, lam(0xf0d020), 0, 0.85, 0.2), bxm(2.2, 0.3, 2.0, VM.dark, 0, 3.05, -4));
      wheels(3.8, -0.8, 1.05, 0.5); wheels(-3.2, -3.2, 1.05, 0.5); len = 10; lights(10, 1.1, 1.0); break;
    case 'ambulance':
      g.add(bxm(2.2, 2.0, 2.0, VM.white, 0, 1.4, 2.4), bxm(2.1, 0.7, 0.7, VM.glass, 0, 1.9, 3.2), bxm(2.4, 2.6, 4.5, VM.white, 0, 1.8, -1.0), bxm(2.42, 0.3, 4.5, lam(0xc8281e), 0, 1.6, -1.0)); bar(3.2, -1.0);
      // v4: rear doors with windows, corner warning lights and a grab step
      g.add(bxm(1.0, 0.6, 0.04, VM.glass, -0.55, 2.3, -3.27), bxm(1.0, 0.6, 0.04, VM.glass, 0.55, 2.3, -3.27), bxm(0.2, 0.2, 0.2, VM.blinkR, 1.1, 3.05, -3.2), bxm(0.2, 0.2, 0.2, VM.blinkR, -1.1, 3.05, -3.2), bxm(1.8, 0.1, 0.4, VM.dark, 0, 0.5, -3.45));
      wheels(2.4, -2.2, 1.0, 0.46); len = 7; lights(7, 1.0, 0.9); break;
    case 'police':
      g.add(bxm(1.9, 0.8, 4.8, lam(0x1a1c20), 0, 0.8, 0), bxm(1.92, 0.5, 2.0, VM.white, 0, 0.95, 0), bxm(1.75, 0.65, 2.3, VM.glass, 0, 1.5, -0.2)); bar(1.92, -0.2);
      wheels(1.5, -1.5); len = 4.8; lights(4.8); break;
    case 'trooper': { // v4: state police cruisers in a paint scheme for each state, with a side stripe and push bar
      const L = TROOPER[plate] || TROOPER.WV;
      g.add(bxm(1.9, 0.8, 4.9, lam(L[0]), 0, 0.8, 0), bxm(1.93, 0.16, 4.9, lam(L[1]), 0, 0.85, 0), bxm(1.75, 0.62, 2.3, VM.glass, 0, 1.5, -0.2), bxm(1.76, 0.06, 2.0, lam(L[2] ?? L[0]), 0, 1.84, -0.2), bxm(1.4, 0.5, 0.15, VM.dark, 0, 0.7, 2.5)); bar(1.92, -0.2);
      wheels(1.5, -1.5); len = 4.9; lights(4.9); break; }
    case 'hearse':
      g.add(bxm(1.9, 0.8, 5.6, body, 0, 0.8, 0), bxm(1.8, 0.8, 3.4, body, 0, 1.55, -0.6), bxm(1.82, 0.5, 1.0, VM.glass, 0, 1.6, 1.0), bxm(1.84, 0.3, 1.6, VM.chrome, 0, 1.5, -1.6)); len = 5.6; wheels(1.8, -1.8); lights(5.6); break;
    case 'plow': // snow plow with an orange blade and amber beacon, out when it snows
      g.add(bxm(2.4, 2.4, 2.6, lam(0xe86a1a), 0, 1.8, 2.4), bxm(2.3, 0.8, 0.9, VM.glass, 0, 2.4, 3.4), bxm(2.5, 1.8, 4.6, lam(0x6a6e72), 0, 1.9, -1.4), bxm(3.4, 1.0, 0.3, lam(0xe86a1a), 0, 0.7, 4.4), bxm(0.3, 0.2, 0.3, VM.amber, 0, 3.15, 2.4));
      { const salt = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.8, 4).rotateY(Math.PI / 4).scale(1, 1, 2), lam(0xd8d4cc)); salt.position.set(0, 3.0, -1.4); g.add(salt); }
      wheels(2.4, -2.0, 1.05, 0.5); len = 8; lights(8, 1.1, 1.0); break;
    case 'atv': // side-by-side trail rig, southern coalfields and mountains
      g.add(bxm(1.5, 0.6, 2.8, body, 0, 0.8, 0), bxm(0.06, 1.0, 0.06, VM.dark, -0.7, 1.6, 0.6), bxm(0.06, 1.0, 0.06, VM.dark, 0.7, 1.6, 0.6), bxm(0.06, 1.0, 0.06, VM.dark, -0.7, 1.6, -0.7), bxm(0.06, 1.0, 0.06, VM.dark, 0.7, 1.6, -0.7), bxm(1.5, 0.06, 1.4, VM.dark, 0, 2.1, 0), bxm(0.45, 0.7, 0.4, VM.rider, -0.35, 1.45, -0.1), bxm(0.45, 0.7, 0.4, lam(0x3a5a8a), 0.35, 1.45, -0.1));
      wheels(1.0, -1.0, 0.75, 0.38); len = 2.9; lights(2.9, 0.8, 0.5); break;
    case 'icecream':
      g.add(bxm(2.1, 2.3, 4.6, VM.white, 0, 1.5, -0.3), bxm(2.0, 0.7, 0.7, VM.glass, 0, 1.8, 2.0), bxm(2.12, 0.5, 4.6, lam(0xf0a0c0), 0, 1.0, -0.3), bxm(0.6, 0.9, 0.6, lam(0xf8e0b0), 0, 3.0, -0.6)); wheels(1.6, -1.6); len = 5.2; lights(5.2); break;
    case 'tow':
      g.add(bxm(2.2, 2.0, 2.2, body, 0, 1.5, 2.2), bxm(2.1, 0.7, 0.8, VM.glass, 0, 1.9, 3.0), bxm(2.2, 0.6, 3.6, VM.dark, 0, 1.0, -0.9), bxm(0.3, 0.3, 2.8, VM.chrome, 0, 2.0, -1.4), bxm(0.5, 0.2, 0.3, VM.amber, 0, 2.6, 2.2)); wheels(2.2, -1.6, 1.0, 0.46); len = 6.6; lights(6.6, 1.0, 0.9); break;
    case 'milk':
      g.add(bxm(2.4, 2.6, 2.6, body, 0, 1.9, 6.2), bxm(2.3, 0.9, 1.0, VM.glass, 0, 2.6, 7.3)); { const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 10, 14).rotateX(Math.PI / 2), VM.chrome); tk.position.set(0, 2.2, -1.5); g.add(tk); }
      wheels(6.2, 4.8, 1.05, 0.5); wheels(-4.5, -6, 1.05, 0.5); len = 15; lights(15, 1.2, 1.0); break;
    case 'taxi':
      g.add(bxm(1.9, 0.8, 4.6, body, 0, 0.8, 0), bxm(1.75, 0.65, 2.3, VM.glass, 0, 1.5, -0.2), bxm(0.8, 0.25, 0.4, VM.head, 0, 1.95, -0.2)); wheels(1.45, -1.45); lights(4.6); break;
    default: {
      const suv = kind === 'suv', hatch = kind === 'hatch';
      g.add(bxm(1.9, suv ? 1.1 : 0.8, hatch ? 3.9 : 4.5, body, 0, suv ? 0.95 : 0.8, 0), bxm(1.75, suv ? 0.8 : 0.65, suv ? 3.0 : hatch ? 2.4 : 2.3, VM.glass, 0, suv ? 1.9 : 1.5, suv ? -0.4 : hatch ? -0.5 : -0.2));
      len = hatch ? 3.9 : 4.6; wheels(len * 0.31, -len * 0.31); lights(len);
      // v4 detail: painted roof panel over the glasshouse, dark bumpers front and rear, wing mirrors
      const gy = suv ? 1.9 : 1.5, gh = suv ? 0.8 : 0.65, gl = suv ? 3.0 : hatch ? 2.4 : 2.3, gz = suv ? -0.4 : hatch ? -0.5 : -0.2;
      g.add(bxm(1.6, 0.07, gl * 0.86, body, 0, gy + gh / 2 + 0.02, gz), bxm(1.94, 0.22, 0.14, VM.dark, 0, 0.52, len / 2 + 0.04), bxm(1.94, 0.22, 0.14, VM.dark, 0, 0.52, -len / 2 - 0.04), bxm(2.3, 0.14, 0.12, body, 0, gy - gh / 2 + 0.12, gz + gl / 2 - 0.05));
    }
  }
  g.userData.len = len; g.userData.kind = kind;
  g.traverse(o => { if (o.geometry === WHEEL || o.geometry === BEAM_GEO || o.geometry === PLATE_GEO) o.userData.shared = true; });
  return g;
}
// ---------------------------------------------------------------- people: who you meet depends on where you are
const SKIN = [0xf1c6a3, 0xd9a57e, 0xb07a52, 0x7a4e2e, 0x5a3a22].map(col), SHIRT = [0xc23b2e, 0x2e5fa8, 0x3a8a4a, 0xe8c040, 0x6a3a8a, 0xeeeeee, 0x222222, 0xe07a2a, 0x2aa8a0].map(col);
const OUTFIT = {
  jogger: { shirt: [0xe8402a, 0x2ac0e0, 0xf0e020, 0xffffff], pants: [0x1a1a1a, 0x2a3448] }, hiker: { shirt: [0x4a6a3a, 0x8a5a2a, 0x2a4a6a, 0xc8402a], pants: [0x5a4a3a, 0x3a3a3a], pack: 0x8a3a2a },
  student: { shirt: [0x2e5fa8, 0x8a1a2a, 0x3a8a4a, 0xe8c040, 0x6a3a8a, 0x222222], pants: [0x2a3448, 0x3a3a3a], pack: 0x2a2a6a }, worker: { shirt: [0xf0e020, 0xff7a1a], pants: [0x2a3448], hat: 0xf0e020 },
  shopper: { shirt: [0xc23b2e, 0xeeeeee, 0x6a3a8a, 0xe07a2a, 0x2aa8a0, 0xd8a0b8], pants: [0x2a3448, 0x5a4a3a, 0x3a3a3a], bag: 0xe8e0d0 }, commuter: { shirt: [0x2a2e38, 0x3a3a40, 0x1a2a40], pants: [0x1a1c22], bag: 0x2a1a10 },
  amish: { shirt: [0x2a3a6a, 0x4a2a5a, 0x2a4a3a, 0x1a1a1a], pants: [0x1a1a1a], hat: 0xd8c080 }, angler: { shirt: [0x6a7a4a, 0x8a6a3a], pants: [0x3a3a3a], hat: 0x6a7a4a, rod: true },
  kid: { shirt: [0xe8402a, 0x2ac0e0, 0xf0e020, 0x3ad04a, 0xe060a0], pants: [0x2a3448, 0x3a5aa8], scale: 0.62 }, winter: { shirt: [0x8a1a2a, 0x1a2a4a, 0x2a2a2a, 0x3a5a3a], pants: [0x2a3448, 0x1a1a1a], hat: 0xc82a2a },
  miner: { shirt: [0x2a2a2a, 0x3a3a3a], pants: [0x2a3448], hat: 0xf0e020 }, hunter: { shirt: [0xff6a10], pants: [0x4a4a3a], hat: 0xff6a10 },
  farmer: { shirt: [0x3a5aa8, 0x8a2a2a, 0x5a6a3a], pants: [0x2a4a8a], hat: 0x3a7a3a }, golfer: { shirt: [0xffffff, 0x8ad0f0, 0xf0c0d0, 0xe8e060], pants: [0xd8c8a0, 0x2a2a3a], hat: 0xffffff },
  church: { shirt: [0x1a1c22, 0x2a2e3a, 0x6a2a4a, 0xe8e4dc, 0x2a4a6a], pants: [0x1a1c22, 0x2a2a2a] }, trick: { shirt: [0xff7a10, 0x111111, 0x6a2a8a, 0x2aa83a, 0xffffff], pants: [0x111111, 0xff7a10], scale: 0.62, hat: 0x111111 },
  diner: { shirt: [0xc23b2e, 0xeeeeee, 0x2a5aa8, 0x3a8a4a], pants: [0x2a3448] }, smoker: { shirt: [0x2a2a2a, 0x5a3a2a, 0x3a3a5a], pants: [0x2a3448] }, kidplay: { shirt: [0xe8402a, 0x2a5aa8, 0xf0e020], pants: [0xeeeeee], scale: 0.62 },
};
export function makePerson(seed, outfit, type, team, umbrella) {
  const g = new THREE.Group(), r = i => rnd(seed * 9.1 + i), O = OUTFIT[type] || null;
  if (team && outfit === undefined && (!O || /student|shopper|jogger|kid|commuter/.test(type)) && r(21) < 0.45) outfit = team[r(22) < 0.6 ? 0 : 1];
  const pickc = (a, i) => a[Math.floor(r(i) * a.length)];
  const shirt = lam(outfit ?? (O ? pickc(O.shirt, 1) : SHIRT[Math.floor(r(1) * SHIRT.length)])), pants = lam(O ? pickc(O.pants, 2) : [0x2a3448, 0x3a3a3a, 0x5a4a3a, 0x2a4a6a][Math.floor(r(2) * 4)]), skin = lam(SKIN[Math.floor(r(3) * SKIN.length)]);
  const legL = bxm(0.22, 0.85, 0.24, pants, -0.14, 0.43, 0), legR = bxm(0.22, 0.85, 0.24, pants, 0.14, 0.43, 0);
  for (const l of [legL, legR]) { l.geometry.translate(0, -0.43, 0); l.position.y = 0.86; }
  const torso = bxm(0.56, 0.7, 0.3, shirt, 0, 1.22, 0), head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin); head.position.y = 1.76; head.castShadow = true;
  const armL = bxm(0.14, 0.66, 0.16, shirt, -0.36, 1.2, 0), armR = bxm(0.14, 0.66, 0.16, shirt, 0.36, 1.2, 0);
  for (const a of [armL, armR]) { a.geometry.translate(0, -0.3, 0); a.position.y = 1.52; }
  g.add(legL, legR, torso, head, armL, armR); g.userData.limbs = [legL, legR, armL, armR];
  // v6 people: skin tones, face, neck, hands, shoes, belt, hair styles, glasses, beards, build and height variety, torso sway
  { const tones = [0xf1c9a5, 0xe6b48c, 0xd29b72, 0xb97d55, 0x8c5a38, 0x6a4128], skinM = lam(tones[Math.floor(r(30) * tones.length)]), dark = lam(0x14110f), shoe = lam([0x1c1c1c, 0x3a2a1c, 0xe8e8e4, 0x2a3a5a][Math.floor(r(31) * 4)]);
    head.material = skinM; head.scale.set(0.95, 1.08, 1);
    g.add(bxm(0.1, 0.1, 0.1, skinM, 0, 1.62, 0));
    for (const sx of [-0.06, 0.06]) g.add(bxm(0.035, 0.035, 0.02, dark, sx, 1.78, 0.155));
    g.add(bxm(0.05, 0.05, 0.04, skinM, 0, 1.73, 0.17));
    for (const a2 of [armL, armR]) a2.add(bxm(0.12, 0.12, 0.13, skinM, 0, -0.62, 0));
    for (const l2 of [legL, legR]) l2.add(bxm(0.23, 0.1, 0.36, shoe, 0, -0.81, 0.06));
    g.add(bxm(0.58, 0.07, 0.32, lam(0x2a2018), 0, 0.9, 0));
    const hr = HAIR[Math.floor(r(24) * HAIR.length)], st = r(40);
    if (!O || !O.hat) { if (st < 0.3) g.add(bxm(0.38, 0.26, 0.1, hr, 0, 1.78, -0.15)); else if (st < 0.45) { g.add(bxm(0.1, 0.34, 0.1, hr, 0, 1.66, -0.2)); } else if (st < 0.55) { g.add(bxm(0.04, 0.22, 0.38, hr, -0.19, 1.74, 0), bxm(0.04, 0.22, 0.38, hr, 0.19, 1.74, 0)); } }
    if (r(41) < 0.18) g.add(bxm(0.2, 0.1, 0.06, hr, 0, 1.69, 0.15));
    if (r(42) < 0.14) g.add(bxm(0.22, 0.045, 0.02, dark, 0, 1.78, 0.17));
    if (!O || !O.scale) { const h0 = 0.93 + r(43) * 0.14, w0 = 0.94 + r(44) * 0.14; g.scale.set(h0 * w0, h0, h0 * w0); }
    g.userData.torso = torso; g.userData.head = head; }
  if (!O || !O.hat) { const hair = bxm(0.36, r(23) < 0.3 ? 0.3 : 0.14, 0.36, HAIR[Math.floor(r(24) * HAIR.length)], 0, 1.86, -0.04); hair.castShadow = false; g.add(hair); }
  if (umbrella) { const u = new THREE.Mesh(UMB_GEO, lam([0x111111, 0x2a4a8a, 0xc82a2a, 0x2a6a3a, 0xe8c040][Math.floor(r(25) * 5)])); u.position.set(0.2, 2.25, 0); u.userData.shared = true; g.add(u); g.add(bxm(0.03, 0.9, 0.03, VM.dark, 0.2, 1.8, 0)); }
  if (O) {
    if (O.pack) g.add(bxm(0.42, 0.5, 0.2, lam(O.pack), 0, 1.25, -0.25));
    if (O.hat) {
      if (type === 'amish') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12), lam(O.hat)); h.position.y = 1.92; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.16, 10), lam(O.hat)); c.position.y = 2.0; g.add(h, c); }
      else g.add(bxm(0.36, 0.14, 0.36, lam(O.hat), 0, 1.93, 0));
    }
    if (O.bag) armR.add(bxm(0.3, 0.32, 0.12, lam(O.bag), 0, -0.6, 0));
    if (O.rod) { const rd = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.02, 3, 4), VM.dark); rd.rotation.x = 0.9; rd.position.set(0, -0.3, 1.1); armR.add(rd); }
    if (type === 'worker') g.add(bxm(0.58, 0.08, 0.32, lam(0xd8d8d8), 0, 1.3, 0));
    if (O.scale) g.scale.setScalar(O.scale);
  }
  return g;
}
const HAIR = [0x2a1a10, 0x4a3020, 0x8a6a3a, 0xd8c090, 0x1a1a1a, 0x9a9a98].map(c => lam(c)), UMB_GEO = new THREE.ConeGeometry(0.75, 0.35, 8);
export function animatePerson(g, phase, amt) { const [a, b, c, d] = g.userData.limbs, s = Math.sin(phase) * amt; a.rotation.x = s; b.rotation.x = -s; c.rotation.x = -s * 0.8; d.rotation.x = s * 0.8;
  const T = g.userData.torso, H = g.userData.head; if (T) { T.rotation.y = Math.sin(phase) * amt * 0.18; T.position.y = 1.22 + Math.abs(Math.cos(phase)) * amt * 0.03; if (H) { H.position.y = 1.76 + Math.abs(Math.cos(phase)) * amt * 0.035; H.rotation.y = -Math.sin(phase) * amt * 0.1; } c.rotation.z = -0.04 - amt * 0.05; d.rotation.z = 0.04 + amt * 0.05; } }
// ---------------------------------------------------------------- animals
function quad4(g, mat, body, legH, len, headY, headZ, headS) {
  g.add(bxm(body[0], body[1], body[2], mat, 0, legH + body[1] / 2, 0), bxm(headS[0], headS[1], headS[2], mat, 0, headY, headZ));
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = 0.08 + body[0] * 0.12, l = bxm(w, legH, w, mat, x * body[0] * 0.32, 0, z * len); l.geometry.translate(0, -legH / 2, 0); l.position.y = legH; g.add(l); legs.push(l); }
  g.userData.legs = legs; return g;
}
const ANIMAL = {
  cow: (s, breed) => { const g = new THREE.Group(), hol = breed === 'holstein', her = breed === 'hereford', coat = hol ? lam(0xf2f0ea) : her ? lam(0x8a3a1e) : breed === 'angus' ? lam(0x161412) : rnd(s) < 0.5 ? lam(0x1d1b19) : lam(0x7a4a2a);
    quad4(g, coat, [0.9, 0.9, 2.0], 0.75, 0.7, 1.45, 1.25, [0.55, 0.55, 0.7]);
    if (hol) { for (let q = 0; q < 4; q++) g.add(bxm(0.93, 0.5 + rnd(s + q) * 0.3, 0.4 + rnd(s * 3 + q) * 0.4, lam(0x141414), 0, 1.15 + rnd(s * 5 + q) * 0.2, -0.8 + q * 0.5)); g.children[1].material = lam(0x141414); }
    else if (her) { g.children[1].material = lam(0xf2eee6); g.add(bxm(0.92, 0.3, 0.5, lam(0xf2eee6), 0, 1.0, 0.6)); }
    else if (!breed) g.add(bxm(0.92, 0.35, 0.6, lam(0xeeeae2), 0, 1.25, -0.3));
    return g; },
  rabbit: s => { const g = new THREE.Group(), c = lam(0x8a7a62); g.add(bxm(0.2, 0.22, 0.34, c, 0, 0.14, 0), bxm(0.14, 0.14, 0.14, c, 0, 0.27, 0.16), bxm(0.04, 0.16, 0.04, c, -0.04, 0.4, 0.14), bxm(0.04, 0.16, 0.04, c, 0.04, 0.4, 0.14), bxm(0.08, 0.08, 0.06, lam(0xf8f8f4), 0, 0.18, -0.19)); return g; },
  groundhog: s => { const g = new THREE.Group(), c = lam(0x6a5038); g.add(bxm(0.32, 0.45, 0.3, c, 0, 0.25, 0), bxm(0.2, 0.18, 0.2, c, 0, 0.55, 0.06)); return g; },
  fox: s => { const g = new THREE.Group(), c = lam(0xc0581e); quad4(g, c, [0.25, 0.28, 0.75], 0.32, 0.28, 0.62, 0.48, [0.2, 0.2, 0.3]); g.add(bxm(0.14, 0.14, 0.55, c, 0, 0.5, -0.6), bxm(0.1, 0.1, 0.12, lam(0xf8f4ec), 0, 0.5, -0.9)); return g; },
  coyote: s => { const g = new THREE.Group(), c = lam(0x8a7a68); quad4(g, c, [0.32, 0.36, 0.9], 0.45, 0.32, 0.82, 0.56, [0.22, 0.22, 0.34]); g.add(bxm(0.12, 0.12, 0.5, c, 0, 0.55, -0.65)); return g; },
  raccoon: s => { const g = new THREE.Group(), c = lam(0x6a6460); quad4(g, c, [0.3, 0.28, 0.55], 0.2, 0.2, 0.42, 0.34, [0.2, 0.18, 0.2]); g.add(bxm(0.21, 0.06, 0.06, lam(0x111111), 0, 0.45, 0.44), bxm(0.1, 0.1, 0.4, c, 0, 0.36, -0.4)); return g; },
  chicken: s => { const g = new THREE.Group(), c = lam([0xf2ece0, 0x8a3a1e, 0x2a2a2a][Math.floor(rnd(s) * 3)]); g.add(bxm(0.22, 0.24, 0.34, c, 0, 0.3, 0), bxm(0.12, 0.16, 0.12, c, 0, 0.48, 0.15), bxm(0.04, 0.06, 0.08, lam(0xc8281e), 0, 0.58, 0.15)); for (const x of [-0.05, 0.05]) g.add(bxm(0.03, 0.18, 0.03, lam(0xe8a020), x, 0.09, 0)); return g; },
  goat: s => { const g = new THREE.Group(), c = lam([0xf0ece0, 0x6a4a2a, 0x2a2a2a][Math.floor(rnd(s) * 3)]); quad4(g, c, [0.4, 0.45, 0.85], 0.5, 0.32, 1.05, 0.55, [0.2, 0.28, 0.3]); g.add(bxm(0.04, 0.2, 0.04, lam(0x5a5048), -0.06, 1.25, 0.5), bxm(0.04, 0.2, 0.04, lam(0x5a5048), 0.06, 1.25, 0.5)); return g; },
  pig: s => { const g = new THREE.Group(), c = lam(0xe8b0a0); quad4(g, c, [0.55, 0.5, 1.1], 0.3, 0.38, 0.6, 0.65, [0.36, 0.32, 0.3]); g.add(bxm(0.16, 0.12, 0.08, lam(0xd890a0), 0, 0.55, 0.82)); return g; },
  pony: s => { const g = new THREE.Group(), coat = lam([0x8a5a3a, 0xe8e0d0, 0x3a2a1e, 0xb08050][Math.floor(rnd(s) * 4)]); quad4(g, coat, [0.5, 0.6, 1.5], 0.85, 0.55, 1.65, 0.98, [0.26, 0.6, 0.3]); g.children[1].rotation.x = -0.6; if (rnd(s * 3) < 0.5) g.add(bxm(0.52, 0.4, 0.6, lam(0xf2eee6), 0, 1.3, 0.2)); return g; },
  heron: s => { const g = new THREE.Group(), c = lam(0x7a8a9a); g.add(bxm(0.25, 0.3, 0.6, c, 0, 0.95, 0), bxm(0.06, 0.55, 0.06, c, 0, 1.35, 0.25), bxm(0.08, 0.08, 0.3, lam(0xe8c040), 0, 1.6, 0.4)); for (const x of [-0.05, 0.05]) g.add(bxm(0.03, 0.8, 0.03, lam(0x4a4a3a), x, 0.4, 0)); return g; },
  horse: s => { const g = new THREE.Group(), coat = lam([0x5a3a22, 0x2a1a10, 0x8a5a3a, 0xd8d0c0][Math.floor(rnd(s) * 4)]); quad4(g, coat, [0.6, 0.75, 1.9], 1.1, 0.7, 2.1, 1.25, [0.3, 0.75, 0.35]); g.children[1].rotation.x = -0.6; return g; },
  sheep: s => { const g = new THREE.Group(); quad4(g, lam(0xe8e4d8), [0.7, 0.6, 1.0], 0.45, 0.35, 0.95, 0.6, [0.3, 0.3, 0.4]); g.children[1].material = lam(0x2a2a2a); return g; },
  deer: s => { const g = new THREE.Group(), coat = lam(0x8a6040); quad4(g, coat, [0.5, 0.55, 1.3], 0.8, 0.5, 1.75, 0.8, [0.28, 0.28, 0.45]); g.add(bxm(0.25, 0.6, 0.3, coat, 0, 1.45, 0.6), bxm(0.12, 0.1, 0.06, lam(0xffffff), 0, 1.15, -0.66)); return g; },
  elk: s => { const g = new THREE.Group(), coat = lam(0x7a5a3a); quad4(g, coat, [0.8, 0.85, 2.0], 1.2, 0.75, 2.5, 1.3, [0.4, 0.4, 0.7]); g.add(bxm(0.45, 0.9, 0.5, lam(0x4a3220), 0, 2.0, 1.0)); for (const x of [-0.3, 0.3]) { const a = bxm(0.06, 1.0, 0.06, lam(0xc8b090), x, 3.0, 1.2); a.rotation.z = x * 1.5; g.add(a); } return g; },
  bear: s => { const g = new THREE.Group(); quad4(g, lam(0x161414), [0.9, 0.85, 1.6], 0.55, 0.55, 1.2, 0.95, [0.5, 0.45, 0.55]); return g; },
  turkey: s => { const g = new THREE.Group(), c = lam(0x3a2a20); g.add(bxm(0.4, 0.45, 0.6, c, 0, 0.6, 0), bxm(0.1, 0.35, 0.1, lam(0xa83a3a), 0, 0.95, 0.3), bxm(0.7, 0.5, 0.06, lam(0x5a4030), 0, 0.85, -0.3)); for (const x of [-0.1, 0.1]) g.add(bxm(0.05, 0.4, 0.05, lam(0x8a7a5a), x, 0.2, 0)); return g; },
  goose: s => { const g = new THREE.Group(); g.add(bxm(0.35, 0.3, 0.7, lam(0x6a5a4a), 0, 0.15, 0), bxm(0.08, 0.4, 0.08, lam(0x1a1a1a), 0, 0.45, 0.3), bxm(0.08, 0.08, 0.16, lam(0x1a1a1a), 0, 0.62, 0.38)); return g; },
  duck: s => { const g = new THREE.Group(); g.add(bxm(0.25, 0.2, 0.45, lam(0x6a5a3a), 0, 0.1, 0), bxm(0.14, 0.16, 0.16, lam(0x1a5a2a), 0, 0.3, 0.2), bxm(0.06, 0.04, 0.1, lam(0xe8a020), 0, 0.3, 0.32)); return g; },
  squirrel: s => { const g = new THREE.Group(), c = lam(0x7a7068); g.add(bxm(0.12, 0.14, 0.26, c, 0, 0.1, 0), bxm(0.1, 0.3, 0.08, c, 0, 0.22, -0.16)); return g; },
  dog: s => { const g = new THREE.Group(), c = lam([0xc89a5a, 0x2a2a2a, 0xe8e0d0, 0x8a5a2a][Math.floor(rnd(s) * 4)]); quad4(g, c, [0.3, 0.3, 0.7], 0.3, 0.25, 0.65, 0.42, [0.22, 0.22, 0.3]); return g; },
};
function makeBird(kind) {
  const g = new THREE.Group(), c = lam(kind === 'gull' ? 0xf0f0ec : kind === 'vulture' || kind === 'crow' || kind === 'bat' ? 0x1a1816 : kind === 'hawk' ? 0x6a4a2a : kind === 'eagle' ? 0x2a1e14 : kind === 'vgoose' ? 0x4a4038 : 0x3a3430), sp = kind === 'vulture' || kind === 'eagle' ? 1.9 : kind === 'gull' || kind === 'vgoose' ? 1.3 : kind === 'hawk' ? 1.2 : kind === 'crow' ? 0.8 : kind === 'bat' ? 0.3 : 0.35;
  const wl = bxm(sp, 0.04, sp * 0.3, c, 0, 0, 0), wr = bxm(sp, 0.04, sp * 0.3, c, 0, 0, 0);
  wl.geometry.translate(-sp / 2, 0, 0); wr.geometry.translate(sp / 2, 0, 0);
  g.add(bxm(sp * 0.2, sp * 0.15, sp * 0.6, c, 0, 0, 0), wl, wr); if (kind === 'vulture') g.add(bxm(0.1, 0.1, 0.12, lam(0xa83a3a), 0, 0.02, 0.4)); if (kind === 'eagle') g.add(bxm(0.3, 0.3, 0.3, lam(0xf4f2ea), 0, 0.05, 0.6), bxm(0.4, 0.06, 0.3, lam(0xf4f2ea), 0, 0, -0.75)); g.userData.wings = [wl, wr]; return g;
}

// ---------------------------------------------------------------- POI categories
export const CAT = (c, v) => {
  if (['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'ice_cream', 'food_court', 'biergarten'].includes(v)) return ['Food & drink', '#e0702a'];
  if (c === 'shop') return ['Shop', '#3a7bd5'];
  if (['fuel', 'charging_station', 'car_wash'].includes(v)) return ['Gas & auto', '#c23b2e'];
  if (['bank', 'atm', 'post_office'].includes(v)) return ['Services', '#2e8a6a'];
  if (['hospital', 'clinic', 'doctors', 'dentist', 'pharmacy'].includes(v) || c === 'healthcare') return ['Health', '#d03a5a'];
  if (['police', 'fire_station', 'townhall', 'courthouse'].includes(v) || c === 'emergency') return ['Public safety & civic', '#3a5a9a'];
  if (['school', 'college', 'university', 'kindergarten', 'library'].includes(v)) return ['Education', '#8a5ad0'];
  if (v === 'place_of_worship') return ['Worship', '#7a6a9a'];
  if (c === 'natural' || c === 'waterway') return ['Nature', '#4a8a4a'];
  if (c === 'railway' || c === 'aeroway' || c === 'public_transport') return ['Transport', '#5a6a8a'];
  if (c === 'tourism' || c === 'historic') return ['Sights', '#a0509a'];
  if (c === 'leisure' || c === 'sport') return ['Recreation', '#3a9a3a'];
  if (c === 'office' || c === 'craft') return ['Business', '#5a6a7a'];
  if (c === 'building' || c === 'man_made') return ['Landmark', '#4a8a9a'];
  return ['Place', '#4a8a9a'];
};
export const pretty = v => !v ? '' : v === 'yes' ? 'Building' : String(v).replace(/_/g, ' ').replace(/^./, s => s.toUpperCase());

// ---------------------------------------------------------------- template meshes for animated parts
const tplGeoCache = new Map();
TPL.armUnit = T(part(bx(0.14, 0.14, 1, 0, 0, 0.5), 0x55595d));
TPL.postUnit = T(part(bx(0.12, 1, 0.12, 0, 0.5, 0), WHITE));
TPL.lampUnit = T(part(bx(1, 1, 1), WHITE));
function tplMesh(name, mat) {
  let g = tplGeoCache.get(name);
  if (!g) { const t = TPL[name]; g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(t.col, 3)); tplGeoCache.set(name, g); }
  const m = new THREE.Mesh(g, mat || PM.prop); m.castShadow = true; m.userData.shared = true; return m;
}
const signMats = new Map();
function signMesh(tex, w, h, emissive) {
  const k = tex.uuid + (emissive ? 'e' : '');
  let m = signMats.get(k); if (!m) { m = unmirror(emissive ? new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); signMats.set(k, m); if (emissive) GLOW_SIGNS.push(m); }
  const o = new THREE.Mesh(PLANE, m); o.scale.set(w, h, 1); o.userData.shared = true; return o;
}
const GLOW_SIGNS = [];

// seasonal and regional leaf colours
const LEAF = {
  summer: [0x3f5f2a, 0x4a6a2e, 0x36552a, 0x557530, 0x2f4f26].map(col), spring: [0x7aa040, 0x8ab048, 0x6a9a3a, 0x9ac060].map(col),
  fall: [0xb8742e, 0xc8502a, 0xa8612a, 0xd8a030, 0x8a4b22, 0x9a7a3a, 0xc83a22, 0x6e4a2c].map(col), late: [0x8a5a2a, 0x7a4a26, 0x6e4a2c, 0x9a6a3a].map(col),
  pine: [0x2f4a2e, 0x3a5232, 0x2b3f2c].map(col), spruce: [0x223a2a, 0x2a4230, 0x1e3424].map(col), blossom: [0xf0d0e0, 0xffffff, 0xf8e0ea].map(col),
  hedge: col(0x3a5a2a), flowers: [0xe8d030, 0xf0f0f0, 0xb060c0, 0xe86a2a, 0x4a6ae8].map(col), tent: [0x2a7a3a, 0xe8a020, 0x2a5aa8, 0xc83a2a, 0x8a8a8a].map(col),
};
const CARC = [0xe8e4dc, 0x1c1d1f, 0x8c9096, 0x9a1f1f, 0x1f3f7a, 0x2f5a3a, 0xb8b0a0, 0x5a5f66, 0xc8a038, 0x6a2a4a, 0xf2f2f0, 0x3a4a5a].map(col);
const XC = [0xff2a2a, 0x2aff4a, 0x3a6aff, 0xffd02a, 0xffffff].map(col);
const FENCE_C = { wood: col(0x7a6248), white: col(0xeeeeea), black: col(0x1e1e1e), chain: col(0x8a8e92), stone: col(0x8a8478), conc: col(0xa8a49c), steel: col(0x9aa0a4) };

function segNear(t, x, z, maxd, filter) {
  if (!t.rgrid) return null;
  let best = null;
  for (let gx = Math.floor((x - maxd) / 50); gx <= Math.floor((x + maxd) / 50); gx++) for (let gz = Math.floor((z - maxd) / 50); gz <= Math.floor((z + maxd) / 50); gz++)
    for (const s of t.rgrid.get(gx * 1000 + gz) || []) {
      if (filter && !filter(s.road)) continue;
      const r = segDist(x, z, s.ax, s.az, s.bx, s.bz); if (r.d < maxd && (!best || r.d < best.d)) best = { s, d: r.d, x: r.x, z: r.z, t: r.t };
    }
  if (best) { const s = best.s, L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1; best.dx = (s.bx - s.ax) / L; best.dz = (s.bz - s.az) / L; best.y = s.ay + (s.by - s.ay) * best.t; best.hw = s.hw; best.road = s.road; }
  return best;
}
const isDrive = r => DRIVE.has(r.type) && r.type !== 'track';

// =================================================================== decorate a near tile
function decorate(life, t) {
  const w = life.world, grp = t.group, S = season(), R = regionFlags(t);
  let seq = 0; const rng = i => rnd(t.tx * 0.37 + t.ty * 0.91 + i * 1.618), r1 = () => rnd(t.tx * 1.13 + t.ty * 2.71 + (seq++) * 0.731);
  const H = (x, z) => Hw(w, t, x, z);
  const inBld = (x, z) => t.bgrid && t.bgrid.has(((x / 16) | 0) * 1000 + ((z / 16) | 0));
  const nearRoad = (x, z, pad) => { const c = t.rgrid && t.rgrid.get(((x / 50) | 0) * 1000 + ((z / 50) | 0)); if (!c) return false; for (const s of c) if (segDist(x, z, s.ax, s.az, s.bx, s.bz).d < s.hw + pad) return true; return false; };
  const inside = (x, z) => x >= 0 && z >= 0 && x < TS && z < TS;
  const P = new Batch(), SW = new Batch(), GL = new Batch(), XM = new Batch(), SB = { Ar: new Batch(), Ay: new Batch(), Ag: new Batch(), Br: new Batch(), By: new Batch(), Bg: new Batch() };
  // v6 object collision: trunks, rocks, poles, hydrants and bins register solid circles that world.collide() pushes vehicles and walkers out of
  t.solids = []; t.sgrid = null;
  { const SOL = new Map(); for (const [n, r, h] of [['trunk', 0.35, 14], ['rock', 0.85, 2], ['rockPile', 0.9, 1.5], ['lampPost', 0.22, 8], ['lampOld', 0.22, 4], ['hydrant', 0.2, 0.9], ['upole', 0.25, 10], ['pylon', 1.6, 30], ['bin', 0.35, 0.9], ['bench', 0.6, 0.9], ['conifer', 0.45, 20], ['spruce', 0.45, 20], ['loblolly', 0.45, 20], ['sycamore', 0.5, 15], ['bare', 0.4, 14], ['snag', 0.4, 10]]) if (TPL[n]) SOL.set(TPL[n], [r, h]);
    for (const B of [P, SW]) { const add0 = B.add.bind(B); B.add = (tpl, x, y, z, ryA, s = 1, ...rest) => { const e = SOL.get(tpl); if (e && x >= 0 && z >= 0 && x < TS && z < TS) t.solids.push([x, z, e[0] * Math.min(s, 1.6), y + e[1] * s]); return add0(tpl, x, y, z, ryA, s, ...rest); }; } }
  const lampSpots = []; t.extraIdle = [];
  { const gla = GL.add.bind(GL); GL.add = (tpl, x, y, z, ryA = 0, s = 1, ...rest) => { if (tpl === TPL.lampHead) lampSpots.push([x + Math.sin(ryA) * 1.5 * s, y, z + Math.cos(ryA) * 1.5 * s, s]); else if (tpl === TPL.lampOldHead) lampSpots.push([x, y, z, 0.6]); else if (tpl === TPL.floodLamp) lampSpots.push([x + Math.sin(ryA) * 14 * s, y, z + Math.cos(ryA) * 14 * s, 3 * s]); gla(tpl, x, y, z, ryA, s, ...rest); }; }
  const wires = [];
  t.anim = []; t.sigs = []; t.stops = []; t.xings = []; t.busStops = []; t.rxings = []; t.spots = { school: [], hospital: [], fire: [], police: [], airport: [], camp: [], marina: [], dealer: [], play: [], park: [], shop: [], office: [], industry: [], fishing: [], univ: [], church: [] };
  const anim = (o, f) => { grp.add(o); t.anim.push({ o, f }); return o; };
  const tc = new THREE.Color();
  let signs = 0; const SIGN_MAX = 70;
  const addSign = (tex, w0, h0, x, y, z, ryA, emissive) => { if (signs++ > SIGN_MAX) return null; const m = signMesh(tex, w0, h0, emissive); m.position.set(x, y, z); m.rotation.y = ryA; grp.add(m); return m; };
  const post = (x, y, z, h) => P.add(TPL.mile, x, y - 0.6, z, 0, 0.3, h / 1.4, null, 0.3);
  // --- trees, by species mix from elevation, latitude and season
  const conShare = Math.min(0.85, Math.max(0.08, 0.14 + (R.h - 500) / 1400 + (t.lat - 39.5) * 0.06));
  const coastal = (t.state === 'MD' || t.state === 'VA') && t.lon > -77.35 && t.lat < 39.45 && !R.high;
  const nearWater = (x, z) => { if (!t.wl) return false; const i0 = Math.floor(x / TS * 64), j0 = Math.floor(z / TS * 64);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { if (i < 0 || j < 0 || i > 63 || j > 63) continue; const v = t.wl[j * 64 + i]; if (v === v) return true; } return false; };
  const tree = (x, z, s, k, kind) => {
    const y = H(x, z) - 0.3, ry0 = r1() * 6.28;
    if (R.high && kind !== 'decid' && rng(k * 1.3) < 0.7) { SW.add(TPL.spruce, x, y, z, ry0, s * 0.9, s * (1 + rng(k) * 0.3), LEAF.spruce[k % 3]); return; }
    if (coastal && kind !== 'decid' && rng(k * 4.3) < 0.5) { SW.add(TPL.loblolly, x, y, z, ry0, s, s * (0.9 + rng(k) * 0.3), LEAF.pine[k % 3]); return; }
    if (kind !== 'conifer' && rng(k * 6.1) < 0.45 && nearWater(x, z)) { if (S.bare) SW.add(TPL.sycamoreBare, x, y, z, ry0, s, s); else SW.add(TPL.sycamore, x, y, z, ry0, s, s * (0.9 + rng(k) * 0.2), (S.fall ? LEAF.fall : LEAF.summer)[k % (S.fall ? LEAF.fall.length : LEAF.summer.length)]); return; }
    if (kind === 'conifer' || (kind !== 'decid' && rng(k * 5.1) < conShare)) { SW.add(TPL.conifer, x, y, z, ry0, s, s * (0.9 + rng(k) * 0.3), LEAF.pine[k % 3]); return; }
    if (S.bare) { // late autumn / winter: most hardwoods bare, oaks keep brown leaves
      if (rng(k * 7.7) < 0.28 && !S.winter) { SW.add(TPL.crown, x, y, z, ry0, s * 0.85, s * 0.8, LEAF.late[k % 4]); P.add(TPL.trunk, x, y, z, 0, s); }
      else SW.add(TPL.bare, x, y, z, ry0, s, s * (0.9 + rng(k) * 0.3));
      return;
    }
    const pal = S.fall ? (S.m === 8 ? (rng(k) < 0.7 ? LEAF.summer : LEAF.fall) : LEAF.fall) : S.spring ? LEAF.spring : LEAF.summer;
    SW.add(TPL.crown, x, y, z, ry0, s, s * (0.85 + rng(k) * 0.3), pal[Math.floor(rng(k * 2) * pal.length)]); P.add(TPL.trunk, x, y, z, 0, s);
  };
  // --- land cover, cell by cell
  const cov = t.cover, hg = t.hg;
  let nTree = 0, cranes = 0, tipples = 0;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const c = cov[j * G + i], k = j * G + i, x0 = i * CELL, z0 = j * CELL;
    const slope = (Math.abs(hg[j * 65 + i] - hg[j * 65 + i + 1]) + Math.abs(hg[j * 65 + i] - hg[(j + 1) * 65 + i])) / CELL;
    const wooded = c === 2 || (c === 0 && slope > 0.2);
    const rp = () => [x0 + r1() * CELL, z0 + r1() * CELL];
    const per = wooded ? 3 : c === 3 ? 0.5 : c === 14 ? 0.6 : c === 0 ? 0.3 : c === 19 ? 0.15 : c === 9 ? 0.25 : c === 8 ? 0.12 : 0;
    for (let q = 0; q < Math.floor(per + rng(k * 3.3)); q++) {
      if (nTree > 2600 * CFG.decoScale) break;
      const [x, z] = rp(); if (nearRoad(x, z, 3) || inBld(x, z)) continue;
      tree(x, z, 0.7 + r1() * 0.7, k * 7 + q, c === 8 ? 'conifer' : null); nTree++;
    }
    if (wooded && slope > 0.45 && rng(k * 9.1) < 0.25) { const [x, z] = rp(); P.add(TPL.rock, x, H(x, z) - 0.3, z, r1() * 6, 0.8 + r1() * 1.5); }
    if (wooded && rng(k * 4.4) < 0.06) { const [x, z] = rp(); if (!nearRoad(x, z, 2)) SW.add(TPL.snag, x, H(x, z), z, r1() * 6, 0.8 + r1() * 0.5); }
    if (c === 3 && rng(k * 2.1) < 0.3) { const [x, z] = rp(); if (!nearRoad(x, z, 2) && !inBld(x, z)) SW.add(TPL.bush, x, H(x, z), z, r1() * 6, 0.8 + r1(), 0.8 + r1() * 0.5, LEAF.summer[k % 5]); }
    if (c === 14 && rng(k * 2.3) < 0.5) { const [x, z] = rp(); if (!nearRoad(x, z, 2) && !inBld(x, z)) SW.add(TPL.bush, x, H(x, z), z, r1() * 6, 0.6 + r1() * 0.6, 0.8, S.bare ? LEAF.late[k % 4] : LEAF.summer[k % 5]); }
    switch (c) {
      case 4: { // farmland: bales in summer and autumn, corn shocks in Oct–Nov, hedgerows at field edges
        if ((S.summer || S.fall || S.bare) && rng(k * 7.7) < 0.14) for (let q = 0; q < 1 + (r1() * 4 | 0); q++) { const [x, z] = rp(); if (!nearRoad(x, z, 2)) P.add(R.amish || rng(k) < 0.7 ? TPL.bale : TPL.baleWrap, x, H(x, z), z, r1() * 6.28, 1); }
        if ((S.oct || S.m === 10) && rng(k * 3.9) < 0.05) for (let q = 0; q < 8; q++) { const x = x0 + 4 + (q % 4) * 7, z = z0 + 8 + Math.floor(q / 4) * 12; if (!nearRoad(x, z, 2)) SW.add(TPL.shock, x, H(x, z), z, r1(), 1); }
        const edge = (i > 0 && cov[k - 1] !== 4) || (i < G - 1 && cov[k + 1] !== 4) || (j > 0 && cov[k - G] !== 4) || (j < G - 1 && cov[k + G] !== 4);
        if (edge && rng(k * 1.9) < 0.5 && nTree < 2600 * CFG.decoScale) { const [x, z] = rp(); if (!nearRoad(x, z, 3) && !inBld(x, z)) { tree(x, z, 0.8 + r1() * 0.5, k * 13); nTree++; } }
        break;
      }
      case 19: if ((S.spring || S.summer) && rng(k * 5.5) < 0.4) for (let q = 0; q < 6; q++) { const [x, z] = rp(); SW.add(TPL.flower, x, H(x, z), z, 0, 1, 1, LEAF.flowers[(k + q) % 5]); } break;
      case 8: // cemetery: rows of headstones, a few obelisks
        for (let a = 0; a < 6; a++) for (let b = 0; b < 10; b++) {
          if (rng(k * 11 + a * 17 + b) < 0.35) continue;
          const x = x0 + 2 + a * 4.5, z = z0 + 1.5 + b * 2.8; if (nearRoad(x, z, 1.5) || inBld(x, z)) continue;
          const rr = rng(k + a * 3 + b * 7); P.add(rr < 0.04 ? TPL.obelisk : rr < 0.5 ? TPL.stone : TPL.stoneRound, x, H(x, z) - 0.05, z, 0.02 * (rr - 0.5), 0.9 + rr * 0.3);
        }
        break;
      case 9: // golf: bunkers and pins
        if (rng(k * 6.1) < 0.07) { const [x, z] = rp(); P.add(TPL.sandTrap, x, H(x, z) + 0.02, z, r1() * 6, 0.8 + r1() * 0.5); }
        if (rng(k * 8.3) < 0.035) { const [x, z] = rp(); P.add(TPL.pin, x, H(x, z), z, r1() * 6, 1); }
        break;
      case 10: // orchard rows, blossom in spring, bare in winter
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
          const x = x0 + 3 + a * 7, z = z0 + 3 + b * 7; if (nearRoad(x, z, 2) || inBld(x, z)) continue;
          const y = H(x, z);
          if (S.bare) SW.add(TPL.bare, x, y, z, a + b, 0.45);
          else { SW.add(TPL.crownRound, x, y - 0.6, z, a + b, 0.9, 0.9, S.spring ? LEAF.blossom[(a + b) % 3] : S.fall && S.m < 10 ? col(0x8a6a2a) : LEAF.summer[(a + b) % 5]); P.add(TPL.trunk, x, y, z, 0, 0.5, 0.5); }
        }
        break;
      case 11: // vineyard rows
        for (let a = 0; a < 11; a++) for (let b = 0; b < 4; b++) { const x = x0 + 1.2 + a * 2.6, z = z0 + 3.5 + b * 7.2; if (!nearRoad(x, z, 2) && !inBld(x, z)) P.add(TPL.vineRow, x, H(x, z), z, 0, 1); }
        break;
      case 12: { // industrial yard: containers, pallets, tanks; in the coalfields, coal piles, conveyors and tipples
        if (rng(k * 2.9) < 0.08) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 4)) { const ry0 = r1() * 3; for (let q = 0; q < 1 + (r1() * 3 | 0); q++) P.add(TPL.container, x, H(x, z) + q * 2.6, z, ry0, 1, 1, CARC[(k + q) % CARC.length]); } }
        if (rng(k * 3.7) < 0.08) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 2)) for (let q = 0; q < 4; q++) P.add(TPL.pallet, x + q * 1.4, H(x, z), z, 0, 1); }
        if (rng(k * 5.3) < 0.02) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 10)) P.add(TPL.tank, x, H(x, z), z, 0, 0.5 + r1() * 0.5); }
        if (R.coal) {
          if (rng(k * 6.7) < 0.07) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 14)) P.add(TPL.coalPile, x, H(x, z) - 0.5, z, r1() * 6, 0.6 + r1() * 0.8); }
          if (rng(k * 7.9) < 0.02) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 8)) P.add(TPL.conveyor, x, H(x, z), z, r1() * 6, 1); }
          if (tipples < 2 && rng(k * 8.9) < 0.01) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 10)) { P.add(TPL.tipple, x, H(x, z), z, r1() * 6, 1); tipples++; } }
        }
        t.spots.industry.push([x0 + CELL / 2, z0 + CELL / 2]);
        break;
      }
      case 13: t.spots.shop.push([x0 + CELL / 2, z0 + CELL / 2]); break;
      case 15: // wetland: reeds, cattails, dead snags
        for (let q = 0; q < 5; q++) { const [x, z] = rp(); SW.add(TPL.reeds, x, H(x, z), z, r1() * 6, 0.8 + r1() * 0.6); }
        if (rng(k * 4.1) < 0.2) { const [x, z] = rp(); SW.add(TPL.snag, x, H(x, z), z, r1() * 6, 0.8 + r1() * 0.5); }
        break;
      case 16: // quarry: boulders, rock piles, haul trucks, an excavator
        for (let q = 0; q < 2; q++) { const [x, z] = rp(); P.add(TPL.rock, x, H(x, z) - 0.3, z, r1() * 6, 0.8 + r1() * 2.2); }
        if (rng(k * 3.1) < 0.05) { const [x, z] = rp(); P.add(TPL.rockPile, x, H(x, z) - 0.5, z, r1() * 6, 0.5 + r1() * 0.6); }
        if (rng(k * 5.9) < 0.03) { const [x, z] = rp(); P.add(TPL.dump, x, H(x, z), z, r1() * 6, 1); }
        if (rng(k * 6.3) < 0.02) { const [x, z] = rp(); P.add(TPL.excav, x, H(x, z), z, r1() * 6, 1); }
        break;
      case 17: // sports pitches: goals or a backstop, and floodlights that come on at night
        if (rng(k * 4.7) < 0.09) { const [x, z] = rp(); if (!inBld(x, z)) P.add(rng(k) < 0.5 ? TPL.goal : TPL.backstop, x, H(x, z), z, (r1() < 0.5 ? 0 : Math.PI / 2), 1); }
        if (rng(k * 6.9) < 0.05) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 2)) { const ry0 = r1() * 6, y = H(x, z); P.add(TPL.floodPole, x, y, z, ry0, 1); GL.add(TPL.floodLamp, x, y, z, ry0, 1); } }
        break;
      case 18: // construction: tower crane with a warning light, cones, barriers, excavator
        if (cranes < 2 && rng(k * 2.2) < 0.06) { const [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 6)) { const y = H(x, z), ry0 = r1() * 6; P.add(TPL.craneMast, x, y, z, ry0, 1); const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), PM.blink); b.position.set(x, y + 53.5, z); grp.add(b); cranes++; } }
        if (rng(k * 3.3) < 0.2) { const [x, z] = rp(); for (let q = 0; q < 6; q++) P.add(TPL.cone, x + q * 1.8, H(x + q * 1.8, z), z, 0, 1); }
        if (rng(k * 4.3) < 0.08) { const [x, z] = rp(); if (!inBld(x, z)) P.add(TPL.excav, x, H(x, z), z, r1() * 6, 1); }
        if (rng(k * 5.3) < 0.08) { const [x, z] = rp(); const ry0 = r1() * 6; for (let q = 0; q < 4; q++) P.add(TPL.barrier, x + Math.sin(ry0 + 1.57) * q * 2.1, H(x, z), z + Math.cos(ry0 + 1.57) * q * 2.1, ry0, 1); }
        break;
      case 7: if (S.summer && rng(k * 9.3) < 0.12) { const [x, z] = rp(); P.add(TPL.umbrella, x, H(x, z), z, r1() * 6, 1, 1, LEAF.tent[k % 5]); } break;
      case 6: // parking lots: parked cars in rows, light poles
        for (let rr = 0; rr < 3; rr++) for (let q = 0; q < 5; q++) {
          if (rng(k * 3 + rr * 7 + q) < 0.38) continue;
          const x = x0 + 3 + q * 5.5, z = z0 + 5 + rr * 9; if (nearRoad(x, z, 1.5) || inBld(x, z)) continue;
          P.add(rng(k + rr + q * 5) < 0.3 ? TPL.parkedTruck : TPL.parked, x, H(x, z), z, rr % 2 ? 0 : Math.PI, 1, 1, CARC[Math.floor(rng(k + rr + q * 3) * CARC.length)]);
        }
        if (rng(k * 7.1) < 0.25) { const x = x0 + CELL / 2, z = z0 + CELL / 2; if (!inBld(x, z) && !nearRoad(x, z, 1)) { const y = H(x, z); P.add(TPL.lampPost, x, y, z, 0, 1.2); GL.add(TPL.lampHead, x, y, z, 0, 1.2); P.add(TPL.lampPost, x, y, z, Math.PI, 1.2); GL.add(TPL.lampHead, x, y, z, Math.PI, 1.2); } }
        break;
      case 1: { // lakes: a few docks on the shore
        const edge = (i > 0 && cov[k - 1] !== 1) || (i < G - 1 && cov[k + 1] !== 1) || (j > 0 && cov[k - G] !== 1) || (j < G - 1 && cov[k + G] !== 1);
        if (edge && t.wl && rng(k * 3.9) < 0.03) { const l = t.wl[k]; if (l === l) { const x = x0 + CELL / 2, z = z0 + CELL / 2; P.add(TPL.dock, x, l, z, r1() * 6, 1); t.spots.fishing.push([x, z]); } }
        if (edge && rng(k * 6.6) < 0.05) t.spots.fishing.push([x0 + CELL / 2, z0 + CELL / 2]);
        break;
      }
    }
  }
  // --- mapped street furniture and landmarks
  const hasLines = (t.data.pw || []).length > 0;
  const places = (t.data.pl || []).map(p => ({ x: p[0] / Q * TS, z: p[1] / Q * TS, n: p[2], k: p[3] }));
  const nearestPlace = (x, z) => { let b = null, bd = 1e9; for (const p of places) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } if (b) return b.n; return (life.townName && life.townName(t, x, z)) || null; };
  const lampSet = new Set();
  for (const pr of t.data.x || []) {
    const code = PROPS[pr[2]], x = pr[0] / Q * TS, z = pr[1] / Q * TS; if (!inside(x, z)) continue;
    const y = H(x, z), r = segNear(t, x, z, 30, isDrive), faceRoad = r ? Math.atan2(r.x - x, r.z - z) : r1() * 6.28;
    const k = pr[0] * 7 + pr[1];
    switch (code) {
      case 'sig': {
        if (!r || r.d > 8) break;
        const ry0 = r.y; t.sigs.push({ x: r.x, z: r.z });
        const side = rng(k) < 0.5 ? 1 : -1, px = r.x - r.dz * (r.hw + 1.4) * side, pz = r.z + r.dx * (r.hw + 1.4) * side, py = H(px, pz);
        P.add(TPL.sigPole, px, py, pz, 0, 1);
        const hx = r.x, hz = r.z, hy = Math.max(ry0, py) + 6.2, L = Math.hypot(hx - px, hz - pz);
        P.add(TPL.armUnit, px, py + 6.3, pz, Math.atan2(hx - px, hz - pz), 1, 1, null, L); // mast arm out over the road
        P.add(TPL.sigHead, hx, hy, hz, 0, 1);
        for (const [g, fx, fz] of [['A', 0, 1], ['A', 0, -1], ['B', 1, 0], ['B', -1, 0]]) for (const [l, dy] of [['r', 0.42], ['y', 0], ['g', -0.42]])
          SB[g + l].add(TPL.lampUnit, hx + fx * 0.3, hy + dy, hz + fz * 0.3, g === 'A' ? 0 : Math.PI / 2, 0.32, 0.32, null, 0.1);
        if (r.road.name && signs < SIGN_MAX - 10) { const s = addSign(greenSign(r.road.name.split(';')[0], ''), 2.6, 0.8, px, py + 4.9, pz, Math.atan2(r.dx, r.dz) + Math.PI / 2); }
        break;
      }
      case 'stop': case 'yield': {
        if (!r || r.d > 25) break;
        const off = r.d < r.hw + 0.5 ? r.hw + 0.8 - r.d : 0, nx = r.d > 0.01 ? (x - r.x) / r.d : -r.dz, nz = r.d > 0.01 ? (z - r.z) / r.d : r.dx;
        const sx = x + nx * off, sz = z + nz * off;
        P.add(code === 'stop' ? TPL.stop : TPL.yield, sx, H(sx, sz), sz, Math.atan2(r.x - sx, r.z - sz) + Math.PI / 2 * (rng(k) < 0.5 ? 1 : -1), 1);
        t.stops.push({ x: r.x, z: r.z, yield: code === 'yield' });
        break;
      }
      case 'xing': { // zebra crossing painted across the road
        if (!r || r.d > 4) break;
        const px = -r.dz, pz = r.dx, wc = col(0xeeeee6);
        for (let o = -r.hw + 0.4; o < r.hw - 0.3; o += 1.1) {
          const cx = r.x + px * o, cz = r.z + pz * o, yy = r.y + 0.05;
          P.quad([cx - px * 0.25 - r.dx * 1.5, yy, cz - pz * 0.25 - r.dz * 1.5], [cx + px * 0.25 - r.dx * 1.5, yy, cz + pz * 0.25 - r.dz * 1.5], [cx - px * 0.25 + r.dx * 1.5, yy, cz - pz * 0.25 + r.dz * 1.5], [cx + px * 0.25 + r.dx * 1.5, yy, cz + pz * 0.25 + r.dz * 1.5], wc);
        }
        t.xings.push({ x: r.x, z: r.z, dx: px, dz: pz, hw: r.hw });
        break;
      }
      case 'bus': {
        const px = r ? r.x + (x - r.x) / Math.max(0.01, r.d) * (r.hw + 1.6) : x, pz = r ? r.z + (z - r.z) / Math.max(0.01, r.d) * (r.hw + 1.6) : z;
        const ry0 = r ? Math.atan2(r.x - px, r.z - pz) : 0;
        P.add(t.urban ? TPL.shelter : TPL.busSign, px, H(px, pz), pz, ry0 + Math.PI, 1);
        t.busStops.push({ x: px, z: pz, h: ry0 });
        break;
      }
      case 'lamp': {
        const kk = Math.round(x / 6) + ',' + Math.round(z / 6); if (lampSet.has(kk)) break; lampSet.add(kk);
        const old = t.urban && rng(k) < 0.35;
        if (old) { P.add(TPL.lampOld, x, y, z, 0, 1); GL.add(TPL.lampOldHead, x, y, z, 0, 1); }
        else { P.add(TPL.lampPost, x, y, z, faceRoad, 1); GL.add(TPL.lampHead, x, y, z, faceRoad, 1); }
        break;
      }
      case 'mile': P.add(TPL.mile, x, y, z, faceRoad, 1); break;
      case 'bench': P.add(TPL.bench, x, y, z, faceRoad + Math.PI, 1); t.spots.park.push([x, z]); break;
      case 'picnic': P.add(TPL.picnic, x, y, z, r1() * 6, 1); t.spots.park.push([x, z]); break;
      case 'bin': P.add(TPL.bin, x, y, z, 0, 1); break;
      case 'mailbox': P.add(TPL.mailbox, x, y, z, faceRoad + Math.PI, 1); break;
      case 'fountain': P.add(TPL.fountain, x, y, z, 0, 1); t.spots.park.push([x, z]); break;
      case 'water': P.add(TPL.water, x, y, z, 0, 1); break;
      case 'bikes': P.add(TPL.bikes, x, y + 0.4, z, faceRoad, 1); break;
      case 'phone': P.add(TPL.phone, x, y, z, faceRoad, 1); break;
      case 'vend': P.add(TPL.vend, x, y, z, faceRoad + Math.PI, 1); GL.add(TPL.vendFront, x, y, z, faceRoad + Math.PI, 1); break;
      case 'hydrant': P.add(TPL.hydrant, x, y, z, faceRoad, 1); break;
      case 'play': P.add(TPL.swing, x, y, z, faceRoad, 1); P.add(TPL.slide, x + 4, H(x + 4, z + 2), z + 2, faceRoad + 1, 1); t.spots.play.push([x, z]); break;
      case 'fire': P.add(TPL.firepit, x, y, z, 0, 1); GL.add(TPL.embers, x, y, z, 0, 1); break;
      case 'tree': tree(x, z, 1.1 + rng(k) * 0.5, k, 'decid'); break;
      case 'pylon': if (!hasLines) P.add(TPL.pylon, x, y, z, faceRoad, 1); break;
      case 'upole': if (!hasLines) P.add(TPL.upole, x, y, z, faceRoad, 1); break;
      case 'wind': { // turbines face the prevailing westerly wind and turn
        P.add(TPL.turbTower, x, y, z, -Math.PI / 2, 1);
        const b = tplMesh('blades'); const hub = new THREE.Group(); hub.position.set(x - 5.5, y + 81, z); hub.rotation.y = -Math.PI / 2; hub.add(b); b.rotation.z = rng(k) * 6;
        anim(hub, (o, dt) => { o.children[0].rotation.z += dt * (0.8 + ENV.windU.value * 0.6); });
        break;
      }
      case 'solar': for (let a = 0; a < 3; a++) P.add(TPL.solar, x, H(x, z + a * 3.5), z + a * 3.5, 0, 1); break;
      case 'wtower': {
        P.add(TPL.wtower, x, y, z, 0, 1);
        const nm = nearestPlace(x, z);
        if (nm) for (const a of [0, Math.PI]) addSign(nameTex(nm.toUpperCase(), '#dcdcd6', '#1f3f6a'), 9, 2.2, x + Math.sin(a) * 6.05, y + 28, z + Math.cos(a) * 6.05, a);
        break;
      }
      case 'mast': { P.add(TPL.mast, x, y, z, 0, 1); const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), PM.blink); b.position.set(x, y + 90.5, z); grp.add(b); break; }
      case 'well': { // pumpjack nodding
        P.add(TPL.well, x, y, z, faceRoad, 1);
        const g = new THREE.Group(); g.position.set(x, y + 3.3, z); g.rotation.y = faceRoad; g.add(tplMesh('beam')); const ph = rng(k) * 6;
        anim(g, (o, dt, tm) => { o.children[0].rotation.z = Math.sin(tm * 1.3 + ph) * 0.3; });
        break;
      }
      case 'silo': P.add(rng(k) < 0.25 ? TPL.siloBlue : TPL.silo, x, y, z, 0, 0.8 + rng(k) * 0.3); break;
      case 'flag': flagAt(x, y, z, 1); break;
      case 'lighthouse': {
        P.add(TPL.lighthouse, x, y, z, 0, 1); GL.add(TPL.lightRoom, x, y, z, 0, 1);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 300, 12, 1, true).rotateZ(Math.PI / 2).translate(150, 0, 0), PM.beam); beam.position.set(x, y + 23.4, z); beam.userData.shared = false;
        anim(beam, (o, dt) => { o.rotation.y += dt * 0.6; });
        break;
      }
      case 'tank': P.add(TPL.tank, x, y, z, 0, 0.4 + rng(k) * 0.6); break;
      case 'chimney': { P.add(TPL.chimney, x, y, z, 0, 1); smokeAt(x, y + 46, z, 2.2); break; }
      case 'windmill': {
        P.add(TPL.windTower, x, y, z, faceRoad, 1);
        const hub = new THREE.Group(); hub.position.set(x + Math.sin(faceRoad) * 2.2, y + 11.5, z + Math.cos(faceRoad) * 2.2); hub.rotation.y = faceRoad; hub.add(tplMesh('sails'));
        anim(hub, (o, dt) => { o.children[0].rotation.z += dt * 0.5; });
        break;
      }
      case 'billboard': billboardAt(x, y, z, r ? Math.atan2(-r.dx, -r.dz) : faceRoad, k); break;
      case 'memorial': P.add(TPL.memorial, x, y, z, faceRoad, 1); break;
      case 'camp': campAt(x, z, k); break;
      case 'view': P.add(TPL.scope, x, y, z, faceRoad + Math.PI, 1); break;
      case 'art': P.add(TPL.art, x, y, z, rng(k) * 6, 0.8 + rng(k) * 0.6, 0.8 + rng(k) * 0.6, null); break;
      case 'gate': P.add(TPL.gate, x, y, z, r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, 1); break;
      case 'rxing': { // railroad crossing: crossbucks with lights that flash when a train is near
        const ry0 = r ? Math.atan2(r.dx, r.dz) : 0;
        for (const s of [1, -1]) {
          const px = x + (r ? -r.dz : 1) * (r ? r.hw + 1.2 : 4) * s, pz = z + (r ? r.dx : 0) * (r ? r.hw + 1.2 : 4) * s, py = H(px, pz);
          P.add(TPL.crossbuck, px, py, pz, ry0 + (s > 0 ? 0 : Math.PI), 1);
          const L1 = new THREE.Mesh(LAMP_GEO, PM.rxOff), L2 = new THREE.Mesh(LAMP_GEO, PM.rxOff); L1.userData.shared = L2.userData.shared = true;
          L1.position.set(px + Math.cos(ry0) * 0.4, py + 2.6, pz - Math.sin(ry0) * 0.4); L2.position.set(px - Math.cos(ry0) * 0.4, py + 2.6, pz + Math.sin(ry0) * 0.4);
          grp.add(L1, L2); t.rxings.push({ x, z, lamps: [L1, L2] });
        }
        break;
      }
    }
  }
  function flagAt(x, y, z, s) {
    P.add(TPL.flagPole, x, y, z, 0, s);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0, 6, 1).translate(0.95, 0, 0), new THREE.MeshLambertMaterial({ map: flagTex(), side: THREE.DoubleSide }));
    f.position.set(x, y + 9.3 * s, z); f.scale.setScalar(s); const ph = r1() * 6, pos = f.geometry.attributes.position, base = pos.array.slice();
    anim(f, (o, dt, tm, near) => {
      o.rotation.y = 0.6 + Math.sin(tm * 0.3 + ph) * 0.3; if (!near) return;
      for (let i = 0; i < pos.count; i++) { const u = base[i * 3]; pos.array[i * 3 + 2] = Math.sin(tm * (3 + ENV.windU.value * 2.5) + u * 3 + ph) * (0.06 + 0.06 * ENV.windU.value) * u; }
      pos.needsUpdate = true;
    });
  }
  function smokeAt(x, y, z, size) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(SMOKE_GEO, PM.smoke); s.userData.ph = i / 7; s.userData.shared = true; g.add(s); }
    anim(g, (o, dt, tm) => { for (const s of o.children) { const p = (tm * 0.12 + s.userData.ph) % 1; s.position.set(p * 14 * ENV.windU.value, p * 18, p * 3); s.scale.setScalar(size * (0.35 + p * 2.2) * (1 - p * p)); } });
  }
  function billboardAt(x, y, z, ry0, k) {
    P.add(TPL.billboard, x, y, z, ry0, 1);
    const list = R.coal && rng(k) < 0.5 ? ADS_COAL : R.amish && rng(k) < 0.6 ? ADS_AMISH : t.urban ? ADS_CITY : ADS_RURAL, i = Math.floor(rng(k * 3) * list.length);
    addSign(adTex(list[i], i), 9, 3.4, x + Math.sin(ry0) * 0.25, y + 6.2, z + Math.cos(ry0) * 0.25, ry0);
  }
  function campAt(x, z, k) {
    for (let q = 0; q < 4; q++) { const a = q * 1.7 + rng(k), px = x + Math.cos(a) * 9, pz = z + Math.sin(a) * 9; P.add(TPL.tent, px, H(px, pz), pz, a, 1, 1, LEAF.tent[(k + q) % 5]); }
    P.add(TPL.firepit, x, H(x, z), z, 0, 1); GL.add(TPL.embers, x, H(x, z), z, 0, 1); P.add(TPL.picnic, x + 4, H(x + 4, z), z, 0.4, 1);
    t.spots.camp.push([x, z]);
  }
  // --- fences, walls and hedges (mapped barriers); white plank fences in horse country
  for (const f of t.data.fn || []) {
    const kind = f[0], pts = resample(decode(f, 1), 2.5), ys = pts.map(p => H(p[0], p[1]));
    const cv = coverOf(t, pts[0][0], pts[0][1]);
    const fc = kind === 1 ? FENCE_C.stone : kind === 2 ? LEAF.hedge : kind === 3 ? FENCE_C.conc : kind === 4 ? FENCE_C.steel : R.horse ? (rng(pts.length) < 0.7 ? FENCE_C.white : FENCE_C.black) : (cv === 5 || cv === 12 || cv === 13) ? FENCE_C.chain : FENCE_C.wood;
    const hgt = kind === 1 ? 1.3 : kind === 2 ? 1.7 : kind === 3 ? 1.5 : kind === 4 ? 0.8 : 1.3;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ya = ys[i], yb = ys[i + 1];
      if (kind === 0) {
        P.add(TPL.postUnit, a[0], ya - 0.3, a[1], 0, 1, 1.6, fc === LEAF.hedge ? FENCE_C.wood : fc); // post
        for (const hh of fc === FENCE_C.chain ? [0.05] : [0.45, 0.95]) P.quad([a[0], ya + hh, a[1]], [b[0], yb + hh, b[1]], [a[0], ya + hh + (fc === FENCE_C.chain ? 1.6 : 0.16), a[1]], [b[0], yb + hh + (fc === FENCE_C.chain ? 1.6 : 0.16), b[1]], fc);
      } else if (kind === 4) {
        P.add(TPL.postUnit, a[0], ya - 0.3, a[1], 0, 1, 1.1, FENCE_C.steel);
        P.quad([a[0], ya + 0.45, a[1]], [b[0], yb + 0.45, b[1]], [a[0], ya + 0.8, a[1]], [b[0], yb + 0.8, b[1]], fc);
      } else {
        P.quad([a[0], ya - 0.3, a[1]], [b[0], yb - 0.3, b[1]], [a[0], ya + hgt, a[1]], [b[0], yb + hgt, b[1]], fc);
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * (kind === 2 ? 0.5 : 0.2), nz = dx / L * (kind === 2 ? 0.5 : 0.2);
        P.quad([a[0] + nx, ya + hgt, a[1] + nz], [b[0] + nx, yb + hgt, b[1] + nz], [a[0] - nx, ya + hgt, a[1] - nz], [b[0] - nx, yb + hgt, b[1] - nz], fc);
      }
    }
  }
  // --- power lines: towers or wooden poles at each vertex, sagging wires between
  const wireSag = (a, b, ya, yb, offs, hgt) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L, sag = Math.min(12, L * 0.035);
    for (const o of offs) for (let s = 0; s < 8; s++) {
      const f0 = s / 8, f1 = (s + 1) / 8, y0 = ya + (yb - ya) * f0 + hgt - sag * 4 * f0 * (1 - f0), y1 = ya + (yb - ya) * f1 + hgt - sag * 4 * f1 * (1 - f1);
      wires.push(a[0] + dx * f0 + px * o, y0, a[1] + dz * f0 + pz * o, a[0] + dx * f1 + px * o, y1, a[1] + dz * f1 + pz * o);
    }
  };
  for (const ln of t.data.pw || []) {
    const minor = ln[0] === 1, pts = decode(ln, 1); if (pts.length < 2) continue;
    const ys = pts.map(p => H(p[0], p[1]));
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], edge = p[0] < 0.6 || p[1] < 0.6 || p[0] > TS - 0.6 || p[1] > TS - 0.6; if (edge) continue;
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], ry0 = Math.atan2(b[0] - a[0], b[1] - a[1]);
      P.add(minor ? TPL.upole : TPL.pylon, p[0], ys[i] - 0.3, p[1], ry0, 1);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      if (minor) wireSag(pts[i], pts[i + 1], ys[i], ys[i + 1], [-0.9, 0.9], 9.3);
      else { wireSag(pts[i], pts[i + 1], ys[i], ys[i + 1], [-6.6, 6.6], 23.4); wireSag(pts[i], pts[i + 1], ys[i], ys[i + 1], [-4.6, 0, 4.6], 27.4); }
    }
  }
  // --- rural roads: utility poles with wires, delineator posts, guardrails above drop-offs, warning and speed signs, route shields
  const forestShare = (() => { let n = 0; for (let i = 0; i < cov.length; i += 7) if (cov[i] === 2) n++; return n / (cov.length / 7); })();
  if (t.pieces) for (const p of t.pieces) {
    if (!DRIVE.has(p.type) || p.type === 'track' || p.bridge) continue;
    const pk = Math.round(p.pts[0][0] * 3 + p.pts[0][1] * 7);
    const rural = !p.urban, minorRd = /residential|unclassified|tertiary|road/.test(p.type), major = /motorway|trunk|primary/.test(p.type);
    // utility poles along rural and small-town roads where no lines are mapped
    if (!hasLines && (minorRd || p.type === 'secondary') && rng(pk) < (rural ? 0.8 : 0.5) && p.total > 60) {
      const side = rng(pk * 3) < 0.5 ? 1 : -1; let prev = null;
      for (let d = 10; d < p.total; d += 42) {
        const [x, z, dx, dz] = alongP(p, d), px = x - dz * (p.hw + 2.4) * side, pz = z + dx * (p.hw + 2.4) * side;
        if (!inside(px, pz) || inBld(px, pz)) { prev = null; continue; }
        const py = H(px, pz); P.add(TPL.upole, px, py - 0.3, pz, Math.atan2(dx, dz), 1);
        if (prev) wireSag(prev[0], [px, pz], prev[1], py - 0.3, [-0.9, 0.9], 9.3);
        prev = [[px, pz], py - 0.3];
      }
    }
    // white delineator posts on rural highways
    if (rural && /primary|secondary|trunk/.test(p.type)) for (let d = 20; d < p.total; d += 50) for (const s of [1, -1]) {
      const [x, z, dx, dz, yy] = alongP(p, d), px = x - dz * (p.hw + 1.1) * s, pz = z + dx * (p.hw + 1.1) * s; if (!inside(px, pz)) continue;
      P.add(TPL.postUnit, px, H(px, pz) - 0.1, pz, Math.atan2(dx, dz), 0.8, 1.2, FENCE_C.white, 0.8); P.add(TPL.lampUnit, px, H(px, pz) + 1.0, pz, Math.atan2(dx, dz), 0.1, 0.12, col(0xe8a020), 0.11);
    }
    // guardrails where the ground drops away beside mountain roads
    if (rural && !/motorway|trunk/.test(p.type)) {
      for (const s of [1, -1]) {
        let prev = null;
        for (let d = 0; d < p.total; d += 4) {
          const [x, z, dx, dz, yy] = alongP(p, d), px = x - dz * (p.hw + 0.9) * s, pz = z + dx * (p.hw + 0.9) * s, ox = x - dz * (p.hw + 7) * s, oz = z + dx * (p.hw + 7) * s;
          if (!inside(px, pz) || !inside(ox, oz)) { prev = null; continue; }
          const drop = yy - H(ox, oz);
          if (drop > 3.5) { const py = Math.max(H(px, pz), yy - 0.3); P.add(TPL.postUnit, px, py - 0.3, pz, 0, 1, 1.1, FENCE_C.steel); if (prev) P.quad([prev[0], prev[1] + 0.45, prev[2]], [px, py + 0.45, pz], [prev[0], prev[1] + 0.8, prev[2]], [px, py + 0.8, pz], FENCE_C.steel); prev = [px, py, pz]; }
          else prev = null;
        }
      }
    }
    // speed limit sign near the start of each long road with a mapped limit
    if (p.maxspeed && p.total > 220 && rng(pk * 5) < 0.7) {
      const [x, z, dx, dz] = alongP(p, 40), px = x - dz * (p.hw + 1.5), pz = z + dx * (p.hw + 1.5);
      if (inside(px, pz) && !inBld(px, pz)) { const py = H(px, pz); P.add(TPL.busSign, px, py, pz, 0, 1, 0.9, FENCE_C.steel); addSign(limitTex(p.maxspeed), 0.75, 0.95, px, py + 2.3, pz + 0.03, Math.atan2(-dx, -dz)); }
    }
    // route shields on numbered highways
    if (p.ref && (major || p.type === 'secondary') && p.total > 150) for (let d = 60; d < p.total; d += 1400) {
      const [x, z, dx, dz] = alongP(p, d), px = x - dz * (p.hw + 1.8), pz = z + dx * (p.hw + 1.8);
      if (!inside(px, pz) || inBld(px, pz)) continue;
      const py = H(px, pz); P.add(TPL.busSign, px, py, pz, 0, 1, 1.0, FENCE_C.steel); addSign(shieldTex(p.ref.split(';')[0]), 1.1, 1.1, px, py + 2.6, pz + 0.03, Math.atan2(-dx, -dz));
    }
    // interstate mile markers
    if (p.type === 'motorway') for (let d = 800; d < p.total; d += 1609) { const [x, z, dx, dz] = alongP(p, d), px = x - dz * (p.hw + 2.2), pz = z + dx * (p.hw + 2.2); if (inside(px, pz)) P.add(TPL.mile, px, H(px, pz), pz, Math.atan2(-dx, -dz), 1.3, 1.3); }
    // billboards along rural highways
    if (major && rural && rng(pk * 7) < 0.35 && p.total > 400) { const [x, z, dx, dz] = alongP(p, p.total * 0.5), side = rng(pk) < 0.5 ? 1 : -1, px = x - dz * (p.hw + 14) * side, pz = z + dx * (p.hw + 14) * side; if (inside(px, pz) && !inBld(px, pz)) billboardAt(px, H(px, pz), pz, Math.atan2(-dx, -dz), pk); }
    // yellow warning diamonds chosen by region: buggies, elk, deer, falling rock, trucks entering
    if (rural && p.total > 300 && rng(pk * 11) < 0.4 && signs < SIGN_MAX - 5) {
      const msg = R.amish && rng(pk) < 0.8 ? 'BUGGY' : R.elk && rng(pk) < 0.6 ? 'ELK XING' : R.coal && rng(pk) < 0.35 ? 'TRUCKS ENTERING' : R.mtn && rng(pk * 2) < 0.4 ? 'FALLING ROCK' : forestShare > 0.35 ? 'DEER XING' : null;
      if (msg) { const [x, z, dx, dz] = alongP(p, 80), px = x - dz * (p.hw + 1.4), pz = z + dx * (p.hw + 1.4); if (inside(px, pz)) { const py = H(px, pz); P.add(TPL.busSign, px, py, pz, 0, 1, 0.9, FENCE_C.steel); const m = addSign(warnTex(msg), 1.0, 1.0, px, py + 2.3, pz, Math.atan2(-dx, -dz)); if (m) m.rotation.z = Math.PI / 4; } }
    }
    // street lights along town streets that have no mapped lamps
    if (!lampSet.size && (p.urban || coverOf(t, p.pts[0][0], p.pts[0][1]) === 5) && p.type !== 'service' && !/motorway/.test(p.type))
      for (let d = 15, s = 0; d < p.total; d += 38, s++) {
        const [x, z, dx, dz] = alongP(p, d), side = s % 2 ? 1 : -1, px = x - dz * (p.hw + 1.2) * side, pz = z + dx * (p.hw + 1.2) * side;
        if (!inside(px, pz) || inBld(px, pz)) continue;
        const py = H(px, pz), ry0 = Math.atan2(x - px, z - pz); P.add(TPL.lampPost, px, py, pz, ry0, 1); GL.add(TPL.lampHead, px, py, pz, ry0, 1);
      }
  }
  // --- rooftops and houses
  for (const s of t.spires || []) P.add(TPL.spire, s.x, s.y - 0.2, s.z, 0, 2.6, s.h / 2.1);
  for (const [[x, z], y] of t.chimneys || []) P.add(TPL.hchim, x, y - 1.2, z, 0, 1);
  for (const s of t.roofSpots || []) for (let q = 0; q < s.n; q++) {
    const a = rnd(s.seed + q) * 6.28, rr = Math.sqrt(s.area) * 0.25 * rnd(s.seed * 2 + q), x = s.x + Math.cos(a) * rr, z = s.z + Math.sin(a) * rr;
    P.add(q % 3 === 2 ? TPL.vent : TPL.hvac, x, s.y, z, a, 1);
    if (q === 0 && R.city && s.y - H(s.x, s.z) > 30 && rnd(s.seed * 5) < 0.3) P.add(TPL.rooftank, x + 4, s.y, z, 0, 1);
  }
  let nh = 0;
  for (const h of t.houses || []) {
    if (nh++ > 500) break;
    const r = segNear(t, h.x, h.z, 45, isDrive), sd = h.seed || nh, q = i => rnd(sd * 3.7 + i);
    const rural = !t.urban && (!r || !r.road.urban);
    if (r && r.d > r.hw + 4) {
      const nx = (h.x - r.x) / r.d, nz = (h.z - r.z) / r.d;
      if (rural && q(1) < 0.75) { const mx = r.x + nx * (r.hw + 1.0), mz = r.z + nz * (r.hw + 1.0); if (!inBld(mx, mz)) P.add(TPL.ruralBox, mx, H(mx, mz), mz, Math.atan2(-nx, -nz), 1); }
      if (q(2) < 0.6) { const f = 0.45 + q(3) * 0.15, cx = r.x + (h.x - r.x) * f + r.dx * 3, cz = r.z + (h.z - r.z) * f + r.dz * 3; if (!inBld(cx, cz) && !nearRoad(cx, cz, 1)) P.add(rural && q(4) < 0.5 ? TPL.parkedTruck : TPL.parked, cx, H(cx, cz), cz, Math.atan2(nx, nz), 1, 1, CARC[Math.floor(q(5) * CARC.length)]); }
      if (q(6) < 0.12) { const cx = r.x + (h.x - r.x) * 0.55 - r.dx * 3, cz = r.z + (h.z - r.z) * 0.55 - r.dz * 3; if (!inBld(cx, cz) && !nearRoad(cx, cz, 1)) P.add(TPL.hoop, cx, H(cx, cz), cz, Math.atan2(nx, nz), 1); }
      if (q(7) < 0.1) flagAt(h.x + nx * -6 + r.dx * 4, H(h.x - nx * 6, h.z - nz * 6), h.z - nz * 6 + r.dz * 4, 0.6);
    }
    // back-yard items: further from the road side
    const bxp = r ? h.x + (h.x - r.x) / Math.max(1, r.d) * 9 : h.x + 9, bzp = r ? h.z + (h.z - r.z) / Math.max(1, r.d) * 9 : h.z;
    if (!inBld(bxp, bzp) && !nearRoad(bxp, bzp, 2)) {
      const by = H(bxp, bzp);
      if (rural && q(8) < 0.4) P.add(TPL.propane, bxp, by, bzp, q(9) * 6, 1);
      else if (rural && q(10) < 0.25) P.add(TPL.dish, bxp, by, bzp, q(9) * 6, 1.5);
      else if (S.summer && q(11) < 0.08) P.add(TPL.pool, bxp, by, bzp, 0, 1);
      else if (q(12) < 0.07) P.add(TPL.trampoline, bxp, by, bzp, 0, 1);
      else if ((S.bare || S.fall) && rural && q(13) < 0.25) P.add(TPL.woodpile, bxp, by, bzp, q(9) * 6, 1);
      else if (q(14) < 0.05) P.add(TPL.swing, bxp, by, bzp, q(9) * 6, 0.8);
    }
    // seasonal: pumpkins in October, lights, wreaths and inflatables at Christmas
    if (S.oct && r && q(15) < 0.3) { const fx = h.x + (r.x - h.x) * 0.3, fz = h.z + (r.z - h.z) * 0.3; if (!inBld(fx, fz)) for (let k2 = 0; k2 < 3; k2++) P.add(TPL.pumpkin, fx + k2 * 0.7, H(fx, fz), fz, 0, 1); }
    if (S.xmas && q(16) < 0.45 && h.box && h.top) {
      const { P: PP, x0, x1, z0, z1 } = h.box, c4 = [PP(x0, z0), PP(x1, z0), PP(x1, z1), PP(x0, z1)], y = h.top + 0.05, pal = q(17) < 0.4 ? [XC[4]] : XC;
      for (let e = 0; e < 4; e++) {
        const a = c4[e], b = c4[(e + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.8));
        for (let s2 = 0; s2 < n; s2++) { const f0 = s2 / n, f1 = (s2 + 0.55) / n, c2 = pal[(s2 + e) % pal.length]; XM.quad([a[0] + (b[0] - a[0]) * f0, y, a[1] + (b[1] - a[1]) * f0], [a[0] + (b[0] - a[0]) * f1, y, a[1] + (b[1] - a[1]) * f1], [a[0] + (b[0] - a[0]) * f0, y + 0.14, a[1] + (b[1] - a[1]) * f0], [a[0] + (b[0] - a[0]) * f1, y + 0.14, a[1] + (b[1] - a[1]) * f1], c2); }
      }
      if (r) { const fx = h.x + (r.x - h.x) * 0.35, fz = h.z + (r.z - h.z) * 0.35; if (!inBld(fx, fz)) { if (q(18) < 0.25) P.add(TPL.snowman, fx, H(fx, fz), fz, 0, 1.4); else if (q(18) < 0.5) { const yy = H(fx, fz); P.add(TPL.xtree, fx, yy, fz, 0, 1); XM.add(TPL.xtree, fx, yy + 0.02, fz, 0, 1.03, 1.0, null); } } }
    }
  }
  // farms: silos, bales, parked tractors, barn quilts in quilt-trail country
  for (const f of t.farms || []) {
    const q = i => rnd((f.seed || 1) * 5.3 + i), r = segNear(t, f.x, f.z, 120, isDrive), side = Math.sqrt(f.area) / 2 + 3;
    if (q(1) < 0.35) { const sx = f.x + side, sz = f.z + 2; if (!inBld(sx, sz) && !nearRoad(sx, sz, 3)) P.add(q(2) < 0.25 ? TPL.siloBlue : TPL.silo, sx, H(sx, sz) - 0.2, sz, 0, 0.8 + q(3) * 0.4); }
    if (q(4) < 0.4) for (let k2 = 0; k2 < 4; k2++) { const sx = f.x - side - k2 * 1.8, sz = f.z + 3; if (!inBld(sx, sz) && !nearRoad(sx, sz, 2)) P.add(TPL.bale, sx, H(sx, sz), sz, 0, 1); }
    if (q(5) < 0.25) { const sx = f.x, sz = f.z + side + 2; if (!inBld(sx, sz) && !nearRoad(sx, sz, 2)) { const v = makeVehicle('tractor', 0x3f7a2a); v.position.set(sx, H(sx, sz), sz); v.rotation.y = q(6) * 6; grp.add(v); } }
    if ((R.amish || R.mtn || R.horse || rnd(t.tx + t.ty) < 0.4) && r && q(7) < 0.3 && f.h - f.y > 5) {
      const nx = (r.x - f.x) / Math.max(1, r.d), nz = (r.z - f.z) / Math.max(1, r.d), d0 = Math.sqrt(f.area) / 2 + 0.15;
      addSign(quiltTex(Math.floor(q(8) * 6)), 2.4, 2.4, f.x + nx * d0, f.y + (f.h - f.y) * 0.5, f.z + nz * d0, Math.atan2(nx, nz));
    }
    // v4: hex signs on Pennsylvania Dutch barns (Berks, Lehigh, Lancaster), two or three in a row under the eaves
    if (r && f.h - f.y > 5 && t.lon > -76.5 && t.lon < -75.4 && t.lat > 40.0 && t.lat < 40.75 && q(9) < 0.45) {
      const nx = (r.x - f.x) / Math.max(1, r.d), nz = (r.z - f.z) / Math.max(1, r.d), d0 = Math.sqrt(f.area) / 2 + 0.15, n = q(10) < 0.5 ? 2 : 3, sp = Math.min(4, Math.sqrt(f.area) / (n + 1));
      for (let k2 = 0; k2 < n; k2++) { const o = (k2 - (n - 1) / 2) * sp; addSign(hexTex(Math.floor(q(11) * 5) + k2), 1.6, 1.6, f.x + nx * d0 - nz * o, f.y + (f.h - f.y) * 0.72, f.z + nz * d0 + nx * o, Math.atan2(nx, nz)); }
    }
    // v4: the hand-painted "Chew Mail Pouch" tobacco ads on roadside barns of the Ohio Valley, West Virginia and western Pennsylvania
    if (r && r.d < 60 && f.h - f.y > 5 && f.area > 150 && t.lon < -79.3 && t.lat > 38.0 && t.lat < 41.3 && q(12) < 0.08) {
      const nx = (r.x - f.x) / Math.max(1, r.d), nz = (r.z - f.z) / Math.max(1, r.d), d0 = Math.sqrt(f.area) / 2 + 0.18, w0 = Math.min(11, Math.sqrt(f.area) * 0.9);
      addSign(mailPouchTex(), w0, w0 * 0.36, f.x + nx * d0, f.y + (f.h - f.y) * 0.45, f.z + nz * d0, Math.atan2(nx, nz));
    }
  }
  // --- POIs: brand-coloured fuel stations, business signs, emergency vehicles, school buses, dealers, marinas, airports, peaks
  t.poiList = [];
  for (const p of t.data.p || []) {
    const x = p[0] / Q * TS, z = p[1] / Q * TS, [cat, color] = CAT(p[2], p[3]), ex = p[5] || null, v = p[3], k = p[0] * 3 + p[1];
    t.poiList.push({ x, z, c: p[2], v, n: p[4], ex, cat, color, tile: t, oh: ex && ex.oh });
    if (!inside(x, z)) continue;
    const r = segNear(t, x, z, 120, isDrive), y = H(x, z), toRoad = r ? Math.atan2(r.x - x, r.z - z) : 0;
    const front = (d) => r ? [x + (r.x - x) * d, z + (r.z - z) * d] : [x + 10, z];
    switch (v) {
      case 'fuel': {
        const br = brandOf((ex && ex.br) || p[4]) || [0xe8e4dc, 0xc23b2e], [cx, cz] = r && r.d > 20 ? front(0.5) : [x, z], cy = H(cx, cz), ry0 = r ? Math.atan2(r.dx, r.dz) : 0;
        P.add(TPL.island, cx, cy, cz, ry0, 1);
        const canopy = T(part(bx(16, 0.8, 10, 0, 5.4, 0), WHITE), part(bx(16.1, 0.3, 10.1, 0, 5.0, 0), br[1]), ...[[-6.5, -3.5], [6.5, -3.5], [-6.5, 3.5], [6.5, 3.5]].map(([a, b]) => part(bx(0.45, 5, 0.45, a, 2.5, b), 0x8a8e92)));
        P.add(canopy, cx, cy, cz, ry0, 1, 1, col(br[0]));
        for (const a of [-4, 0, 4]) for (const b of [-2.2, 2.2]) P.add(TPL.pump, cx + Math.cos(ry0) * a + Math.sin(ry0) * b, cy, cz - Math.sin(ry0) * a + Math.cos(ry0) * b, ry0, 1);
        GL.add(FUEL_LIGHT, cx, cy, cz, ry0, 1); lampSpots.push([cx, cy, cz, 1.8]);
        if (r) { const sx = r.x + (cx - r.x) / Math.max(1, Math.hypot(cx - r.x, cz - r.z)) * (r.hw + 3), sz = r.z + (cz - r.z) / Math.max(1, Math.hypot(cx - r.x, cz - r.z)) * (r.hw + 3), sy = H(sx, sz);
          P.add(TPL.flagPole, sx, sy, sz, 0, 0.8, 0.8); const b = '#' + br[0].toString(16).padStart(6, '0'), f2 = '#' + br[1].toString(16).padStart(6, '0'); addSign(nameTex((ex && ex.br) || p[4], b, f2), 3.6, 0.9, sx, sy + 7.4, sz, Math.atan2(r.dx, r.dz) + Math.PI / 2, true); }
        if (r && /motorway|trunk/.test(r.road.type) || /pilot|flying j|love|travel|truck/i.test(p[4])) for (let q = 0; q < 3; q++) { const v2 = makeVehicle('semi', CARC[q * 3 % CARC.length].getHex()); const sx = cx + Math.sin(ry0) * (14 + q * 4), sz = cz + Math.cos(ry0) * (14 + q * 4); v2.position.set(sx, H(sx, sz), sz); v2.rotation.y = ry0 + Math.PI / 2; grp.add(v2); }
        break;
      }
      case 'fast_food': case 'restaurant': case 'cafe': case 'ice_cream': case 'pub': case 'bar': case 'motel': case 'hotel': case 'car_wash': {
        if (!r || r.d > 80 || signs > SIGN_MAX - 15) break;
        const nx = (x - r.x) / Math.max(1, r.d), nz = (z - r.z) / Math.max(1, r.d), sx = r.x + nx * (r.hw + 2.5), sz = r.z + nz * (r.hw + 2.5);
        if (inBld(sx, sz)) break;
        const sy = H(sx, sz), tall = v === 'fast_food' || v === 'motel' || v === 'hotel', pal = { fast_food: ['#c8281e', '#ffd200'], restaurant: ['#2a2a2a', '#f0e6d0'], cafe: ['#4a2a1a', '#f0e6d0'], ice_cream: ['#f0a0c0', '#2a2a6a'], pub: ['#1a3a2a', '#e8c060'], bar: ['#1a1a3a', '#ff6ac0'], motel: ['#1a2a4a', '#ff4a3a'], hotel: ['#1a2a4a', '#f0e6d0'], car_wash: ['#2a6ad8', '#ffffff'] }[v];
        P.add(TPL.flagPole, sx, sy, sz, 0, tall ? 0.9 : 0.45, tall ? 0.9 : 0.45);
        addSign(nameTex(p[4], pal[0], pal[1]), 4, 1.0, sx, sy + (tall ? 8.6 : 4.3), sz, Math.atan2(r.dx, r.dz) + Math.PI / 2, v === 'motel' || v === 'bar' || v === 'fast_food');
        break;
      }
      case 'hospital': {
        const [hx, hz] = [x + 22, z + 22]; if (inside(hx, hz) && !inBld(hx, hz) && !nearRoad(hx, hz, 10)) P.add(TPL.helipad, hx, H(hx, hz) + 0.05, hz, 0, 1);
        parkVehicles('ambulance', 2, x, z, r); t.spots.hospital.push([x, z]); break;
      }
      case 'fire_station': parkVehicles('fire', 2, x, z, r); t.spots.fire.push([x, z]); break;
      case 'police': parkVehicles('police', 2, x, z, r); t.spots.police.push([x, z]); break;
      case 'school': case 'kindergarten': if (v === 'school') parkVehicles('schoolbus', 3, x, z, r); { const [fx, fz] = front(0.6); flagAt(fx, H(fx, fz), fz, 1); } t.spots.school.push([x, z]); break;
      case 'college': case 'university': { const [fx, fz] = front(0.6); flagAt(fx, H(fx, fz), fz, 1); t.spots.univ.push([x, z]); break; }
      case 'townhall': case 'courthouse': case 'post_office': case 'library': { const [fx, fz] = front(0.5); flagAt(fx, H(fx, fz), fz, v === 'courthouse' ? 1.2 : 1); if (v === 'post_office') parkVehicles('mail', 1, x, z, r); t.spots.office.push([x, z]); break; }
      case 'car': if (p[2] !== 'shop') break; { // car dealer lot with bunting
        const [cx, cz] = front(0.5), ry0 = r ? Math.atan2(r.dx, r.dz) : 0;
        for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { const px = cx + Math.cos(ry0) * (a - 2) * 3.2 + Math.sin(ry0) * (b - 1) * 6, pz = cz - Math.sin(ry0) * (a - 2) * 3.2 + Math.cos(ry0) * (b - 1) * 6; if (!inBld(px, pz) && !nearRoad(px, pz, 1)) P.add(rng(k + a * 5 + b) < 0.4 ? TPL.parkedTruck : TPL.parked, px, H(px, pz), pz, ry0 + Math.PI / 2, 1, 1, CARC[(a * 3 + b) % CARC.length]); }
        P.add(TPL.bunting, cx, H(cx, cz), cz, ry0, 2); t.spots.dealer.push([x, z]); break;
      }
      case 'marina': case 'slipway': case 'boat_rental': {
        const wl = t.wl ? (() => { for (let dd = 0; dd < 60; dd += 6) for (const a of [0, 1.57, 3.14, 4.71]) { const l = w.waterLevelAt(x + Math.cos(a) * dd + (t.tx - w.ox) * TS, z + Math.sin(a) * dd + (t.ty - w.oy) * TS); if (l === l) return [x + Math.cos(a) * dd, z + Math.sin(a) * dd, l, a]; } return null; })() : null;
        if (wl) { P.add(TPL.dock, wl[0], wl[2], wl[1], wl[3], 1); for (let q = 0; q < 4; q++) P.add(TPL.boatHull, wl[0] + Math.cos(wl[3]) * 3 + Math.sin(wl[3]) * (q * 3.5 - 5), wl[2] - 0.2, wl[1] - Math.sin(wl[3]) * 3 + Math.cos(wl[3]) * (q * 3.5 - 5), wl[3], 0.7, 0.7, CARC[q * 4 % CARC.length]); t.spots.marina.push([wl[0], wl[1]]); }
        break;
      }
      case 'aerodrome': case 'airport': case 'airstrip': {
        P.add(TPL.windsock, x, y, z, Math.PI / 2, 1);
        for (let q = 0; q < 3; q++) { const px = x + 30 + q * 14, pz = z + 20; if (!inBld(px, pz) && !nearRoad(px, pz, 4)) P.add(TPL.plane, px, H(px, pz), pz, 2.5, 1); }
        t.spots.airport.push([x, z]); break;
      }
      case 'camp_site': case 'caravan_site': campAt(x, z, k); { const v2 = makeVehicle('rv', 0x6a8a9a); v2.position.set(x + 14, H(x + 14, z), z); v2.rotation.y = 1; grp.add(v2); } break;
      case 'peak': P.add(TPL.cairn, x, y, z, 0, 1); break;
      case 'waterfall': {
        const gx = H(x + 3, z) - H(x - 3, z), gz = H(x, z + 3) - H(x, z - 3), a = Math.atan2(-gx, -gz);
        let low = y; for (let dd = 3; dd <= 40; dd += 3) { const hh = H(x + Math.sin(a) * dd, z + Math.cos(a) * dd); if (hh === hh && hh < low) low = hh; }
        const drop = Math.max(6, Math.min(30, y - low + 1)); grp.add(makeFall(x, y, z, a, drop, H));
        smokeAt(x + Math.sin(a) * 4, y - drop + 1, z + Math.cos(a) * 4, 1.5); break;
      }
      case 'farm': case 'greengrocer': {
        if (!r || r.d > 120 || t.urban) break;
        const nx = (x - r.x) / Math.max(1, r.d), nz = (z - r.z) / Math.max(1, r.d), sx = r.x + nx * (r.hw + 6), sz = r.z + nz * (r.hw + 6), sy = H(sx, sz), ry0 = Math.atan2(-nx, -nz);
        if (inBld(sx, sz)) break;
        P.add(TPL.stand, sx, sy, sz, ry0, 1); for (let q = 0; q < 5; q++) P.add(S.fall || S.bare ? TPL.pumpkin : TPL.crate, sx + Math.cos(ry0) * (q - 2) * 0.8 + Math.sin(ry0) * 1.6, sy, sz - Math.sin(ry0) * (q - 2) * 0.8 + Math.cos(ry0) * 1.6, 0, S.fall || S.bare ? 1.2 : 1);
        break;
      }
      case 'stadium': for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.78, px = x + Math.cos(a) * 60, pz = z + Math.sin(a) * 60; if (!inBld(px, pz)) { const py = H(px, pz), ry0 = Math.atan2(x - px, z - pz); P.add(TPL.floodPole, px, py, pz, ry0, 1.6); GL.add(TPL.floodLamp, px, py, pz, ry0, 1.6); } } break;
      case 'place_of_worship': t.spots.church.push([x, z]); break;
      case 'park': t.spots.park.push([x, z]); break;
      case 'viewpoint': P.add(TPL.scope, x, y, z, toRoad + Math.PI, 1); break;
      case 'memorial': case 'monument': P.add(TPL.memorial, x, y, z, toRoad, 1.6); break;
      case 'charging_station': for (let q = 0; q < 3; q++) P.add(TPL.pump, x + q * 3, y, z, toRoad, 0.8, 0.9, col(0x2ac06a)); break;
    }
    if (p[2] === 'shop' && v !== 'car') t.spots.shop.push([x, z]); else if (p[2] === 'office') t.spots.office.push([x, z]);
  }
  function parkVehicles(kind, n, x, z, r) {
    const ry0 = r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, f = r ? Math.min(0.7, 18 / Math.max(1, r.d)) : 0;
    const cx = r ? x + (r.x - x) * (1 - f) : x + 12, cz = r ? z + (r.z - z) * (1 - f) : z;
    for (let q = 0; q < n; q++) {
      const px = cx + Math.cos(ry0) * (q - (n - 1) / 2) * 3.6, pz = cz - Math.sin(ry0) * (q - (n - 1) / 2) * 3.6; if (inBld(px, pz) || nearRoad(px, pz, 0.5)) continue;
      const v2 = makeVehicle(kind, { fire: 0xb8261e, schoolbus: 0xf2b800, ambulance: 0xf0f0ea, police: 0x1a1c20, mail: 0xf0f0ea }[kind]); v2.position.set(px, H(px, pz), pz); v2.rotation.y = ry0 + Math.PI / 2; grp.add(v2);
    }
  }
  // town names: green signs at the edge of each named place along its nearest road
  for (const pl of places) {
    if (!/city|town|village/.test(pl.k) || !inside(pl.x, pl.z)) continue;
    const r = segNear(t, pl.x, pl.z, 400, rr => /primary|secondary|tertiary|trunk/.test(rr.type)); if (!r) continue;
    const off = pl.k === 'city' ? 0 : 0, px = r.x - r.dz * (r.hw + 2.5), pz = r.z + r.dx * (r.hw + 2.5); if (!inside(px, pz) || inBld(px, pz)) continue;
    const py = H(px, pz); P.add(TPL.busSign, px - r.dx * 1.6, py, pz - r.dz * 1.6, 0, 1, 1.1, FENCE_C.steel); P.add(TPL.busSign, px + r.dx * 1.6, py, pz + r.dz * 1.6, 0, 1, 1.1, FENCE_C.steel);
    addSign(greenSign(pl.n, pl.k === 'city' ? 'CITY LIMIT' : pl.k === 'town' ? 'TOWN LIMIT' : 'VILLAGE'), 4.2, 1.3, px, py + 2.6, pz, Math.atan2(-r.dx, -r.dz));
  }
  // --- ski lifts with moving chairs
  for (const al of t.data.al || []) {
    const pts = resample(decode(al, 1), 60); if (pts.length < 2) continue;
    const ys = pts.map(p => H(p[0], p[1])), dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; P.add(TPL.liftTower, pts[i][0], ys[i], pts[i][1], Math.atan2(b[0] - a[0], b[1] - a[1]), 1); }
    for (let i = 0; i < pts.length - 1; i++) for (const o of [-2.2, 2.2]) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; wires.push(a[0] - dz / L * o, ys[i] + 12, a[1] + dx / L * o, b[0] - dz / L * o, ys[i + 1] + 12, b[1] + dx / L * o); }
    const total = dist[dist.length - 1], n = Math.max(2, Math.floor(total / 25)), chairs = new THREE.Group();
    for (let q = 0; q < n * 2; q++) chairs.add(bxm(1.6, 0.9, 0.7, VM.dark, 0, 0, 0));
    anim(chairs, (o, dt, tm) => {
      o.children.forEach((c, q) => {
        const up = q < n, s = ((tm * 2 + (q % n) * total / n) % total), ss = up ? s : total - s;
        let lo = 0; while (lo < dist.length - 2 && dist[lo + 1] < ss) lo++;
        const f = (ss - dist[lo]) / ((dist[lo + 1] - dist[lo]) || 1), a = pts[lo], b = pts[lo + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, off = up ? 2.2 : -2.2;
        c.position.set(a[0] + dx * f - dz / L * off, ys[lo] + (ys[lo + 1] - ys[lo]) * f + 10.6, a[1] + dz * f + dx / L * off); c.rotation.y = Math.atan2(dx, dz);
      });
    });
  }
  // --- v3 additions
  if (!window.__noMore) try {
    decorateMore({ life, t, w, grp, P, SW, GL, H, inBld, nearRoad, inside, addSign, r1, rng, R, S, anim, segNear, alongP, places, flagAt, smokeAt, makeVehicle, makePerson, animatePerson, TPL, LEAF, CARC,
      newBatch: () => new Batch(), lampSpots, greenSign, nearestPlace, propMat: PM.prop, glowMat: PM.glow, idlePeople: t.extraIdle,
      decodeV: v => decode(v, 2), decodeAl: al => decode(al, 1),
      roofAt: (x, z) => { let top = 0; for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const s of (t.bgrid && t.bgrid.get((((x / 16) | 0) + gx) * 1000 + ((z / 16) | 0) + gz)) || []) if (segDist(x, z, s[0], s[1], s[2], s[3]).d < 30) top = Math.max(top, s[4]); return top || null; } });
  } catch (e) { console.warn('decorateMore failed', t.key, e); }
  if (!window.__noV4) try {
    decorateV4({ life, t, w, grp, P, SW, GL, H, inBld, nearRoad, inside, addSign, r1, rng, R, S, anim, segNear, flagAt, makePerson, animatePerson, TPL, T2, teamAt,
      newBatch: () => new Batch(),
      roofAt: (x, z) => { let top = 0; for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const s of (t.bgrid && t.bgrid.get((((x / 16) | 0) + gx) * 1000 + ((z / 16) | 0) + gz)) || []) if (segDist(x, z, s[0], s[1], s[2], s[3]).d < 30) top = Math.max(top, s[4]); return top || null; } });
  } catch (e) { console.warn('decorateV4 failed', t.key, e); }
  // --- build meshes
  P.mesh(PM.prop, grp, true); SW.mesh(PM.sway, grp, true); GL.mesh(PM.glow, grp, false); XM.mesh(PM.xmas, grp, false);
  for (const k of Object.keys(SB)) SB[k].mesh(SIGM[k], grp, false);
  if (wires.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); grp.add(new THREE.LineSegments(g, PM.wire)); }
  t.nTrees = nTree;
  if (HOOKS.decorate) try { HOOKS.decorate(t, grp, H, nearRoad); } catch (e) { console.warn('extras decorate failed', t.key, e); }
  if (HOOKS.roadFx) try { HOOKS.roadFx(t, grp, H, nearRoad); } catch (e) { console.warn('road fx failed', t.key, e); }
}
const LAMP_GEO = new THREE.SphereGeometry(0.18, 8, 6);
const FUEL_LIGHT = T(part(bx(15, 0.05, 9, 0, 4.95, 0), 0xfff6e0));
const SMOKE_GEO = new THREE.IcosahedronGeometry(1, 1);
const warnTex = msg => textTex('w|' + msg, 256, 256, (x, w, h) => {
  x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 12; x.strokeRect(12, 12, w - 24, h - 24);
  x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 4); x.fillStyle = '#111'; x.textAlign = 'center';
  const words = msg.split(' '); words.forEach((s, i) => { fitText(x, s, 170, 52); x.fillText(s, 0, (i - (words.length - 1) / 2) * 56 + 18); }); x.restore();
});
function alongP(p, s) {
  s = Math.max(0, Math.min(p.total, s));
  let lo = 0, hi = p.dist.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.dist[m] <= s) lo = m; else hi = m; }
  const a = p.pts[lo], b = p.pts[hi], seg = (p.dist[hi] - p.dist[lo]) || 1, f = (s - p.dist[lo]) / seg;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg, p.ys[lo] + (p.ys[hi] - p.ys[lo]) * f];
}
export const along = alongP;
// mid-distance tiles: cheaper trees only, so hills stay wooded beyond the near ring
function decorateFar(t, world) {
  const S = season(), R = regionFlags(t), SW = new Batch(), cov = t.cover, hg = t.hg; let n = 0;
  const conShare = Math.min(0.85, Math.max(0.08, 0.14 + (R.h - 500) / 1400 + (t.lat - 39.5) * 0.06));
  for (let j = 0; j < G; j += 1) for (let i = 0; i < G; i += 1) {
    const c = cov[j * G + i], k = j * G + i, slope = (Math.abs(hg[j * 65 + i] - hg[j * 65 + i + 1]) + Math.abs(hg[j * 65 + i] - hg[(j + 1) * 65 + i])) / CELL;
    if (!(c === 2 || (c === 0 && slope > 0.2))) continue;
    for (let q = 0; q < 1; q++) {
      if (n > 2200 * CFG.decoScale) break;
      const r = rnd(t.tx * 3.1 + t.ty * 1.7 + k * 2 + q), x = (i + rnd(k * 5 + q)) * CELL, z = (j + rnd(k * 7 + q * 3)) * CELL;
      const y = Hw(world, t, x, z) - 0.3, s = 0.9 + r * 0.6;
      if (r < conShare) SW.add(TPL.farCone, x, y, z, r * 6, s, s, (R.high ? LEAF.spruce : LEAF.pine)[k % 3]);
      else if (S.bare) SW.add(TPL.farBare, x, y, z, r * 6, s, s, null);
      else SW.add(TPL.farCrown, x, y, z, r * 6, s, s, (S.fall ? LEAF.fall : S.spring ? LEAF.spring : LEAF.summer)[k % 4]);
      n++;
    }
  }
  SW.mesh(PM.sway, t.group, false);
}

// =================================================================== networks: roads, rails, rivers
class Net {
  constructor() { this.ends = new Map(); }
  key(t, x, z) { return Math.round((t.tx * TS + x) / 3) + ':' + Math.round((t.ty * TS + z) / 3); }
  add(t, pieces) {
    for (const p of pieces) for (const e of [0, 1]) {
      const pt = p.pts[e ? p.pts.length - 1 : 0], k = this.key(t, pt[0], pt[1]);
      let a = this.ends.get(k); if (!a) this.ends.set(k, a = []); if (!a.some(o => o.p === p)) a.push({ p, e });
    }
  }
  remove(t, pieces) {
    for (const p of pieces || []) for (const e of [0, 1]) {
      const pt = p.pts[e ? p.pts.length - 1 : 0], k = this.key(t, pt[0], pt[1]), a = this.ends.get(k);
      if (a) { const f = a.filter(o => o.p.tile !== t); if (f.length) this.ends.set(k, f); else this.ends.delete(k); }
    }
  }
  options(p, end, filter) { const pt = p.pts[end ? p.pts.length - 1 : 0]; return (this.ends.get(this.key(p.tile, pt[0], pt[1])) || []).filter(o => o.p !== p && o.p.tile.group && (!filter || filter(o))); }
}
// follows a chain of pieces through a network; used by trains and barges
class Runner {
  constructor(net, p, s, dir, filter) { this.net = net; this.filter = filter; this.segs = [{ p, dir }]; this.head = dir > 0 ? s : p.total - s; }
  length() { let L = 0; for (const s of this.segs) L += s.p.total; return L; }
  ensure(ahead) {
    let guard = 0;
    while (this.length() - this.head < ahead && guard++ < 30) {
      const last = this.segs[this.segs.length - 1], end = last.dir > 0 ? 1 : 0, opts = this.net.options(last.p, end, this.filter);
      if (!opts.length) return false;
      opts.sort((a, b) => (b.p.main ? 1 : 0) - (a.p.main ? 1 : 0) + (Math.random() - 0.5) * 0.5);
      const o = opts[0]; this.segs.push({ p: o.p, dir: o.e === 0 ? 1 : -1 });
    }
    return true;
  }
  trim(behind) { while (this.segs.length > 1 && this.head - this.segs[0].p.total > behind) { this.head -= this.segs[0].p.total; this.segs.shift(); } }
  at(d) {
    let i = 0; while (i < this.segs.length - 1 && d > this.segs[i].p.total) { d -= this.segs[i].p.total; i++; }
    const { p, dir } = this.segs[i]; d = Math.max(0, Math.min(p.total, d));
    const a = alongP(p, dir > 0 ? d : p.total - d); return { x: a[0], z: a[1], dx: a[2] * dir, dz: a[3] * dir, y: a[4], tile: p.tile };
  }
  alive() { return this.segs.every(s => s.p.tile.group); }
}

// =================================================================== rail and boat models
const RAILC = { hopper: 0x2a2a2c, box: [0x7a3a2a, 0x3a4a5a, 0x8a6a3a, 0x2a4a2a, 0x6a2a2a], tank: [0x1a1a1a, 0xd8d8d0], flat: 0x5a5a5a, pass: 0xc8ccd0 };
// v4 railroad liveries by territory: CSX in Maryland, Kentucky and most of West Virginia, Norfolk Southern across Pennsylvania,
// Virginia and the southern coalfields, a mix in Ohio; passenger trains run in Amtrak silver with red, white and blue
const LIVERY = { csx: [0x23304a, 0xe8c020, 0x8a8e94], ns: [0x18181a, 0xf2f0e8, 0x18181a], amtrak: [0xb8bcc0, 0x1e3a8a, 0xc8302a] };
export function railOp(t) {
  const st = t.state || '', r = Math.random();
  if (st === 'PA') return r < 0.85 ? 'ns' : 'csx';
  if (st === 'VA') return r < 0.65 ? 'ns' : 'csx';
  if (st === 'WV') return t.lat < 37.9 && t.lon < -81 ? (r < 0.65 ? 'ns' : 'csx') : r < 0.8 ? 'csx' : 'ns';
  if (st === 'KY' || st === 'MD') return r < 0.88 ? 'csx' : 'ns';
  return r < 0.5 ? 'ns' : 'csx';
}
function makeRailcar(kind, region, op) {
  const g = new THREE.Group(), L = kind === 'loco' ? 22 : kind === 'pass' ? 25 : 17;
  const truck = z => { for (const s of [-1, 1]) { const w = new THREE.Mesh(WHEEL, VM.dark); w.position.set(s * 0.7, 0.45, z); w.scale.setScalar(1.05); w.userData.shared = true; g.add(w); } };
  if (kind === 'loco') {
    const Lv = LIVERY[op] || LIVERY.csx, c = lam(Lv[0]);
    g.add(bxm(3.0, 3.2, L, c, 0, 2.6, 0), bxm(3.05, 0.9, 3.6, VM.glass, 0, 3.6, L / 2 - 2.6), bxm(3.1, 0.4, L, lam(op === 'ns' ? 0x2a2a2c : Lv[1]), 0, 1.4, 0), bxm(0.5, 0.3, 0.1, VM.head, 0, 3.0, L / 2 + 0.02));
    // livery details: CSX yellow nose and grey cab roof, Norfolk Southern white side stripe, Amtrak blue and red bands
    if (op === 'csx') g.add(bxm(3.02, 1.6, 0.4, lam(Lv[1]), 0, 2.2, L / 2 - 0.1), bxm(3.02, 0.5, 4.5, lam(Lv[2]), 0, 4.0, L / 2 - 2.6));
    else if (op === 'ns') g.add(bxm(3.04, 0.18, L - 4, lam(Lv[1]), 0, 2.4, 0));
    else g.add(bxm(3.04, 0.22, L, lam(Lv[1]), 0, 2.2, 0), bxm(3.04, 0.12, L, lam(Lv[2]), 0, 1.95, 0));
  } else if (kind === 'hopper') { g.add(bxm(3.1, 3.0, L, lam(RAILC.hopper), 0, 2.6, 0)); if (region.coal) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 4).rotateY(Math.PI / 4).scale(1, 1, L / 3.2), VM.coal); c.position.y = 4.3; g.add(c); } }
  else if (kind === 'tank') { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, L - 1, 12).rotateX(Math.PI / 2), lam(RAILC.tank[Math.floor(Math.random() * 2)])); t.position.y = 2.7; g.add(t); }
  else if (kind === 'flat') { g.add(bxm(3, 0.4, L, lam(RAILC.flat), 0, 1.4, 0), bxm(2.5, 2.6, 12, lam(CARC[Math.floor(Math.random() * CARC.length)].getHex()), 0, 2.9, 0)); }
  else if (kind === 'pass') { g.add(bxm(3.0, 3.6, L, lam(RAILC.pass), 0, 2.6, 0), bxm(3.05, 0.9, L - 2, VM.glass, 0, 3.1, 0), bxm(3.06, 0.3, L, lam(0x1e3a8a), 0, 2.2, 0), bxm(3.06, 0.12, L, lam(0xc8302a), 0, 1.98, 0)); }
  else if (kind === 'tram') { g.add(bxm(2.6, 3.0, 14, lam(0xc8302a), 0, 2.0, 0), bxm(2.62, 1.0, 13, VM.glass, 0, 2.5, 0)); }
  else g.add(bxm(3.1, 3.6, L, lam(RAILC.box[Math.floor(Math.random() * RAILC.box.length)]), 0, 2.8, 0));
  truck(L / 2 - 2.5); truck(-L / 2 + 2.5); g.userData.len = kind === 'tram' ? 14 : L + 1; return g;
}
const WAKE_GEO = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.05, 0, -5, 0.05, -26, 5, 0.05, -26], 3)); g.computeVertexNormals(); return g; })();
const WAKE_MAT = new THREE.MeshBasicMaterial({ color: 0xf0f6f8, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
function makeBoat(kind, region) {
  const g = new THREE.Group();
  if (kind === 'pontoon') { for (const x of [-1.1, 1.1]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 7, 8).rotateX(Math.PI / 2), VM.chrome); tb.position.set(x, 0.2, 0); g.add(tb); } g.add(bxm(2.6, 0.15, 7.2, lam(0xe8e4dc), 0, 0.55, 0), bxm(2.6, 0.7, 0.06, lam([0x2a4a8a, 0x8a2a2a, 0x2a6a4a][Math.floor(Math.random() * 3)]), 0, 0.95, 3.5), bxm(2.6, 0.06, 4, lam(0xf0f0ea), 0, 2.4, -0.5)); g.add(bxm(0.4, 0.7, 0.4, VM.rider, 0.5, 1.0, -1), bxm(0.4, 0.7, 0.4, lam(0xc23b2e), -0.5, 1.0, -0.2)); }
  else if (kind === 'jetski') g.add(bxm(0.9, 0.5, 2.8, lam([0xf0f0ea, 0xc8281e, 0x2a8ac8][Math.floor(Math.random() * 3)]), 0, 0.2, 0), bxm(0.45, 0.8, 0.4, VM.rider, 0, 0.9, -0.3));
  else if (kind === 'paddle') { g.add(bxm(10, 1.5, 34, lam(0xf0ece2), 0, 0.6, 0), bxm(9.6, 3, 24, lam(0xf8f6f0), 0, 2.8, -2), bxm(8, 2.6, 16, lam(0xf8f6f0), 0, 5.6, -2), bxm(9.7, 0.6, 24.2, lam(0xc8281e), 0, 4.4, -2), bxm(0.6, 6, 0.6, VM.dark, -2, 9, 5), bxm(0.6, 6, 0.6, VM.dark, 2, 9, 5)); const wh = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 8, 12).rotateZ(Math.PI / 2), lam(0xc8281e)); wh.position.set(0, 1.6, -19); g.add(wh); g.userData.wheel = wh; g.userData.len = 40; }
  else if (kind === 'row') { g.add(bxm(0.5, 0.25, 12, lam(0xf0f0ea), 0, 0.1, 0)); for (let q = 0; q < 4; q++) { g.add(bxm(0.4, 0.6, 0.3, lam(0x8a1a2a), 0, 0.55, -3.6 + q * 2.4)); const o = bxm(5, 0.05, 0.1, VM.dark, 0, 0.35, -3.6 + q * 2.4); g.add(o); } }
  if (/motor|tow|pontoon|jetski|paddle|fishing/.test(kind)) { const wk = new THREE.Mesh(WAKE_GEO, WAKE_MAT); wk.userData.shared = true; wk.position.z = kind === 'tow' ? -14 : -2; wk.scale.set(kind === 'tow' || kind === 'paddle' ? 3 : 1, 1, kind === 'tow' || kind === 'paddle' ? 3 : 1); g.add(wk); }
  if (/pontoon|jetski|paddle|row/.test(kind)) return g;
  if (kind === 'tow') { // push boat and a raft of barges ahead of it
    g.add(bxm(9, 2.0, 16, lam(0xe8e4dc), 0, 0.8, -6), bxm(6, 3.2, 6, lam(0xf0f0ea), 0, 3.2, -9), bxm(6.2, 1.2, 5, VM.glass, 0, 5.2, -9), bxm(5, 1.4, 4, lam(0xc8302a), 0, 6.6, -9));
    for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) {
      g.add(bxm(10.4, 2.4, 58, lam(0x5a3a2a), (a - 0.5) * 10.6, 0.6, 32 + b * 59));
      if (region.coal) { const c = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.2, 4).rotateY(Math.PI / 4).scale(1, 1, 7), VM.coal); c.position.set((a - 0.5) * 10.6, 2.9, 32 + b * 59); g.add(c); }
      else g.add(bxm(10, 1.4, 56, lam(0x8a4a2a), (a - 0.5) * 10.6, 2.4, 32 + b * 59));
    }
    g.userData.len = 200;
  } else if (kind === 'sail') {
    g.add(tplMesh('boatHull')); g.children[0].scale.set(0.8, 0.7, 1.1);
    const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.6, 0.4), new THREE.Vector3(0, 11, 0.4), new THREE.Vector3(0, 1.6, -3.4)]), new THREE.MeshLambertMaterial({ color: 0xf8f8f2, side: THREE.DoubleSide }));
    sail.geometry.computeVertexNormals(); g.add(sail, bxm(0.12, 11, 0.12, VM.dark, 0, 6.3, 0.4));
  } else if (kind === 'freighter') {
    g.add(bxm(22, 9, 190, lam(0x8a2a22), 0, 1, 0), bxm(22.2, 1.2, 190, lam(0x1a1a1a), 0, 5.5, 0), bxm(18, 10, 14, lam(0xf0f0ea), 0, 10, -82), bxm(18.2, 2, 10, VM.glass, 0, 13, -82));
    g.userData.len = 200;
  } else if (kind === 'kayak') g.add(bxm(0.7, 0.35, 4.2, lam([0xe8a020, 0xc8302a, 0x2a8ac8][Math.floor(Math.random() * 3)]), 0, 0.15, 0), bxm(0.4, 0.6, 0.35, lam(0x2a4a6a), 0, 0.6, 0));
  else { g.add(tplMesh('boatHull')); if (kind === 'fishing') g.add(bxm(0.08, 5, 0.08, VM.dark, 0.9, 3.5, -2), bxm(0.08, 5, 0.08, VM.dark, -0.9, 3.5, -2)); }
  return g;
}

// =================================================================== Life
const hourNow = () => ENV.hour ?? (new Date().getHours() + new Date().getMinutes() / 60);
const trafficFactor = h => h < 5 ? 0.18 : h < 6 ? 0.35 : h < 7 ? 0.7 : h < 9.5 ? 1.25 : h < 15.5 ? 0.85 : h < 18.5 ? 1.25 : h < 21 ? 0.65 : h < 23 ? 0.4 : 0.25;
export class Life {
  constructor(scene, world, player) {
    this.scene = scene; this.world = world; this.player = player;
    this.cars = []; this.peds = []; this.animals = []; this.birds = []; this.trains = []; this.boats = []; this.planes = []; this.idle = [];
    this.roads = new Net(); this.rails = new Net(); this.rivers = new Net(); this.ends = this.roads.ends;
    this.group = new THREE.Group(); scene.add(this.group);
    this.labels = new Labels(scene);
    world.onBuilt = [t => this.onBuilt(t)];
    const self = this;
    const rebase = (dx, dz) => {
      for (const a of [...self.cars, ...self.peds, ...self.animals, ...self.birds, ...self.boats, ...self.planes, ...self.idle]) { a.obj.position.x += dx; a.obj.position.z += dz; if (a.x !== undefined) { a.x += dx; a.z += dz; } if (a.cx !== undefined) { a.cx += dx; a.cz += dz; } }
      for (const tr of self.trains) for (const c of tr.cars) { c.position.x += dx; c.position.z += dz; }
      if (self.fx) for (const o of [self.fx.fw, self.fx.ff]) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i] += dx; a[i + 2] += dz; } o.geometry.attributes.position.needsUpdate = true; }
    };
    rebase.unload = t => self.unload(t);
    world.listeners.push(rebase);
    this.spawnT = 0; this.stats = {};
  }
  onBuilt(t) {
    if (!t.netAdded) {
      if (t.pieces) this.roads.add(t, t.pieces);
      if (t.rails && t.rails.length) this.rails.add(t, t.rails);
      t.rivers = [];
      for (const v of t.data.v || []) {
        if (v[0] === 1) continue;
        const pts = resample(decode(v, 2), 10), dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        let wide = 0; const ys = pts.map(p => { const l = this.world.waterLevelAt(p[0] + (t.tx - this.world.ox) * TS, p[1] + (t.ty - this.world.oy) * TS); if (l === l) wide++; return l === l ? l : 0; });
        t.rivers.push({ pts, ys, dist, total: dist[dist.length - 1], tile: t, wide: wide > pts.length * 0.8, name: v[1] });
      }
      this.rivers.add(t, t.rivers);
      t.netAdded = true;
    } else if (t.pieces) { this.roads.remove(t, t.oldPieces); this.roads.add(t, t.pieces); if (t.rails) { this.rails.remove(t, t.oldRails); this.rails.add(t, t.rails); } }
    t.oldPieces = t.pieces; t.oldRails = t.rails;
    t.anim = []; t.sigs = []; t.stops = []; t.busStops = []; t.rxings = []; t.xings = [];
    t.urban = (t.buildingCount || 0) > 250 || (t.data.p || []).length > 25;
    regionFlags(t);
    try { if (t.level === 2) decorate(this, t); else if (t.level === 1) decorateFar(t, this.world); } catch (e) { console.warn('decorate failed', t.key, e); }
  }
  unload(t) { this.roads.remove(t, t.pieces); this.rails.remove(t, t.rails); this.rivers.remove(t, t.rivers); }
  // ------------------------------------------------------------- per frame
  update(dt, px, pz, py) {
    const w = this.world, [cx, cy] = w.center, tm = performance.now() / 1000, night = ENV.night || 0, hr = hourNow();
    // shared lights: signals, glow, christmas lights, warning beacons, headlights, sirens
    for (const g of ['A', 'B']) { const s = signalState(g, tm); for (const l of ['r', 'y', 'g']) SIGM[g + l].color.copy(s === l ? LIT[l] : DIM[l]); }
    PM.glow.color.setScalar(0.45 + night * 1.25); PM.xmas.color.setScalar((0.15 + night * 1.6) * (0.8 + 0.2 * Math.sin(tm * 2.1) * Math.sin(tm * 3.7))); update2(night, tm); update3(night);
    PM.blink.color.setHex(Math.sin(tm * 3) > 0.3 ? 0xff2010 : 0x300404);
    VM.head.color.setScalar(0.55 + Math.max(night, ENV.rain ? 0.6 : 0, ENV.snow ? 0.6 : 0) * 0.8); VM.tail.color.setRGB(0.35 + night * 0.9, 0.03, 0.03); VM.beam.opacity = Math.max(night, (ENV.rain || ENV.snow) ? 0.35 : 0) * 0.14; PM.beam.opacity = night * 0.28;
    const sir = Math.sin(tm * 14) > 0; VM.blinkR.color.setHex(sir ? 0xff1a1a : 0x300000); VM.blinkB.color.setHex(sir ? 0x000030 : 0x2a4aff); VM.amber.color.setHex(Math.sin(tm * 6) > 0 ? 0xffa020 : 0x603000);
    for (const m of GLOW_SIGNS) m.color.setScalar(0.85 + night * 0.4);
    const near = [], mid = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const t = w.get(cx + dx, cy + dy); if (t && t.status === 'built' && t.level === 2 && t.pieces) near.push(t); }
    for (const t of w.tiles.values()) if (t.group && t.anim && t.anim.length) { const isNear = near.includes(t); for (const a of t.anim) a.f(a.o, dt, tm, isNear); }
    // railroad crossings flash while a train is close
    for (const t of near) for (const rxg of t.rxings || []) {
      const ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS; let on = false;
      for (const tr of this.trains) for (const c of tr.cars) if (Math.abs(c.position.x - rxg.x - ox) < 160 && Math.abs(c.position.z - rxg.z - oz) < 160) { on = true; break; }
      const ph = Math.sin(tm * 8) > 0; rxg.lamps[0].material = on && ph ? PM.rxOn : PM.rxOff; rxg.lamps[1].material = on && !ph ? PM.rxOn : PM.rxOff; rxg.active = on;
    }
    this.spawnT -= dt;
    if (this.spawnT < 0 && near.length) {
      this.spawnT = 0.15;
      const urban = near.filter(t => t.urban).length / near.length, tf = trafficFactor(hr);
      const tm = (window.__rrGS && window.__rrGS.traffic) ?? 1; const carTarget = Math.round((26 + urban * 52) * tf * tm), pedTarget = Math.round((6 + urban * 60) * (night > 0.6 ? 0.25 : night > 0.2 ? 0.6 : 1) * tm);
      if (this.cars.length < carTarget) this.spawnCar(near, px, pz, hr);
      if (this.peds.length < pedTarget) this.spawnPed(near, px, pz, hr);
      if (this.idle.length < 14) this.spawnIdle(near, px, pz, hr);
      if (this.animals.length < 16) this.spawnAnimal(near, px, pz, hr);
      if (this.birds.length < 12) this.spawnBirds(near, px, pz);
      if (this.trains.length < 2 && Math.random() < 0.05) this.spawnTrain(near, px, pz);
      if (this.boats.length < 5 && Math.random() < 0.15) this.spawnBoat(near, px, pz);
      if (this.planes.length < 2 && Math.random() < 0.02) this.spawnPlane(near, px, pz, py);
    }
    this.updateCars(dt, px, pz, py, tm);
    this.updatePeds(dt, px, pz);
    this.updateAnimals(dt, px, pz, hr);
    this.updateBirds(dt, px, pz, tm);
    this.updateTrains(dt, px, pz);
    this.updateBoats(dt, px, pz);
    this.updatePlanes(dt, px, pz);
    this.updateFx(dt, px, pz, py, tm, near);
    this.stats = { cars: this.cars.length, peds: this.peds.length + this.idle.length, animals: this.animals.length, birds: this.birds.length, trains: this.trains.length, boats: this.boats.length, planes: this.planes.length };
  }
  removeAgent(list, i) { const a = list[i]; this.group.remove(a.obj); disposeObj(a.obj); list.splice(i, 1); }
  clearAll() { for (const l of [this.cars, this.peds, this.animals, this.birds, this.boats, this.planes, this.idle]) while (l.length) this.removeAgent(l, 0); for (const tr of this.trains) for (const c of tr.cars) { this.group.remove(c); disposeObj(c); } this.trains = []; }
  pickPiece(tiles, filter, weight) {
    let total = 0; const cand = [];
    for (const t of tiles) for (const p of t.pieces) if (filter(p, t)) { const wgt = weight(p, t) * p.total; if (wgt > 0) { total += wgt; cand.push([p, total]); } }
    if (!cand.length) return null;
    const r = Math.random() * total; return cand.find(c => c[1] >= r)[0];
  }
  // ------------------------------------------------------------- traffic
  vehicleFor(p, t, hr) {
    const R = t.reg || regionFlags(t), S = season(), r = () => Math.random(), hwy = /motorway|trunk/.test(p.type), sp = t.spots || {};
    const weekday = (ENV.weekday ?? new Date().getDay()) % 6 !== 0, school = weekday && ((hr > 6.5 && hr < 8.6) || (hr > 14.4 && hr < 16.4));
    const nearSpot = list => list && list.length > 0;
    if (nearSpot(sp.fire) && r() < 0.05) return 'fire';
    if (nearSpot(sp.hospital) && r() < 0.07) return 'ambulance';
    if ((nearSpot(sp.police) && r() < 0.08) || r() < 0.012) return 'police';
    if (school && (nearSpot(sp.school) || !t.urban) && !hwy && r() < 0.12) return 'schoolbus';
    if (R.amish && !hwy && /tertiary|unclassified|residential|road|secondary/.test(p.type) && hr > 5 && hr < 20 && r() < 0.3) return 'buggy';
    if (ENV.snow && !p.urban && /primary|secondary|trunk|tertiary/.test(p.type) && r() < 0.08) return 'plow';
    if ((R.coal || (R.mtn && t.lat < 38.6)) && (p.type === 'track' ? r() < 0.55 : (!t.urban && /unclassified|road/.test(p.type) && r() < 0.05))) return 'atv';
    if (S.summer && /residential/.test(p.type) && hr > 13 && hr < 20 && !this.cars.some(c => c.kind === 'icecream') && r() < 0.04) return 'icecream';
    if (r() < 0.006) return 'tow';
    if (!t.urban && breedAt(t) === 'holstein' && !/residential/.test(p.type) && r() < 0.03) return 'milk';
    if (R.coal && !t.urban && !/residential/.test(p.type) && r() < 0.14) return 'coal';
    if (!t.urban && (t.nTrees || 0) > 1200 && !/residential/.test(p.type) && r() < 0.07) return 'logging';
    if (p.type === 'track') return r() < 0.5 ? 'tractor' : 'pickup';
    if (!t.urban && (S.spring || S.fall) && coverOf(t, p.pts[0][0], p.pts[0][1]) === 4 && r() < 0.12) return 'tractor';
    if (!t.urban && coverOf(t, p.pts[0][0], p.pts[0][1]) === 4 && r() < 0.15) return 'tractor';
    const wkend = (ENV.weekday ?? new Date().getDay()) % 6 === 0;
    if ((S.summer || ENV.month === 4 || ENV.month === 8) && !t.urban && r() < (wkend ? 0.12 : 0.05)) return 'moto';
    if (hwy && S.summer && wkend && r() < 0.06) return 'rv';
    if (hwy) { const q = r(); return q < 0.25 ? 'semi' : q < 0.3 ? 'tanker' : q < 0.33 ? 'carhauler' : q < 0.39 ? 'box' : q < 0.42 ? 'rv' : q < 0.62 ? 'suv' : q < 0.76 ? 'pickup' : q < 0.78 ? 'moto' : 'sedan'; }
    if (t.urban) {
      const q = r();
      if ((t.busStops || []).length && /primary|secondary|tertiary/.test(p.type) && q < 0.07) return 'bus';
      if (R.city && q < 0.14) return 'taxi';
      if (hr > 5.5 && hr < 10 && q < 0.17) return 'garbage';
      return q < 0.22 ? 'van' : q < 0.25 ? 'mail' : q < 0.3 ? 'box' : q < 0.45 ? 'hatch' : q < 0.7 ? 'suv' : q < 0.8 ? 'pickup' : 'sedan';
    }
    const q = r(); return q < 0.42 ? 'pickup' : q < 0.66 ? 'suv' : q < 0.7 ? 'van' : q < 0.72 ? 'mail' : q < 0.8 ? 'hatch' : 'sedan';
  }
  spawnCar(tiles, px, pz, hr) {
    const W = { motorway: 5, trunk: 4, primary: 3, secondary: 2.5, tertiary: 2, motorway_link: 1, trunk_link: 1, primary_link: 1, residential: 0.7, unclassified: 0.6, road: 0.5, living_street: 0.3, service: 0.08, track: 0.15 };
    const p = this.pickPiece(tiles, q => DRIVE.has(q.type) && q.total > 30, q => W[q.type] || 0); if (!p) return;
    const s = Math.random() * p.total, [x, z] = alongP(p, s), lx = x + (p.tile.tx - this.world.ox) * TS, lz = z + (p.tile.ty - this.world.oy) * TS;
    const d = Math.hypot(lx - px, lz - pz); if (d < 70 || d > 1300) return;
    let kind = this.vehicleFor(p, p.tile, hr);
    if (kind === 'police' && /motorway|trunk/.test(p.type) && Math.random() < 0.7) kind = 'trooper';
    const color = kind === 'buggy' ? buggyTop(p.tile) : { tow: 0xd8d4cc, atv: [0x3a5a2a, 0x8a2a1e, 0x2a2a2a][Math.floor(Math.random() * 3)], plow: 0xe86a1a, milk: 0xf0f0ea, taxi: 0xf2c230, bus: 0x2f6fb8, schoolbus: 0xf2b800, fire: 0xb8261e, coal: 0xd8a820, logging: 0x2a4a2a, garbage: 0x2e6a3a, buggy: 0x1a1a1c }[kind] ?? CARC[Math.floor(Math.random() * CARC.length)].getHex();
    const obj = makeVehicle(kind, color, /buggy|tractor|atv/.test(kind) ? null : kind === 'trooper' ? (p.tile.state || 'WV') : plateState(p.tile.state || 'WV')); this.group.add(obj);
    const base = p.maxspeed ? p.maxspeed * 0.447 : ({ motorway: 29, trunk: 25, primary: 17, secondary: 15, tertiary: 13, track: 6, service: 6, living_street: 6 }[p.type] || (/link/.test(p.type) ? 14 : 11));
    const cap = { atv: 9, plow: 0.7, icecream: 0.5, milk: 0.9, tow: 0.95, buggy: 4.5, tractor: 7, schoolbus: 0.85, semi: 0.92, coal: 0.85, logging: 0.85, garbage: 0.6, mail: 0.7 }[kind];
    const vmax = (cap && cap < 1 ? base * cap : cap ? Math.min(base, cap) : base) * (0.9 + Math.random() * 0.22) * (/fire|ambulance|police|trooper/.test(kind) && Math.random() < 0.5 ? 1.25 : 1);
    const dir = p.oneway ? 1 : Math.random() < 0.5 ? 1 : -1, perDir = p.oneway ? Math.max(1, p.lanes || 1) : Math.max(1, Math.floor((p.lanes || 2) / 2));
    const c = { p, s, dir, v: vmax * 0.8, vmax, obj, len: obj.userData.len, kind, lane: Math.floor(Math.random() * perDir), wait: 0 };
    this.cars.push(c); this.placeOnPiece(c);
  }
  updateCars(dt, px, pz, py, tm) {
    const w = this.world;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c.p.tile.status !== 'built' || !c.p.tile.group || Math.hypot(c.obj.position.x - px, c.obj.position.z - pz) > 1400) { this.removeAgent(this.cars, i); continue; }
      let want = c.vmax;
      const fx = Math.sin(c.obj.rotation.y), fz = Math.cos(c.obj.rotation.y), cpx = c.obj.position.x, cpz = c.obj.position.z;
      const look = (x, z) => { const ax = x - cpx, az = z - cpz; return [ax * fx + az * fz, Math.abs(ax * fz - az * fx)]; };
      { const [ah, sd] = look(px, pz); if (ah > 0 && ah < 22 && sd < 3.5 && Math.abs(py - c.obj.position.y) < 4) want = Math.min(want, (ah - 7) * 0.8); }
      for (const o of this.cars) { if (o === c || o.p !== c.p || o.dir !== c.dir || o.lane !== c.lane) continue; const gap = (o.s - c.s) * c.dir; if (gap > 0 && gap < 30) want = Math.min(want, (gap - c.len / 2 - o.len / 2 - 3) * 0.7); }
      for (const o of this.peds) { const [ah, sd] = look(o.obj.position.x, o.obj.position.z); if (ah > 0 && ah < 14 && sd < 2.2) want = Math.min(want, (ah - 4) * 0.6); }
      const t = c.p.tile, ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS, emerg = /fire|ambulance|police|trooper/.test(c.kind) && c.vmax > 20;
      // traffic signals (one 30 s cycle; north–south and east–west alternate)
      if (!emerg) for (const sg of t.sigs || []) {
        const [ah, sd] = look(sg.x + ox, sg.z + oz); if (ah < 3 || ah > 32 || sd > 12) continue;
        const st = signalState(Math.abs(fz) > Math.abs(fx) ? 'A' : 'B', tm);
        if (st === 'r' || (st === 'y' && ah > 12)) want = Math.min(want, Math.max(0, ah - 7) * 0.6);
      }
      // stop and yield signs: come to a halt, wait, then go
      if (c.wait > 0) { c.wait -= dt; want = 0; }
      else for (const sg of t.stops || []) {
        if (c.stopDone === sg) continue;
        const [ah, sd] = look(sg.x + ox, sg.z + oz); if (ah < 1 || ah > 18 || sd > 7) continue;
        want = Math.min(want, Math.max(0, ah - 3) * 0.8);
        if (ah < 5.5 && c.v < 0.6) { c.wait = sg.yield ? 0.4 : 1.3; c.stopDone = sg; }
      }
      // rail crossings: wait while lights flash
      for (const rxg of t.rxings || []) if (rxg.active) { const [ah, sd] = look(rxg.x + ox, rxg.z + oz); if (ah > 2 && ah < 25 && sd < 8) want = Math.min(want, Math.max(0, ah - 8) * 0.6); }
      // buses pull in at mapped stops
      if (c.kind === 'bus' && !(c.busWait > 0)) for (const b of t.busStops || []) {
        if (c.busDone === b) continue; const [ah, sd] = look(b.x + ox, b.z + oz); if (ah < 0 || ah > 20 || sd > 9) continue;
        want = Math.min(want, Math.max(0, ah - 1) * 0.6); if (ah < 3) { c.busWait = 6; c.busDone = b; }
      }
      if (c.busWait > 0) { c.busWait -= dt; want = 0; }
      c.braking = want < c.v - 0.8;
      want = Math.max(0, want);
      c.v += Math.max(-9 * dt, Math.min(3 * dt, want - c.v));
      c.s += c.v * dt * c.dir;
      if (c.s > c.p.total || c.s < 0) this.advance(c);
      this.placeOnPiece(c);
      const ud = c.obj.userData; if (ud.wheels) for (const wh of ud.wheels) wh.rotation.x += c.v * dt / (wh.userData.r || 0.42);
      if (ud.tail) ud.tail.color.setRGB(c.braking ? 1 : VM.tail.color.r, c.braking ? 0.08 : 0.03, c.braking ? 0.06 : 0.03);
    }
  }
  advance(c) {
    const end = c.s > c.p.total ? 1 : 0;
    const opts = this.roads.options(c.p, end, o => DRIVE.has(o.p.type) && !(o.p.oneway && o.e === 1) && (c.kind !== 'buggy' || !/motorway|trunk/.test(o.p.type)) && (/semi|tanker|carhauler|logging|coal/.test(c.kind) ? o.p.type !== 'service' && o.p.type !== 'track' : true));
    if (opts.length) {
      opts.sort((a, b) => (b.p.hw - a.p.hw) + (Math.random() - 0.5) * 3);
      const o = opts[0], over = end ? c.s - c.p.total : -c.s;
      c.p = o.p; c.dir = o.e === 0 ? 1 : -1; c.s = o.e === 0 ? over : o.p.total - over;
      c.s = Math.max(0, Math.min(c.p.total, c.s));
      const perDir = c.p.oneway ? Math.max(1, c.p.lanes || 1) : Math.max(1, Math.floor((c.p.lanes || 2) / 2)); c.lane = Math.min(c.lane, perDir - 1);
      if (c.p.maxspeed && !/buggy|tractor/.test(c.kind)) c.vmax = c.p.maxspeed * 0.447 * (0.92 + Math.random() * 0.15);
    } else if (c.p.oneway) { c.s = Math.max(0, Math.min(c.p.total, c.s)); c.v = 0; c.stuck = (c.stuck || 0) + 1; if (c.stuck > 50) c.p = { ...c.p, tile: { status: 'gone' } }; }
    else { c.dir *= -1; c.s = Math.max(0, Math.min(c.p.total, c.s)); }
  }
  placeOnPiece(a, ped) {
    const p = a.p, [x, z, dx, dz, y] = alongP(p, a.s), ox = (p.tile.tx - this.world.ox) * TS, oz = (p.tile.ty - this.world.oy) * TS;
    let off;
    if (ped) off = WALK.has(p.type) ? 0.5 * a.lane : (p.hw + 1.4) * a.side;
    else {
      const perDir = p.oneway ? Math.max(1, p.lanes || 1) : Math.max(1, Math.floor((p.lanes || 2) / 2)), lane = Math.min(a.lane || 0, perDir - 1);
      off = p.oneway ? -p.hw + (lane + 0.5) * (2 * p.hw / perDir) : (lane + 0.5) * (p.hw / perDir);
      if (a.kind === 'buggy' || a.kind === 'tractor') off = p.oneway ? p.hw * 0.6 : p.hw * 0.75;
    }
    const sx = -dz * off * a.dir, sz = dx * off * a.dir;
    a.obj.position.set(ox + x + sx, y, oz + z + sz);
    a.obj.rotation.y = Math.atan2(dx * a.dir, dz * a.dir);
  }
  // ------------------------------------------------------------- people
  pedTypeFor(t, p, hr) {
    const R = t.reg, S = season(), sp = t.spots || {}, r = Math.random(), mid = p.pts[Math.floor(p.pts.length / 2)], cv = coverOf(t, mid[0], mid[1]);
    const nearOf = list => list && list.some(q => Math.hypot(q[0] - mid[0], q[1] - mid[1]) < 250);
    if (R.amish && !t.urban && r < 0.5) return 'amish';
    if (WALK.has(p.type) && (cv === 2 || cv === 0) && !t.urban) return S.m === 10 && r < 0.35 ? 'hunter' : 'hiker';
    if (nearOf(sp.univ) && r < 0.6) return 'student';
    if (nearOf(sp.school) && hr > 7 && hr < 16 && r < 0.5) return r < 0.25 ? 'kid' : 'student';
    if (nearOf(sp.play) && r < 0.3) return 'kid';
    if (nearOf(sp.industry) && r < 0.5) return R.coal ? 'miner' : 'worker';
    if (nearOf(sp.office) && hr > 7 && hr < 18 && r < 0.45) return 'commuter';
    if (nearOf(sp.shop) && r < 0.5) return 'shopper';
    if ((cv === 3 || WALK.has(p.type)) && r < 0.35) return 'jogger';
    if (S.winter && r < 0.4) return 'winter';
    return null;
  }
  spawnPed(tiles, px, pz, hr) {
    const urbanTiles = tiles.filter(t => t.urban), pool = urbanTiles.length ? urbanTiles : tiles;
    const p = this.pickPiece(pool, q => (WALK.has(q.type) || /residential|primary|secondary|tertiary|living_street|pedestrian/.test(q.type)) && !q.bridge && q.total > 20,
      (q, t) => (WALK.has(q.type) ? 3 : 1) * (t.urban ? 1 : 0.15)); if (!p) return;
    const s = Math.random() * p.total, [x, z] = alongP(p, s), lx = x + (p.tile.tx - this.world.ox) * TS, lz = z + (p.tile.ty - this.world.oy) * TS;
    const d = Math.hypot(lx - px, lz - pz); if (d < 20 || d > 380) return;
    const type = this.pedTypeFor(p.tile, p, hr), obj = makePerson(Math.random() * 1000, undefined, type, teamAt(p.tile.lon, p.tile.lat), (ENV.rain || ENV.snow) && type !== 'jogger' && Math.random() < 0.7); this.group.add(obj);
    const v = type === 'jogger' ? 2.8 + Math.random() : type === 'kid' ? 1.4 : 1.1 + Math.random() * 0.6;
    const a = { p, s, dir: Math.random() < 0.5 ? 1 : -1, v, obj, side: Math.random() < 0.5 ? 1 : -1, lane: Math.random() - 0.5, phase: Math.random() * 6, type };
    this.peds.push(a); this.placeOnPiece(a, true);
    if (!type || type === 'jogger' || type === 'winter') if (Math.random() < 0.15 && !p.tile.reg.city) { const dog = ANIMAL.dog(Math.random() * 9); this.group.add(dog); this.peds.push({ ...a, obj: dog, dog: true, follow: a, phase: 0 }); }
  }
  updatePeds(dt, px, pz) {
    for (let i = this.peds.length - 1; i >= 0; i--) {
      const p = this.peds[i];
      if (p.dog) {
        if (!this.peds.includes(p.follow)) { this.removeAgent(this.peds, i); continue; }
        const f = p.follow.obj, side = 0.9, fx = Math.sin(f.rotation.y), fz = Math.cos(f.rotation.y);
        p.obj.position.set(f.position.x + fx * 1.2 + fz * side, f.position.y, f.position.z + fz * 1.2 - fx * side); p.obj.rotation.y = f.rotation.y;
        p.phase += p.follow.v * dt * 8; for (const [k, l] of p.obj.userData.legs.entries()) l.rotation.x = Math.sin(p.phase + k * 1.6) * 0.5; continue;
      }
      if (p.p.tile.status !== 'built' || !p.p.tile.group || Math.hypot(p.obj.position.x - px, p.obj.position.z - pz) > 500) { this.removeAgent(this.peds, i); continue; }
      const dPl = Math.hypot(p.obj.position.x - px, p.obj.position.z - pz), v = dPl < 4 ? 0 : p.v;
      p.s += v * dt * p.dir;
      if (p.s > p.p.total || p.s < 0) { p.dir *= -1; p.s = Math.max(0, Math.min(p.p.total, p.s)); }
      this.placeOnPiece(p, true);
      p.phase += v * dt * (p.type === 'jogger' ? 3.5 : 5); animatePerson(p.obj, p.phase, v > 0 ? (p.type === 'jogger' ? 0.9 : 0.5) : 0);
    }
    for (let i = this.idle.length - 1; i >= 0; i--) {
      const a = this.idle[i];
      if (!a.tile.group || Math.hypot(a.obj.position.x - px, a.obj.position.z - pz) > 450) { this.removeAgent(this.idle, i); continue; }
      a.phase += dt; if (a.kind === 'x:kidplay') { a.obj.position.x += Math.sin(a.phase * 0.7 + a.h) * dt * 3; a.obj.position.z += Math.cos(a.phase * 0.5 + a.h) * dt * 3; a.obj.rotation.y = a.phase * 0.7 + a.h; animatePerson(a.obj, a.phase * 9, 0.8); } else if (a.kind === 'x:golfer') { a.obj.userData.limbs[3].rotation.x = Math.sin(a.phase * 1.5) > 0.9 ? -2.2 : 0; } else if (a.kind === 'kid') { a.obj.position.y = a.y + Math.abs(Math.sin(a.phase * 4)) * 0.4; animatePerson(a.obj, a.phase * 6, 0.6); }
      else if (a.kind === 'angler') a.obj.rotation.y = a.h + Math.sin(a.phase * 0.4) * 0.15;
      else animatePerson(a.obj, 0, 0);
    }
  }
  // people standing about: waiting at bus stops, fishing from banks and docks, kids at playgrounds, smokers outside shops
  spawnIdle(tiles, px, pz, hr) {
    const t = tiles[Math.floor(Math.random() * tiles.length)], sp = t.spots || {}, w = this.world, ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS, night = ENV.night > 0.5;
    const opts = [];
    if (t.extraIdle && t.extraIdle.length && Math.random() < 0.6) { const e = t.extraIdle[Math.floor(Math.random() * t.extraIdle.length)]; if ((e.kind === 'trick' || e.kind === 'smoker') ? night : !night || e.kind === 'diner') opts.push(['x:' + e.kind, [e.x, e.z]]); }
    if (t.busStops && t.busStops.length && !night) opts.push(['bus', t.busStops[Math.floor(Math.random() * t.busStops.length)]]);
    if (sp.fishing && sp.fishing.length && !night && hr > 6) opts.push(['angler', sp.fishing[Math.floor(Math.random() * sp.fishing.length)]]);
    if (sp.play && sp.play.length && !night && hr > 8 && hr < 20) opts.push(['kid', sp.play[Math.floor(Math.random() * sp.play.length)]]);
    if (sp.park && sp.park.length && !night) opts.push(['sit', sp.park[Math.floor(Math.random() * sp.park.length)]]);
    if (!opts.length) return;
    const [kind, sp0] = opts[Math.floor(Math.random() * opts.length)], x = (sp0.x ?? sp0[0]) + ox + (Math.random() - 0.5) * 3, z = (sp0.z ?? sp0[1]) + oz + (Math.random() - 0.5) * 3;
    if (Math.hypot(x - px, z - pz) > 400 || Math.hypot(x - px, z - pz) < 15) return;
    const y = w.heightAt(x, z); if (isNaN(y)) return;
    const obj = makePerson(Math.random() * 999, undefined, kind.startsWith('x:') ? kind.slice(2) : kind === 'angler' ? 'angler' : kind === 'kid' ? 'kid' : t.reg.amish && Math.random() < 0.5 ? 'amish' : null);
    let h = Math.random() * 6.28;
    if (kind === 'angler') { for (let a = 0; a < 8; a++) { const ang = a * 0.785, l = w.waterLevelAt(x + Math.sin(ang) * 8, z + Math.cos(ang) * 8); if (l === l) { h = ang; break; } } }
    if (kind === 'bus' && sp0.h !== undefined) h = sp0.h;
    obj.position.set(x, y, z); obj.rotation.y = h; this.group.add(obj); this.idle.push({ obj, tile: t, kind, phase: Math.random() * 6, y, h });
  }
  // ------------------------------------------------------------- wildlife
  spawnAnimal(tiles, px, pz, hr) {
    const t = tiles[Math.floor(Math.random() * tiles.length)], R = t.reg, S = season(), dusk = (hr > 5 && hr < 8.5) || (hr > 17 && hr < 21) || ENV.night > 0.5;
    for (let tries = 0; tries < 20; tries++) {
      const i = (Math.random() * G) | 0, j = (Math.random() * G) | 0, c = t.cover[j * G + i], r = Math.random();
      let kind = null, n = 1;
      if (c === 4 || c === 19 || (c === 3 && !t.urban)) {
        kind = ponyLand(t) && r < 0.6 ? 'pony' : R.horse && r < 0.7 ? 'horse' : R.amish && r < 0.3 ? 'horse' : R.elk && c === 19 && r < 0.4 ? 'elk' : R.mtn && r < 0.12 ? 'sheep' : R.mtn && r < 0.18 ? 'goat' : dusk && r < 0.3 ? 'deer' : dusk && r < 0.4 ? 'rabbit' : !dusk && c !== 3 && r < 0.36 ? 'groundhog' : r < 0.42 ? 'turkey' : c === 4 && r < 0.5 ? 'chicken' : (R.amish || t.lat > 40) && c === 4 && r < 0.55 ? 'pig' : 'cow';
        n = { pony: 3 + (Math.random() * 5 | 0), rabbit: 1 + (Math.random() * 2 | 0), groundhog: 1, goat: 3 + (Math.random() * 4 | 0), chicken: 5 + (Math.random() * 6 | 0), pig: 2 + (Math.random() * 4 | 0), horse: 2 + (Math.random() * 4 | 0), cow: 3 + (Math.random() * 5 | 0), sheep: 5 + (Math.random() * 6 | 0), elk: 2 + (Math.random() * 5 | 0), deer: 1 + (Math.random() * 3 | 0), turkey: 4 + (Math.random() * 6 | 0) }[kind];
      } else if (ponyLand(t) && (c === 7 || c === 15)) { kind = 'pony'; n = 2 + (Math.random() * 4 | 0); }
      else if (c === 2 && ENV.night > 0.5 && !t.urban && r < 0.12) { kind = r < 0.06 ? 'fox' : 'coyote'; n = kind === 'coyote' ? 1 + (Math.random() * 3 | 0) : 1; }
      else if (c === 14 && ENV.night > 0.5 && r < 0.25) { kind = 'raccoon'; n = 1 + (Math.random() * 2 | 0); }
      else if (c === 14 && dusk && !R.city && r < 0.45) { kind = 'deer'; n = 1 + (Math.random() * 3 | 0); }
      else if ((c === 1 || c === 15) && r < 0.15) { kind = 'heron'; n = 1; }
      else if (c === 2) {
        if (R.mtn && !S.winter && r < 0.07) kind = 'bear';
        else if (R.elk && r < 0.25) { kind = 'elk'; n = 2 + (Math.random() * 3 | 0); }
        else if (r < (dusk ? 0.75 : 0.35)) { kind = 'deer'; n = 1 + (Math.random() * 3 | 0); }
        else if (r < 0.5) { kind = 'turkey'; n = 3 + (Math.random() * 5 | 0); }
      } else if (c === 1 || c === 15) { kind = Math.random() < 0.6 ? 'goose' : 'duck'; n = 4 + (Math.random() * 8 | 0); }
      else if ((c === 3 || c === 14) && t.urban) { kind = 'squirrel'; n = 1 + (Math.random() * 2 | 0); }
      if (!kind) continue;
      const x = (t.tx - this.world.ox) * TS + (i + 0.5) * CELL, z = (t.ty - this.world.oy) * TS + (j + 0.5) * CELL;
      const d = Math.hypot(x - px, z - pz); if (d < 40 || d > 600) continue;
      for (let q = 0; q < n; q++) {
        const obj = ANIMAL[kind](Math.random() * 100, kind === 'cow' ? breedAt(t) : undefined), a = { kind, x: x + (Math.random() - 0.5) * 20, z: z + (Math.random() - 0.5) * 20, h: Math.random() * 6, v: 0, t: Math.random() * 4, obj, tile: t, phase: 0, cover: c };
        obj.position.set(a.x, this.world.heightAt(a.x, a.z) || 0, a.z); this.group.add(obj); this.animals.push(a);
      }
      return;
    }
  }
  updateAnimals(dt, px, pz) {
    const w = this.world;
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (!a.tile.group || Math.hypot(a.x - px, a.z - pz) > 700) { this.removeAgent(this.animals, i); continue; }
      a.t -= dt;
      const dp = Math.hypot(a.x - px, a.z - pz), shy = { deer: 30, elk: 40, turkey: 18, goose: 12, duck: 10, squirrel: 6, bear: 0, rabbit: 14, groundhog: 12, fox: 25, coyote: 35, raccoon: 10, chicken: 5, heron: 25, pony: 6 }[a.kind] || 0, honk = this.hornT && performance.now() / 1000 - this.hornT < 3, flee = (shy && dp < shy) || (honk && dp < 90 && a.kind !== 'cow' && a.kind !== 'sheep');
      if (a.t < 0) { a.t = 3 + Math.random() * 6; a.h = Math.random() * 6.28; a.v = { cow: 0.5, horse: 0.9, sheep: 0.5, bear: 1.1, goose: 0.6, duck: 0.5, squirrel: 2, rabbit: 1.5, groundhog: 0.4, chicken: 0.6, goat: 0.6, pig: 0.4, pony: 0.8, heron: 0.15, fox: 1.6, coyote: 1.8, raccoon: 0.8 }[a.kind] ?? 1.0; if (Math.random() < 0.45) a.v = 0; }
      if (flee) { a.h = Math.atan2(a.x - px, a.z - pz); a.v = { deer: 10, elk: 8, turkey: 5, goose: 3, duck: 2.5, squirrel: 4, bear: 5, horse: 6, rabbit: 7, groundhog: 2.5, fox: 8, coyote: 9, raccoon: 3, chicken: 2.5, heron: 0.5, pony: 5 }[a.kind] || 3; }
      const nx = a.x + Math.sin(a.h) * a.v * dt, nz = a.z + Math.cos(a.h) * a.v * dt, cv = w.coverAt(nx, nz);
      const ok = a.kind === 'goose' || a.kind === 'duck' || a.kind === 'heron' ? cv === 1 || cv === 15 : a.kind === 'cow' || a.kind === 'horse' || a.kind === 'sheep' || a.kind === 'goat' || a.kind === 'pig' ? (cv === 4 || cv === 3 || cv === 19) : cv !== 1;
      if (ok) { a.x = nx; a.z = nz; } else a.h += Math.PI * (0.6 + Math.random() * 0.8);
      let y = w.heightAt(a.x, a.z); if (a.kind === 'goose' || a.kind === 'duck') { const l = w.waterLevelAt(a.x, a.z); if (l === l) y = l; } if (a.kind === 'heron') { const l = w.waterLevelAt(a.x, a.z); if (l === l) y = Math.max(y, l - 0.5); }
      if (!isNaN(y)) a.obj.position.set(a.x, y, a.z);
      a.obj.rotation.y += ((a.h - a.obj.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 3);
      if (a.obj.userData.legs) { a.phase += a.v * dt * 4; a.obj.userData.legs.forEach((l, k) => l.rotation.x = Math.sin(a.phase + (k % 2 ? 0 : Math.PI) + (k > 1 ? Math.PI / 2 : 0)) * Math.min(0.6, a.v * 0.15)); }
    }
  }
  spawnBirds(tiles, px, pz) {
    const t = tiles[Math.floor(Math.random() * tiles.length)], R = t.reg, w = this.world;
    let water = 0; for (let i = 0; i < t.cover.length; i += 9) if (t.cover[i] === 1) water++;
    const hr2 = ENV.hour ?? 12, S2 = season();
    if ((S2.spring || ENV.month === 9 || ENV.month === 10) && !this.birds.some(b => b.kind === 'vgoose') && Math.random() < 0.08) { // migrating geese in a V, high overhead
      const a = (ENV.month >= 8 ? Math.PI : 0) + (Math.random() - 0.5) * 0.6, gy = w.heightAt(px, pz) || 0, n = 9 + (Math.random() * 12 | 0), sx = px - Math.sin(a) * 900 + (Math.random() - 0.5) * 400, sz = pz - Math.cos(a) * 900;
      for (let q = 0; q < n; q++) { const side = q % 2 ? 1 : -1, rk = Math.ceil(q / 2); const obj = makeBird('vgoose'); this.group.add(obj); this.birds.push({ obj, kind: 'vgoose', cx: sx, cz: sz, x0: sx - Math.sin(a) * rk * 6 + Math.cos(a) * rk * 5 * side, z0: sz - Math.cos(a) * rk * 6 - Math.sin(a) * rk * 5 * side, h: a, alt: gy + 260, ph: q, life: 110, dir: 1 }); }
      return;
    }
    if (((hr2 > 19.5 && hr2 < 22) || (hr2 > 4.8 && hr2 < 6)) && S2.summer && Math.random() < 0.5) { const n = 4 + (Math.random() * 6 | 0), cx = px + (Math.random() - 0.5) * 200, cz = pz + (Math.random() - 0.5) * 200, gy = w.heightAt(cx, cz); if (isNaN(gy)) return; for (let q = 0; q < n; q++) { const obj = makeBird('bat'); this.group.add(obj); this.birds.push({ obj, kind: 'bat', cx, cz, alt: gy + 8 + Math.random() * 10, r: 10 + Math.random() * 25, a: Math.random() * 6.28, sp: 1.6 + Math.random(), ph: Math.random() * 6, life: 40, dir: Math.random() < 0.5 ? 1 : -1 }); } return; }
    const kind = (water > 30 && (R.bay || t.rivers && t.rivers.some(r => r.wide)) && Math.random() < 0.25) ? 'eagle' : !t.urban && t.cover.filter((c, i) => i % 17 === 0 && c === 4).length > 30 && Math.random() < 0.4 ? 'crow' : (R.erie || R.bay) && water > 40 ? 'gull' : water > 60 && Math.random() < 0.5 ? 'gull' : (R.mtn || t.nTrees > 1500) && Math.random() < 0.55 ? 'vulture' : Math.random() < 0.3 ? 'hawk' : 'song';
    const n = kind === 'song' ? 8 + (Math.random() * 10 | 0) : kind === 'vulture' ? 2 + (Math.random() * 4 | 0) : kind === 'gull' ? 3 + (Math.random() * 5 | 0) : kind === 'crow' ? 4 + (Math.random() * 8 | 0) : 1;
    const cx = px + (Math.random() - 0.5) * 900, cz = pz + (Math.random() - 0.5) * 900, gy = w.heightAt(cx, cz); if (isNaN(gy)) return;
    const alt = gy + (kind === 'vulture' ? 120 + Math.random() * 80 : kind === 'song' ? 25 + Math.random() * 30 : kind === 'hawk' ? 80 : 40 + Math.random() * 30);
    for (let q = 0; q < n; q++) { const obj = makeBird(kind); this.group.add(obj); this.birds.push({ obj, kind, cx, cz, alt: alt + (Math.random() - 0.5) * 10, r: (kind === 'song' ? 30 : 70) + Math.random() * 60, a: Math.random() * 6.28, sp: kind === 'vulture' ? 0.15 : kind === 'song' ? 0.7 : 0.35, ph: Math.random() * 6, life: 60 + Math.random() * 90, dir: Math.random() < 0.5 ? 1 : -1 }); }
  }
  updateBirds(dt, px, pz, tm) {
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i]; b.life -= dt;
      if (b.life < 0 || Math.hypot(b.cx - px, b.cz - pz) > 1500) { this.removeAgent(this.birds, i); continue; }
      if (b.kind === 'vgoose') { b.x0 += Math.sin(b.h) * 14 * dt; b.z0 += Math.cos(b.h) * 14 * dt; b.cx = b.x0; b.cz = b.z0; b.obj.position.set(b.x0, b.alt + Math.sin(tm + b.ph) * 0.5, b.z0); b.obj.rotation.set(0, b.h, 0); const fl = Math.sin(tm * 5 + b.ph * 0.7) * 0.5; b.obj.userData.wings[0].rotation.z = fl; b.obj.userData.wings[1].rotation.z = -fl; continue; }
      b.a += b.sp * dt * b.dir; b.cx += Math.sin(tm * 0.05 + b.ph) * dt * 2; if (b.kind === 'bat') b.r += Math.sin(tm * 3 + b.ph) * dt * 6;
      const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r, y = b.alt + Math.sin(tm * 0.7 + b.ph) * 3;
      b.obj.position.set(x, y, z); b.obj.rotation.y = Math.atan2(-Math.sin(b.a) * b.dir, Math.cos(b.a) * b.dir); b.obj.rotation.z = 0.25 * b.dir;
      const flap = b.kind === 'vulture' || b.kind === 'eagle' ? Math.sin(tm * 0.5 + b.ph) * 0.08 + 0.12 : Math.sin(tm * (b.kind === 'song' || b.kind === 'bat' ? 22 : 8) + b.ph) * 0.6;
      b.obj.userData.wings[0].rotation.z = flap; b.obj.userData.wings[1].rotation.z = -flap;
    }
  }
  // ------------------------------------------------------------- trains
  spawnTrain(tiles, px, pz) {
    const cand = []; for (const t of tiles) for (const r of t.rails || []) if (r.total > 50) cand.push(r);
    if (!cand.length) return;
    const p = cand[Math.floor(Math.random() * cand.length)], R = p.tile.reg, dir = Math.random() < 0.5 ? 1 : -1;
    const run = new Runner(this.rails, p, Math.random() * p.total, dir, o => o.p.tram === p.tram);
    const pos = run.at(run.head), w = this.world, wx = pos.x + (pos.tile.tx - w.ox) * TS, wz = pos.z + (pos.tile.ty - w.oy) * TS;
    if (Math.hypot(wx - px, wz - pz) < 250) return;
    let kinds;
    if (p.tram) kinds = ['tram', 'tram'];
    else if (p.main && Math.random() < 0.15) kinds = ['loco', 'pass', 'pass', 'pass', 'pass'];
    else if (R.coal) kinds = ['loco', 'loco', ...Array(18).fill('hopper')];
    else { kinds = ['loco', 'loco']; for (let i = 0; i < 14; i++) kinds.push(['box', 'box', 'tank', 'flat', 'hopper'][Math.floor(Math.random() * 5)]); }
    const op = kinds[1] === 'pass' ? 'amtrak' : railOp(p.tile), cars = kinds.map(k => { const c = makeRailcar(k, R, op); this.group.add(c); return c; });
    this.trains.push({ run, cars, v: p.tram ? 8 : kinds[1] === 'pass' ? 26 : 16 + Math.random() * 6, stop: 0 });
  }
  updateTrains(dt, px, pz) {
    const w = this.world;
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const tr = this.trains[i], L = tr.cars.reduce((a, c) => a + c.userData.len, 0);
      const ok = tr.run.ensure(60), head = tr.run.at(tr.run.head);
      const far = Math.hypot(head.x + (head.tile.tx - w.ox) * TS - px, head.z + (head.tile.ty - w.oy) * TS - pz) > 2200;
      if (!tr.run.alive() || far || (!ok && (tr.stop += dt) > 20)) { for (const c of tr.cars) { this.group.remove(c); disposeObj(c); } this.trains.splice(i, 1); continue; }
      const room = tr.run.length() - tr.run.head - 2;
      tr.run.head += Math.min(tr.v * dt, Math.max(0, room));
      let d = tr.run.head;
      for (const c of tr.cars) {
        const half = c.userData.len / 2, a = tr.run.at(Math.max(0, d - half)), b = tr.run.at(Math.max(0, d - half * 0.2));
        c.position.set(a.x + (a.tile.tx - w.ox) * TS, a.y - 0.2, a.z + (a.tile.ty - w.oy) * TS); c.rotation.y = Math.atan2(a.dx, a.dz); d -= c.userData.len;
      }
      tr.run.trim(L + 40);
    }
  }
  // ------------------------------------------------------------- boats
  spawnBoat(tiles, px, pz) {
    const w = this.world, S = season();
    const rivers = []; for (const t of tiles) for (const r of t.rivers || []) if (r.wide && r.total > 80) rivers.push(r);
    if (rivers.length && Math.random() < 0.5) {
      const p = rivers[Math.floor(Math.random() * rivers.length)], R = p.tile.reg, big = this.boats.filter(b => b.kind === 'tow').length < 1 && Math.random() < 0.6;
      const city = R.city && Math.random() < 0.3, kind = big ? 'tow' : city && !S.winter && (ENV.hour ?? 12) < 11 ? 'row' : S.summer && Math.random() < 0.12 && !this.boats.some(b => b.kind === 'paddle') ? 'paddle' : S.summer && Math.random() < 0.5 ? 'kayak' : 'motor';
      const run = new Runner(this.rivers, p, Math.random() * p.total, Math.random() < 0.5 ? 1 : -1, o => o.p.wide);
      const obj = makeBoat(kind, R); this.group.add(obj);
      this.boats.push({ obj, kind, run, v: kind === 'tow' ? 2.6 : kind === 'kayak' ? 1.2 : kind === 'paddle' ? 3 : kind === 'row' ? 4.5 : 6, side: (Math.random() - 0.5) * 30 }); return;
    }
    // lakes and the bay: sailboats, motorboats, fishing boats; Lake Erie freighters offshore
    const t = tiles[Math.floor(Math.random() * tiles.length)]; if (!t.wl) return;
    for (let tries = 0; tries < 30; tries++) {
      const i = (Math.random() * G) | 0, j = (Math.random() * G) | 0, l = t.wl[j * G + i]; if (l !== l) continue;
      const x = (t.tx - w.ox) * TS + (i + 0.5) * CELL, z = (t.ty - w.oy) * TS + (j + 0.5) * CELL; if (Math.hypot(x - px, z - pz) > 900) continue;
      let open = 0; for (let a = 0; a < 8; a++) { const q = w.waterLevelAt(x + Math.sin(a * 0.785) * 60, z + Math.cos(a * 0.785) * 60); if (q === q) open++; } if (open < 7) continue;
      const erie = Math.abs(l - 174.1) < 0.05, sea = l < 1, kind = erie && Math.random() < 0.2 ? 'freighter' : sea && Math.random() < 0.5 ? 'fishing' : S.summer && Math.random() < 0.3 ? 'pontoon' : S.summer && Math.random() < 0.2 ? 'jetski' : S.summer || Math.random() < 0.4 ? 'sail' : 'motor';
      const obj = makeBoat(kind, t.reg); obj.position.set(x, l, z); this.group.add(obj);
      this.boats.push({ obj, kind, x, z, l, h: Math.random() * 6.28, v: kind === 'freighter' ? 5 : kind === 'sail' ? 3 : kind === 'pontoon' ? 3.5 : kind === 'jetski' ? 13 : 6, t: 5 }); return;
    }
  }
  updateBoats(dt, px, pz) {
    const w = this.world;
    for (let i = this.boats.length - 1; i >= 0; i--) {
      const b = this.boats[i];
      if (b.run) {
        const ok = b.run.ensure(b.kind === 'tow' ? 260 : 30);
        if (!b.run.alive() || (!ok && b.run.length() - b.run.head < 5)) { this.removeAgent(this.boats, i); continue; }
        b.run.head += b.v * dt; const a = b.run.at(b.run.head), x = a.x + (a.tile.tx - w.ox) * TS - a.dz * b.side, z = a.z + (a.tile.ty - w.oy) * TS + a.dx * b.side;
        if (Math.hypot(x - px, z - pz) > 1600) { this.removeAgent(this.boats, i); continue; }
        const l = w.waterLevelAt(x, z); b.obj.position.set(x, (l === l ? l : a.y) + 0.05, z); b.obj.rotation.y = Math.atan2(a.dx, a.dz); b.run.trim(300); if (b.obj.userData.wheel) b.obj.userData.wheel.rotation.x += dt * 1.5;
        continue;
      }
      b.t -= dt; if (b.t < 0) { b.t = 6 + Math.random() * 10; b.h += (Math.random() - 0.5) * 1.2; }
      const nx = b.x + Math.sin(b.h) * b.v * dt, nz = b.z + Math.cos(b.h) * b.v * dt, ahead = w.waterLevelAt(nx + Math.sin(b.h) * 40, nz + Math.cos(b.h) * 40);
      if (ahead === ahead) { b.x = nx; b.z = nz; } else b.h += dt * 1.2;
      if (Math.hypot(b.x - px, b.z - pz) > 1800) { this.removeAgent(this.boats, i); continue; }
      b.obj.position.set(b.x, b.l + Math.sin(performance.now() / 700 + i) * 0.08, b.z); b.obj.rotation.y = b.h; b.obj.rotation.z = b.kind === 'sail' ? 0.12 : 0;
    }
  }
  // ------------------------------------------------------------- aircraft: light planes circle local airports, jets pass high overhead
  spawnPlane(tiles, px, pz, py) {
    const w = this.world; let ap = null; const S3 = season(), hr3 = ENV.hour ?? 12, gy0 = w.heightAt(px, pz) || py;
    const hosp = []; for (const t of tiles) for (const a of (t.spots && t.spots.hospital) || []) hosp.push([a[0] + (t.tx - w.ox) * TS, a[1] + (t.ty - w.oy) * TS]);
    if (hosp.length && Math.random() < 0.35 && !this.planes.some(p => p.heli)) { // medevac helicopter circling to the hospital helipad
      const g = new THREE.Group(), body = lam(0x1a3a6a); g.add(bxm(1.8, 1.8, 4.2, body, 0, 0, 0), bxm(1.7, 1.0, 1.4, VM.glass, 0, 0.3, 1.6), bxm(0.4, 0.5, 5, body, 0, 0.3, -4.4), bxm(0.1, 1.4, 0.8, body, 0.2, 0.8, -6.6), bxm(0.4, 0.2, 0.3, VM.blinkR, 0, 1.0, 0));
      const rot = bxm(11, 0.08, 0.4, VM.dark, 0, 1.2, 0); g.add(rot); g.userData.rot = rot; const h = hosp[0];
      this.planes.push({ obj: g, heli: true, cx: h[0] + 22, cz: h[1] + 22, alt: (w.heightAt(h[0], h[1]) || gy0) + 160, r: 500, a: Math.random() * 6.28, sp: 0.12, land: 0 }); this.group.add(g); return;
    }
    if (S3.summer && hr3 > 6 && hr3 < 9.5 && Math.random() < 0.3 && !this.planes.some(p => p.balloon)) { // hot-air balloons on calm summer mornings
      for (let q = 0; q < 1 + (Math.random() * 3 | 0); q++) { const g = new THREE.Group(), env = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 10).scale(1, 1.2, 1), lam([0xe8402a, 0x2a6ac8, 0xf0c020, 0x3aa84a, 0x8a3ac8][Math.floor(Math.random() * 5)])); env.position.y = 14; g.add(env, bxm(2, 1.2, 2, lam(0x7a5a3a), 0, 0, 0), bxm(0.05, 4, 0.05, VM.dark, 0.8, 2.5, 0.8), bxm(0.05, 4, 0.05, VM.dark, -0.8, 2.5, -0.8));
        const a = Math.random() * 6.28, d = 300 + Math.random() * 500; this.planes.push({ obj: g, balloon: true, x: px + Math.sin(a) * d, z: pz + Math.cos(a) * d, alt: gy0 + 150 + Math.random() * 200, h: Math.random() * 6.28 }); this.group.add(g); }
      return;
    }
    if (S3.summer && hr3 > 7 && hr3 < 19 && tiles.some(t => !t.urban && t.cover.filter((c, i) => i % 13 === 0 && c === 4).length > 60) && Math.random() < 0.3) { // crop duster making low passes over farmland
      const g = new THREE.Group(), c = lam(0xe8c020); g.add(bxm(1, 1, 6, c, 0, 0, 0), bxm(11, 0.12, 1.6, c, 0, 0.5, 0.8), bxm(11, 0.12, 1.6, c, 0, -0.4, 0.8), bxm(3.2, 0.1, 0.9, c, 0, 0.2, -2.6), bxm(0.1, 1.2, 0.9, lam(0xc8281e), 0, 0.8, -2.7));
      this.planes.push({ obj: g, duster: true, cx: px + (Math.random() - 0.5) * 600, cz: pz + (Math.random() - 0.5) * 600, alt: gy0 + 14, r: 280, a: 0, sp: 0.18, ph: Math.random() * 6 }); this.group.add(g); return;
    }
    for (const t of tiles) for (const a of (t.spots && t.spots.airport) || []) ap = [a[0] + (t.tx - w.ox) * TS, a[1] + (t.ty - w.oy) * TS];
    if (ap) {
      const obj = tplMesh('plane'); const g = new THREE.Group(); g.add(obj); this.group.add(g);
      const gy = w.heightAt(ap[0], ap[1]) || py; this.planes.push({ obj: g, cx: ap[0], cz: ap[1], alt: gy + 220 + Math.random() * 120, r: 700 + Math.random() * 500, a: Math.random() * 6.28, sp: 0.06 }); return;
    }
    if (Math.random() < 0.4) { // airliner with a contrail
      const g = new THREE.Group(); g.add(bxm(4, 4, 38, lam(0xf0f0ec), 0, 0, 0), bxm(36, 0.6, 6, lam(0xf0f0ec), 0, 0, 2), bxm(12, 0.5, 3, lam(0xf0f0ec), 0, 0, -16));
      const trail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 1600), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false })); trail.position.z = -820; g.add(trail);
      const a = Math.random() * 6.28; this.planes.push({ obj: g, jet: true, x: px - Math.sin(a) * 9000, z: pz - Math.cos(a) * 9000, h: a, alt: 6000 + Math.random() * 2500 }); this.group.add(g);
    }
  }
  updatePlanes(dt, px, pz) {
    for (let i = this.planes.length - 1; i >= 0; i--) {
      const p = this.planes[i];
      if (p.balloon) { p.x += Math.sin(p.h) * 1.2 * dt; p.z += Math.cos(p.h) * 1.2 * dt; p.obj.position.set(p.x, p.alt + Math.sin(performance.now() / 4000) * 4, p.z); if (Math.hypot(p.x - px, p.z - pz) > 2500 || (ENV.hour ?? 12) > 11) this.removeAgent(this.planes, i); continue; }
      if (p.heli) { p.obj.userData.rot.rotation.y += dt * 30; p.a += p.sp * dt; p.r = Math.max(0, p.r - dt * 6); const x = p.cx + Math.cos(p.a) * p.r, z = p.cz + Math.sin(p.a) * p.r, gy = this.world.heightAt(p.cx, p.cz); const tgt = p.r < 30 ? (isNaN(gy) ? p.alt : gy + 0.9) : p.alt; p.y = (p.y ?? p.alt) + (tgt - (p.y ?? p.alt)) * Math.min(1, dt * 0.3); p.obj.position.set(x, p.y, z); p.obj.rotation.y = Math.atan2(-Math.sin(p.a), Math.cos(p.a)); if (p.r <= 0 && (p.land += dt) > 40 || Math.hypot(p.cx - px, p.cz - pz) > 3000) this.removeAgent(this.planes, i); continue; }
      if (p.duster) { p.a += p.sp * dt; const x = p.cx + Math.cos(p.a) * p.r, z = p.cz + Math.sin(p.a) * p.r * 0.35, gy = this.world.heightAt(x, z); p.obj.position.set(x, (isNaN(gy) ? p.alt : gy) + 10 + Math.max(0, Math.sin(p.a)) * 50, z); p.obj.rotation.set(0, Math.atan2(-Math.sin(p.a), Math.cos(p.a) * 0.35), 0); if (Math.hypot(p.cx - px, p.cz - pz) > 2500 || p.a > 40) this.removeAgent(this.planes, i); continue; }
      if (p.jet) { p.x += Math.sin(p.h) * 230 * dt; p.z += Math.cos(p.h) * 230 * dt; p.obj.position.set(p.x, p.alt, p.z); p.obj.rotation.y = p.h; if (Math.hypot(p.x - px, p.z - pz) > 12000) this.removeAgent(this.planes, i); continue; }
      if (Math.hypot(p.cx - px, p.cz - pz) > 3500) { this.removeAgent(this.planes, i); continue; }
      p.a += p.sp * dt; const x = p.cx + Math.cos(p.a) * p.r, z = p.cz + Math.sin(p.a) * p.r;
      p.obj.position.set(x, p.alt, z); p.obj.rotation.set(0, Math.atan2(-Math.sin(p.a), Math.cos(p.a)), 0); p.obj.rotateZ(-0.35);
    }
  }
  // ------------------------------------------------------------- fireworks over towns on July 3–5, fireflies on summer nights in the country
  updateFx(dt, px, pz, py, tm, near) {
    if (!this.fx) {
      const N = 900, pos = new Float32Array(N * 3).fill(-9999), colr = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
      const fw = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fw.frustumCulled = false; this.group.add(fw);
      const M = 260, fp = new Float32Array(M * 3), fc = new Float32Array(M * 3), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
      const ff = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); ff.frustumCulled = false; this.group.add(ff);
      this.fx = { fw, vel: new Float32Array(N * 4), next: 0, i: 0, ff, ffd: new Float32Array(M * 4), init: false };
    }
    const F = this.fx, m = ENV.month, d = ENV.day || new Date().getDate(), hr = ENV.hour ?? 12;
    // fireworks
    const show = m === 6 && d >= 3 && d <= 5 && hr > 21 && hr < 23.5 && near.some(t => t.urban);
    const P = F.fw.geometry.attributes.position.array, C = F.fw.geometry.attributes.color.array, V = F.vel;
    if (show && (F.next -= dt) < 0) {
      F.next = 0.8 + Math.random() * 2.5; const a = Math.random() * 6.28, dd = 350 + Math.random() * 400, cx = px + Math.sin(a) * dd, cz = pz + Math.cos(a) * dd, gy = this.world.heightAt(cx, cz), cy = (isNaN(gy) ? py : gy) + 120 + Math.random() * 60, c = new THREE.Color().setHSL(Math.random(), 1, 0.6);
      for (let q = 0; q < 90; q++) { const i = F.i++ % (P.length / 3), u = Math.random() * 2 - 1, th = Math.random() * 6.28, sp = 18 + Math.random() * 6, rr = Math.sqrt(1 - u * u); P[i * 3] = cx; P[i * 3 + 1] = cy; P[i * 3 + 2] = cz; V[i * 4] = rr * Math.cos(th) * sp; V[i * 4 + 1] = u * sp; V[i * 4 + 2] = rr * Math.sin(th) * sp; V[i * 4 + 3] = 2.2; C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
      if (this.onBoom) this.onBoom(Math.hypot(cx - px, cz - pz));
    }
    let any = false;
    for (let i = 0; i < P.length / 3; i++) { if (V[i * 4 + 3] <= 0) continue; any = true; V[i * 4 + 3] -= dt; V[i * 4 + 1] -= 6 * dt; for (let k = 0; k < 3; k++) { P[i * 3 + k] += V[i * 4 + k] * dt; V[i * 4 + k] *= 1 - dt * 0.8; } const f = Math.max(0, V[i * 4 + 3] / 2.2); C[i * 3] *= 0.995; C[i * 3 + 1] *= 0.995; C[i * 3 + 2] *= 0.995; if (V[i * 4 + 3] <= 0) P[i * 3 + 1] = -9999; }
    if (any || show) { F.fw.geometry.attributes.position.needsUpdate = true; F.fw.geometry.attributes.color.needsUpdate = true; }
    // fireflies
    const flies = m >= 5 && m <= 7 && ((hr > 20.6 && hr < 23.5)) && near.some(t => !t.urban) && !ENV.rain;
    F.ff.visible = flies;
    if (flies) {
      const fp = F.ff.geometry.attributes.position.array, fc = F.ff.geometry.attributes.color.array, D = F.ffd, n = fp.length / 3;
      for (let i = 0; i < n; i++) {
        if (!F.init || Math.hypot(fp[i * 3] - px, fp[i * 3 + 2] - pz) > 90) { const x = px + (Math.random() - 0.5) * 160, z = pz + (Math.random() - 0.5) * 160, gy = this.world.heightAt(x, z); if (this.world.coverAt(x, z) === 1) { fp[i * 3 + 1] = -9999; continue; } fp[i * 3] = x; fp[i * 3 + 2] = z; D[i * 4] = isNaN(gy) ? py : gy; D[i * 4 + 1] = Math.random() * 6.28; D[i * 4 + 2] = 0.5 + Math.random() * 2.5; }
        D[i * 4 + 1] += dt * 0.4; fp[i * 3] += Math.sin(D[i * 4 + 1] * 1.3) * dt * 0.4; fp[i * 3 + 2] += Math.cos(D[i * 4 + 1]) * dt * 0.4; fp[i * 3 + 1] = D[i * 4] + D[i * 4 + 2] + Math.sin(D[i * 4 + 1] * 2) * 0.4;
        const glow = Math.max(0, Math.sin(tm * 1.7 + i * 2.3) * 3 - 2); fc[i * 3] = glow * 0.85; fc[i * 3 + 1] = glow; fc[i * 3 + 2] = glow * 0.25;
      }
      F.init = true; F.ff.geometry.attributes.position.needsUpdate = true; F.ff.geometry.attributes.color.needsUpdate = true;
    }
  }
  // ------------------------------------------------------------- POIs near the player (local coords)
  nearbyPois(px, pz, r) {
    const w = this.world, [cx, cy] = w.center, out = [];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const t = w.get(cx + dx, cy + dy); if (!t || !t.poiList || !t.group) continue;
      const ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS;
      for (const p of t.poiList) { const d = Math.hypot(p.x + ox - px, p.z + oz - pz); if (d < r) out.push({ p, d, x: p.x + ox, z: p.z + oz }); }
    }
    return out.sort((a, b) => a.d - b.d);
  }
  allPois() {
    const w = this.world, out = [];
    for (const t of w.tiles.values()) if (t.poiList && t.group) { const ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS; for (const p of t.poiList) out.push({ p, x: p.x + ox, z: p.z + oz }); }
    return out;
  }
}
function disposeObj(o) { o.traverse(m => { if (m.geometry && !m.userData.shared && m.geometry !== WHEEL && m.geometry !== BEAM_GEO) m.geometry.dispose(); }); }

// floating name tags for businesses and places
class Labels {
  constructor(scene) { this.scene = scene; this.pool = []; this.cache = new Map(); this.group = new THREE.Group(); scene.add(this.group); }
  tex(text, color, sub) {
    const key = text + '|' + color + '|' + sub; if (this.cache.has(key)) return this.cache.get(key);
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 30px Archivo, system-ui, sans-serif', f2 = '22px Archivo, system-ui, sans-serif';
    x.font = f; const w1 = x.measureText(text).width; x.font = f2; const w2 = x.measureText(sub).width;
    c.width = Math.min(1024, Math.ceil(Math.max(w1, w2) + 40)); c.height = 86;
    x.fillStyle = 'rgba(14,26,30,.82)'; x.beginPath(); x.roundRect(0, 0, c.width, 76, 14); x.fill();
    x.fillStyle = color; x.fillRect(0, 0, 8, 76);
    x.fillStyle = '#fffaf0'; x.font = f; x.fillText(text, 20, 34); x.fillStyle = 'rgba(255,250,240,.75)'; x.font = f2; x.fillText(sub, 20, 63);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { w: c.width, h: c.height };
    this.cache.set(key, t); if (this.cache.size > 300) { const k = this.cache.keys().next().value; this.cache.get(k).dispose(); this.cache.delete(k); }
    return t;
  }
  show(items, heightAt) {
    while (this.pool.length < items.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, sizeAttenuation: false, transparent: true, fog: false })); s.center.set(0, 0); this.pool.push(s); this.group.add(s); }
    this.pool.forEach((s, i) => {
      const it = items[i]; s.visible = !!it; if (!it) return;
      const o2 = it.p.oh ? openNow(it.p.oh) : null, sub = it.p.sub || (it.p.cat + ' · ' + pretty(it.p.v) + (o2 ? ' · ' + o2.txt : ''));
      const t = this.tex(it.p.n, it.p.color, sub);
      if (s.material.map !== t) { s.material.map = t; s.material.needsUpdate = true; }
      const sc = it.p.big ? 0.0009 : 0.0007; s.scale.set(t.userData.w * sc, t.userData.h * sc, 1);
      const y = it.y ?? heightAt(it.x, it.z); s.position.set(it.x, (isNaN(y) ? 0 : y) + (it.p.big ? 30 : 9), it.z);
      s.material.opacity = Math.max(0.25, 1 - it.d / (it.p.big ? 4000 : 320));
    });
  }
}
