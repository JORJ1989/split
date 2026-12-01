// v4: real-world features from a second pass over the OpenStreetMap files (xtra/14/x/y.json.gz),
// famous landmarks placed at their real positions, and regional realism rules.
import * as THREE from './three.module.min.js';
import { TS, rnd, ENV, Hw, WLw, lonlatToTile } from './world.js';

const Q = 4096, q2m = v => v / Q * TS;
const col = h => new THREE.Color(h);
function part(geo, color, sway = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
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
const sph = (r, x = 0, y = 0, z = 0, ws = 10, hs = 8, ts = 0, tl = Math.PI) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts, tl).translate(x, y, z);
const lathe = (pts, s = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), s);
const WHITE = 0xfdfdfd, STONE = 0xd6d0c2, GRANITE = 0x8a8680, BRONZE = 0x4f6a5c, DARK = 0x2a2c2e, STEEL = 0x7d8185, CONC = 0xb8b4aa, WOOD = 0x6a4a2e, RED = 0xb8261e, GOLD = 0xd8b048;

// a standing human figure used for statues (about 2 m tall before scaling)
const figure = c => [part(bx(0.5, 0.9, 0.3, 0, 0.45, 0), c), part(bx(0.62, 0.8, 0.36, 0, 1.3, 0), c), part(sph(0.17, 0, 1.9, 0, 8, 6), c), part(bx(0.14, 0.7, 0.14, -0.4, 1.4, 0).rotateZ(0.2), c), part(bx(0.14, 0.75, 0.14, 0.42, 1.75, 0).rotateZ(-2.6).translate(0.25, 0.9, 0), c)];
export const T4 = {
  cool: T(part(lathe([[1, 0], [0.9, 0.2], [0.72, 0.5], [0.64, 0.72], [0.66, 0.88], [0.7, 1]], 28), CONC)),
  coolRim: T(part(lathe([[0.71, 0.97], [0.7, 1.0]], 28), 0x8a8680)),
  statue: T(part(bx(1.6, 2.2, 1.6, 0, 1.1, 0), GRANITE), part(bx(1.9, 0.25, 1.9, 0, 2.3, 0), GRANITE), ...figure(BRONZE).map(p => p).map(p => ({ ...p, pos: p.pos.map((v, i) => i % 3 === 1 ? v * 1.2 + 2.42 : v * 1.2) }))),
  bust: T(part(bx(0.6, 1.4, 0.6, 0, 0.7, 0), GRANITE), part(bx(0.55, 0.35, 0.3, 0, 1.55, 0), BRONZE), part(sph(0.2, 0, 1.92, 0, 8, 6), BRONZE)),
  obelisk: T(part(bx(2.4, 1, 2.4, 0, 0.5, 0), GRANITE), part(cyl(0.62, 0.95, 11, 4, 0, 6.5, 0).rotateY(Math.PI / 4), STONE), part(cone(0.66, 1.2, 4, 0, 12.6, 0).rotateY(Math.PI / 4), STONE)),
  warMem: T(part(bx(7, 1.8, 0.7, 0, 0.9, 0), 0x3a3836), part(bx(7.4, 0.15, 0.9, 0, 1.87, 0), 0x2a2826), part(bx(9, 0.1, 4, 0, 0.05, 1.6), CONC)),
  plaqueStone: T(part(new THREE.DodecahedronGeometry(0.8, 0).scale(1.2, 0.8, 0.9).translate(0, 0.5, 0), 0x8c8478), part(bx(0.6, 0.45, 0.04, 0, 0.75, 0.62).rotateX(-0.4), 0x6a5a2a)),
  cross: T(part(bx(0.35, 4, 0.35, 0, 2, 0), STONE), part(bx(1.8, 0.35, 0.35, 0, 3, 0), STONE), part(bx(1.2, 0.4, 1.2, 0, 0.2, 0), GRANITE)),
  column: T(part(bx(5, 3, 5, 0, 1.5, 0), STONE), part(cyl(1.6, 1.9, 40, 16, 0, 23, 0), 0xe8e4da), part(bx(4.2, 1.2, 4.2, 0, 43.6, 0), 0xe8e4da), ...figure(0xe8e4da).map(p => ({ ...p, pos: p.pos.map((v, i) => i % 3 === 1 ? v * 2.2 + 44.2 : v * 2.2) }))),
  marker: T(part(cyl(0.07, 0.07, 2.2, 6, 0, 1.1, 0), DARK)),
  cannon: T(part(cyl(0.16, 0.22, 2.4, 10, 0, 0, 0).rotateX(Math.PI / 2 - 0.06).translate(0, 1.15, 0.2), 0x3a4a3a), part(bx(0.5, 0.35, 2.4, 0, 0.65, -0.6).rotateX(0.35), 0x5a4030),
    part(new THREE.TorusGeometry(0.6, 0.06, 4, 14).rotateY(Math.PI / 2).translate(-0.45, 0.62, 0), 0x3a2a1a), part(new THREE.TorusGeometry(0.6, 0.06, 4, 14).rotateY(Math.PI / 2).translate(0.45, 0.62, 0), 0x3a2a1a), part(cyl(0.05, 0.05, 1, 4, 0, 0.62, 0).rotateZ(Math.PI / 2), DARK)),
  loco: T(part(cyl(0.85, 0.85, 7, 12, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 2.1, 0.8), 0x1a1a1c), part(bx(2.6, 2.6, 2.6, 0, 2.6, -3.6), 0x1a1a1c), part(bx(2.9, 0.2, 3, 0, 4, -3.6), 0x2a2a2a), part(cyl(0.3, 0.38, 1.3, 8, 0, 3.4, 3.6), 0x1a1a1c),
    part(sph(0.45, 0, 3, 1.2, 8, 6), 0x1a1a1c), part(bx(2.8, 0.5, 9.5, 0, 0.9, 0), 0x3a2a22), ...[-1, 1].flatMap(s => [2.6, 0.9, -0.8].map(z => part(cyl(0.75, 0.75, 0.2, 14, s * 1.05, 0.75, z).rotateZ(0), RED))).map(p => p),
    part(bx(1.2, 0.7, 0.3, 0, 2.2, 4.4), 0xd8c070), part(bx(3, 0.3, 12, 0, 0.15, 0), 0x5a4a3a)),
  plane: T(part(cyl(0.7, 0.4, 11, 10, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 4.2, 0), 0xb8bcc0), part(cone(0.7, 2, 10, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 4.2, 6.5), 0xb8bcc0), part(bx(10, 0.15, 2.4, 0, 4.1, 0.4), 0xb0b4b8),
    part(bx(4, 0.12, 1.2, 0, 4.3, -5), 0xb0b4b8), part(bx(0.12, 2.2, 1.6, 0, 5.3, -5), 0xb0b4b8), part(cyl(0.25, 0.4, 3.6, 8, 0, 1.8, 0), STEEL), part(bx(0.9, 0.5, 1.3, 0, 4.9, 3.3), 0x1f2f38)),
  tank: T(part(bx(3.4, 1.3, 6.6, 0, 1, 0), 0x4a5a3a), part(bx(2.2, 0.8, 2.8, 0, 2, -0.3), 0x4a5a3a), part(cyl(0.12, 0.14, 4, 8, 0, 0, 0).rotateX(Math.PI / 2).translate(0, 2.05, 2.8), 0x4a5a3a), part(bx(3.6, 0.8, 6.8, 0, 0.45, 0), 0x2a2a28)),
  caboose: T(part(bx(2.8, 2.6, 9, 0, 2.3, 0), 0xa82a1e), part(bx(1.6, 1.2, 2.6, 0, 4.2, 0), 0xa82a1e), part(bx(3, 0.2, 9.4, 0, 3.7, 0), 0x2a2a2a), part(bx(2.4, 0.8, 9, 0, 0.6, 0), DARK)),
  ship: T(part(bx(7, 3, 36, 0, 1.5, 0), 0x2a2420), part(bx(7.2, 0.4, 36, 0, 3.1, 0), 0xe8e0c8), ...[-10, 2, 12].map((z, i) => part(cyl(0.3, 0.4, 34 - i * 4, 6, 0, 3 + (34 - i * 4) / 2, z), 0x5a3a22)), ...[-10, 2, 12].flatMap(z => [12, 22].map(y => part(bx(14, 0.3, 0.3, 0, y, z), 0x5a3a22)))),
  fallRocks: T(...[[-3, 0, 1], [2.5, 0.2, 0.6], [0, -0.3, 1.4], [-1.5, 0.4, -0.5]].map(([x, z, s]) => part(new THREE.DodecahedronGeometry(s, 0).translate(x, s * 0.3, 2 + z), 0x6a645a))),
  arch: T(part(new THREE.TorusGeometry(10, 2.4, 6, 18, Math.PI).scale(1, 0.85, 0.7).translate(0, 0, 0), 0x9a7a5a), part(bx(6, 6, 6, -10.5, -1, 0), 0x8a6a4a), part(bx(6, 6, 6, 10.5, -1, 0), 0x8a6a4a)),
  cave: T(part(sph(6, 0, 0, 0, 12, 6, 0, Math.PI / 2).scale(1.2, 0.8, 1), 0x7a7266), part(new THREE.CircleGeometry(2.4, 12, 0, Math.PI).translate(0, 0, 4.9), 0x0a0908)),
  headframe: T(...[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([x, z]) => part(cyl(0.18, 0.22, 18, 4, x * 0.7, 9, z * 0.7), 0x5a4a3a)), ...[5, 10, 15].map(y => part(bx(3.2, 0.2, 3.2, 0, y, 0), 0x5a4a3a)),
    part(new THREE.TorusGeometry(1.6, 0.12, 4, 16).translate(0, 18.5, 0), 0x3a3a3a), part(bx(2.8, 1.2, 2.8, 0, 0.6, 0), 0x4a4a48), part(cyl(0.18, 0.22, 20, 4, 0, 8.5, -6).rotateX(0.33), 0x5a4a3a)),
  scopeBase: T(part(bx(8, 1.4, 8, 0, 0.7, 0), CONC), ...[-1, 1].map(s => part(bx(1.4, 14, 3, s * 5, 7.5, 0), 0xe8e8e4)), part(bx(11, 1.4, 3, 0, 14, 0), 0xe8e8e4)),
  scopeDish: T(part(sph(1, 0, 0, 0, 24, 6, 0, 0.62).scale(1, 0.55, 1).rotateX(Math.PI), 0xf2f2ee), part(cyl(0.02, 0.02, 0.9, 4, 0, -0.45, 0), 0xe8e8e4), part(cyl(0.05, 0.05, 0.08, 6, 0, -0.9, 0), 0xe8e8e4)),
  mill: T(part(bx(8, 6, 10, 0, 3, 0), 0x8a6a4a), part(cone(7.5, 3, 4, 0, 7.5, 0).rotateY(Math.PI / 4).scale(1, 1, 1.35), 0x4a3a32), part(bx(1.6, 2.2, 0.1, 0, 1.1, 5.05), 0x3a2a1e), part(bx(1.2, 1.2, 0.1, -2.4, 3.5, 5.05), 0x2a3038), part(bx(1.2, 1.2, 0.1, 2.4, 3.5, 5.05), 0x2a3038), part(bx(0.6, 0.6, 9, 4.6, 6.3, 0), 0x5a4a3a)),
  tollCanopy: T(part(bx(1, 0.9, 12, 0, 6.2, 0), 0xe8e4dc), part(bx(1.1, 0.25, 12.2, 0, 6.75, 0), 0x2a6a3a)),
  tollBooth: T(part(bx(1.6, 2.7, 3, 0, 1.55, 0), 0xe8e4dc), part(bx(1.62, 0.9, 2.2, 0, 2.2, 0), 0x2a3a48), part(bx(2.4, 0.3, 4, 0, 0.15, 0), 0xe8b830), part(cyl(0.12, 0.12, 6, 6, 0, 3, 0), STEEL)),
  rickhouse: T(part(bx(16, 18, 48, 0, 9, 0), 0x2e2c2a), part(cone(12, 3, 4, 0, 19.5, 0).rotateY(Math.PI / 4).scale(1, 1, 2.9), 0x3a3836), ...[3, 7, 11, 15].flatMap(y => [-16, -6, 4, 14].map(z => part(bx(16.1, 0.8, 1.2, 0, y, z), 0x5a5a58)))),
  barrels: T(...[[0, 0], [0.9, 0], [0.45, 0.8], [-0.9, 0], [-0.45, 0.8], [0, 1.6]].map(([x, y]) => part(cyl(0.42, 0.42, 1.0, 10, 0, 0, 0).rotateX(Math.PI / 2).translate(x, 0.42 + y * 1.0, 0), 0x7a4a2a))),
  farmstand: T(part(bx(6, 0.15, 3.5, 0, 2.6, 0), 0x7a5a3a), part(cone(4.4, 1, 4, 0, 3.2, 0).rotateY(Math.PI / 4).scale(1, 1, 0.6), 0x8a2a1e), ...[[-2.8, -1.6], [2.8, -1.6], [-2.8, 1.6], [2.8, 1.6]].map(([x, z]) => part(bx(0.18, 2.6, 0.18, x, 1.3, z), 0x6a4a2e)),
    ...[0xe07a1a, 0xc8281e, 0x5a8a2a, 0xe8c830, 0x8a3a6a].map((c, i) => part(bx(0.8, 0.4, 0.6, -2 + i, 0.85, 1.2), c)), part(bx(5.6, 0.1, 1.2, 0, 0.62, 1.2), 0x6a4a2e)),
  brewSilo: T(part(cyl(1.6, 1.6, 9, 12, 0, 5.5, 0), 0xc8ccd0), part(cone(1.65, 1.2, 12, 0, 10.6, 0), 0xc8ccd0), ...[-1, 1].flatMap(s => [-1, 1].map(t => part(cyl(0.1, 0.1, 1.2, 4, s * 1.1, 0.6, t * 1.1), STEEL)))),
  sculpture: T(part(bx(1.4, 0.6, 1.4, 0, 0.3, 0), CONC), part(new THREE.TorusKnotGeometry(0.9, 0.22, 48, 6).translate(0, 2.2, 0), WHITE)),
  obsTower: T(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(cyl(0.1, 0.16, 1, 4, x, 0.5, z), 0x6a5a48)), part(bx(3, 0.15, 3, 0, 1, 0), 0x6a5a48), part(bx(3, 0.06, 0.06, 0, 1.1, 1.5), 0x6a5a48), part(bx(3, 0.06, 0.06, 0, 1.1, -1.5), 0x6a5a48)),
  bellTower: T(part(bx(4.2, 1, 4.2, 0, 0.5, 0), 0x9a5a44), part(bx(3.6, 0.78, 3.6, 0, 0.39 + 0.5, 0), 0x9a5a44), part(bx(3.7, 0.1, 3.7, 0, 0.84, 0), 0x2a2a2a), part(cone(2.8, 0.5, 4, 0, 1.1, 0).rotateY(Math.PI / 4), 0x3a4a4a)),
  gazebo: T(part(cyl(4, 4, 0.8, 8, 0, 0.4, 0), 0xe8e4dc), ...[0, 1, 2, 3, 4, 5, 6, 7].map(k => part(bx(0.2, 3, 0.2, Math.cos(k * 0.785) * 3.6, 2.3, Math.sin(k * 0.785) * 3.6), WHITE)), part(cone(4.6, 2.2, 8, 0, 4.9, 0), 0x3a5a4a), part(cyl(0.2, 0.2, 0.8, 6, 0, 6.3, 0), WHITE)),
  speedCam: T(part(cyl(0.1, 0.12, 4, 6, 0, 2, 0), STEEL), part(bx(0.5, 0.6, 0.8, 0, 4.1, 0), 0x3a3a3a), part(bx(0.4, 0.3, 0.05, 0, 4.1, 0.42), 0x111111)),
  bump: T(part(bx(1, 0.08, 3.4, 0, 0.04, 0), 0x3a3a3a), ...[-1, 0, 1].map(z => part(bx(1.01, 0.09, 0.4, 0, 0.045, z * 1.1), 0xe8c830))),
  bigCross: T(part(bx(0.5, 9, 0.5, 0, 4.5, 0), WHITE), part(bx(4, 0.5, 0.5, 0, 6.5, 0), WHITE)),
  clockPost: T(part(cyl(0.12, 0.2, 4.2, 8, 0, 2.1, 0), 0x1a1a1c), part(bx(0.9, 0.9, 0.9, 0, 4.6, 0), 0x1a1a1c), part(cone(0.55, 0.5, 4, 0, 5.3, 0).rotateY(Math.PI / 4), 0x1a1a1c), ...[0, 1, 2, 3].map(k => part(new THREE.CircleGeometry(0.36, 14).translate(0, 4.6, 0.46).rotateY(k * Math.PI / 2), 0xf4f0e4))),
  stadLight: T(part(cyl(0.35, 0.5, 34, 6, 0, 17, 0), 0x9a9ea2), part(bx(6, 3.4, 0.6, 0, 35, 0), 0x6a6e72)),
  stadLamp: T(part(bx(5.6, 3.0, 0.1, 0, 35, 0.36), WHITE)),
  pin: T(part(cyl(0.02, 0.02, 2.2, 4, 0, 1.1, 0), WHITE), part(bx(0.02, 0.35, 0.5, 0, 1.95, 0.25), 0xe8c830)),
  teeBox: T(part(sph(0.12, -1.2, 0.1, 0, 6, 4), 0x2a5ac8), part(sph(0.12, 1.2, 0.1, 0, 6, 4), 0x2a5ac8)),
  tankw: T(part(cyl(1, 1, 1, 24, 0, 0.5, 0), 0xe8e8e4), part(cyl(1.01, 1.01, 0.04, 24, 0, 1, 0), 0xb8bcc0), part(cyl(1, 0.15, 0.06, 24, 0, 1.03, 0), 0xd8dcde)),
  panelRow: T(part(bx(1, 0.06, 2.2, 0, 0, 0).rotateX(-0.45).translate(0, 1.4, 0), 0x1c2a44), part(bx(0.06, 1.2, 0.06, 0, 0.6, 0.5), STEEL), part(bx(0.06, 1.8, 0.06, 0, 0.9, -0.5), STEEL)),
  lockGate: T(part(bx(1.2, 6, 14, 0, 0, 0), 0x3a3e42), part(bx(1.4, 0.3, 14.2, 0, 3.1, 0), 0xe8c830)),
  boulder: T(part(new THREE.DodecahedronGeometry(1, 0), 0x8a8478)),
  ballDiamond: T(part(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), 0xb8865a)),
  base: T(part(bx(0.4, 0.08, 0.4, 0, 0.04, 0), WHITE)),
  backstop: T(...[-6, -3, 0, 3, 6].map(x => part(cyl(0.05, 0.05, 6, 4, x, 3, 0), STEEL)), part(bx(12, 6, 0.03, 0, 3, 0), 0x9aa0a4)),
  goal: T(part(cyl(0.06, 0.06, 2.4, 6, -3.6, 1.2, 0), WHITE), part(cyl(0.06, 0.06, 2.4, 6, 3.6, 1.2, 0), WHITE), part(cyl(0.06, 0.06, 7.3, 6, 0, 2.4, 0).rotateZ(Math.PI / 2).translate(0, 0, 0), WHITE), part(bx(7.3, 2.4, 0.02, 0, 1.2, -1.5), 0xe8e8e8)),
  hoop: T(part(cyl(0.07, 0.07, 3.5, 6, 0, 1.75, 0), STEEL), part(bx(1.8, 1.05, 0.05, 0, 3.4, 0.6), WHITE), part(new THREE.TorusGeometry(0.23, 0.02, 4, 12).rotateX(Math.PI / 2).translate(0, 3.05, 0.9), 0xe85a1a)),
  net: T(part(cyl(0.04, 0.04, 1.07, 6, -6.4, 0.53, 0), STEEL), part(cyl(0.04, 0.04, 1.07, 6, 6.4, 0.53, 0), STEEL), part(bx(12.8, 0.9, 0.02, 0, 0.55, 0), 0x2a2a2a), part(bx(12.8, 0.07, 0.03, 0, 1.0, 0), WHITE)),
  grandstand: T(...[0, 1, 2, 3, 4, 5].map(i => part(bx(1, 0.5, 0.9, 0, 0.25 + i * 0.5, -i * 0.9), i % 2 ? 0x9aa0a4 : 0x8a9094)), part(bx(1, 3.6, 0.15, 0, 1.8, -5.2), 0x6a6e72)),
  // landmarks
  domeDrum: T(part(cyl(1, 1, 1, 32, 0, 0.5, 0), 0xe8e2d4), ...Array.from({ length: 20 }, (_, k) => part(cyl(0.045, 0.045, 0.82, 6, Math.cos(k * 0.314) * 1.06, 0.45, Math.sin(k * 0.314) * 1.06), 0xf4f0e8)), part(cyl(1.12, 1.12, 0.08, 32, 0, 0.92, 0), 0xe8e2d4), part(cyl(1.12, 1.12, 0.08, 32, 0, 0.04, 0), 0xe8e2d4)),
  dome: T(part(sph(1, 0, 0, 0, 32, 12, 0, Math.PI / 2), WHITE), ...Array.from({ length: 16 }, (_, k) => part(sph(1.01, 0, 0, 0, 2, 12, 0, Math.PI / 2).rotateY(k * 0.3927).scale(1, 1, 1), 0xb89a40)).slice(0, 0)),
  lantern: T(part(cyl(0.22, 0.24, 0.5, 12, 0, 0.25, 0), 0xe8e2d4), part(sph(0.24, 0, 0.5, 0, 12, 6, 0, Math.PI / 2), WHITE), part(cyl(0.02, 0.05, 0.35, 6, 0, 0.9, 0), WHITE)),
  cupola: T(part(cyl(1, 1, 1, 24, 0, 0.5, 0), 0xe0d8c8), part(cyl(1.08, 1.08, 0.12, 24, 0, 1.0, 0), 0xc8c0b0), ...Array.from({ length: 16 }, (_, k) => part(bx(0.2, 0.55, 0.04, 0, 0.55, 0).translate(0, 0, 1.005).rotateY(k * 0.3927), 0x3a3e44))),
  bat: T(part(cyl(0.9, 1.6, 30, 16, 0, 15, 0), 0x2a1e16), part(cyl(0.5, 0.9, 6, 12, 0, -2.5, 0), 0x2a1e16), part(cyl(1.0, 1.0, 0.8, 16, 0, -5.8, 0), 0x2a1e16)),
  star: T(...[0, 1, 2, 3, 4].map(k => part(bx(1.1, 13, 1.1, 0, 6.5, 0).rotateZ(k * Math.PI * 2 / 5), 0xf8f8f0)), ...[0, 1, 2, 3, 4].map(k => part(bx(0.5, 12, 0.5, 0, -6, 0).rotateZ(k * Math.PI * 2 / 5 + Math.PI / 5), 0x8a8e92))),
  starFrame: T(...[-1, 1].map(s => part(bx(0.6, 27, 0.6, s * 6, 13.5, -1), 0x7d8185)), ...[4, 12, 20].map(y => part(bx(13, 0.4, 0.4, 0, y, -1), 0x7d8185))),
  fin: T(part(new THREE.BoxGeometry(1, 1, 1, 8, 1, 1).translate(0, 0.5, 0), 0xb8ae9a)),
  basketHandle: T(part(new THREE.TorusGeometry(1, 0.045, 6, 24, Math.PI), 0x7a5a32)),
  fortWall: T(part(bx(1, 1, 1, 0, 0.5, 0), 0x9a6a4a), part(bx(1.02, 0.25, 1.15, 0, 1.0, 0), 0x5a8a3a)),
  fortFlag: T(part(cyl(0.18, 0.25, 27, 8, 0, 13.5, 0), WHITE)),
  screwpile: T(...[0, 1, 2, 3, 4, 5].map(k => part(cyl(0.18, 0.18, 9, 5, Math.cos(k * 1.047) * 4, 4.5, Math.sin(k * 1.047) * 4), 0x3a3a3a)), part(cyl(5, 5, 0.5, 6, 0, 9, 0), 0x3a3a3a), part(cyl(4.4, 4.4, 4, 6, 0, 11.2, 0), WHITE),
    part(cone(5, 3, 6, 0, 14.7, 0), 0xa82a1e), part(cyl(1.1, 1.1, 2.2, 8, 0, 17, 0), 0x1a1a1a), part(cone(1.3, 1, 8, 0, 18.6, 0), 0xa82a1e)),
  pinnacle: T(part(cyl(0.05, 0.55, 6, 4, 0, 3, 0).rotateY(Math.PI / 4), 0x9fb8cc)),
  gothic: T(part(cyl(0.2, 0.9, 7, 4, 0, 3.5, 0).rotateY(Math.PI / 4), 0xc8bc9c)),
  fountainBasin: T(part(cyl(18, 18, 0.8, 32, 0, 0.4, 0), 0xc8c4bc), part(cyl(17, 17, 0.82, 32, 0, 0.41, 0), 0x4a7a8a)),
  mothman: T(part(bx(1.2, 1, 1.2, 0, 0.5, 0), GRANITE), ...figure(0xb8bcc0).map(p => ({ ...p, pos: p.pos.map((v, i) => i % 3 === 1 ? v * 1.9 + 1 : v * 1.9) })), part(bx(4.6, 2.6, 0.08, 0, 4.2, -0.4), 0xa8acb0), part(sph(0.08, -0.1, 4.75, 0.3, 6, 4), 0xff1010), part(sph(0.08, 0.1, 4.75, 0.3, 6, 4), 0xff1010)),
};

