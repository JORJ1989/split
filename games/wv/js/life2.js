// v3 additions: more scenery chosen from the map data, region, season, day of week and clock.
// decorateMore() runs after the main decorate() pass for each near tile and shares its batches.
import * as THREE from './three.module.min.js';
import { TS, G, CELL, DRIVE, rnd, ENV, Hw, coverOf, tileToLonLat } from './world.js';

const col = h => new THREE.Color(h);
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
const ico = (r, d, x = 0, y = 0, z = 0) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z);
const WHITE = 0xfdfdfd, WOOD = 0x6a4a2e, STEEL = 0x7d8185, DARK = 0x2a2c2e, CONC = 0xb0aca4, RED = 0xb8261e, PAINT = 0xeeeeea, YEL = 0xe8b830;

// ---------------------------------------------------------------- templates
export const T2 = {
  disc: T(part(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), WHITE)),
  manhole: T(part(new THREE.CircleGeometry(0.42, 8).rotateX(-Math.PI / 2), 0x2a2826)),
  drain: T(part(new THREE.PlaneGeometry(0.9, 0.35).rotateX(-Math.PI / 2), 0x1e1e1e)),
  patch: T(part(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 0x24221f)),
  dot: T(part(new THREE.PlaneGeometry(0.14, 0.14).rotateX(-Math.PI / 2), WHITE)),
  chevPost: T(part(cyl(0.04, 0.04, 2.2, 4, 0, 1.1, 0), STEEL)),
  gPost: T(part(bx(0.5, 7.6, 0.5, 0, 3.8, 0), STEEL)),
  gBeam: T(part(bx(1, 0.45, 0.45, 0, 0, 0), STEEL)),
  railSig: T(part(cyl(0.1, 0.12, 5, 6, 0, 2.5, 0), DARK), part(bx(0.45, 1.0, 0.35, 0, 5.2, 0), 0x1a1a1a), part(bx(1.4, 0.06, 0.06, 0, 4.4, 0), STEEL)),
  railLamp: T(part(bx(0.22, 0.22, 0.05, 0, 5.4, 0.18), WHITE)),
  antenna: T(part(cyl(0.03, 0.03, 3, 4, 0, 1.5, 0), STEEL), ...[2.2, 2.6, 3.0].map((y, i) => part(bx(1.4 - i * 0.3, 0.03, 0.03, 0, y, 0), STEEL))),
  porch: T(part(bx(1, 0.12, 1, 0, 2.7, 0), WHITE), part(bx(0.15, 2.7, 0.15, -0.42, 1.35, 0.42), PAINT), part(bx(0.15, 2.7, 0.15, 0.42, 1.35, 0.42), PAINT), part(bx(1, 0.2, 1, 0, 0.1, 0), 0x8a8478)),
  porchLight: T(part(bx(0.18, 0.25, 0.12), WHITE)),
  fern: T(...[0, 1, 2, 3, 4].map(k => part(new THREE.PlaneGeometry(0.2, 0.9).rotateX(-Math.PI / 2).translate(0, 0, 0.45).rotateX(-0.6).rotateY(k * 1.26).translate(0, 0.25, 0), 0x3a6a2a, 0.3))),
  tuft: T(...[[0, 0, 0.1], [0.12, 0.08, -0.15], [-0.1, -0.1, 0.2]].map(([x, z, a]) => part(cone(0.12, 0.8, 3, x, 0.4, z).rotateZ(a), 0xa0a050, 0.5))),
  lily: T(part(new THREE.CircleGeometry(0.5, 7, 0.3, 5.9).rotateX(-Math.PI / 2), 0x3a6a2a)),
  cornRow: T(...[0, 1, 2, 3, 4, 5].map(k => part(cyl(0.03, 0.05, 2.3, 3, 0, 1.15, -2.5 + k), WHITE, 0.12)), ...[0, 1, 2, 3, 4, 5].map(k => part(bx(0.5, 0.04, 0.12, 0, 1.6, -2.5 + k).rotateY(k), WHITE, 0.2))),
  pavilion: T(part(bx(9, 0.25, 6, 0, 3.4, 0), 0x6a3a2a), part(cone(6, 1.6, 4, 0, 4.3, 0).rotateY(Math.PI / 4).scale(1.1, 1, 0.75), 0x5a3a2a),
    ...[[-4, -2.6], [4, -2.6], [-4, 2.6], [4, 2.6]].map(([x, z]) => part(bx(0.3, 3.4, 0.3, x, 1.7, z), WOOD)), part(bx(6, 0.15, 3.2, 0, 0.1, 0), CONC)),
  lookout: T(...[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([x, z]) => part(cyl(0.12, 0.18, 24, 4, x * 0.85, 12, z * 0.85).rotateZ(x > 0 ? 0.04 : -0.04), STEEL)),
    ...[6, 12, 18].map(y => part(bx(3.6, 0.15, 3.6, 0, y, 0), STEEL)), part(bx(3.4, 2.6, 3.4, 0, 25.4, 0), 0x6a7a6a), part(bx(3.0, 1.0, 3.5, 0, 25.6, 0), 0x1f2f38), part(cone(2.8, 1.2, 4, 0, 27.3, 0).rotateY(Math.PI / 4), 0x3a3a3a)),
  damWall: T(part(bx(60, 14, 6, 0, 7, 0), 0xa8a49c), part(bx(60, 1, 7, 0, 14.5, 0), 0x8a8680)),
  damFoam: T(part(bx(16, 13, 0.3, 0, 6.5, 3.2).rotateX(0.2), 0xe8f0f2)),
  infoBoard: T(part(bx(0.15, 2.2, 0.15, -0.9, 1.1, 0), WOOD), part(bx(0.15, 2.2, 0.15, 0.9, 1.1, 0), WOOD), part(bx(2.1, 1.2, 0.1, 0, 1.6, 0), 0x5a3a22), part(cone(1.5, 0.5, 4, 0, 2.5, 0).rotateY(Math.PI / 4).scale(1, 1, 0.4), 0x4a2a1a)),
  golfCart: T(part(bx(1.2, 0.5, 2.2, 0, 0.55, 0), WHITE), part(bx(1.2, 0.06, 1.8, 0, 1.9, -0.1), WHITE), part(bx(0.05, 1.3, 0.05, -0.55, 1.25, 0.7), DARK), part(bx(0.05, 1.3, 0.05, 0.55, 1.25, 0.7), DARK),
    part(bx(0.05, 1.3, 0.05, -0.55, 1.25, -0.9), DARK), part(bx(0.05, 1.3, 0.05, 0.55, 1.25, -0.9), DARK), part(bx(1.0, 0.5, 0.4, 0, 0.9, -0.5), 0x2a2a2a)),
  rocker: T(part(bx(0.55, 0.06, 0.5, 0, 0.45, 0), WOOD), part(bx(0.55, 0.7, 0.05, 0, 0.8, -0.25), WOOD), part(bx(0.05, 0.1, 0.8, -0.25, 0.05, 0), WOOD), part(bx(0.05, 0.1, 0.8, 0.25, 0.05, 0), WOOD), part(bx(0.05, 0.4, 0.05, -0.25, 0.25, 0), WOOD), part(bx(0.05, 0.4, 0.05, 0.25, 0.25, 0), WOOD)),
  iceBox: T(part(bx(1.8, 1.6, 0.9, 0, 0.8, 0), 0xf0f4f8), part(bx(1.82, 0.4, 0.92, 0, 1.4, 0), 0x2a6ac8)),
  cage: T(part(bx(1.4, 1.6, 0.7, 0, 0.8, 0), 0x8a9096), ...[-0.35, 0, 0.35].map(x => part(cyl(0.15, 0.15, 0.6, 8, x, 0.4, 0), 0xe8e8e0))),
  corral: T(part(bx(0.05, 1, 0.05, 0, 0.5, -2), STEEL), part(bx(0.05, 1, 0.05, 0, 0.5, 2), STEEL), part(bx(0.05, 0.05, 4, 0, 1, 0), STEEL), part(bx(0.05, 0.05, 4, 1, 1, 0), STEEL), part(bx(0.05, 1, 0.05, 1, 0.5, -2), STEEL), part(bx(0.05, 1, 0.05, 1, 0.5, 2), STEEL)),
  cart: T(part(bx(0.55, 0.45, 0.9, 0, 0.75, 0), 0xa8acb0), part(bx(0.04, 0.5, 0.04, 0, 0.3, -0.4), DARK), part(bx(0.5, 0.04, 0.04, 0, 1.0, -0.5), RED)),
  tires: T(...[0, 1, 2, 3, 4].map(k => part(cyl(0.38, 0.38, 0.24, 10, 0, 0.12 + k * 0.25, 0), 0x1a1a1a))),
  shed: T(part(bx(3, 2.2, 3.6, 0, 1.1, 0), WHITE), part(cone(2.4, 1, 4, 0, 2.7, 0).rotateY(Math.PI / 4).scale(0.9, 1, 1.05), 0x4a4a4e), part(bx(1, 1.8, 0.05, 0, 0.9, 1.81), 0x8a6a4a)),
  patioTable: T(part(cyl(0.45, 0.45, 0.05, 10, 0, 0.75, 0), 0xe8e4dc), part(cyl(0.04, 0.04, 0.75, 5, 0, 0.37, 0), DARK), part(cyl(0.03, 0.03, 2.4, 4, 0, 1.2, 0), PAINT), part(cone(1.2, 0.45, 8, 0, 2.4, 0), WHITE, 0.05),
    ...[0, 1.57, 3.14, 4.71].map(a => part(bx(0.4, 0.45, 0.4, Math.cos(a) * 0.8, 0.22, Math.sin(a) * 0.8), 0x3a3a3a))),
  dropBox: T(part(bx(0.7, 1.2, 0.7, 0, 0.6, 0), 0x2a4a8a), part(bx(0.5, 0.12, 0.1, 0, 1.0, 0.36), 0x1a1a1a)),
  cupola: T(part(bx(4, 4, 4, 0, 2, 0), 0xe8e4dc), part(cyl(1.6, 1.6, 2.4, 8, 0, 5.2, 0), 0xe8e4dc), part(ico(1.65, 1, 0, 6.4, 0).scale(1, 0.8, 1), 0x6a8a7a), part(cyl(0.04, 0.04, 1.2, 4, 0, 8, 0), 0xd8b830)),
  clockFace: T(part(cyl(1.3, 1.3, 0.06, 16).rotateX(Math.PI / 2).translate(0, 2.4, 2.04), 0xf8f4e8), part(bx(0.08, 0.9, 0.04, 0, 2.7, 2.09), 0x1a1a1a), part(bx(0.6, 0.08, 0.04, 0.25, 2.4, 2.09), 0x1a1a1a)),
  portal: T(part(bx(6, 0.6, 0.6, 0, 4.2, 0), WOOD), part(bx(0.6, 4.2, 0.6, -2.7, 2.1, 0), WOOD), part(bx(0.6, 4.2, 0.6, 2.7, 2.1, 0), WOOD), part(bx(4.8, 3.9, 0.3, 0, 1.95, -0.3), 0x050505), part(bx(8, 6, 3, 0, 3, -1.9), 0x5a5048)),
  minecart: T(part(bx(1.2, 0.8, 2, 0, 0.75, 0), 0x4a4440), part(cone(0.6, 0.4, 4, 0, 1.3, 0).rotateY(Math.PI / 4).scale(1, 1, 1.6), 0x151516)),
  pumpWind: T(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(cyl(0.06, 0.08, 10, 4, x * 0.7, 5, z * 0.7).rotateZ(x * 0.04).rotateX(-z * 0.04), STEEL)), part(bx(0.5, 0.5, 0.8, 0, 10.2, 0), STEEL), part(bx(0.05, 0.9, 1.8, 0, 10.3, -1.1), STEEL)),
  pumpFan: T(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => part(bx(0.25, 1.6, 0.03, 0, 0.9, 0).rotateZ(k * Math.PI / 4), 0xc8ccd0))),
  linePosts: T(part(bx(0.1, 2, 0.1, -4, 1, 0), WOOD), part(bx(0.1, 2, 0.1, 4, 1, 0), WOOD), part(bx(8, 0.02, 0.02, 0, 1.9, 0), 0xd8d8d0)),
  grainBin: T(part(cyl(4, 4, 7, 16, 0, 3.5, 0), 0xc8ccd0), part(cone(4.2, 2.6, 16, 0, 8.3, 0), 0xb8bcc0), part(cyl(0.4, 0.4, 0.6, 6, 0, 9.8, 0), 0xb8bcc0)),
  xmasTree: T(part(cone(0.9, 2.4, 7, 0, 1.4, 0), 0x2a5a32, 0.04), part(cyl(0.08, 0.1, 0.3, 4, 0, 0.15, 0), 0x4a3a2a)),
  deerStand: T(part(bx(0.1, 4.6, 0.1, -0.3, 2.3, 0.3), DARK), part(bx(0.1, 4.6, 0.1, 0.3, 2.3, 0.3), DARK), ...[0.6, 1.2, 1.8, 2.4, 3.0, 3.6].map(y => part(bx(0.6, 0.04, 0.04, 0, y, 0.3), DARK)), part(bx(0.8, 0.06, 0.8, 0, 4.3, -0.1), DARK), part(bx(0.8, 0.5, 0.05, 0, 4.6, -0.5), 0x4a5a3a)),
  junkCar: T(part(bx(1.9, 0.8, 4.4, 0, 0.55, 0), WHITE), part(bx(1.7, 0.6, 2.2, 0, 1.25, -0.2), 0x2a2a2a)),
  saleTable: T(part(bx(1.8, 0.05, 0.8, 0, 0.75, 0), 0xe8e4dc), part(bx(0.05, 0.75, 0.7, -0.85, 0.37, 0), STEEL), part(bx(0.05, 0.75, 0.7, 0.85, 0.37, 0), STEEL),
    part(bx(0.4, 0.3, 0.3, -0.5, 0.92, 0), 0x8a5a3a), part(bx(0.3, 0.2, 0.4, 0.1, 0.87, 0.1), 0x3a6ac8), part(cyl(0.12, 0.12, 0.35, 8, 0.6, 0.95, 0), 0xc83a2a)),
  crabFloat: T(part(cyl(0.18, 0.18, 0.3, 6, 0, 0.1, 0), WHITE), part(cyl(0.02, 0.02, 0.5, 3, 0, 0.45, 0), DARK)),
  osprey: T(part(cyl(0.15, 0.2, 9, 6, 0, 4.5, 0), 0x5a4632), part(bx(1.6, 0.1, 1.6, 0, 9, 0), 0x6a5a40), part(cyl(0.8, 0.6, 0.5, 8, 0, 9.3, 0), 0x6a5a3a)),
  shanty: T(part(bx(2, 2, 2.4, 0, 1, 0), WHITE), part(cone(1.7, 0.7, 4, 0, 2.35, 0).rotateY(Math.PI / 4).scale(1, 1, 1.2), 0x3a3a3a), part(cyl(0.08, 0.08, 0.8, 4, 0.6, 2.6, 0.6), 0x3a3a3a)),
  buoy: T(part(cyl(0.35, 0.45, 1.2, 8, 0, 0.4, 0), WHITE), part(cone(0.35, 0.6, 8, 0, 1.3, 0), WHITE)),
  snowGun: T(part(cyl(0.08, 0.1, 4, 5, 0, 2, 0), STEEL), part(cyl(0.5, 0.35, 1.0, 10).rotateX(1.2).translate(0, 4, 0.3), 0xe8b830)),
  diamond: T(part(cyl(14, 14, 0.04, 4).rotateY(Math.PI / 4).translate(0, 0.02, 0), 0x9a6a44)),
  bbHoop: T(part(cyl(0.08, 0.08, 3.2, 6, 0, 1.6, 0), DARK), part(bx(1.8, 1.1, 0.06, 0, 3.4, 0.3), PAINT), part(new THREE.TorusGeometry(0.23, 0.02, 4, 10).rotateX(Math.PI / 2).translate(0, 3.05, 0.6), 0xe05a1a)),
  tennisNet: T(part(bx(11, 0.9, 0.03, 0, 0.45, 0), 0x2a2a2a), part(cyl(0.05, 0.05, 1.07, 5, -5.6, 0.53, 0), STEEL), part(cyl(0.05, 0.05, 1.07, 5, 5.6, 0.53, 0), STEEL)),
  uprights: T(part(cyl(0.12, 0.12, 3.05, 6, 0, 1.52, 0), YEL), part(bx(5.6, 0.12, 0.12, 0, 3.05, 0), YEL), part(cyl(0.05, 0.05, 6, 4, -2.8, 6, 0), YEL), part(cyl(0.05, 0.05, 6, 4, 2.8, 6, 0), YEL)),
  hitch: T(part(bx(4, 0.12, 0.12, 0, 1.1, 0), WOOD), part(bx(0.15, 1.2, 0.15, -1.9, 0.6, 0), WOOD), part(bx(0.15, 1.2, 0.15, 1.9, 0.6, 0), WOOD)),
  sigPost: T(part(cyl(0.05, 0.05, 2.6, 4, 0, 1.3, 0), STEEL)),
  beacon2: T(part(bx(0.25, 0.25, 0.12), WHITE)),
  awningSup: T(part(bx(0.08, 0.08, 1.4, 0, 0, 0.7), DARK)),
  jumpHorse: T(part(bx(3, 0.12, 0.12, 0, 1.0, 0), WHITE), part(bx(3, 0.12, 0.12, 0, 0.6, 0), RED), part(bx(0.15, 1.3, 0.15, -1.5, 0.65, 0), WHITE), part(bx(0.15, 1.3, 0.15, 1.5, 0.65, 0), WHITE)),
  tubeMan: T(part(cyl(0.35, 0.4, 4, 8, 0, 2, 0), WHITE, 0.25), part(cyl(0.12, 0.12, 1.4, 5, 0, 0, 0).rotateZ(1.2).translate(0.6, 3.2, 0), WHITE, 0.35), part(cyl(0.12, 0.12, 1.4, 5, 0, 0, 0).rotateZ(-1.2).translate(-0.6, 3.2, 0), WHITE, 0.35), part(cyl(0.5, 0.5, 0.4, 8, 0, 0.2, 0), DARK)),
  bales2: T(part(bx(1.2, 0.5, 0.5, 0, 0.25, 0), 0xd8c070), part(bx(1.2, 0.5, 0.5, 0, 0.25, 0.55), 0xd0b868), part(bx(1.2, 0.5, 0.5, 0, 0.75, 0.27), 0xd8c070)),
  scarecrow: T(part(bx(0.08, 2.2, 0.08, 0, 1.1, 0), WOOD), part(bx(1.6, 0.08, 0.08, 0, 1.7, 0), WOOD), part(bx(0.55, 0.7, 0.3, 0, 1.55, 0), 0x6a5a8a, 0.1), part(ico(0.2, 0, 0, 2.15, 0), 0xd8b870), part(cone(0.35, 0.3, 8, 0, 2.38, 0), 0xc8a050)),
  cemFlag: T(part(cyl(0.01, 0.01, 0.5, 3, 0, 0.25, 0), PAINT), part(bx(0.02, 0.12, 0.2, 0, 0.45, 0.1), 0xb22234, 0.2)),
  wreathStand: T(part(new THREE.TorusGeometry(0.35, 0.09, 4, 10).translate(0, 0.9, 0), 0x2a5a2a), part(bx(0.04, 0.9, 0.04, 0.2, 0.45, 0), DARK), part(bx(0.04, 0.9, 0.04, -0.2, 0.45, 0), DARK)),
  graveFlowers: T(part(ico(0.12, 0, 0, 0.12, 0), WHITE, 0.2), part(ico(0.1, 0, 0.12, 0.1, 0.05), WHITE, 0.2)),
};