// ---------------------------------------------------------------- landmarks: real positions, hand-built models
// [name, lon, lat, kind, options]
export const LANDMARKS = [
  ['West Virginia State Capitol', -81.61226, 38.33631, 'capitol', { base: 22, r: 15, drum: 16, dome: 'gold' }],
  ['Pennsylvania State Capitol', -76.88374, 40.26439, 'capitol', { base: 28, r: 16, drum: 14, dome: 'green' }],
  ['Kentucky State Capitol', -84.8754, 38.18671, 'capitol', { base: 20, r: 11, drum: 12, dome: 'white' }],
  ['Ohio Statehouse', -82.99912, 39.96142, 'cupola', { base: 17, r: 10, h: 18 }],
  ['Robert C. Byrd Green Bank Telescope', -79.83973, 38.4332, 'gbt', { d: 100 }],
  ['Seneca Rocks', -79.36759, 38.83348, 'fin', { len: 300, h: 55, ry: 0.35 }],
  ['Fort McHenry', -76.5798, 39.2632, 'fort', { r: 55 }],
  ['Washington Monument (Baltimore)', -76.61569, 39.29763, 'column', { s: 1.25 }],
  ['Thomas Point Shoal Light', -76.43591, 38.89898, 'screwpile', {}],
  ["Perry's Victory Monument", -82.8113, 41.65411, 'column', { s: 2.3, doric: true }],
  ['Mill Mountain Star', -79.9325, 37.2513, 'star', {}],
  ['Longaberger Basket Building', -82.351, 40.0644, 'basket', { w: 58, d: 38 }],
  ['Point State Park Fountain', -80.0122, 40.4418, 'fountain', {}],
  ['Louisville Slugger Bat', -85.7636, 38.2572, 'bat', {}],
  ['Cathedral of Learning', -79.95319, 40.44432, 'crown', { r: 22, kind: 'gothic' }],
  ['PPG Place', -80.0036, 40.4397, 'crown', { r: 30, kind: 'glass' }],
  ['Mothman Statue', -82.13852, 38.84257, 'mothman', {}],
];
// Pittsburgh's bridges are painted Aztec gold
const PGH = (lon, lat) => lon > -80.06 && lon < -79.93 && lat > 40.42 && lat < 40.48;

// ---------------------------------------------------------------- shared materials
export const PM4 = {
  fall: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: ENV.time },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uTime;varying vec2 vUv;float h(float n){return fract(sin(n)*43758.5);}void main(){float c=floor(vUv.x*40.);float s=fract(vUv.y*3.+uTime*(1.2+h(c)*0.8)+h(c*1.7));float a=0.55+0.4*smoothstep(0.2,1.,s);gl_FragColor=vec4(mix(vec3(0.75,0.85,0.9),vec3(1.),s),a*(0.7+0.3*h(c)));}' }),
  plume: new THREE.MeshLambertMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.5, depthWrite: false }),
  mist: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }),
  starLit: new THREE.MeshBasicMaterial({ color: 0xf8f8f0 }),
  stadLit: new THREE.MeshBasicMaterial({ color: 0x777777 }),
  flat: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  jet: new THREE.MeshLambertMaterial({ color: 0xeef4f8, transparent: true, opacity: 0.7, depthWrite: false }),
};
export function update3(night) {
  PM4.starLit.color.setScalar(0.55 + night * 0.45);
  PM4.stadLit.color.setScalar(0.45 + night * 0.55);
}
const texCache = new Map();
function textTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t);
  if (texCache.size > 300) { const k = texCache.keys().next().value; texCache.get(k).dispose(); texCache.delete(k); }
  return t;
}
function wrap(x, s, maxW) { const out = []; let line = ''; for (const w of s.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
// state-style historical marker plates: PA blue and gold, VA silver and black, others dark with gold
function markerTex(title, st) {
  const sty = { PA: ['#1d3f8a', '#f2c21a'], VA: ['#c8ccd0', '#111111'], KY: ['#1f5a3a', '#e8d48a'], OH: ['#2a4a7a', '#f0e8c8'], MD: ['#2a2a2a', '#e8c860'], WV: ['#24427a', '#f0f0f0'] }[st] || ['#3a2a1e', '#e8c860'];
  return textTex('mk|' + st + '|' + title, 256, 192, (x, w, h) => {
    x.fillStyle = sty[0]; x.fillRect(0, 0, w, h); x.strokeStyle = sty[1]; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = sty[1]; x.textAlign = 'center'; x.font = '800 26px Archivo, sans-serif';
    const L = wrap(x, title.toUpperCase(), w - 40).slice(0, 4); L.forEach((l, i) => x.fillText(l, w / 2, h / 2 - (L.length - 1) * 15 + i * 30 + 9));
  });
}
function numTex(s) { return textTex('rw|' + s, 128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f4f4f0'; x.textAlign = 'center'; x.font = '800 96px Archivo, sans-serif'; x.fillText(s, w / 2, 100); }); }
const HELI = () => textTex('heli', 128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#f4f4f0'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); x.fillStyle = '#f4f4f0'; x.font = '800 80px Archivo'; x.textAlign = 'center'; x.fillText('H', 64, 92); });
function muralTex(seed) {
  const k = Math.floor(seed * 6) % 6;
  return textTex('mural|' + k, 256, 128, (x, w, h) => {
    const pal = [['#f2a65a', '#e85a4f', '#4a8ab8', '#2a4a6a', '#f4e8c8'], ['#5ac8a8', '#2a6a8a', '#f2d24a', '#e86a8a', '#1a2a3a'], ['#8ac85a', '#3a7a3a', '#c8a85a', '#5a8ac8', '#f0f0e0'], ['#e8c04a', '#c8402a', '#3a3a6a', '#7ab8d8', '#f8f0e0'], ['#d86a9a', '#6a4aa8', '#f2c24a', '#2a8a8a', '#fff8ea'], ['#4ab8e8', '#e8e8e8', '#e85a2a', '#2a3a2a', '#f8d84a']][k];
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, pal[2]); g.addColorStop(1, pal[4]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = pal[0]; x.beginPath(); x.arc(180, 40, 22, 0, 7); x.fill();
    for (let r = 0; r < 3; r++) { x.fillStyle = pal[[3, 1, 0][r]]; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, 70 + r * 18 - Math.abs(Math.sin(i * 1.3 + r * 2 + k)) * (40 - r * 10)); x.lineTo(w, h); x.fill(); }
    x.fillStyle = pal[4]; x.font = '800 22px Archivo'; x.fillText(['ALMOST HEAVEN', 'HOMETOWN PRIDE', 'RIVER CITY', 'MAIN STREET', 'MOUNTAIN STRONG', 'HELLO FROM HERE'][k], 14, 30);
  });
}
const flatMat = new Map();
function flatTexMat(tex) { let m = flatMat.get(tex); if (!m) flatMat.set(tex, m = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); return m; }
const PLANE1 = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

// ---------------------------------------------------------------- geometry helpers
const pip = (pts, x, z) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };
const centroid = pts => { let x = 0, z = 0; const n = pts.length - (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? 1 : 0); for (let i = 0; i < n; i++) { x += pts[i][0]; z += pts[i][1]; } return [x / n, z / n]; };
const bbox = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
const plen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
function longAxis(pts) { let best = 0, a = 0; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], L = Math.hypot(dx, dz); if (L > best) { best = L; a = Math.atan2(dx, dz); } } return a; }
function resample(pts, step) {
  const out = [pts[0]]; let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = step - carry;
    while (d < L) { out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); d += step; }
    carry = L - (d - step);
  }
  out.push(pts[pts.length - 1]); return out;
}
const decodePts = arr => { const o = []; for (let i = 0; i < arr.length; i += 2) o.push([q2m(arr[i]), q2m(arr[i + 1])]); return o; };