// ---------------------------------------------------------------- materials owned here
export const PM2 = {
  pool: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }),
  amber: new THREE.MeshBasicMaterial({ color: 0x402000 }), green: new THREE.MeshBasicMaterial({ color: 0x20ff60 }), red: new THREE.MeshBasicMaterial({ color: 0x400000 }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
  aero: new THREE.MeshBasicMaterial({ color: 0x30ff70, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
};
export function update2(night, tm) {
  PM2.pool.opacity = night * 0.55;
  const on = Math.sin(tm * 5) > 0; PM2.amber.color.setHex(on ? 0xffa020 : 0x402000);
  PM2.red.color.setHex(Math.sin(tm * 2.2) > 0.6 ? 0xff1a10 : 0x300404);
  PM2.neon.color.setScalar(0.5 + night * 0.9 * (0.9 + 0.1 * Math.sin(tm * 30)));
  PM2.aero.opacity = night * 0.35;
}

// ---------------------------------------------------------------- opening hours (common OSM forms)
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
export function openNow(oh, d = null) {
  if (!oh) return null;
  if (/24\/7/.test(oh)) return { open: true, txt: 'Open 24 hours' };
  const now = d || new Date(), hr = ENV.hour ?? now.getHours() + now.getMinutes() / 60, wd = ENV.weekday ?? now.getDay(), today = DAYS[wd];
  let res = null;
  try {
    for (const rule0 of oh.split(';')) {
      const rule = rule0.trim(); if (!rule) continue;
      const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?)+)?\s*(.*)$/); if (!m) continue;
      let days = null;
      if (m[1]) { days = new Set(); for (const part0 of m[1].split(',')) { if (!part0 || part0 === 'PH') continue; const [a, b] = part0.split('-'); const ia = DAYS.indexOf(a), ib = b ? DAYS.indexOf(b) : ia; if (ia < 0) continue; for (let k = ia; ; k = (k + 1) % 7) { days.add(DAYS[k]); if (k === ib) break; } } }
      if (days && !days.has(today)) continue;
      const times = m[2].trim();
      if (/^off|closed/.test(times)) { res = { open: false, txt: 'Closed today' }; continue; }
      let found = false;
      for (const span of times.split(',')) {
        const t2 = span.match(/(\d\d?):(\d\d)\s*-\s*(\d\d?):(\d\d)/); if (!t2) continue;
        const a = +t2[1] + t2[2] / 60, b0 = +t2[3] + t2[4] / 60, b = b0 <= a ? b0 + 24 : b0;
        if ((hr >= a && hr < b) || (hr + 24 >= a && hr + 24 < b)) { const ce = b0 % 24, h12 = ((Math.floor(ce) + 11) % 12) + 1; res = { open: true, txt: `Open now · closes ${h12}${ce % 1 ? ':' + String(Math.round(ce % 1 * 60)).padStart(2, '0') : ''} ${ce >= 12 ? 'PM' : 'AM'}` }; found = true; break; }
      }
      if (!found && times) res = { open: false, txt: 'Closed now' };
    }
  } catch (e) { return null; }
  return res;
}

// ---------------------------------------------------------------- brand colours for store, restaurant and bank signs
const SBRAND = [[/dollar general/i, '#ffd200', '#111111'], [/family dollar/i, '#e2231a', '#ffffff'], [/walmart/i, '#0071ce', '#ffc220'], [/kroger/i, '#134a9e', '#ffffff'], [/cvs/i, '#cc0000', '#ffffff'],
  [/walgreens/i, '#e31837', '#ffffff'], [/rite aid/i, '#1a3d8f', '#ffffff'], [/mcdonald/i, '#da291c', '#ffc72c'], [/wendy/i, '#e2203d', '#ffffff'], [/tudor/i, '#c8102e', '#ffffff'], [/burger king/i, '#d62300', '#f5ebdc'],
  [/subway/i, '#008c15', '#ffc600'], [/taco bell/i, '#702082', '#ffffff'], [/kfc|kentucky fried/i, '#a3080c', '#ffffff'], [/pizza hut/i, '#c8102e', '#ffffff'], [/domino/i, '#006491', '#ffffff'], [/arby/i, '#d71920', '#ffffff'],
  [/dairy queen/i, '#007dc5', '#ee3124'], [/sonic/i, '#e40046', '#ffd200'], [/hardee/i, '#c8102e', '#ffd200'], [/dunkin/i, '#ff671f', '#da1884'], [/starbucks/i, '#00704a', '#ffffff'], [/aldi/i, '#00005f', '#f9a01b'],
  [/lowe'?s/i, '#004990', '#ffffff'], [/home depot/i, '#f96302', '#ffffff'], [/tractor supply/i, '#c8102e', '#ffffff'], [/advance auto/i, '#e11b22', '#ffd200'], [/autozone/i, '#f26100', '#ffffff'], [/o'?reilly/i, '#00843d', '#ffffff'],
  [/truist|bb&t/i, '#2e1a47', '#ffffff'], [/chase/i, '#117aca', '#ffffff'], [/wesbanco/i, '#00447c', '#ffffff'], [/pnc/i, '#f58025', '#ffffff'], [/united bank/i, '#003da5', '#ffffff'], [/city national/i, '#00205b', '#ffffff'],
  [/giant eagle/i, '#d02030', '#ffffff'], [/weis/i, '#d71920', '#ffffff'], [/food lion/i, '#004b8d', '#ffffff'], [/ingles/i, '#c8102e', '#ffffff'], [/save a lot/i, '#ffd200', '#c8102e'], [/piggly/i, '#c8102e', '#ffffff']];
export const sbrand = s => { for (const [re, a, b] of SBRAND) if (re.test(s || '')) return [a, b]; return null; };
const CUISINE = { pizza: ['#c8281e', '#ffffff'], mexican: ['#1f7a3a', '#ffd200'], chinese: ['#b8101a', '#ffd200'], italian: ['#1f5a2e', '#f4eee0'], american: ['#1a3a6a', '#ffffff'], burger: ['#c8281e', '#ffd200'],
  chicken: ['#b8101a', '#ffffff'], sandwich: ['#2a6a3a', '#ffd200'], coffee_shop: ['#4a2a1a', '#f0e6d0'], japanese: ['#1a1a1a', '#e8402a'], barbecue: ['#3a1a0a', '#f0a030'], seafood: ['#1a4a7a', '#ffffff'], ice_cream: ['#f0a0c0', '#2a2a6a'], donut: ['#e86aa0', '#ffffff'] };
export const cuisineCol = cu => { if (!cu) return null; for (const k of cu.split(';')) if (CUISINE[k.trim()]) return CUISINE[k.trim()]; return null; };

// ---------------------------------------------------------------- state plates and team colours
export const ABBR = { 'West Virginia': 'WV', Pennsylvania: 'PA', Ohio: 'OH', Kentucky: 'KY', Virginia: 'VA', Maryland: 'MD' };
const PLATE = { WV: ['#ffffff', '#1c3d7a', '#e8b020'], PA: ['#ffffff', '#0a3a80', '#ffc82e'], OH: ['#ffffff', '#c8102e', '#1a3d7c'], KY: ['#ffffff', '#1f4e9a', '#1f4e9a'], VA: ['#ffffff', '#0a2a6a', '#0a2a6a'], MD: ['#ffffff', '#b5121b', '#111111'] };
const plateTexCache = new Map();
export function plateMat(st) {
  st = PLATE[st] ? st : 'WV'; if (plateTexCache.has(st)) return plateTexCache.get(st);
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), [bg, band, txt] = PLATE[st];
  x.fillStyle = bg; x.fillRect(0, 0, 128, 64); x.fillStyle = band; x.fillRect(0, 0, 128, 14); x.fillStyle = PLATE[st][2]; x.fillRect(0, 56, 128, 8);
  x.fillStyle = '#fff'; x.font = '700 11px Archivo, sans-serif'; x.textAlign = 'center'; x.fillText({ WV: 'WILD, WONDERFUL', PA: 'PENNSYLVANIA', OH: 'OHIO', KY: 'KENTUCKY', VA: 'VIRGINIA', MD: 'MARYLAND' }[st], 64, 11);
  x.fillStyle = band; x.font = '800 30px Archivo, sans-serif'; x.fillText(st + ' ' + (100 + Math.floor(Math.random() * 899)), 64, 47);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t }); plateTexCache.set(st, m); return m;
}
// college and city team colours worn by people in these towns (colours only)
const TEAMS = [[[-80.0, 39.6, -79.9, 39.67], [0x002855, 0xeaaa00]], [[-82.5, 38.38, -82.4, 38.44], [0x00b140, 0xffffff]], [[-77.9, 40.77, -77.82, 40.82], [0x041e42, 0xffffff]],
  [[-83.1, 39.9, -82.9, 40.03], [0xbb0000, 0x666666]], [[-84.55, 38.0, -84.45, 38.08], [0x0033a0, 0xffffff]], [[-85.85, 38.18, -85.65, 38.3], [0xad0000, 0x111111]],
  [[-80.1, 40.38, -79.9, 40.5], [0x111111, 0xffb612]], [[-80.45, 37.2, -80.38, 37.25], [0x630031, 0xcf4420]], [[-78.53, 38.0, -78.46, 38.06], [0x232d4b, 0xe57200]],
  [[-75.3, 39.88, -75.05, 40.05], [0x004c54, 0xa5acaf]], [[-76.7, 39.25, -76.53, 39.35], [0x241773, 0x111111]], [[-81.75, 41.44, -81.6, 41.53], [0xff3c00, 0x311d00]]];
export const teamAt = (lon, lat) => { for (const [b, c] of TEAMS) if (lon >= b[0] && lat >= b[1] && lon <= b[2] && lat <= b[3]) return c; return null; };
// cattle breeds by farming region: dairy Holsteins in PA, OH and MD, Herefords in Kentucky, black Angus in the mountains
export const breedAt = (t) => { const r = t.reg || {}; if (r.horse || (t.lon < -82.6 && t.lat < 38.7)) return 'hereford'; if (r.amish || t.lat > 40.0 || (t.lon > -78.2 && t.lat > 39.2)) return 'holstein'; return 'angus'; };
// Assateague and Chincoteague: wild ponies on the barrier island
export const ponyLand = (t) => t.lon > -75.4 && t.lon < -75.05 && t.lat > 37.85 && t.lat < 38.35;