// ---------------------------------------------------------------- main pass, called for every near tile after decorateMore
export function decorateV4(c) {
  const { life, t, w, grp, P, SW, GL, H, inBld, nearRoad, inside, addSign, r1, rng, R, anim, segNear, makePerson, animatePerson, flagAt } = c;
  const F = new (c.newBatch().constructor)(), STAR = new (c.newBatch().constructor)(), STADL = new (c.newBatch().constructor)();
  const night = ENV.night || 0, m = ENV.month, winter = m <= 2 || m === 11;
  const ox = (t.tx - w.ox) * TS, oz = (t.ty - w.oy) * TS;
  const WL = (x, z) => WLw(w, t, x, z);
  let nSigns = 0; const sign = (...a) => nSigns++ < 30 ? addSign(...a) : null;
  const poi = (x, z, n, cat, color, sub, v = 'x4') => { if (n && t.poiList) t.poiList.push({ x, z, c: '', v, n, ex: null, cat, color, tile: t, sub }); };
  // polygon fill that follows the ground: triangulated when small, rasterised in cells when large
  const tri = (B, a, b, cc, color) => B.quad(a, b, cc, cc, color);
  function fill(B, pts, lift, color, maxCells = 900) {
    if (pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
    if (pts.length < 3) return;
    const [x0, z0, x1, z1] = bbox(pts), dim = Math.max(x1 - x0, z1 - z0);
    if (dim < 70) {
      let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); } catch (e) { return; }
      const ys = pts.map(p => H(p[0], p[1]) + lift); if (ys.some(y => y !== y)) return;
      for (const [a, b, cc] of tris) tri(B, [pts[a][0], ys[a], pts[a][1]], [pts[b][0], ys[b], pts[b][1]], [pts[cc][0], ys[cc], pts[cc][1]], color);
      return;
    }
    const s = Math.max(3, dim / Math.sqrt(maxCells)), nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const xa = x0 + i * s, za = z0 + j * s; if (!pip(pts, xa + s / 2, za + s / 2)) continue;
      const y00 = H(xa, za) + lift, y10 = H(xa + s, za) + lift, y01 = H(xa, za + s) + lift, y11 = H(xa + s, za + s) + lift;
      if (y00 !== y00) continue; B.quad([xa, y00, za], [xa + s, y10, za], [xa, y01, za + s], [xa + s, y11, za + s], color);
    }
  }
  // ribbon along a polyline: width w0 centred on the line (offset shifts it sideways)
  function strip(B, pts, wid, color, yOf, off = 0) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue;
      const nx = -dz / L, nz = dx / L, ya = yOf(a, i), yb = yOf(b, i + 1);
      const l0 = off - wid / 2, l1 = off + wid / 2;
      B.quad([a[0] + nx * l0, ya, a[1] + nz * l0], [a[0] + nx * l1, ya, a[1] + nz * l1], [b[0] + nx * l0, yb, b[1] + nz * l0], [b[0] + nx * l1, yb, b[1] + nz * l1], color);
    }
  }
  function wall(B, pts, yTop, yBot, color) {
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; B.quad([a[0], yBot(a), a[1]], [b[0], yBot(b), b[1]], [a[0], yTop(a), a[1]], [b[0], yTop(b), b[1]], color); }
  }
  const flatSign = (tex, x, y, z, sx, sz, ry) => { const mm = new THREE.Mesh(PLANE1, flatTexMat(tex)); mm.userData.shared = true; mm.position.set(x, y, z); mm.scale.set(sx, 1, sz); mm.rotation.y = ry; grp.add(mm); return mm; };
  const st = t.state || 'WV';
  const X = t.x4 || [];
  let nCoaster = 0, nPanel = 0, nPool = 0, nPier = 0, nMural = 0, nMem = 0;
  const C = { asphalt: col(0x3a3a3c), conc: col(0x9a9890), white: col(0xf0f0ea), yellow: col(0xe8b830), red: col(0x9a3a2e), dirt: col(0x8a6a4a), sand: col(0xe2d6aa), green: col(0x4e9a3c), fair: col(0x68a848), tee: col(0x5aa040), pool: col(0x3ab0d8), cover: col(0x2a4a6a), coping: col(0xd8d4c8), court: col(0x3a6a8a), court2: col(0x6a8a4a), turf: col(0x3e8a34), track: col(0xa84a3a), panel: col(0x1c2a44), wood: col(0x7a6248), rock: col(0x8a8274), water: col(0x2f6a7a), land: col(0x8a7a5a), apron: col(0x8e8c86) };
  for (const f of X) {
    const k = f[0];
    if (!Array.isArray(f[1])) {
      // ---- point features
      const x = q2m(f[1]), z = q2m(f[2]); if (!inside(x, z)) continue;
      const y = H(x, z); if (y !== y) continue;
      const r = segNear(t, x, z, 60, null), face = r ? Math.atan2(r.x - x, r.z - z) : rng(f[1]) * 6;
      switch (k) {
        case 'cool': {
          const rad = f[4] > 5 ? f[4] : 38, h = f[3] > 20 ? f[3] : rad * 2.7;
          P.add(T4.cool, x, y - 1, z, 0, rad, h, null, rad); P.add(T4.coolRim, x, y - 1, z, 0, rad, h, null, rad);
          plume(x, y + h, z, rad * (winter ? 1.1 : 0.75)); poi(x, z, f[5] || 'Cooling tower', 'Industry', '#8a8e92', 'Power station cooling tower');
          break;
        }
        case 'mem': {
          if (nMem++ > 40) break;
          const ty = f[3], tpl = ty === 'statue' || ty === 'sculpture' ? T4.statue : ty === 'bust' ? T4.bust : ty === 'obelisk' || ty === 'monument' ? T4.obelisk : ty === 'war_memorial' ? T4.warMem : ty === 'cross' ? T4.cross : ty === 'ghost_bike' || ty === 'stolperstein' || ty === 'bench' ? null : T4.plaqueStone;
          if (tpl && !inBld(x, z) && !nearRoad(x, z, 1.5)) { P.add(tpl, x, y, z, face, ty === 'monument' ? 1.5 : 1); if (ty === 'war_memorial' && flagAt) flagAt(x + Math.sin(face + 1.6) * 6, y, z + Math.cos(face + 1.6) * 6, 1); }
          poi(x, z, f[4] || 'Memorial', 'Memorial', '#9a8a6a', f[5] ? '“' + f[5].slice(0, 70) + (f[5].length > 70 ? '…”' : '”') : 'Memorial · ' + ty.replace(/_/g, ' '));
          break;
        }
        case 'mark': {
          if (nearRoad(x, z, 0.8) || inBld(x, z)) break;
          P.add(T4.marker, x, y, z, 0, 1); sign(markerTex(f[3] || 'Historical Marker', st), 1.3, 0.98, x, y + 2.25, z, face);
          poi(x, z, f[3] || 'Historical marker', 'Historical marker', '#c8a040', f[4] ? f[4].slice(0, 80) + (f[4].length > 80 ? '…' : '') : 'Roadside history');
          break;
        }
        case 'cannon': if (!nearRoad(x, z, 1)) P.add(T4.cannon, x, y, z, face + Math.PI, 1); break;
        case 'display': { const tp = { locomotive: T4.loco, aircraft: T4.plane, tank: T4.tank, railway_car: T4.caboose, ship: T4.ship }[f[3]]; if (tp && !inBld(x, z)) { const yy = f[3] === 'ship' ? (WL(x, z) === WL(x, z) ? WL(x, z) - 1 : y) : y; P.add(tp, x, yy, z, face + Math.PI / 2, 1); } poi(x, z, f[4] || 'On display', 'Sights', '#6a7a8a', 'Historic ' + f[3].replace('_', ' ')); break; }
        case 'fall': waterfall(x, z, y, f[3] || (/cumberland/i.test(f[4]) ? 20 : 7), /cumberland/i.test(f[4]) ? 38 : 8 + rng(f[1]) * 6, f[4]); break;
        case 'arch': P.add(T4.arch, x, y + 1, z, rng(f[1]) * 6, 0.8 + rng(f[2]) * 0.6); poi(x, z, f[3] || 'Natural arch', 'Nature', '#8a6a4a', 'Sandstone arch'); break;
        case 'cave': P.add(T4.cave, x, y - 0.5, z, face, 1); poi(x, z, f[3] || 'Cave', 'Nature', '#5a4a3a', 'Cave entrance'); break;
        case 'adit': if (c.T2 && c.T2.portal) P.add(c.T2.portal, x, y, z, face, 1); poi(x, z, f[3] || 'Mine entrance', 'Industry', '#4a4a48', 'Mine adit'); break;
        case 'shaft': P.add(T4.headframe, x, y, z, rng(f[1]) * 6, 1); poi(x, z, f[3] || 'Mine shaft', 'Industry', '#4a4a48', 'Headframe'); break;
        case 'scope': telescope(x, y, z, Math.min(110, Math.max(6, f[3])), rng(f[1]) * 6); poi(x, z, f[4] || 'Telescope', 'Science', '#e8e8e4', 'Radio telescope'); break;
        case 'mill': millAt(x, y, z, face); poi(x, z, f[3] || 'Mill', 'Sights', '#8a6a4a', 'Historic mill'); break;
        case 'toll': if (r) tollPlaza(r, f[3]); break;
        case 'distillery': distillery(x, z, f[3]); break;
        case 'winery': case 'brewery': {
          if (!inBld(x + 8, z + 8) && !nearRoad(x + 8, z + 8, 2)) { if (k === 'brewery') P.add(T4.brewSilo, x + 8, H(x + 8, z + 8), z + 8, 0, 1); P.add(T4.barrels, x + 8, H(x + 8, z + 8), z + 12, face, 1); }
          poi(x, z, f[3] || (k === 'winery' ? 'Winery' : 'Brewery'), 'Food & drink', k === 'winery' ? '#7a2a4a' : '#c8902a', k === 'winery' ? 'Winery · tasting room' : 'Craft brewery'); break;
        }
        case 'farmstand': if (r && !inBld(x, z)) { const fx = x + (r.x - x) * 0.4, fz = z + (r.z - z) * 0.4; if (!nearRoad(fx, fz, 2)) P.add(T4.farmstand, fx, H(fx, fz), fz, face, 1); } poi(x, z, f[3] || 'Farm market', 'Shop', '#5a8a2a', 'Farm stand · local produce'); break;
        case 'art': {
          const ty = f[3];
          if (ty === 'mural') muralAt(x, z, f[1] * 0.37 + f[2] * 0.11);
          else if (!inBld(x, z) && !nearRoad(x, z, 1.5)) {
            if (/mothman/i.test(f[4] || '')) P.add(T4.mothman, x, y, z, face, 1);
            else P.add(ty === 'bust' ? T4.bust : ty === 'sculpture' ? T4.sculpture : T4.statue, x, y, z, face, 1, 1, ty === 'sculpture' ? col([0xc8402a, 0x2a6ac8, 0xe8b830, 0xd8d8d8][f[1] % 4]) : null);
          }
          poi(x, z, f[4] || 'Public art', 'Sights', '#c85a8a', 'Artwork · ' + ty); break;
        }
        case 'otower': {
          if (inBld(x, z)) break; const ty = f[3], h = f[4] > 4 ? f[4] : ty === 'observation' ? 18 : 14;
          if (ty === 'observation' || ty === 'watchtower' || ty === 'fire') { if (c.T2 && c.T2.lookout && ty === 'fire') P.add(c.T2.lookout, x, y, z, 0, h / 26); else { P.add(T4.obsTower, x, y, z, 0, 1, h); P.add(T4.obsTower, x, y + h * 0.5, z, 0.2, 0.9, h * 0.5); } }
          else P.add(T4.bellTower, x, y, z, face, 1, h);
          poi(x, z, f[5] || 'Tower', 'Sights', '#8a7a6a', ty.replace('_', ' ') + ' tower'); break;
        }
        case 'gazebo': if (!inBld(x, z) && !nearRoad(x, z, 2)) P.add(T4.gazebo, x, y, z, 0, 1); break;
        case 'cam': if (!nearRoad(x, z, 0.3)) P.add(T4.speedCam, x, y, z, face, 1); break;
        case 'bump': if (r && r.d < 3) P.add(T4.bump, r.x, H(r.x, r.z) + 0.02, r.z, Math.atan2(r.dx || 0, r.dz || 1), 1, 1, null, Math.max(1, r.hw * 0.62)); break;
        case 'xcross': P.add(T4.bigCross, x, y, z, face, 1); break;
        case 'clock': if (!nearRoad(x, z, 0.5)) P.add(T4.clockPost, x, y, z, face, 1); break;
      }
      continue;
    }
    // ---- line and area features
    const pts = decodePts(f[1]); if (pts.length < 2) continue;
    const [cx, cz] = centroid(pts); if (!(cx > -400 && cz > -400 && cx < TS + 400 && cz < TS + 400)) continue;
    switch (k) {
      case 'coaster': if (nCoaster++ < 8) coaster(pts, f[2], f[3]); break;
      case 'incline': incline(pts, f[2]); break;
      case 'bstruct': bridgeStructure(pts, f[2], f[3], f[4]); break;
      case 'cliff': { const h = f[2] > 2 ? f[2] : 10; const p2 = resample(pts, 6); wall(P, p2, p => H(p[0], p[1]) + 1.5, p => H(p[0], p[1]) - h, C.rock); for (let i = 0; i < p2.length; i += 3) { const p = p2[i]; if (inside(p[0], p[1])) P.add(T4.boulder, p[0] + (r1() - 0.5) * 4, H(p[0], p[1]) - 0.4, p[1] + (r1() - 0.5) * 4, r1() * 6, 0.6 + r1() * 1.2); } break; }
      case 'dam': damLine(pts, f[2]); break;
      case 'weir': { strip(P, pts, 2.2, C.conc, p => (WL(p[0], p[1]) === WL(p[0], p[1]) ? WL(p[0], p[1]) : H(p[0], p[1])) + 0.25); strip(F, pts, 3, col(0xe8f0f2), p => (WL(p[0], p[1]) === WL(p[0], p[1]) ? WL(p[0], p[1]) : H(p[0], p[1])) + 0.05, 2.4); break; }
      case 'lock_gate': { const a = pts[0], b = pts[pts.length - 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; P.add(T4.lockGate, mx, H(mx, mz) + 1, mz, Math.atan2(b[0] - a[0], b[1] - a[1]), 1, 1, null, Math.max(0.5, Math.hypot(b[0] - a[0], b[1] - a[1]) / 14)); break; }
      case 'pier': { if (nPier++ > 80) break; const yy = p => { const l = WL(p[0], p[1]); return Math.max(H(p[0], p[1]), l === l ? l : -1e9) + 1.0; }; strip(P, pts, f[2] ? 0 : 2.6, C.wood, yy); for (const p of resample(pts, 3)) if (inside(p[0], p[1])) P.add(T4.boulder, p[0], yy(p) - 2.2, p[1], 0, 0.18, 2.2, col(0x4a3a2a)); break; }
      case 'breakwater': case 'groyne': for (const p of resample(pts, 2.5)) if (inside(p[0], p[1])) P.add(T4.boulder, p[0] + (r1() - 0.5), Math.max(H(p[0], p[1]), WL(p[0], p[1]) || -99) - 0.2, p[1] + (r1() - 0.5), r1() * 6, 0.8 + r1() * 0.7); break;
      case 'runway': runway(pts, f[2], f[3], f[4]); break;
      case 'taxiway': { const ys = p => H(p[0], p[1]) + 0.12; strip(F, pts, Math.min(f[2] || 15, 23), C.asphalt, ys); strip(F, pts, 0.3, C.yellow, p => ys(p) + 0.02); break; }
      case 'apron': fill(F, pts, 0.1, C.apron, 1200); break;
      case 'helipad': { fill(F, pts, 0.15, col(0x4a4a4c)); flatSign(HELI(), cx, H(cx, cz) + 0.2, cz, 12, 12, 0); break; }
      case 'platform': { const ys = p => H(p[0], p[1]) + 1.0; strip(P, pts, 3.6, C.conc, ys, 0); strip(F, pts, 0.5, C.yellow, p => ys(p) + 0.02, 1.5); wall(P, pts, ys, p => H(p[0], p[1]) - 0.2, col(0x8a8680)); break; }
      case 'track': { const ty = f[2]; const ys = p => H(p[0], p[1]) + 0.12; if (ty === 'horse_racing') { strip(F, pts, 22, C.dirt, ys); strip(P, pts, 0.12, C.white, p => ys(p) + 1.1, -11); } else if (ty === 'running' || ty === 'athletics') { strip(F, pts, 9.5, C.track, ys); for (const o of [-3.6, -1.2, 1.2, 3.6]) strip(F, pts, 0.1, C.white, p => ys(p) + 0.02, o); } else { strip(F, pts, 13, C.asphalt, ys); strip(F, pts, 0.8, C.red, p => ys(p) + 0.02, 6.6); strip(F, pts, 0.8, C.white, p => ys(p) + 0.02, -6.6); } break; }
      case 'stadium': stadium(pts, f[2], f[3]); break;
      case 'grandstand': { const a = longAxis(pts), [x0, z0, x1, z1] = bbox(pts), L = Math.max(x1 - x0, z1 - z0); if (inBld(cx, cz)) break; P.add(T4.grandstand, cx, H(cx, cz), cz, a + Math.PI / 2, L * 0.8, 1.5, null, 1.4); break; }
      case 'pool': { if (nPool++ > 160) break; const pub = Math.abs(bbox(pts)[2] - bbox(pts)[0]) > 18; fill(F, pts, 0.14, winter && !pub ? C.cover : C.pool); strip(F, [...pts], 0.5, C.coping, p => H(p[0], p[1]) + 0.16); break; }
      case 'golf_green': { fill(F, pts, 0.1, C.green); if (inside(cx, cz)) P.add(T4.pin, cx, H(cx, cz), cz, 0, 1); break; }
      case 'golf_bunker': fill(F, pts, 0.12, C.sand); break;
      case 'golf_tee': { fill(F, pts, 0.09, C.tee); if (inside(cx, cz)) P.add(T4.teeBox, cx, H(cx, cz), cz, longAxis(pts), 1); break; }
      case 'golf_fairway': fill(F, pts, 0.07, S_fair(), 700); break;
      case 'golf_water_hazard': fill(F, pts, 0.1, C.water); break;
      case 'tankw': { const [x0, z0, x1, z1] = bbox(pts), d = Math.max(x1 - x0, z1 - z0); if (d < 3 || d > 120) break; const h = f[3] > 1 ? f[3] : Math.max(5, d * 0.5); P.add(T4.tankw, cx, H(cx, cz) - 0.3, cz, 0, d / 2, h, f[2] === 'water' ? col(0x8ab8d8) : null, d / 2); break; }
      case 'solarf': solarField(pts); break;
      case 'landfill': fill(F, pts, 0.2, C.land, 600); break;
      case 'marina': marina(pts); break;
      case 'tennis': court(pts, 'tennis'); break;
      case 'bball': court(pts, 'bball'); break;
      case 'ballfield': ballfield(pts); break;
      case 'field': field(pts, f[2]); break;
    }
  }
  function S_fair() { return C.fair; }

  // ---------------------------------------------------------------- landmarks in this tile
  for (const L of LANDMARKS) {
    const [fx, fy] = lonlatToTile(L[1], L[2]); if (Math.floor(fx) !== t.tx || Math.floor(fy) !== t.ty) continue;
    const x = (fx - t.tx) * TS, z = (fy - t.ty) * TS, y = H(x, z), o = L[4]; if (y !== y) continue;
    const top = c.roofAt ? c.roofAt(x, z) : null;
    switch (L[3]) {
      case 'capitol': { const b = (top && top > y + 8 ? top : y + o.base), dc = o.dome === 'gold' ? col(0xd8b048) : o.dome === 'green' ? col(0x5a9a7a) : col(0xe8e4dc);
        P.add(T4.domeDrum, x, b, z, 0, o.r * 1.15, o.drum * 0.55, null, o.r * 1.15); P.add(T4.domeDrum, x, b + o.drum * 0.55, z, 0, o.r, o.drum * 0.5, null, o.r);
        P.add(T4.dome, x, b + o.drum * 1.05, z, 0, o.r, o.r * 1.3, dc, o.r); P.add(T4.lantern, x, b + o.drum * 1.05 + o.r * 1.28, z, 0, o.r * 0.9, o.r * 0.9, dc, o.r * 0.9); break; }
      case 'cupola': { const b = top && top > y + 6 ? top : y + o.base; P.add(T4.cupola, x, b, z, 0, o.r, o.h, null, o.r); break; }
      case 'gbt': telescope(x, y, z, o.d, 0.4, true); break;
      case 'fin': { for (let i = 0; i < 9; i++) { const s = (i - 4) / 4, px = x + Math.sin(o.ry) * s * o.len / 2, pz = z + Math.cos(o.ry) * s * o.len / 2, hh = o.h * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + 0.4))) * (1 - Math.abs(s) * 0.35); P.add(T4.fin, px, H(px, pz) - 6, pz, o.ry, 7 + (i % 3) * 2, hh + 6, null, o.len / 8.5); } break; }
      case 'fort': fort(x, y, z, o.r); break;
      case 'column': if (o.doric) { P.add(T4.column, x, y, z, 0, o.s * 1.1, o.s, col(0xd8d4c8), o.s * 1.1); } else P.add(T4.column, x, y, z, 0, o.s, o.s); break;
      case 'screwpile': { const l = WL(x, z); P.add(T4.screwpile, x, (l === l ? l : y) - 2, z, 0, 1); break; }
      case 'star': { P.add(T4.starFrame, x, y, z, 0.3, 1); STAR.add(T4.star, x, y + 16, z, 0.3, 1); poi(x, z, 'Mill Mountain Star', 'Sights', '#f8f0c0', 'Landmark · lit every night'); break; }
      case 'basket': { const b = top && top > y + 8 ? top : y + 30; for (const s of [-1, 1]) P.add(T4.basketHandle, x + s * 3, b, z, 0, o.w * 0.35, o.w * 0.35, null, o.w * 0.35); break; }
      case 'fountain': fountain(x, y, z); break;
      case 'bat': { const g = new THREE.Group(); P.add(T4.bat, x, y + 6, z, 0.6, 1); break; }
      case 'crown': { const b = top && top > y + 20 ? top : null; if (!b) break; const n = o.kind === 'glass' ? 16 : 8; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = o.r * (o.kind === 'glass' ? (i % 2 ? 0.75 : 1) : 0.8); P.add(o.kind === 'glass' ? T4.pinnacle : T4.gothic, x + Math.cos(a) * rr, b - 0.5, z + Math.sin(a) * rr, 0, o.kind === 'glass' ? 2 : 1.6, o.kind === 'glass' ? 2.6 : 1.4); } if (o.kind === 'glass') P.add(T4.pinnacle, x, b - 0.5, z, 0, 4, 5); break; }
      case 'mothman': break; // drawn from the artwork node, which carries its own position
    }
    if (L[3] !== 'mothman' && L[3] !== 'star') poi(x, z, L[0], 'Landmark', '#d8b048', 'Landmark');
  }

  // ---------------------------------------------------------------- builders
  function plume(x, y, z, rad) {
    const g = new THREE.Group(); g.position.set(x, y, z); const n = 7;
    for (let i = 0; i < n; i++) { const s = new THREE.Mesh(PLUME_GEO, PM4.plume); s.userData.shared = true; s.userData.ph = i / n; g.add(s); }
    anim(g, (o, dt, tm) => { const wu = ENV.windU ? ENV.windU.value : 1; for (const s of o.children) { const p = (tm * 0.025 + s.userData.ph) % 1; s.position.set(p * rad * 5 * wu, p * rad * 3.2, p * rad * 1.4); s.scale.setScalar(rad * (0.55 + p * 1.6) * (1 - p * p * 0.7)); } });
  }
  function waterfall(x, z, y, h, wid, name) {
    let gx = H(x + 6, z) - H(x - 6, z), gz = H(x, z + 6) - H(x, z - 6); if (!gx && !gz) gx = 1; const a = Math.atan2(gx, gz); // faces downhill
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(wid, h), PM4.fall); mm.position.set(x, y + h * 0.25, z); mm.rotation.y = a + Math.PI; grp.add(mm);
    const dx = -Math.sin(a) * 3, dz = -Math.cos(a) * 3; P.add(T4.fallRocks, x + dx, y - h * 0.25, z + dz, a, wid / 8);
    const g = new THREE.Group(); g.position.set(x + dx * 1.5, y - h * 0.2, z + dz * 1.5);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(PLUME_GEO, PM4.mist); s.userData.shared = true; s.position.set((i - 1.5) * wid * 0.25, 0, 0); g.add(s); }
    anim(g, (o, dt, tm) => o.children.forEach((s, i) => s.scale.setScalar(wid * 0.22 * (1 + 0.15 * Math.sin(tm * 2 + i)))));
    grp.add(g); poi(x, z, name || 'Waterfall', 'Nature', '#7ab8d8', 'Waterfall · ' + Math.round(h * 3.28) + ' ft');
  }
  function telescope(x, y, z, d, ry, big) {
    const s = d / 100; P.add(T4.scopeBase, x, y, z, ry, s * 4, s * 6.5, null, s * 4);
    P.add(T4.scopeDish, x, y + s * 6.5 * 14.5 + d * 0.28, z, ry, d / 2, d / 2, null, d / 2);
    if (big) poi(x, z, 'Green Bank Telescope', 'Science', '#e8e8e4', 'World’s largest fully steerable radio telescope');
  }
  function millAt(x, y, z, face) {
    P.add(T4.mill, x, y, z, face, 1);
    const wheel = new THREE.Group(); wheel.position.set(x + Math.sin(face + Math.PI / 2) * 5.4, y + 3.2, z + Math.cos(face + Math.PI / 2) * 5.4); wheel.rotation.y = face;
    const wm = new THREE.Mesh(WHEEL_GEO, WHEEL_MAT); wm.userData.shared = true; wm.rotation.y = Math.PI / 2; wheel.add(wm); grp.add(wheel);
    anim(wheel, (o, dt) => { o.children[0].rotation.x += dt * 0.6; });
  }
  function tollPlaza(r, name) {
    const a = Math.atan2(r.dx || 0, r.dz || 1) + Math.PI / 2, n = Math.max(3, Math.round(r.hw * 2 / 4));
    P.add(T4.tollCanopy, r.x, H(r.x, r.z), r.z, a, 1, 1, null, (n * 4 + 4) / 12);
    for (let i = 0; i <= n; i++) { const o = (i - n / 2) * 4, px = r.x + Math.sin(a) * o, pz = r.z + Math.cos(a) * o; P.add(T4.tollBooth, px, H(px, pz), pz, a, 1); }
    poi(r.x, r.z, name || 'Toll plaza', 'Road', '#2a6a3a', 'Toll plaza');
  }
  function distillery(x, z, name) {
    for (let i = 0; i < 2; i++) { const px = x + 30 + i * 22, pz = z + 10; if (!inside(px, pz) || inBld(px, pz) || inBld(px, pz + 20) || nearRoad(px, pz, 12)) continue; P.add(T4.rickhouse, px, H(px, pz) - 0.5, pz, 0, 1, 1, R.horse || st === 'KY' ? null : col(0x6a5a4a)); }
    P.add(T4.barrels, x + 8, H(x + 8, z + 8), z + 8, 0, 1); poi(x, z, name || 'Distillery', 'Food & drink', '#8a5a2a', st === 'KY' ? 'Bourbon distillery · rickhouses' : 'Distillery');
  }
  function muralAt(x, z, seed) {
    if (nMural++ > 6 || !t.bgrid) return;
    let best = null;
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const s of t.bgrid.get((((x / 16) | 0) + gx) * 1000 + ((z / 16) | 0) + gz) || []) {
      const L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L < 8) continue; const mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2, d = Math.hypot(mx - x, mz - z); if (!best || d < best.d) best = { d, s, L, mx, mz };
    }
    if (!best || best.d > 30) return;
    const { s, L, mx, mz } = best, ry = Math.atan2(s[2] - s[0], s[3] - s[1]) - Math.PI / 2, nx = (s[3] - s[1]) / L, nz = -(s[2] - s[0]) / L, wdt = Math.min(L * 0.8, 22), hh = Math.min(wdt * 0.5, s[4] - H(mx, mz) - 1);
    if (hh < 3) return;
    for (const sg of [1, -1]) { const mm = addSign(muralTex(seed), wdt, hh, mx + nx * 0.15 * sg, H(mx, mz) + hh / 2 + 0.5, mz + nz * 0.15 * sg, ry + (sg < 0 ? Math.PI : 0)); }
  }
  function coaster(pts, hTag, name) {
    const p = resample(pts, 3), N = p.length, L = plen(p); if (N < 8) return;
    const hMax = hTag > 5 ? hTag : Math.min(60, Math.max(12, L * 0.05)), hills = Math.max(2, Math.round(L / 140));
    const g0 = H(p[0][0], p[0][1]);
    const yr = p.map((q, i) => { const u = i / (N - 1); if (u < 0.18) return 2 + (hMax - 2) * (u / 0.18); const v = (u - 0.18) / 0.82; return 2 + (hMax - 2) * Math.exp(-v * 1.6) * (0.55 + 0.45 * Math.cos(v * hills * Math.PI * 2)) * (1 - Math.max(0, v - 0.9) * 10); });
    const gy = p.map(q => { const h = H(q[0], q[1]); return h === h ? h : g0; }), Y = p.map((q, i) => gy[i] + Math.max(1.5, yr[i]));
    const pal = [[0xc8281e, 0xf0f0ea], [0x1a5ab8, 0xe8e8e4], [0xe8b830, 0x3a3a3a], [0x2a8a4a, 0xf0f0ea], [0x7a3ac8, 0xd8d8d8]][Math.floor(rng(L) * 5)];
    const tc = col(pal[0]), sc = col(pal[1]);
    for (const o of [-0.6, 0.6]) strip(P, p, 0.22, tc, (q, i) => Y[i], o);
    wall(P, p, (q) => Y[p.indexOf(q)] - 0.1, q => Y[p.indexOf(q)] - 0.7, tc);
    for (let i = 0; i < N; i += 4) { const q = p[i]; if (!inside(q[0], q[1]) || inBld(q[0], q[1])) continue; P.add(T4_SUP, q[0], gy[i], q[1], 0, 1, Y[i] - gy[i] - 0.6, sc); }
    // a train of five cars running the circuit
    const train = new THREE.Group(), cc = [0xe8e8e4, pal[0], 0x2a2a2a]; for (let i = 0; i < 5; i++) { const car = new THREE.Mesh(CAR_GEO, carMat(cc[i % 3])); car.userData.shared = true; train.add(car); }
    let s = rng(L * 3) * L, vel = 4; const cum = [0]; for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const at = d => { d = ((d % L) + L) % L; let lo = 0, hi = N - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; } const f = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return [p[lo][0] + (p[hi][0] - p[lo][0]) * f, Y[lo] + (Y[hi] - Y[lo]) * f, p[lo][1] + (p[hi][1] - p[lo][1]) * f]; };
    anim(train, (o, dt) => {
      const [, yh] = at(s); const u = (s % L) / L; vel = u < 0.18 ? 4 : Math.max(5, Math.sqrt(Math.max(0, 2 * 9.8 * (hMax + 4 - (yh - g0))))); s += vel * dt;
      o.children.forEach((car, i) => { const d = s - i * 2.8, a = at(d), b = at(d + 1); car.position.set(a[0], a[1] + 0.7, a[2]); car.lookAt(b[0], b[1] + 0.7, b[2]); });
    });
    grp.add(train); poi(p[0][0], p[0][1], name || 'Roller coaster', 'Amusement park', '#c8281e', 'Roller coaster · ' + Math.round(L * 3.28).toLocaleString() + ' ft of track');
  }
  function incline(pts, name) {
    const p = resample(pts, 2), N = p.length; if (N < 3) return;
    const Y = p.map(q => H(q[0], q[1]) + 1.2);
    for (const o of [-1.1, 1.1]) strip(P, p, 0.2, col(0x3a3a3a), (q, i) => Y[i] + 0.1, o);
    strip(P, p, 3.4, col(0x5a4a3a), (q, i) => Y[i], 0);
    for (let i = 0; i < N; i += 3) P.add(T4_SUP, p[i][0], Y[i] - 1.4, p[i][1], 0, 2, 1.4, col(0x5a4a3a));
    const cars = new THREE.Group(); for (let i = 0; i < 2; i++) { const mm = new THREE.Mesh(INCLINE_GEO, carMat(i ? 0xc8a020 : 0xa82a1e)); mm.userData.shared = true; cars.add(mm); } grp.add(cars);
    anim(cars, (o, dt, tm) => { const u = (Math.sin(tm * 0.05) + 1) / 2; o.children.forEach((car, i) => { const f = (i ? 1 - u : u) * (N - 2), j = Math.floor(f), fr = f - j, a = p[j], b = p[j + 1]; car.position.set(a[0] + (b[0] - a[0]) * fr + (i ? 1.6 : -1.6) * 0, Y[j] + (Y[j + 1] - Y[j]) * fr + 1.4, a[1] + (b[1] - a[1]) * fr); car.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); }); });
    poi(p[0][0], p[0][1], name || 'Incline', 'Transport', '#a82a1e', 'Inclined plane railway');
  }
  function bridgeStructure(pts, ty, name, isRail) {
    const p = resample(pts, 4), N = p.length, L = plen(p); if (N < 3 || L < 25) return;
    const ya = H(p[0][0], p[0][1]), yb = H(p[N - 1][0], p[N - 1][1]); if (ya !== ya || yb !== yb) return;
    const deck = i => ya + (yb - ya) * i / (N - 1) + 0.9;
    const [lon, lat] = [t.lon, t.lat], gold = PGH(lon, lat);
    const steel = gold ? col(0xd8a820) : /roebling/i.test(name || '') ? col(0x2a5aa0) : col(isRail ? 0x3a3c3e : 0x5a6a78);
    const half = isRail ? 3.2 : 7.5;
    if (ty === 'truss' || ty === 'cantilever') {
      if (L > 140 && !isRail) { /* long river trusses come from the v3 builder */ }
      const hh = Math.min(14, 6 + L * 0.02);
      for (const s of [-half, half]) {
        const side = p.map(q => q);
        strip(P, side, 0.5, steel, (q, i) => deck(i) + hh, s); strip(P, side, 0.5, steel, (q, i) => deck(i), s);
        for (let i = 0; i < N - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * s, nz = dx / l * s; P.quad([a[0] + nx, deck(i), a[1] + nz], [a[0] + nx + 0.01, deck(i), a[1] + nz], [b[0] + nx, deck(i + 1) + hh, b[1] + nz], [b[0] + nx + 0.01, deck(i + 1) + hh, b[1] + nz], steel); P.add(T4_SUP, a[0] + nx, deck(i), a[1] + nz, 0, 0.6, hh, steel); }
      }
    } else if (ty === 'arch') {
      let lo = 1e9; for (let i = 0; i < N; i++) { const g = H(p[i][0], p[i][1]); if (g === g) lo = Math.min(lo, g); }
      const i0 = Math.floor(N * 0.12), i1 = Math.ceil(N * 0.88), top = Math.min(deck(i0), deck(i1)) - 2, span = i1 - i0;
      for (const s of [-half * 0.7, half * 0.7]) {
        const arc = []; for (let i = i0; i <= i1; i++) arc.push(i);
        const ay = i => lo + (top - lo) * Math.sin(Math.PI * (i - i0) / span);
        for (let j = 0; j < arc.length - 1; j++) { const i = arc[j], a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * s, nz = dx / l * s; P.quad([a[0] + nx, ay(i) - 1.6, a[1] + nz], [b[0] + nx, ay(i + 1) - 1.6, b[1] + nz], [a[0] + nx, ay(i) + 1.6, a[1] + nz], [b[0] + nx, ay(i + 1) + 1.6, b[1] + nz], steel); }
        for (let i = i0; i <= i1; i += 2) { const a = p[i], b = p[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * s, nz = dx / l * s, yA = ay(i); if (deck(i) - yA > 1) P.add(T4_SUP, a[0] + nx, yA, a[1] + nz, 0, 1.2, deck(i) - yA, steel); }
      }
    } else if (ty === 'suspension' || ty === 'cable-stayed') {
      const tw = ty === 'suspension' ? [Math.round(N * 0.18), Math.round(N * 0.82)] : [Math.round(N * 0.5)];
      const th = Math.min(110, 18 + L * (ty === 'suspension' ? 0.09 : 0.12));
      for (const i of tw) { const a = p[i], b = p[Math.min(N - 1, i + 1)], ry = Math.atan2(b[0] - a[0], b[1] - a[1]); for (const s of [-half - 1, half + 1]) { const nx = Math.cos(ry) * s, nz = -Math.sin(ry) * s; P.add(T4_SUP, a[0] + nx, deck(i) - 6, a[1] + nz, ry, 3, th + 6, steel); } P.add(T4_SUP, a[0], deck(i) + th - 2, a[1], ry + Math.PI / 2, 1, 2, steel, (half + 2) * 2 / 1.5); }
      for (const s of [-half - 1, half + 1]) {
        let prev = null;
        for (let i = 0; i < N; i++) {
          const a = p[i], b = p[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * s, nz = (b[0] - a[0]) / l * s;
          let cy;
          if (ty === 'suspension') { const [i0, i1] = tw; if (i < i0) cy = deck(i) + th * (i / i0); else if (i > i1) cy = deck(i) + th * ((N - 1 - i) / (N - 1 - i1)); else { const u = (i - i0) / (i1 - i0); cy = deck(i) + 2 + (th - 2) * (4 * (u - 0.5) * (u - 0.5)); } }
          else { const c0 = tw[0], d = Math.abs(i - c0) / Math.max(1, c0); cy = deck(i) + th * Math.max(0.1, 1 - d); }
          const pt = [a[0] + nx, cy, a[1] + nz];
          if (prev) P.quad([prev[0], prev[1] - 0.25, prev[2]], [pt[0], pt[1] - 0.25, pt[2]], [prev[0], prev[1] + 0.25, prev[2]], [pt[0], pt[1] + 0.25, pt[2]], steel);
          prev = pt; if (ty === 'suspension' && i % 2 === 0 && cy - deck(i) > 1) P.add(T4_SUP, pt[0], deck(i), pt[2], 0, 0.15, cy - deck(i), steel);
          if (ty === 'cable-stayed' && i % 3 === 0 && i !== tw[0]) { const tp = p[tw[0]]; P.quad([a[0] + nx, deck(i), a[1] + nz], [a[0] + nx + 0.1, deck(i), a[1] + nz], [tp[0] + nx, deck(tw[0]) + th * 0.85, tp[1] + nz], [tp[0] + nx + 0.1, deck(tw[0]) + th * 0.85, tp[1] + nz], col(0xe8e8e4)); }
        }
      }
    }
    if (name) poi(p[N >> 1][0], p[N >> 1][1], name, 'Bridge', gold ? '#d8a820' : '#6a7a88', ty.replace('-', ' ') + ' bridge');
  }
  function damLine(pts, name) {
    const L = plen(pts); const p = resample(pts, 4);
    let lo = 1e9, hi = -1e9; for (const q of p) { const g = H(q[0], q[1]); if (g === g) { lo = Math.min(lo, g); hi = Math.max(hi, g); } }
    if (lo > hi) return;
    if (L < 90) { strip(P, p, 10, col(0x5a7a3a), q => hi + 0.5, 0); wall(P, p, q => hi + 0.5, q => lo - 2, col(0x6a7a4a)); }
    else { strip(P, p, 6, C.conc, q => hi + 2, 0); wall(P, p, q => hi + 2, q => lo - 3, col(0xa8a49c)); if (L > 150) { const mi = p[p.length >> 1]; const mm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(40, L * 0.2), hi - lo + 4), PM4.fall); const a = p[(p.length >> 1) + 1] || mi; mm.position.set(mi[0], (hi + lo) / 2, mi[1]); mm.rotation.y = Math.atan2(a[0] - mi[0], a[1] - mi[1]) + Math.PI / 2; grp.add(mm); } }
    if (name) poi(p[p.length >> 1][0], p[p.length >> 1][1], name, 'Water', '#6a8aa8', L < 90 ? 'Earthen dam' : 'Dam');
  }
  function runway(pts, wid, ref, surf) {
    const W = Math.min(Math.max(wid || 30, 12), 60), ys = p => H(p[0], p[1]) + 0.15, a = pts[0], b = pts[pts.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 100) return;
    const p = resample([a, b], 30), rc = surf === 'concrete' ? col(0x9a9890) : surf === 'grass' ? col(0x5a8a3a) : C.asphalt;
    strip(F, p, W, rc, ys); if (surf === 'grass') return;
    strip(F, p, 0.9, C.white, q => ys(q) + 0.03, W / 2 - 1); strip(F, p, 0.9, C.white, q => ys(q) + 0.03, -W / 2 + 1);
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let d = 60; d < L - 60; d += 60) { const q0 = [a[0] + ux * d, a[1] + uz * d], q1 = [a[0] + ux * (d + 30), a[1] + uz * (d + 30)]; strip(F, [q0, q1], 0.9, C.white, q => ys(q) + 0.03); }
    const ends = (ref || '').split('/'), hd = Math.atan2(ux, uz);
    [[a, 1, ends[0]], [b, -1, ends[1] || ends[0]]].forEach(([e, s, lab]) => {
      for (let k = -4; k <= 4; k++) { if (!k) continue; const o = k * W / 10, q0 = [e[0] + ux * s * 6 - uz * o, e[1] + uz * s * 6 + ux * o], q1 = [q0[0] + ux * s * 30, q0[1] + uz * s * 30]; strip(F, [q0, q1], 1.6, C.white, q => ys(q) + 0.03); }
      if (lab && inside(e[0], e[1])) { const px = e[0] + ux * s * 60, pz = e[1] + uz * s * 60; flatSign(numTex(lab.replace(/[^0-9LRC]/g, '').slice(0, 3)), px, ys([px, pz]) + 0.05, pz, 14, 18, hd + (s > 0 ? Math.PI : 0)); }
    });
  }
  function stadium(pts, name, sport) {
    if (pts.length < 4) return; const [x0, z0, x1, z1] = bbox(pts), dim = Math.max(x1 - x0, z1 - z0); if (dim < 60) return;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, team = c.teamAt ? c.teamAt(t.lon, t.lat) : null, seat = col(team ? team[0] : 0x2a4a8a);
    const ring = resample(pts, 10); let built = 0, inB = 0; for (const q of ring) if (inBld(q[0], q[1])) inB++;
    const g = H(cx, cz); if (g !== g) return;
    if (inB < ring.length * 0.4) {
      const hS = Math.min(28, 8 + dim * 0.07);
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i], b = ring[i + 1], ai = [cx + (a[0] - cx) * 0.68, cz + (a[1] - cz) * 0.68], bi = [cx + (b[0] - cx) * 0.68, cz + (b[1] - cz) * 0.68];
        P.quad([ai[0], g + 1.5, ai[1]], [bi[0], g + 1.5, bi[1]], [a[0], g + hS, a[1]], [b[0], g + hS, b[1]], i % 2 ? seat : seat.clone().multiplyScalar(0.85));
        P.quad([a[0], g - 2, a[1]], [b[0], g - 2, b[1]], [a[0], g + hS + 1.5, a[1]], [b[0], g + hS + 1.5, b[1]], col(0x9a9890)); built++;
      }
      fill(F, pts.map(q => [cx + (q[0] - cx) * 0.66, cz + (q[1] - cz) * 0.66]), 0.12, C.turf, 400);
    }
    for (let i = 0; i < 4; i++) { const q = pts[Math.floor(i * (pts.length - 1) / 4)], dx = cx - q[0], dz = cz - q[1], d = Math.hypot(dx, dz) || 1, px = q[0] - dx / d * 4, pz = q[1] - dz / d * 4, ry = Math.atan2(dx, dz); if (inBld(px, pz)) continue; P.add(T4.stadLight, px, H(px, pz), pz, ry, 1); STADL.add(T4.stadLamp, px, H(px, pz), pz, ry, 1); }
    poi(cx, cz, name || 'Stadium', 'Sports', '#2a4a8a', 'Stadium' + (sport ? ' · ' + sport.replace(/_/g, ' ') : ''));
  }
  function solarField(pts) {
    const [x0, z0, x1, z1] = bbox(pts), dx = x1 - x0, dz = z1 - z0;
    if (dx * dz < 400) { if (nPanel < 900 && inside((x0 + x1) / 2, (z0 + z1) / 2)) { nPanel++; P.add(T4.panelRow, (x0 + x1) / 2, H((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, Math.PI, Math.max(2, dx), 1, null, 1); } return; }
    for (let zz = z0 + 3; zz < z1; zz += 7) {
      let run = null;
      for (let xx = x0; xx <= x1 + 6; xx += 6) {
        const ins = xx <= x1 && pip(pts, xx, zz) && inside(xx, zz) && !nearRoad(xx, zz, 2);
        if (ins && !run) run = xx; if ((!ins || xx > x1) && run !== null) { const mx = (run + xx - 6) / 2, len = xx - run; if (len >= 6 && nPanel++ < 900) P.add(T4.panelRow, mx, H(mx, zz), zz, Math.PI, len, 1, null, 1); run = null; }
      }
    }
  }
  function marina(pts) {
    let n = 0; for (const q of resample(pts, 14)) { if (n > 14 || !inside(q[0], q[1])) continue; const l = WL(q[0], q[1]); if (l !== l) continue; n++; if (c.TPL && c.TPL.boatHull) P.add(c.TPL.boatHull, q[0], l - 0.1, q[1], longAxis(pts) + (n % 2) * Math.PI, 0.9 + r1() * 0.5); }
  }
  function court(pts, kind) {
    const [x0, z0, x1, z1] = bbox(pts), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (!inside(cx, cz)) return; const a = longAxis(pts);
    fill(F, pts, 0.12, kind === 'tennis' ? (rng(cx) < 0.5 ? C.court : C.court2) : C.asphalt);
    const len = kind === 'tennis' ? 23.8 : 28, wd = kind === 'tennis' ? 11 : 15, y = H(cx, cz) + 0.15, ca = Math.cos(a), sa = Math.sin(a);
    const P2 = (u, v) => [cx + sa * u + ca * v, cz + ca * u - sa * v];
    const line = (u0, v0, u1, v1) => strip(F, [P2(u0, v0), P2(u1, v1)], 0.1, C.white, () => y + 0.01);
    line(-len / 2, -wd / 2, len / 2, -wd / 2); line(-len / 2, wd / 2, len / 2, wd / 2); line(-len / 2, -wd / 2, -len / 2, wd / 2); line(len / 2, -wd / 2, len / 2, wd / 2);
    if (kind === 'tennis') { line(-6.4, 0, 6.4, 0); line(-6.4, -wd / 2, -6.4, wd / 2); line(6.4, -wd / 2, 6.4, wd / 2); P.add(T4.net, cx, y - 0.15, cz, a + Math.PI / 2, 1); }
    else { line(0, -wd / 2, 0, wd / 2); for (const s of [-1, 1]) { const [hx, hz] = P2(s * (len / 2 + 0.6), 0); P.add(T4.hoop, hx, H(hx, hz), hz, a + (s > 0 ? Math.PI : 0), 1); } }
  }
  function ballfield(pts) {
    let ring = pts.slice(0, -1); if (ring.length < 3) return;
    let best = 0, bi = 0; ring.forEach((q, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], v1 = [a[0] - q[0], a[1] - q[1]], v2 = [b[0] - q[0], b[1] - q[1]], ang = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1)))); const sc = Math.PI - ang; if (sc > best) { best = sc; bi = i; } });
    const hp = ring[bi], [cx, cz] = centroid(pts), dx = cx - hp[0], dz = cz - hp[1], d = Math.hypot(dx, dz); if (d < 15 || !inside(hp[0], hp[1])) return;
    const ux = dx / d, uz = dz / d, base = Math.min(27.4, d * 0.35), y = H(hp[0], hp[1]);
    const mid = [hp[0] + ux * base * 0.7, hp[1] + uz * base * 0.7]; P.add(T4.ballDiamond, mid[0], H(mid[0], mid[1]) + 0.1, mid[1], Math.atan2(ux, uz), base * 1.45, 1, null, base * 1.45);
    const ry = Math.atan2(ux, uz); for (const [u, v] of [[0, 0], [0.707, 0.707], [1.414, 0], [0.707, -0.707]]) { const bx2 = hp[0] + (ux * u + uz * v) * base, bz2 = hp[1] + (uz * u - ux * v) * base; P.add(T4.base, bx2, H(bx2, bz2) + 0.1, bz2, ry + Math.PI / 4, 1); }
    P.add(T4.backstop, hp[0] - ux * 6, y, hp[1] - uz * 6, ry, 1);
  }
  function field(pts, sport) {
    const [x0, z0, x1, z1] = bbox(pts), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (!inside(cx, cz)) return;
    const a = longAxis(pts), ca = Math.cos(a), sa = Math.sin(a), Lf = Math.min(110, Math.max(x1 - x0, z1 - z0) * 0.9), Wf = Lf * 0.5, y = H(cx, cz) + 0.12;
    const P2 = (u, v) => [cx + sa * u + ca * v, cz + ca * u - sa * v], line = (u0, v0, u1, v1) => strip(F, [P2(u0, v0), P2(u1, v1)], 0.15, C.white, () => y + 0.01);
    line(-Lf / 2, -Wf / 2, Lf / 2, -Wf / 2); line(-Lf / 2, Wf / 2, Lf / 2, Wf / 2); line(-Lf / 2, -Wf / 2, -Lf / 2, Wf / 2); line(Lf / 2, -Wf / 2, Lf / 2, Wf / 2);
    if (sport === 'american_football') { for (let u = -Lf / 2 + Lf / 12; u < Lf / 2 - 1; u += Lf / 12) line(u, -Wf / 2, u, Wf / 2); for (const s of [-1, 1]) { const [gx, gz] = P2(s * Lf / 2, 0); if (c.T2 && c.T2.uprights) P.add(c.T2.uprights, gx, H(gx, gz), gz, a + Math.PI / 2, 1); } }
    else { line(0, -Wf / 2, 0, Wf / 2); for (const s of [-1, 1]) { line(s * Lf / 2, -Wf * 0.4, s * (Lf / 2 - 16), -Wf * 0.4); line(s * Lf / 2, Wf * 0.4, s * (Lf / 2 - 16), Wf * 0.4); line(s * (Lf / 2 - 16), -Wf * 0.4, s * (Lf / 2 - 16), Wf * 0.4); const [gx, gz] = P2(s * Lf / 2, 0); P.add(T4.goal, gx, H(gx, gz), gz, a + (s > 0 ? Math.PI : 0) + Math.PI / 2, 1); } }
  }
  function fort(x, y, z, r) {
    const n = 5, star = []; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r * 0.62 : r; star.push([x + Math.sin(a) * rr, z + Math.cos(a) * rr]); }
    for (let i = 0; i < star.length - 1; i++) { const a = star[i], b = star[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); P.add(T4.fortWall, (a[0] + b[0]) / 2, y - 0.5, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), 7, 6, null, L); }
    fill(F, star, 0.15, col(0x6a9a4a)); if (flagAt) flagAt(x, y, z, 3);
  }
  function fountain(x, y, z) {
    P.add(T4.fountainBasin, x, y, z, 0, 1); const jet = new THREE.Mesh(JET_GEO, PM4.jet); jet.userData.shared = true; jet.position.set(x, y + 0.8, z); grp.add(jet);
    anim(jet, (o, dt, tm) => { o.scale.set(1, 0.92 + 0.08 * Math.sin(tm * 3), 1); });
  }
  // ---------------------------------------------------------------- mesh the batches
  F.mesh(PM4.flat, grp, false); STAR.mesh(PM4.starLit, grp, false); STADL.mesh(PM4.stadLit, grp, false);
}
const T4_SUP = T(part(bx(0.5, 1, 0.5, 0, 0.5, 0), WHITE));
const PLUME_GEO = new THREE.IcosahedronGeometry(1, 1);
const JET_GEO = new THREE.CylinderGeometry(0.4, 2.2, 46, 10, 1, true).translate(0, 23, 0);
const WHEEL_GEO = (() => { const g = new THREE.TorusGeometry(2.6, 0.25, 4, 18); const s = new THREE.BoxGeometry(0.15, 5.2, 0.15), s2 = s.clone().rotateZ(Math.PI / 2), s3 = s.clone().rotateZ(Math.PI / 4), s4 = s.clone().rotateZ(-Math.PI / 4); const m = [g, s, s2, s3, s4].map(x => x.toNonIndexed()); const P = []; for (const x of m) P.push(...x.attributes.position.array); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.computeVertexNormals(); return o; })();
const WHEEL_MAT = new THREE.MeshLambertMaterial({ color: 0x5a4030 });
const CAR_GEO = new THREE.BoxGeometry(1.5, 1.0, 2.5);
const INCLINE_GEO = new THREE.BoxGeometry(3.2, 3.2, 7.5);
const carMats = new Map(); function carMat(c) { let m = carMats.get(c); if (!m) carMats.set(c, m = new THREE.MeshLambertMaterial({ color: c })); return m; }

// ---------------------------------------------------------------- overlay index
let XIDX = null;
export async function initXtra(url) { try { const r = await fetch(url); if (!r.ok) throw 0; const buf = new Uint8Array(await r.arrayBuffer()); let txt; if (buf[0] === 0x1f) txt = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); else txt = new TextDecoder().decode(buf); XIDX = new Set(JSON.parse(txt)); } catch (e) { XIDX = new Set(); } return XIDX; }
export const hasXtra = key => !!(XIDX && XIDX.has(key));
export const xtraReady = () => XIDX !== null;