// ---------------------------------------------------------------- sign textures
function textTex(key, w, h, draw) { return draw2(key, w, h, draw); }
const tcache = new Map();
function draw2(key, w, h, draw) {
  if (tcache.has(key)) return tcache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tcache.set(key, t); return t;
}
const fit = (x, s, maxW, size, weight = 700) => { let f = size; do { x.font = `${weight} ${f}px Archivo, system-ui, sans-serif`; f -= 2; } while (x.measureText(s).width > maxW && f > 10); };
export const boardTex = (txt, sub, bg, fg, sym) => textTex('b|' + txt + sub + bg + fg + sym, 512, 256, (x, w, h) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = fg; x.textAlign = 'center';
  if (sym) { x.font = '700 70px serif'; x.fillText(sym, w / 2, 86); }
  fit(x, txt, w - 50, 54); x.fillText(txt, w / 2, sym ? 160 : 120); if (sub) { fit(x, sub, w - 60, 32, 500); x.fillText(sub, w / 2, sym ? 214 : 186); }
});
const diamondTex = (lines, bg = '#f2c230') => textTex('d|' + lines.join('/') + bg, 256, 256, (x, w, h) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 12; x.strokeRect(12, 12, w - 24, h - 24);
  x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 4); x.fillStyle = '#111'; x.textAlign = 'center';
  lines.forEach((s, i) => { fit(x, s, 168, 46); x.fillText(s, 0, (i - (lines.length - 1) / 2) * 48 + 16); }); x.restore();
});
const rectTex = (lines, bg = '#ffffff', fg = '#111111', key = '') => textTex('r|' + lines.join('/') + bg + fg + key, 256, 320, (x, w, h) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = fg; x.textAlign = 'center';
  lines.forEach((s, i) => { fit(x, s, 220, s.length < 4 ? 110 : 48, 800); x.fillText(s, w / 2, 70 + i * (240 / lines.length) + (lines.length === 1 ? 110 : 0)); });
});
const chevTex = () => textTex('chev', 128, 160, (x, w, h) => { x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.beginPath(); x.moveTo(30, 20); x.lineTo(70, 20); x.lineTo(104, 80); x.lineTo(70, 140); x.lineTo(30, 140); x.lineTo(64, 80); x.fill(); });
const blueTex = s => textTex('blue|' + s, 512, 128, (x, w, h) => { x.fillStyle = '#1f4f9a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#fff'; x.textAlign = 'center'; fit(x, s, w - 50, 64); x.fillText(s, w / 2, 86); });
const brownTex = (s, sub) => textTex('brown|' + s + sub, 512, 192, (x, w, h) => { x.fillStyle = '#5a3a22'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f0e6d0'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#f0e6d0'; x.textAlign = 'center'; fit(x, s, w - 50, 60); x.fillText(s, w / 2, sub ? 92 : 112); if (sub) { fit(x, sub, w - 60, 34, 500); x.fillText(sub, w / 2, 150); } });
const gantryTex = (ref, dir, sub) => textTex('gan|' + ref + dir + sub, 512, 256, (x, w, h) => {
  x.fillStyle = '#1f6a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#fff'; x.textAlign = 'center';
  fit(x, ref + ' ' + dir, w - 60, 70); x.fillText(ref + ' ' + dir, w / 2, 100); if (sub) { fit(x, sub, w - 60, 48, 600); x.fillText(sub, w / 2, 180); }
});
const poleTex = () => { const t = textTex('barber', 64, 128, (x, w, h) => { for (let i = -4; i < 12; i++) { x.fillStyle = ['#c8102e', '#ffffff', '#1a3d8f', '#ffffff'][(i + 8) % 4]; x.beginPath(); x.moveTo(0, i * 16); x.lineTo(w, i * 16 + 32); x.lineTo(w, i * 16 + 48); x.lineTo(0, i * 16 + 16); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

const tplCache = new Map();
function tplMesh2(name, mat) {
  let g = tplCache.get(name);
  if (!g) { const t = T2[name]; g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(t.col, 3)); tplCache.set(name, g); }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.userData.shared = true; return m;
}
const isDrive = r => DRIVE.has(r.type) && r.type !== 'track';
const dirName = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'EAST' : 'WEST') : (dz > 0 ? 'SOUTH' : 'NORTH');

// =================================================================== more scenery for a near tile
export function decorateMore(c) {
  const { life, t, w, grp, P, SW, GL, H, inBld, nearRoad, inside, addSign, r1, rng, R, S, anim, segNear, alongP, places, flagAt, smokeAt, makeVehicle, makePerson, animatePerson, TPL, LEAF, CARC } = c;
  const POOL = c.newBatch(), NEON = c.newBatch(), AMB = c.newBatch(), RED2 = c.newBatch(), GRN = c.newBatch(), DOT = c.newBatch(), chimSmoke = { n: 0 };
  const hr = ENV.hour ?? 12, wd = ENV.weekday ?? new Date().getDay(), m = ENV.month, day = ENV.day || new Date().getDate();
  const cov = t.cover, hg = t.hg, warm = col(0xffd89a), cool = col(0xcfe0ff);
  const lamp = (x, y, z, s = 1) => POOL.add(T2.disc, x, y + 0.08, z, 0, 5 * s, 1, warm);
  const st0 = life.stateAt ? life.stateAt(t.lon, t.lat) : null; t.state = st0 && st0.state ? ABBR[st0.state] : t.state;
  let extraSigns = 0; const sign = (tex, w0, h0, x, y, z, ry, em) => extraSigns++ < 40 ? addSign(tex, w0, h0, x, y, z, ry, em) : null;
  const dsign = (...a) => { const mm = signOnPost(...a); if (mm) mm.rotation.z = Math.PI / 4; return mm; };
  const signOnPost = (tex, w0, h0, x, z, ry, em, ph = 2.3) => { if (!inside(x, z) || inBld(x, z)) return null; const y = H(x, z); P.add(T2.sigPost, x, y, z, 0, 1, ph / 2.3); return sign(tex, w0, h0, x, y + ph, z, ry, em); };

  // ---- light pools under street lamps, fuel canopies, porch lights (glow at night)
  for (const L of c.lampSpots) lamp(L[0], L[1], L[2], L[3] || 1);

  // ---- land cover extras
  let nCorn = 0, nXmas = 0, nTuft = 0, nPatch = 0;
  const conifFarm = (t.lat > 38.6 || R.mtn) && !R.horse;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const cv = cov[j * G + i], k = j * G + i, x0 = i * CELL, z0 = j * CELL, rp = () => [x0 + r1() * CELL, z0 + r1() * CELL];
    const slope = (Math.abs(hg[j * 65 + i] - hg[j * 65 + i + 1]) + Math.abs(hg[j * 65 + i] - hg[(j + 1) * 65 + i])) / CELL;
    const wooded = cv === 2 || (cv === 0 && slope > 0.2);
    const edgeOf = v => (i > 0 && cov[k - 1] !== v) || (i < G - 1 && cov[k + 1] !== v) || (j > 0 && cov[k - G] !== v) || (j < G - 1 && cov[k + G] !== v);
    if (wooded && !ENV.low && rng(k * 1.7) < 0.35) { const [x, z] = rp(); if (!nearRoad(x, z, 2) && !inBld(x, z)) SW.add(S.bare ? TPL.bush : T2.fern, x, H(x, z), z, r1() * 6, 0.8 + r1() * 0.6, 1, S.bare ? LEAF.late[k % 4] : null); }
    // spring redbud and dogwood bloom at forest edges
    if (wooded && S.spring && edgeOf(2) && rng(k * 2.9) < 0.3) { const [x, z] = rp(); if (!nearRoad(x, z, 2) && !inBld(x, z)) { SW.add(TPL.crownRound, x, H(x, z) - 0.4, z, r1() * 6, 0.7, 0.7, rng(k) < 0.5 ? col(0xd86aa8) : col(0xf4f0ea)); P.add(TPL.trunk, x, H(x, z), z, 0, 0.45); } }
    // mountain laurel and rhododendron flower in June in the mountains
    if (wooded && R.mtn && m === 5 && rng(k * 3.3) < 0.25) { const [x, z] = rp(); if (!nearRoad(x, z, 2)) SW.add(TPL.bush, x, H(x, z), z, r1() * 6, 1.1, 0.9, rng(k) < 0.5 ? col(0xf0c8d8) : col(0xe8a8c8)); }
    if ((cv === 19 || cv === 3) && !S.winter && nTuft < 500 && rng(k * 4.1) < 0.4) for (let q = 0; q < 3; q++) { const [x, z] = rp(); if (!nearRoad(x, z, 1.5) && !inBld(x, z)) { SW.add(T2.tuft, x, H(x, z), z, r1() * 6, 0.8 + r1() * 0.6, 1, S.fall ? col(0xb8a060) : col(0x7a9a40)); nTuft++; } }
    if (cv === 4) {
      // standing corn: green in summer, brown and dry in Sept–Oct, stubble after harvest
      if ((m >= 6 && m <= 9) && rng(k * 6.6) < 0.22 && nCorn < 260) { const cc = m >= 8 ? col(0xb8a060) : col(0x5a8a30); for (let q = 0; q < 5; q++) { const x = x0 + 3 + q * 5.5, z = z0 + CELL / 2; if (!nearRoad(x, z, 3) && !inBld(x, z)) { SW.add(T2.cornRow, x, H(x, z), z, 0, 1, m === 6 ? 0.6 : 1, cc, 4.5); nCorn++; } } }
      // Christmas tree farms in the hills of PA, WV and VA, with a choose-and-cut sign in season
      else if (conifFarm && rng(k * 8.8 + t.tx) < 0.025 && nXmas < 6) {
        nXmas++; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const x = x0 + 2.5 + a * 4.5, z = z0 + 2.5 + b * 4.5; if (!nearRoad(x, z, 2) && !inBld(x, z)) SW.add(T2.xmasTree, x, H(x, z), z, a * b, 0.6 + rng(k + a * 7 + b) * 0.9, 0.6 + rng(k + a * 7 + b) * 0.9); }
        if (m >= 10) { const r = segNear(t, x0 + 15, z0 + 15, 80, isDrive); if (r) signOnPost(boardTex('CHRISTMAS TREES', 'CHOOSE & CUT', '#2a5a32', '#ffffff'), 2.4, 1.2, r.x + (x0 + 15 - r.x) / Math.max(1, r.d) * (r.hw + 2), r.z + (z0 + 15 - r.z) / Math.max(1, r.d) * (r.hw + 2), Math.atan2(r.dx, r.dz) + Math.PI / 2); }
      }
      // pumpkin patches and a scarecrow in October
      else if (S.oct && rng(k * 5.2) < 0.03) { for (let q = 0; q < 14; q++) { const [x, z] = rp(); if (!nearRoad(x, z, 2)) P.add(TPL.pumpkin, x, H(x, z), z, r1() * 6, 1.4); } const [x, z] = rp(); SW.add(T2.scarecrow, x, H(x, z), z, r1() * 6, 1); P.add(T2.bales2, x + 2, H(x + 2, z), z, r1(), 1); }
    }
    // lily pads and reeds on lake edges
    if (cv === 1 && t.wl && edgeOf(1)) { const l = t.wl[k]; if (l === l && !R.erie && rng(k * 2.2) < 0.25) for (let q = 0; q < 6; q++) { const [x, z] = rp(); P.add(T2.lily, x, l + 0.03, z, r1() * 6, 0.6 + r1() * 0.8); } if (rng(k * 3.4) < 0.35) { const [x, z] = rp(); SW.add(TPL.reeds, x, H(x, z), z, r1() * 6, 1); } }
    // parking stall lines
    if (cv === 6) for (let rr = 0; rr < 3; rr++) for (let q = 0; q <= 5; q++) { const x = x0 + 0.25 + q * 5.5, z = z0 + 5 + rr * 9; if (nearRoad(x, z, 1) || inBld(x, z)) continue; const y = H(x, z) + 0.06; P.quad([x - 0.06, y, z - 2.3], [x + 0.06, y, z - 2.3], [x - 0.06, y, z + 2.3], [x + 0.06, y, z + 2.3], cool.clone().setScalar(0.92)); }
    // field lines around sports pitches
    if (cv === 17) { const y = H(x0 + CELL / 2, z0 + CELL / 2) + 0.05, wc = col(0xf0f0ea); if (i > 0 && cov[k - 1] !== 17) P.quad([x0 + 1, y, z0], [x0 + 1.15, y, z0], [x0 + 1, y, z0 + CELL], [x0 + 1.15, y, z0 + CELL], wc); if (i < G - 1 && cov[k + 1] !== 17) P.quad([x0 + CELL - 1.15, y, z0], [x0 + CELL - 1, y, z0], [x0 + CELL - 1.15, y, z0 + CELL], [x0 + CELL - 1, y, z0 + CELL], wc); if (j > 0 && cov[k - G] !== 17) P.quad([x0, y, z0 + 1], [x0 + CELL, y, z0 + 1], [x0, y, z0 + 1.15], [x0 + CELL, y, z0 + 1.15], wc); if (j < G - 1 && cov[k + G] !== 17) P.quad([x0, y, z0 + CELL - 1.15], [x0 + CELL, y, z0 + CELL - 1.15], [x0, y, z0 + CELL - 1], [x0 + CELL, y, z0 + CELL - 1], wc); }
    // golf greens: a lighter putting surface under each pin
    if (cv === 9 && rng(k * 8.3) < 0.035) { const x = x0 + CELL / 2, z = z0 + CELL / 2; P.add(T2.disc, x, H(x, z) + 0.04, z, 0, 7, 1, col(0x78c058)); P.add(TPL.pin, x, H(x, z), z, 0, 1); }
    // cemeteries: flags on graves around Memorial Day, Veterans Day and July 4th; fresh flowers otherwise
    if (cv === 8) { const flags = (m === 4 && day >= 20) || (m === 5 && day <= 3) || (m === 6 && day <= 6) || (m === 10 && day >= 6 && day <= 13); for (let q = 0; q < 6; q++) { const x = x0 + 2.4 + (q % 3) * 9, z = z0 + 1.6 + Math.floor(q / 3) * 11.2; if (rng(k * 3 + q) < 0.5 && !nearRoad(x, z, 1.5) && !inBld(x, z)) { if (flags) SW.add(T2.cemFlag, x + 0.3, H(x, z), z, 0, 1.2); else if (!S.winter) SW.add(T2.graveFlowers, x, H(x, z), z + 0.2, 0, 1, 1, LEAF.flowers[(k + q) % 5]); else if (S.xmas) P.add(T2.wreathStand, x, H(x, z), z + 0.3, 0, 0.7); } } }
    // coal country: mine portals cut into hillsides above industrial ground, with a loaded mine car
    if (R.coal && cv === 12 && slope > 0.25 && rng(k * 9.7) < 0.12) { const gx = hg[j * 65 + i + 1] - hg[j * 65 + i], gz = hg[(j + 1) * 65 + i] - hg[j * 65 + i], a = Math.atan2(-gx, -gz), [x, z] = rp(); if (!inBld(x, z) && !nearRoad(x, z, 6)) { const y = H(x, z); P.add(T2.portal, x, y - 0.4, z, a, 1); P.add(T2.minecart, x + Math.sin(a) * 4, H(x + Math.sin(a) * 4, z + Math.cos(a) * 4), z + Math.cos(a) * 4, a, 1); GL.add(TPL.lampHead, x, y - 4.2, z, a, 0.5); } }
    // hunting tree stands at field edges in hunting season (September–January)
    if ((m >= 8 || m === 0) && wooded && edgeOf(cv) && !t.urban && rng(k * 7.3) < 0.03) { const [x, z] = rp(); if (!nearRoad(x, z, 15) && !inBld(x, z)) P.add(T2.deerStand, x, H(x, z), z, r1() * 6, 1); }
    // Chesapeake Bay crab-pot floats and osprey nest platforms along the shore
    if (R.bay && cv === 1 && t.wl && t.wl[k] < 1.5) { if (edgeOf(1) && rng(k * 4.9) < 0.04) { const [x, z] = rp(); P.add(T2.osprey, x, t.wl[k] - 1, z, 0, 1); } else if (rng(k * 6.1) < 0.06) for (let q = 0; q < 5; q++) { const [x, z] = rp(); P.add(T2.crabFloat, x, t.wl[k], z, 0, 1, 1, [col(0xf0a020), col(0xffffff), col(0xe0402a), col(0x30a0d0)][(k + q) % 4]); } }
    // channel buoys on big water: green cans and red nuns
    if ((R.bay || R.erie) && cv === 1 && t.wl && !edgeOf(1) && rng(k * 11.3) < 0.012) { const [x, z] = rp(); P.add(T2.buoy, x, t.wl[k] - 0.3, z, 0, 1, 1, rng(k) < 0.5 ? col(0x2a8a3a) : col(0xc8281e)); }
    // Lake Erie ice-fishing shanties in January and February
    if (R.erie && cv === 1 && t.wl && Math.abs(t.wl[k] - 174.1) < 0.05 && (m === 0 || m === 1) && rng(k * 5.7) < 0.02) for (let q = 0; q < 3; q++) { const [x, z] = rp(); P.add(T2.shanty, x, 174.15, z, r1() * 6, 1, 1, [col(0xc8281e), col(0x2a5aa8), col(0xe8b830), col(0x3a7a3a)][(k + q) % 4]); }
  }

  // ---- roads: markings, furniture and signs read from each road's class, shape, grade and surroundings
  let chev = 0, gant = 0, exits = 0, rails = 0, grade = 0, ices = 0;
  const allV = t.data.v || [];
  for (const p of t.pieces || []) {
    if (!DRIVE.has(p.type) || p.type === 'track') continue;
    const pk = Math.round(p.pts[0][0] * 3 + p.pts[0][1] * 7), rural = !p.urban, major = /motorway|trunk|primary/.test(p.type), mw = p.type === 'motorway';
    // manholes and storm drains on town streets
    if (p.urban && !p.bridge && /residential|tertiary|secondary|primary|unclassified|living/.test(p.type)) for (let d = 18 + rng(pk) * 20; d < p.total; d += 45) {
      const [x, z, dx, dz, y] = alongP(p, d); if (!inside(x, z)) continue;
      P.add(T2.manhole, x - dz * p.hw * 0.3, y + 0.02, z + dx * p.hw * 0.3, 0, 1);
      const s = rng(pk + d) < 0.5 ? 1 : -1, gx = x - dz * (p.hw - 0.3) * s, gz = z + dx * (p.hw - 0.3) * s; P.add(T2.drain, gx, y + 0.02, gz, Math.atan2(dx, dz) + Math.PI / 2, 1);
    }
    // tar patches on country roads
    if (rural && !p.bridge && !p.unpaved && nPatch < 120 && /secondary|tertiary|unclassified|residential|road/.test(p.type)) for (let d = 30; d < p.total; d += 70 + rng(pk + d) * 90) { const [x, z, dx, dz, y] = alongP(p, d); if (!inside(x, z)) continue; const o = (rng(pk * 3 + d) - 0.5) * p.hw; P.add(T2.patch, x - dz * o, y + 0.015, z + dx * o, Math.atan2(dx, dz), 1.2 + rng(d) * 1.5, 1, null, 1.5 + rng(d * 3) * 3); nPatch++; }
    // raised pavement markers and rumble strips on highways
    if (major && !p.urban) for (let d = 6; d < p.total; d += 24) { const [x, z, dx, dz, y] = alongP(p, d); if (!inside(x, z)) continue; DOT.add(T2.dot, x, y + 0.03, z, 0, 1, 1, col(p.oneway ? 0xffffff : 0xffc020)); }
    if (/motorway|trunk/.test(p.type) && !p.bridge) for (const s of [1, -1]) for (let d = 0; d < p.total; d += 6) { const [x, z, dx, dz, y] = alongP(p, d); const ox = x - dz * (p.hw + 0.6) * s, oz = z + dx * (p.hw + 0.6) * s; if (!inside(ox, oz)) continue; P.add(T2.patch, ox, y + 0.01, oz, Math.atan2(dx, dz), 0.4, 1, col(0x3a3836), 2.5); }
    // concrete median barrier on divided motorways (one-way carriageways)
    if (mw && p.oneway && !p.bridge) { let prev = null; for (let d = 0; d <= p.total; d += 6) { const [x, z, dx, dz, y] = alongP(p, d), bx0 = x + dz * (p.hw + 0.5), bz0 = z - dx * (p.hw + 0.5); if (!inside(bx0, bz0)) { prev = null; continue; } if (prev) { P.quad([prev[0], prev[1], prev[2]], [bx0, y, bz0], [prev[0], prev[1] + 0.85, prev[2]], [bx0, y + 0.85, bz0], col(0xc8c4bc)); } prev = [bx0, y, bz0]; } }
    // a state trooper running radar from the shoulder of the interstate
    if (mw && p.total > 500 && rng(pk * 17) < 0.25 && !c.trap) { const [x, z, dx, dz, y] = alongP(p, p.total * 0.3), ox = x - dz * (p.hw + 4), oz = z + dx * (p.hw + 4); if (inside(ox, oz) && !inBld(ox, oz)) { const v0 = makeVehicle('police', 0x1a1c20, t.state); v0.position.set(ox, H(ox, oz), oz); v0.rotation.y = Math.atan2(-dx, -dz) + 0.4; grp.add(v0); c.trap = true; } }
    // summer road work: a lane of cones and a flagger on rural highways, weekdays in daylight
    if (rural && major && !mw && m >= 4 && m <= 9 && wd >= 1 && wd <= 5 && hr > 7 && hr < 17 && p.total > 300 && rng(pk * 19 + day) < 0.12 && !c.work) {
      c.work = true; const d0 = p.total * 0.4; for (let d = d0; d < d0 + 90; d += 6) { const [x, z, dx, dz, y] = alongP(p, d); if (inside(x, z)) P.add(TPL.cone, x - dz * 0.3, y, z + dx * 0.3, 0, 1.3); }
      const [x, z, dx, dz] = alongP(p, d0 - 15), fx = x - dz * (p.hw + 1.2), fz = z + dx * (p.hw + 1.2);
      if (inside(fx, fz)) { const fl = makePerson(pk, undefined, 'worker'); fl.position.set(fx, H(fx, fz), fz); fl.rotation.y = Math.atan2(-dx, -dz); grp.add(fl); P.add(T2.sigPost, fx + dx * 0.6, H(fx, fz), fz + dz * 0.6, 0, 0.8, 0.8); sign(rectTex(['SLOW'], '#f07a1a', '#111111', 'slow'), 0.6, 0.6, fx + dx * 0.6, H(fx, fz) + 2.0, fz + dz * 0.6, Math.atan2(-dx, -dz)); dsign(diamondTex(['ROAD', 'WORK', 'AHEAD'], '#f07a1a'), 1.2, 1.2, x - dx * 150 - dz * (p.hw + 1.6), z - dz * 150 + dx * (p.hw + 1.6), Math.atan2(-dx, -dz)); }
    }
    // overhead green guide signs on interstates
    if (mw && p.ref && p.total > 600 && gant < 2 && rng(pk * 13) < 0.6) {
      const d = p.total * 0.5, [x, z, dx, dz, y] = alongP(p, d); if (inside(x, z)) {
        const dir = p.oneway ? dirName(dx, dz) : dirName(dx, dz), nm = (c.nearestPlace(x + dx * 3000, z + dz * 3000) || '').toUpperCase();
        const ry0 = Math.atan2(dx, dz) + Math.PI / 2, W0 = p.hw + 1.5; for (const sd of [1, -1]) P.add(T2.gPost, x - dz * W0 * sd, y - 0.1, z + dx * W0 * sd, 0, 1); P.add(T2.gBeam, x, y + 7.2, z, ry0, 1, 1, null, 1); P.add(T2.gBeam, x, y + 7.2, z, ry0, 2 * W0, 1, null, 1);
        sign(gantryTex(p.ref.split(';')[0], dir, nm), Math.min(8, p.hw * 1.4), 3.6, x - dx * 0.3, y + 9.4, z - dz * 0.3, Math.atan2(-dx, -dz)); gant++;
      }
    }
    // exit signs where ramps leave the motorway
    if (/motorway_link|trunk_link/.test(p.type) && exits < 3) { const [x, z, dx, dz] = alongP(p, 8), sx = x - dz * (p.hw + 2), sz = z + dx * (p.hw + 2); if (signOnPost(boardTex('EXIT', p.name ? p.name.split(';')[0] : '', '#1f6a3a', '#ffffff'), 1.8, 0.9, sx, sz, Math.atan2(-dx, -dz), false, 2.6)) exits++; }
    // chevrons on sharp rural bends
    if (rural && p.total > 80 && chev < 4) for (let i = 2; i < p.pts.length - 2; i += 2) {
      const a = p.pts[i - 2], b = p.pts[i], cc = p.pts[i + 2], a1 = Math.atan2(b[0] - a[0], b[1] - a[1]), a2 = Math.atan2(cc[0] - b[0], cc[1] - b[1]); let da = a2 - a1; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 0.7) { const s = da > 0 ? -1 : 1; for (const f of [-1, 0, 1]) { const q = p.pts[Math.max(0, Math.min(p.pts.length - 1, i + f))], ox = q[0] + Math.cos(a1) * (p.hw + 2) * s, oz = q[1] - Math.sin(a1) * (p.hw + 2) * s; if (inside(ox, oz) && !inBld(ox, oz)) { P.add(T2.chevPost, ox, H(ox, oz), oz, 0, 1); sign(chevTex(), 0.6, 0.75, ox, H(ox, oz) + 1.9, oz, a1 + Math.PI + (s > 0 ? 0 : Math.PI)); } } chev++; break; }
    }
    // steep-grade warning on long climbs
    if (major && grade < 2 && p.total > 300) { const g = (p.ys[p.ys.length - 1] - p.ys[0]) / p.total; if (Math.abs(g) > 0.055) { const down = g < 0, d0 = down ? 30 : p.total - 30, [x, z, dx, dz] = alongP(p, d0), s = down ? 1 : -1; if (dsign(diamondTex([Math.round(Math.abs(g) * 100) + '%', 'GRADE']), 1.1, 1.1, x - dz * (p.hw + 1.6) * s, z + dx * (p.hw + 1.6) * s, Math.atan2(-dx * s, -dz * s))) grade++; } }
    // bridges: "bridge ices before road" signs and river names
    if (p.bridge && p.total > 30) {
      const [x, z, dx, dz] = alongP(p, 0);
      if (ices < 2 && (R.mtn || t.lat > 38) && dsign(diamondTex(['BRIDGE', 'ICES BEFORE', 'ROAD']), 1.0, 1.0, x - dx * 25 - dz * (p.hw + 1.5), z - dz * 25 + dx * (p.hw + 1.5), Math.atan2(-dx, -dz))) ices++;
      const mid = alongP(p, p.total / 2); let best = null;
      for (const v of allV) { if (!v[1]) continue; const pts = c.decodeV(v); for (const q of pts) { const d = Math.hypot(q[0] - mid[0], q[1] - mid[1]); if (d < 120 && (!best || d < best.d)) best = { d, n: v[1] }; } }
      if (best) signOnPost(blueTex(best.n.toUpperCase()), 3.2, 0.8, x - dx * 6 - dz * (p.hw + 1.5), z - dz * 6 + dx * (p.hw + 1.5), Math.atan2(-dx, -dz), false, 2.2);
      // bridge lamps along the parapet, lit at night
      if (p.total > 80) for (let d = 20; d < p.total - 10; d += 40) { const [bx0, bz0, ddx, ddz, by] = alongP(p, d); for (const s of [1, -1]) { const lx = bx0 - ddz * p.hw * s, lz = bz0 + ddx * p.hw * s; if (!inside(lx, lz)) continue; P.add(TPL.lampPost, lx, by + 1, lz, Math.atan2(ddx, ddz) + (s > 0 ? Math.PI / 2 : -Math.PI / 2), 0.8); GL.add(TPL.lampHead, lx, by + 1, lz, Math.atan2(ddx, ddz) + (s > 0 ? Math.PI / 2 : -Math.PI / 2), 0.8); } }
    }
    // state welcome signs and county line signs where a road crosses a border
    if (life.stateAt && major && p.total > 40) {
      const a = p.pts[0], b = p.pts[p.pts.length - 1], la = tileToLonLat(t.tx + a[0] / TS, t.ty + a[1] / TS), lb = tileToLonLat(t.tx + b[0] / TS, t.ty + b[1] / TS), A = life.stateAt(la[0], la[1]), B = life.stateAt(lb[0], lb[1]);
      if (A.state && B.state && A.state !== B.state) { for (const [from, to, e] of [[A, B, 1], [B, A, 0]]) { const d = e ? p.total - 12 : 12, [x, z, dx0, dz0] = alongP(p, d), dx = e ? dx0 : -dx0, dz = e ? dz0 : -dz0; signOnPost(boardTex('WELCOME TO', to.state.toUpperCase(), '#1f3f7a', '#ffffff'), 3.6, 1.8, x - dz * (p.hw + 2.5), z + dx * (p.hw + 2.5), Math.atan2(-dx, -dz), false, 2.4); } }
      else if (A.county && B.county && A.county !== B.county) for (const [to, e] of [[B, 1], [A, 0]]) { const d = e ? p.total - 10 : 10, [x, z, dx0, dz0] = alongP(p, d), dx = e ? dx0 : -dx0, dz = e ? dz0 : -dz0; signOnPost(boardTex('ENTERING', to.county.toUpperCase(), '#1f6a3a', '#ffffff'), 2.8, 1.4, x - dz * (p.hw + 2), z + dx * (p.hw + 2), Math.atan2(-dx, -dz)); }
    }
  }
  // stop bars and turn arrows at signals; street-name blades at stop signs
  for (const sg of t.sigs || []) {
    const r = segNear(t, sg.x, sg.z, 6, isDrive); if (!r) continue;
    for (const s of [1, -1]) {
      const cx = sg.x - r.dx * 9 * s, cz = sg.z - r.dz * 9 * s; if (!inside(cx, cz)) continue; const y = H(cx, cz) + 0.18, px = -r.dz * s, pz = r.dx * s;
      P.quad([cx, y, cz], [cx + px * r.hw, y, cz + pz * r.hw], [cx - r.dx * 0.5 * s, y, cz - r.dz * 0.5 * s], [cx + px * r.hw - r.dx * 0.5 * s, y, cz + pz * r.hw - r.dz * 0.5 * s], col(0xeeeee6));
      if (r.hw >= 5) { const ax = cx + px * r.hw * 0.5 - r.dx * 4 * s, az = cz + pz * r.hw * 0.5 - r.dz * 4 * s; P.quad([ax - px * 0.1, y, az - pz * 0.1], [ax + px * 0.1, y, az + pz * 0.1], [ax - px * 0.1 - r.dx * 2.2 * s, y, az - pz * 0.1 - r.dz * 2.2 * s], [ax + px * 0.1 - r.dx * 2.2 * s, y, az + pz * 0.1 - r.dz * 2.2 * s], col(0xeeeee6)); P.quad([ax - px * 0.45, y, az - pz * 0.45], [ax + px * 0.45, y, az + pz * 0.45], [ax + r.dx * 1.1 * s, y, az + r.dz * 1.1 * s], [ax + r.dx * 1.1 * s, y, az + r.dz * 1.1 * s], col(0xeeeee6)); }
    }
  }
  let blades = 0;
  for (const sp of t.stops || []) { if (blades > 6) break; const r = segNear(t, sp.x, sp.z, 6, isDrive); if (!r || !r.road.name) continue; const x = sp.x - r.dz * (r.hw + 1.2), z = sp.z + r.dx * (r.hw + 1.2); if (signOnPost(c.greenSign(r.road.name.split(';')[0].toUpperCase(), ''), 1.6, 0.4, x, z, Math.atan2(r.dx, r.dz) + Math.PI / 2, false, 2.9)) blades++; }

  // ---- railways: signal masts along main lines
  for (const rl of t.rails || []) { if (rl.tram || !rl.main) continue; for (let d = 300; d < rl.total; d += 1600) { if (rails++ > 4) break; const a = alongP(rl, d), x = a[0] - a[3] * 3.2, z = a[1] + a[2] * 3.2; if (!inside(x, z)) continue; const y = H(x, z); P.add(T2.railSig, x, y, z, Math.atan2(a[2], a[3]), 1); GRN.add(T2.railLamp, x, y, z, Math.atan2(a[2], a[3]), 1); } }

  // ---- houses: porches, porch lights, antennas, laundry lines, yard sales, junk cars, Halloween and July 4th
  let nh = 0; const monday = wd === 1, saturday = wd === 6, july4 = m === 6 && day >= 1 && day <= 5;
  for (const h of t.houses || []) {
    if (nh++ > 400) break; const q = i => rnd((h.seed || nh) * 7.9 + i), r = segNear(t, h.x, h.z, 45, isDrive), rural = !t.urban && (!r || !r.road.urban);
    if (!r || r.d < 4) continue; const nx = (r.x - h.x) / r.d, nz = (r.z - h.z) / r.d, half = h.box ? Math.min(h.box.wid, h.box.len) / 2 : Math.sqrt(h.area) / 2;
    const fx = h.x + nx * (half + 1.2), fz = h.z + nz * (half + 1.2), ry = Math.atan2(nx, nz);
    if (q(1) < 0.45 && !inBld(fx + nx * 1.4, fz + nz * 1.4)) { P.add(T2.porch, fx, h.y + 0.1, fz, ry, 2.6, 1, null, 1.6); }
    if (q(2) < 0.6) { GL.add(T2.porchLight, h.x + nx * (half + 0.1), h.y + 2.2, h.z + nz * (half + 0.1), ry, 1); if (q(3) < 0.5) lamp(fx, h.y, fz, 0.6); }
    if (rural && h.top && q(4) < 0.18) P.add(T2.antenna, h.x, h.top + 0.8, h.z, q(5) * 6, 1);
    if (h.top && q(13) < 0.05 && (S.winter || S.bare) && chimSmoke.n < 10) { chimSmoke.n++; smokeAt(h.x, h.top + 4, h.z, 0.6); }
    const bx0 = h.x - nx * (half + 8), bz0 = h.z - nz * (half + 8);
    if ((monday || R.amish) && rural && q(6) < (R.amish ? 0.6 : 0.2) && !inBld(bx0, bz0) && !nearRoad(bx0, bz0, 3)) { const y = H(bx0, bz0); P.add(T2.linePosts, bx0, y, bz0, ry + Math.PI / 2, 1); for (let k = 0; k < 6; k++) SW.add(TPL.lampUnit, bx0 + Math.cos(ry) * (k - 2.5) * 1.2, y + 1.55, bz0 - Math.sin(ry) * (k - 2.5) * 1.2, ry, 0.7, 0.7, R.amish ? [col(0x2a3a6a), col(0x4a2a5a), col(0x1a1a1a), col(0x2a4a3a)][k % 4] : CARC[(k * 3 + nh) % CARC.length], 0.05); }
    if (saturday && hr > 7 && hr < 14 && !R.amish && q(7) < 0.04) { for (let k = 0; k < 3; k++) { const tx0 = fx + nx * 4 + Math.cos(ry) * (k - 1) * 2.2, tz0 = fz + nz * 4 - Math.sin(ry) * (k - 1) * 2.2; if (!nearRoad(tx0, tz0, 1)) P.add(T2.saleTable, tx0, H(tx0, tz0), tz0, ry, 1); } if (c.idlePeople) c.idlePeople.push({ x: fx + nx * 5, z: fz + nz * 5, kind: 'shopper' }); signOnPost(boardTex('YARD SALE', 'TODAY', '#ffd200', '#111111'), 1.2, 0.6, r.x - nx * (r.hw + 1), r.z - nz * (r.hw + 1), ry + Math.PI, false, 1.2); }
    if (rural && q(8) < 0.06 && !R.amish) { const jx = bx0 + Math.cos(ry) * 6, jz = bz0 - Math.sin(ry) * 6; if (!inBld(jx, jz) && !nearRoad(jx, jz, 3)) P.add(rng(nh) < 0.5 ? T2.junkCar : TPL.parkedTruck, jx, H(jx, jz) - 0.15, jz, q(9) * 6, 1, 1, [col(0x7a5a3a), col(0x5a6a5a), col(0x8a3a2a), col(0x6a6a5a)][nh % 4]); }
    if (july4 && q(10) < 0.3) flagAt(fx, h.y, fz, 0.6);
    if (m === 9 && day >= 25 && hr > 17 && q(11) < 0.3 && c.idlePeople) c.idlePeople.push({ x: fx + nx * 3, z: fz + nz * 3, kind: 'trick' });
  }

  // ---- farms: Amish water-pumping windmills, hitch rails, grain bins on flat Ohio farmland, horse jumps in the Bluegrass
  for (const f of t.farms || []) {
    const q = i => rnd((f.seed || 1) * 9.1 + i), side = Math.sqrt(f.area) / 2 + 6;
    if (R.amish && q(1) < 0.6) { const x = f.x - side, z = f.z - side * 0.5; if (!inBld(x, z) && !nearRoad(x, z, 4)) { const y = H(x, z); P.add(T2.pumpWind, x, y, z, 0, 1); const hub = new THREE.Group(); hub.position.set(x, y + 10.3, z + 0.5); hub.add(tplMesh2('pumpFan', c.propMat)); anim(hub, (o, dt) => { o.children[0].rotation.z += dt * (1.5 + ENV.windU.value * 2); }); } }
    const flat = Math.abs(H(f.x + 40, f.z) - H(f.x - 40, f.z)) + Math.abs(H(f.x, f.z + 40) - H(f.x, f.z - 40)) < 6;
    if (flat && t.lon < -80.5 && t.lat > 39 && q(2) < 0.5) for (let k = 0; k < 2 + (q(3) * 3 | 0); k++) { const x = f.x + side + 6 + k * 9.5, z = f.z - side; if (!inBld(x, z) && !nearRoad(x, z, 5)) P.add(T2.grainBin, x, H(x, z), z, 0, 0.9 + q(k) * 0.3); }
    if (R.horse && q(4) < 0.4) for (let k = 0; k < 3; k++) { const x = f.x + side + 15 + k * 12, z = f.z + side + 10; if (!inBld(x, z) && !nearRoad(x, z, 4) && coverOf(t, x, z) !== 5) P.add(T2.jumpHorse, x, H(x, z), z, q(k) * 3, 1); }
    if ((R.mtn || t.lat < 38.5) && q(5) < 0.25 && c.idlePeople) c.idlePeople.push({ x: f.x + side, z: f.z, kind: 'farmer' });
  }

  // ---- POIs: what the map says is here
  const sunday = wd === 0, mealtime = (hr > 11 && hr < 13.5) || (hr > 17 && hr < 19.5);
  let nb = 0;
  for (const p of t.data.p || []) {
    const x = p[0] / 4096 * TS, z = p[1] / 4096 * TS; if (!inside(x, z)) continue;
    const v = p[3], cat = p[2], name = p[4] || '', ex = p[5] || {}, k = p[0] * 5 + p[1] * 3;
    const r = segNear(t, x, z, 120, isDrive), y = H(x, z);
    const nx = r ? (x - r.x) / Math.max(1, r.d) : 1, nz = r ? (z - r.z) / Math.max(1, r.d) : 0, ry = Math.atan2(-nx, -nz);
    const curb = (off = 2.5) => r ? [r.x + nx * (r.hw + off), r.z + nz * (r.hw + off)] : [x + 8, z];
    const front = f => r ? [x + (r.x - x) * f, z + (r.z - z) * f] : [x + 10, z];
    const board = (bg, fg, sub, sym, w0 = 2.4) => { const [sx, sz] = curb(2.2); return signOnPost(boardTex(name.length > 26 ? name.slice(0, 26) : name, sub || '', bg, fg, sym), w0, w0 / 2, sx, sz, r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, false, 1.4); };
    const oh = ex.oh ? openNow(ex.oh) : null;
    switch (v) {
      case 'place_of_worship': {
        const rl = ex.rl || 'christian', sym = rl === 'jewish' ? '✡' : rl === 'muslim' ? '☪' : rl === 'christian' ? '✝' : rl === 'buddhist' ? '☸' : '';
        if (name && nb++ < 10) board('#ffffff', '#2a2a2a', sunday ? 'SERVICES SUNDAY' : 'ALL WELCOME', sym, 2.6);
        if (sunday && hr > 8.5 && hr < 12.5) { const [cx, cz] = front(0.35); for (let a = 0; a < 8; a++) { const px = cx + Math.cos(ry) * (a - 4) * 3, pz = cz - Math.sin(ry) * (a - 4) * 3; if (!inBld(px, pz) && !nearRoad(px, pz, 1.5)) P.add(rng(k + a) < 0.4 ? TPL.parkedTruck : TPL.parked, px, H(px, pz), pz, ry, 1, 1, CARC[(k + a * 5) % CARC.length]); } if (c.idlePeople) for (let a = 0; a < 3; a++) c.idlePeople.push({ x: cx, z: cz, kind: 'church' }); }
        break;
      }
      case 'school': {
        if (!r) break; const sch = wd >= 1 && wd <= 5 && ((hr > 6.8 && hr < 8.7) || (hr > 14.3 && hr < 16.2));
        for (const s of [1, -1]) { const sx = r.x + r.dx * 120 * s - r.dz * (r.hw + 1.6) * s, sz = r.z + r.dz * 120 * s + r.dx * (r.hw + 1.6) * s; const sgn = signOnPost(rectTex(['SCHOOL', 'SPEED', 'LIMIT', '15'], '#ffffff', '#111111', 'sz'), 0.8, 1.1, sx, sz, Math.atan2(r.dx * s, r.dz * s), false, 2.4); if (sgn && sch) AMB.add(T2.beacon2, sx, H(sx, sz) + 3.2, sz, Math.atan2(r.dx * s, r.dz * s), 1); }
        if (ex.sp === 'american_football' || rng(k) < 0.5) { const fx = x + 60, fz = z + 40; if (!inBld(fx, fz) && coverOf(t, fx, fz) === 17) { P.add(T2.uprights, fx, H(fx, fz), fz, 0, 1); P.add(T2.uprights, fx, H(fx, fz + 100), fz + 100, Math.PI, 1); } }
        break;
      }
      case 'hospital': if (r) for (const s of [1, -1]) { const sx = r.x + r.dx * 200 * s - r.dz * (r.hw + 1.6) * s, sz = r.z + r.dz * 200 * s + r.dx * (r.hw + 1.6) * s; signOnPost(rectTex(['H'], '#1f4f9a', '#ffffff', 'hosp'), 0.9, 1.1, sx, sz, Math.atan2(r.dx * s, r.dz * s)); } break;
      case 'post_office': { const [cx, cz] = curb(1.0); if (!inBld(cx, cz)) { P.add(TPL.mailbox, cx, H(cx, cz), cz, ry + Math.PI, 1); P.add(TPL.mailbox, cx + Math.cos(ry) * 0.8, H(cx, cz), cz - Math.sin(ry) * 0.8, ry + Math.PI, 1); } break; }
      case 'townhall': case 'courthouse': { // clock-tower cupola on the county courthouse or town hall
        const bh = c.roofAt(x, z); if (bh) { P.add(T2.cupola, x, bh - 0.1, z, ry + Math.PI, v === 'courthouse' ? 1.3 : 1); P.add(T2.clockFace, x, bh - 0.1, z, ry + Math.PI, v === 'courthouse' ? 1.3 : 1); }
        if (name) board('#f0e6d0', '#2a2a2a', v === 'courthouse' ? 'COUNTY COURTHOUSE' : 'TOWN HALL'); break;
      }
      case 'library': { const [cx, cz] = curb(1.2); if (!inBld(cx, cz)) P.add(T2.dropBox, cx, H(cx, cz), cz, ry + Math.PI, 1); if (name) board('#2a4a6a', '#ffffff', 'PUBLIC LIBRARY'); break; }
      case 'peak': { const el = parseFloat(ex.el || '0'); if (el > 850 && rng(k) < 0.45 && coverOf(t, x, z) !== 16) P.add(T2.lookout, x + 6, H(x + 6, z), z, 0.3, 1); break; }
      case 'dam': { const gx = H(x + 8, z) - H(x - 8, z), gz = H(x, z + 8) - H(x, z - 8), a = Math.atan2(gx, gz) + Math.PI / 2; P.add(T2.damWall, x, y - 6, z, a, 1); P.add(T2.damFoam, x, y - 6, z, a, 1); smokeAt(x + Math.sin(a + 1.57) * 6, y - 4, z + Math.cos(a + 1.57) * 6, 1.4); break; }
      case 'rapids': for (let q = 0; q < 10; q++) { const a = q * 2.4, d = 3 + q * 2.2; P.add(TPL.rock, x + Math.cos(a) * d, y - 0.4, z + Math.sin(a) * d, a, 0.6 + rng(k + q) * 1.2, 0.8, col(0x8a857c)); } break;
      case 'aerodrome': case 'airstrip': { const g = new THREE.Group(); g.position.set(x - 20, y + 9, z); g.add(new THREE.Mesh(new THREE.ConeGeometry(2, 60, 8, 1, true).rotateZ(Math.PI / 2).translate(30, 0, 0), PM2.aero)); g.children[0].userData.shared = false; P.add(TPL.floodPole, x - 20, y - 13, z, 0, 1); anim(g, (o, dt) => { o.rotation.y += dt * 1.6; }); break; }
      case 'shelter': if (!inBld(x, z)) P.add(T2.pavilion, x, y, z, ry, 1); break;
      case 'information': P.add(T2.infoBoard, x, y, z, ry + Math.PI, 1); break;
      case 'nature_reserve': case 'park': case 'golf_course': case 'camp_site': case 'national_park': { if (name && nb++ < 12) { const [sx, sz] = curb(3); signOnPost(brownTex(name.toUpperCase(), v === 'golf_course' ? 'GOLF COURSE' : v === 'camp_site' ? 'CAMPGROUND' : ''), 3.2, 1.2, sx, sz, r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, false, 1.3); }
        if (v === 'golf_course') for (let q = 0; q < 6; q++) { const px = x + 12 + (q % 3) * 1.8, pz = z + 8 + Math.floor(q / 3) * 3; if (!inBld(px, pz)) P.add(T2.golfCart, px, H(px, pz), pz, 0, 1); }
        if (v === 'golf_course' && c.idlePeople && hr > 7 && hr < 19 && !S.winter) c.idlePeople.push({ x: x + 40, z: z + 40, kind: 'golfer' }, { x: x + 42, z: z + 41, kind: 'golfer' });
        break; }
      case 'funeral_directors': { const [cx, cz] = front(0.4); if (!inBld(cx, cz)) { const hv = makeVehicle('hearse', 0x111114); hv.position.set(cx, H(cx, cz), cz); hv.rotation.y = ry + Math.PI / 2; grp.add(hv); } if (name) board('#1a1a1a', '#e8e0c8', 'FUNERAL HOME'); break; }
      case 'car': if (cat === 'shop') { const [cx, cz] = curb(4); for (const s of [-1, 1]) { const px = cx + Math.cos(ry) * 8 * s, pz = cz - Math.sin(ry) * 8 * s; if (!inBld(px, pz)) SW.add(T2.tubeMan, px, H(px, pz), pz, 0, 1, 1, [col(0xff3a2a), col(0x2a8aff), col(0xffd02a)][(k + s + 1) % 3]); } } break;
      case 'antiques': { const [cx, cz] = front(0.3); for (let q = 0; q < 2; q++) { const px = cx + Math.cos(ry) * (q - 0.5) * 1.2, pz = cz - Math.sin(ry) * (q - 0.5) * 1.2; if (!inBld(px, pz)) P.add(T2.rocker, px, H(px, pz), pz, ry + Math.PI, 1); } break; }
      case 'theatre': case 'cinema': if (name) { const [cx, cz] = front(0.45); if (!inBld(cx, cz)) { const yy = H(cx, cz); sign(boardTex(name.toUpperCase(), v === 'cinema' ? 'NOW SHOWING' : 'TONIGHT', '#1a1a1a', '#ffd870'), 5, 2.5, cx, yy + 4.4, cz, ry, true); for (let q = 0; q < 10; q++) NEON.add(T2.dot, cx + Math.cos(ry) * (q - 4.5) * 0.5, yy + 5.75, cz - Math.sin(ry) * (q - 4.5) * 0.5, 0, 1.2, 1.2, col(0xffe8a0)); } } break;
      case 'chemist': case 'pharmacy': { const br = sbrand(ex.br || name); if (br && name) board(br[0], br[1], 'PHARMACY'); else { const [sx, sz] = curb(2); signOnPost(rectTex(['Rx'], '#1f7a3a', '#ffffff', 'rx'), 0.9, 1.1, sx, sz, r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, true, 2.6); } break; }
      case 'hairdresser': case 'barber': { const [cx, cz] = front(0.3); if (!inBld(cx, cz)) { const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 12), new THREE.MeshBasicMaterial({ map: poleTex() })); pm.position.set(cx, H(cx, cz) + 1.9, cz); anim(pm, (o, dt) => { o.material.map.offset.y -= dt * 0.3; }); P.add(T2.sigPost, cx, H(cx, cz), cz, 0, 0.5, 0.6); } break; }
      case 'restaurant': case 'cafe': case 'ice_cream': {
        const cc = cuisineCol(ex.cu) || sbrand(ex.br || name); if (cc && name && nb++ < 14) board(cc[0], cc[1], ex.cu ? ex.cu.split(';')[0].replace(/_/g, ' ').toUpperCase() : '');
        if (S.summer || (m >= 4 && m <= 8)) { const [cx, cz] = front(0.3); for (let q = 0; q < 3; q++) { const px = cx + Math.cos(ry) * (q - 1) * 3, pz = cz - Math.sin(ry) * (q - 1) * 3; if (!inBld(px, pz) && !nearRoad(px, pz, 1.5)) { P.add(T2.patioTable, px, H(px, pz), pz, 0, 1, 1, LEAF.tent[(k + q) % 5]); if (c.idlePeople && hr > 11 && hr < 21 && q === 1) c.idlePeople.push({ x: px + 0.8, z: pz, kind: 'diner' }); } } }
        if (oh && oh.open && name) { const [cx, cz] = front(0.42); if (!inBld(cx, cz)) { sign(boardTex('OPEN', '', '#1a1a1a', '#ff3a6a'), 0.9, 0.45, cx, H(cx, cz) + 1.6, cz, ry, true); } }
        break;
      }
      case 'fast_food': { const cc = sbrand(ex.br || name) || cuisineCol(ex.cu); if (cc && name && nb++ < 14) board(cc[0], cc[1], 'DRIVE-THRU');
        if (mealtime) { const [cx, cz] = front(0.2); for (let q = 0; q < 4; q++) { const px = cx + Math.cos(ry) * (q * 5.5 + 6), pz = cz - Math.sin(ry) * (q * 5.5 + 6); if (!inBld(px, pz) && !nearRoad(px, pz, 1)) P.add(TPL.parked, px, H(px, pz), pz, ry + Math.PI / 2, 1, 1, CARC[(k + q * 7) % CARC.length]); } }
        break; }
      case 'bar': case 'pub': { const [cx, cz] = front(0.42); if (!inBld(cx, cz)) { const yy = H(cx, cz) + 2.2; for (let q = 0; q < 3; q++) NEON.add(TPL.lampUnit, cx + Math.cos(ry) * (q - 1) * 0.9, yy, cz - Math.sin(ry) * (q - 1) * 0.9, ry, 0.6, 0.35, [col(0xff3a8a), col(0x3ad0ff), col(0xffc03a)][q], 0.05); } if (c.idlePeople && (ENV.night || 0) > 0.5) c.idlePeople.push({ x: cx, z: cz, kind: 'smoker' }); break; }
      case 'motel': { const [sx, sz] = curb(3); const s = signOnPost(boardTex('VACANCY', '', '#1a1a1a', '#ff4a3a'), 1.8, 0.6, sx, sz, r ? Math.atan2(r.dx, r.dz) + Math.PI / 2 : 0, true, 3.2); break; }
      case 'convenience': { const [cx, cz] = front(0.3); if (!inBld(cx, cz)) { P.add(T2.iceBox, cx, H(cx, cz), cz, ry + Math.PI, 1); const px = cx + Math.cos(ry) * 2.4, pz = cz - Math.sin(ry) * 2.4; P.add(T2.cage, px, H(px, pz), pz, ry + Math.PI, 1); } const br = sbrand(ex.br || name); if (br && name) board(br[0], br[1], ''); break; }
      case 'supermarket': case 'department_store': case 'variety_store': { const br = sbrand(ex.br || name); if (br && name && nb++ < 14) board(br[0], br[1], ''); const [cx, cz] = front(0.55); if (!inBld(cx, cz) && !nearRoad(cx, cz, 2)) { P.add(T2.corral, cx, H(cx, cz), cz, ry, 1); for (let q = 0; q < 4; q++) P.add(T2.cart, cx + 0.5, H(cx, cz), cz - 1.5 + q * 0.5, ry, 1); } break; }
      case 'car_repair': case 'tyres': { const [cx, cz] = front(0.35); if (!inBld(cx, cz)) { P.add(T2.tires, cx, H(cx, cz), cz, 0, 1); P.add(T2.tires, cx + 0.9, H(cx, cz), cz, 0, 1, 0.6); for (let q = 0; q < 3; q++) { const px = cx + Math.cos(ry) * (q + 1) * 3.2, pz = cz - Math.sin(ry) * (q + 1) * 3.2; if (!inBld(px, pz) && !nearRoad(px, pz, 1)) P.add(rng(k + q) < 0.5 ? TPL.parkedTruck : TPL.parked, px, H(px, pz), pz, ry, 1, 1, CARC[(k + q * 5) % CARC.length]); } } break; }
      case 'hardware': case 'doityourself': case 'farm': case 'agrarian': case 'garden_centre': { const [cx, cz] = front(0.5); for (let q = 0; q < 4; q++) { const px = cx + Math.cos(ry) * (q - 1.5) * 4, pz = cz - Math.sin(ry) * (q - 1.5) * 4; if (!inBld(px, pz) && !nearRoad(px, pz, 2)) P.add(T2.shed, px, H(px, pz), pz, ry + Math.PI, 0.8, 0.8, [col(0xc8b090), col(0x8a3a2a), col(0xe8e4dc), col(0x6a7a5a)][(k + q) % 4]); } const br = sbrand(ex.br || name); if (br && name) board(br[0], br[1], ''); break; }
      case 'bank': { const br = sbrand(ex.br || name); if (name && nb++ < 14) board(br ? br[0] : '#1a3a5a', br ? br[1] : '#ffffff', 'BANK'); break; }
      case 'community_centre': case 'fitness_centre': case 'sports_centre': case 'clinic': case 'doctors': case 'dentist': case 'veterinary': if (name && nb++ < 14) board('#e8e4dc', '#1a3a5a', v.replace(/_/g, ' ').toUpperCase()); break;
      case 'insurance': case 'lawyer': case 'accountant': case 'tax_advisor': case 'estate_agent': if (name && nb++ < 14) board('#2a2a2a', '#e8d8b0', ''); break;
      case 'pitch': { // equipment from the mapped sport
        const sp = ex.sp || ''; if (/baseball|softball/.test(sp)) { P.add(T2.diamond, x, y, z, 0, 1); P.add(TPL.backstop, x - 12, y, z - 12, Math.PI / 4, 1); }
        else if (/basketball/.test(sp)) { P.add(T2.bbHoop, x, y, z - 12, 0, 1); P.add(T2.bbHoop, x, y, z + 12, Math.PI, 1); }
        else if (/tennis/.test(sp)) { P.add(T2.tennisNet, x, y, z, 0, 1); }
        else if (/american_football/.test(sp)) { P.add(T2.uprights, x, y, z - 50, 0, 1); P.add(T2.uprights, x, y, z + 50, Math.PI, 1); }
        else if (/soccer/.test(sp)) { P.add(TPL.goal, x, y, z - 45, 0, 1); P.add(TPL.goal, x, y, z + 45, 0, 1); }
        if (wd === 6 && hr > 8 && hr < 13 && /soccer|baseball|softball/.test(sp) && c.idlePeople) for (let q = 0; q < 6; q++) c.idlePeople.push({ x: x + (q - 3) * 6, z: z + (q % 2) * 10, kind: 'kidplay' });
        break;
      }
    }
    if (cat === 'shop' && R.amish && rng(k * 3) < 0.6 && r) { const [cx, cz] = front(0.5); if (!inBld(cx, cz) && !nearRoad(cx, cz, 1.5)) { P.add(T2.hitch, cx, H(cx, cz), cz, ry, 1); const bg = makeVehicle('buggy', 0x1a1a1c); bg.position.set(cx + Math.sin(ry) * 3, H(cx, cz), cz + Math.cos(ry) * 3); bg.rotation.y = ry + Math.PI; grp.add(bg); } }
  }
  // neighbourhood and hamlet entrance signs
  for (const pl of places) {
    if (!/neighbourhood|suburb|hamlet|quarter/.test(pl.k) || !inside(pl.x, pl.z)) continue;
    const r = segNear(t, pl.x, pl.z, 150, isDrive); if (!r) continue;
    signOnPost(boardTex(pl.n, '', pl.k === 'hamlet' ? '#1f6a3a' : '#e8e0cc', pl.k === 'hamlet' ? '#ffffff' : '#3a2a1a'), 2.4, 1.0, r.x - r.dz * (r.hw + 2.5), r.z + r.dx * (r.hw + 2.5), Math.atan2(r.dx, r.dz) + Math.PI / 2, false, 1.3);
  }
  // ski areas: snow guns along the lifts in winter, and skiers coming down
  if (S.winter || m === 2 || m === 10) for (const al of t.data.al || []) {
    const pts = c.decodeAl(al); if (pts.length < 2) continue; const a = pts[0], b = pts[pts.length - 1];
    for (let q = 1; q < 6; q++) { const f = q / 6, x = a[0] + (b[0] - a[0]) * f + 20, z = a[1] + (b[1] - a[1]) * f; if (inside(x, z)) P.add(T2.snowGun, x, H(x, z), z, Math.atan2(b[0] - a[0], b[1] - a[1]), 1); }
    const skiers = new THREE.Group(); for (let q = 0; q < 6; q++) { const pp = makePerson(q * 13 + 7, [0xc8281e, 0x2a5aa8, 0xf0e020, 0x111111, 0x3ad04a, 0xe060a0][q]); pp.userData.ph = q / 6; pp.userData.off = (q % 3 - 1) * 14 - 30; skiers.add(pp); }
    anim(skiers, (o, dt, tm, near) => { if (!near) return; for (const s of o.children) { const f = (tm * 0.012 + s.userData.ph) % 1, x = b[0] + (a[0] - b[0]) * f + Math.sin(f * 30 + s.userData.ph * 9) * 8 + s.userData.off, z = b[1] + (a[1] - b[1]) * f; s.position.set(x, H(x, z), z); s.rotation.y = Math.atan2(a[0] - b[0], a[1] - b[1]) + Math.sin(f * 30) * 0.5; s.rotation.x = 0.25; } });
  }
  // build batches owned by this pass
  POOL.mesh(PM2.pool, grp, false); DOT.mesh(c.glowMat, grp, false); NEON.mesh(PM2.neon, grp, false); AMB.mesh(PM2.amber, grp, false); RED2.mesh(PM2.red, grp, false); GRN.mesh(PM2.green, grp, false);
}
