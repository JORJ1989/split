// Scene (from extractArea) -> tiled 3D geometry plus gameplay data.
import { Mesh } from './mesh.js';
import { triangulate, clipConvex } from './triangulate.js';
import { densify, solveHeights } from './heights.js';
import { pointInRing, signedArea } from '../geometry.js';

export const LAYERS = ['terrain', 'areas', 'water', 'sidewalks', 'paths', 'roads', 'markings', 'rail', 'barriers', 'walls', 'roofs', 'trees', 'props'];

const Y = { land: 0.02, green: 0.05, hard: 0.08, water: 0.11, sidewalk: 0.14, path: 0.16, road: 0.2, mark: 0.23, bed: 0.17, rail: 0.26 };

const GREEN = { park: '#8fbc6a', wood: '#5f8f4a', forest: '#5f8f4a', grass: '#93bf6c', meadow: '#a3c374', garden: '#8fbc6a', golf_course: '#9cc775', cemetery: '#8cae78', nature_reserve: '#86b066', recreation_ground: '#93bf6c', scrub: '#84a05c', grassland: '#a3c374', wetland: '#7a9c78', playground: '#c9b27c', pitch: '#6fa85a', village_green: '#93bf6c', farmland: '#c2b877', orchard: '#8aab5c' };
const HARD = { parking: '#6d6e70', pavement: '#9a9893', apron: '#8d8d8d', runway: '#4a4b4e', taxiway: '#5d5e60', helipad: '#77787a', fuel: '#8b8780', sand: '#d9cc9a', beach: '#e0d3a3', track: '#a8624a' };
const LAND = { residential: '#aaa79d', commercial: '#aba39c', retail: '#b0a29a', industrial: '#9b9995', construction: '#a8987c', school: '#b5ac94', university: '#b5ac94', hospital: '#bcaaa6', railway: '#8f8a84' };

const WALLS = {
  low: ['#b5654a', '#c9b79c', '#a8543f', '#d8cfc0', '#8f9aa3', '#c2a27e', '#b8b2a7', '#9c6b52'],
  tall: ['#7f97ab', '#8a8f96', '#a7b4bd', '#6f8296', '#b9b3a6', '#93a8b0'],
};
const NAMED = { white: '#e8e8e4', black: '#333333', grey: '#8c8c8c', gray: '#8c8c8c', red: '#a34a3c', brown: '#7d5a44', yellow: '#d5bd63', beige: '#cdbd9c', blue: '#5f7fa8', green: '#6d8f6a', orange: '#c67d45', tan: '#c2a47c', silver: '#b4b8bc' };

export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
const random = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const r2 = (v) => Math.round(v * 100) / 100;

const centroid = (ring) => {
  let x = 0; let y = 0; let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const c = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    x += (ring[j][0] + ring[i][0]) * c;
    y += (ring[j][1] + ring[i][1]) * c;
    a += c;
  }
  return Math.abs(a) < 1e-9 ? ring[0] : [x / (3 * a), y / (3 * a)];
};

function wallColour(b) {
  const tag = b.colour?.trim().toLowerCase();
  if (tag && /^#[0-9a-f]{6}$/.test(tag)) return tag;
  if (tag && Object.hasOwn(NAMED, tag)) return NAMED[tag];
  const palette = b.height > 24 ? WALLS.tall : WALLS.low;
  return palette[hash(b.id) % palette.length];
}

/** Drop building outlines that are mostly replaced by building:part features. */
function withoutReplacedOutlines(buildings) {
  const parts = buildings.filter((b) => b.part).map((b) => ({ c: centroid(b.outer), area: Math.abs(signedArea(b.outer)) }));
  if (!parts.length) return buildings;
  return buildings.filter((b) => {
    if (b.part) return true;
    let covered = 0;
    for (const p of parts) if (pointInRing(p.c, b.outer)) covered += p.area;
    return covered < 0.6 * Math.abs(signedArea(b.outer));
  });
}

export const GARAGE_KINDS = /^(amenity:fuel|shop:car_repair|shop:tyres|amenity:car_wash|repair:parking)$/;
const PITCHED_KINDS = /^(house|detached|semidetached_house|terrace|residential|bungalow|cabin|farm|garage|shed|hut|yes)$/;
const PITCHED_SHAPES = new Set(['gabled', 'hipped', 'pyramidal', 'side_hipped', 'gambrel', 'saltbox', 'half-hipped']);
const ROOF_TILES = ['#5b4a42', '#6e6a66', '#4f5359', '#7a4b3a', '#665a52'];

/** Drop vertices on straight runs, so a rectangle with extra nodes is still 4 corners. */
function corners(ring) {
  const out = ring.filter((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length];
    const c = ring[(i + 1) % ring.length];
    const ux = p[0] - a[0]; const uy = p[1] - a[1];
    const vx = c[0] - p[0]; const vy = c[1] - p[1];
    const cross = (ux * vy - uy * vx) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
    return Math.abs(cross) > 0.14;
  });
  return out.length >= 3 ? out : ring;
}

/**
 * Gabled, hipped or pyramidal roof for a near-rectangular footprint, as faces in map space.
 * Returns null when the building should keep a flat roof. OSM rarely tags roof shapes, so
 * small houses get a pitched roof by default; the shape is varied deterministically.
 */
export function pitchedRoof(b, base, top) {
  const tagged = b.roofShape;
  if (tagged && !PITCHED_SHAPES.has(tagged)) return null;
  if (b.holes.length || base > 0.1) return null;
  const p = corners(b.outer);
  const area = Math.abs(signedArea(p));
  if (!tagged && !(PITCHED_KINDS.test(b.kind) && top <= 14 && area > 15 && area < (b.kind === 'yes' ? 260 : 450))) return null;
  if (p.length !== 4) return null;
  for (let i = 0; i < 4; i++) { // convex and near right-angled
    const a = p[(i + 3) % 4]; const q = p[i]; const c = p[(i + 1) % 4];
    const ux = q[0] - a[0]; const uy = q[1] - a[1]; const vx = c[0] - q[0]; const vy = c[1] - q[1];
    const n = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (ux * vy - uy * vx <= 0 || Math.abs((ux * vx + uy * vy) / n) > 0.35) return null;
  }
  const len = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [p0, p1, p2, p3] = len(p[0], p[1]) + len(p[2], p[3]) >= len(p[1], p[2]) + len(p[3], p[0]) ? p : [p[1], p[2], p[3], p[0]];
  const width = (len(p1, p2) + len(p3, p0)) / 2;
  const mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const mA = mid(p3, p0);
  const mB = mid(p1, p2);
  const L = len(mA, mB);
  const dir = [(mB[0] - mA[0]) / L, (mB[1] - mA[1]) / L];
  const shape = tagged === 'pyramidal' ? 'pyramidal' : tagged === 'hipped' ? 'hipped' : tagged ? 'gabled' : hash(b.id) % 10 < 6 ? 'gabled' : 'hipped';
  const inset = shape === 'gabled' ? 0 : shape === 'pyramidal' ? L / 2 : Math.min(width / 2, L / 2);
  const rise = Math.max(1, Math.min(width * 0.35, 4));
  const eaves = Math.max(base + 2.2, top - rise);
  const ridge = eaves + rise;
  const rA = [mA[0] + dir[0] * inset, mA[1] + dir[1] * inset, ridge];
  const rB = [mB[0] - dir[0] * inset, mB[1] - dir[1] * inset, ridge];
  const e = (q) => [q[0], q[1], eaves];
  const peak = inset >= L / 2 - 1e-6;
  const slopes = peak
    ? [[e(p0), e(p1), rB], [e(p2), e(p3), rA]]
    : [[e(p0), e(p1), rB, rA], [e(p2), e(p3), rA, rB]];
  const ends = [[e(p1), e(p2), rB], [e(p3), e(p0), rA]];
  return { eaves, ridge, slopes, ends, gable: shape === 'gabled' };
}

export function buildWorld(scene, { tileSize = 250 } = {}) {
  const { bbox, metresPerDegree: m } = scene.meta;
  const halfW = ((bbox.maxLon - bbox.minLon) / 2) * m.lon;
  const halfH = ((bbox.maxLat - bbox.minLat) / 2) * m.lat;
  const world = [-halfW, -halfH, halfW, halfH];
  const cols = Math.max(1, Math.ceil((2 * halfW) / tileSize));
  const rows = Math.max(1, Math.ceil((2 * halfH) / tileSize));

  const tiles = new Map();
  const tileAt = (i, j) => {
    const key = `${i}_${j}`;
    let t = tiles.get(key);
    if (!t) {
      const rect = [world[0] + i * tileSize, world[1] + j * tileSize,
        Math.min(world[0] + (i + 1) * tileSize, world[2]), Math.min(world[1] + (j + 1) * tileSize, world[3])];
      t = { key, i, j, rect, layers: Object.fromEntries(LAYERS.map((n) => [n, new Mesh()])), buildings: [], props: [], pois: [], barriers: [] };
      tiles.set(key, t);
    }
    return t;
  };
  const inWorld = ([x, y]) => x >= world[0] && x <= world[2] && y >= world[1] && y <= world[3];
  const tileFor = ([x, y]) => tileAt(
    Math.min(cols - 1, Math.max(0, Math.floor((x - world[0]) / tileSize))),
    Math.min(rows - 1, Math.max(0, Math.floor((y - world[1]) / tileSize))),
  );

  /** Convex face of [x, y, h], clipped across the tiles it overlaps. */
  const spread = (layer, points, hex) => {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - world[0]) / tileSize));
    const i1 = Math.min(cols - 1, Math.floor((Math.max(...xs) - world[0]) / tileSize));
    const j0 = Math.max(0, Math.floor((Math.min(...ys) - world[1]) / tileSize));
    const j1 = Math.min(rows - 1, Math.floor((Math.max(...ys) - world[1]) / tileSize));
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const tile = tileAt(i, j);
        const clipped = clipConvex(points, tile.rect);
        if (clipped.length) tile.layers[layer].face(clipped, hex);
      }
    }
  };
  const flat = (layer, feature, h, hex) =>
    triangulate([feature.outer, ...feature.holes], (a, b, c) => spread(layer, [[...a, h], [...b, h], [...c, h]], hex));

  // Ground
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const [x0, y0, x1, y1] = tileAt(i, j).rect;
      tileAt(i, j).layers.terrain.face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], '#a3a095');
    }
  }

  for (const f of scene.areas) {
    if (Object.hasOwn(GREEN, f.kind)) flat('areas', f, Y.green, GREEN[f.kind]);
    else if (Object.hasOwn(HARD, f.kind)) flat('areas', f, Y.hard, HARD[f.kind]);
    else if (Object.hasOwn(LAND, f.kind)) flat('areas', f, Y.land, LAND[f.kind]);
  }
  for (const f of scene.water) flat('water', f, Y.water, '#4f8fc0');

  /** Strip along a polyline of [x, y] with a height per vertex. */
  const ribbon = (layer, pts, heights, width, y, hex, { offset = 0, joints = true } = {}) => {
    const half = width / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 0.01) continue;
      const nx = -(by - ay) / len; // left normal
      const ny = (bx - ax) / len;
      const ha = heights[i - 1] + y;
      const hb = heights[i] + y;
      const l = offset + half;
      const r = offset - half;
      spread(layer, [[ax + nx * r, ay + ny * r, ha], [bx + nx * r, by + ny * r, hb], [bx + nx * l, by + ny * l, hb], [ax + nx * l, ay + ny * l, ha]], hex);
    }
    if (!joints) return;
    // Round caps and bends close the gaps between segments.
    for (let i = 0; i < pts.length; i++) {
      if (i > 0 && i < pts.length - 1) {
        const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
        const b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
        if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < 0.08) continue;
      }
      const [x, yy] = pts[i];
      const disc = [];
      for (let k = 0; k < 10; k++) {
        const t = (k / 10) * Math.PI * 2;
        disc.push([x + Math.cos(t) * half, yy + Math.sin(t) * half, heights[i] + y - 0.004]);
      }
      spread(layer, disc, hex);
    }
  };

  /** Deck edges for bridges, embankment walls for ramps. */
  const supports = (layer, pts, heights, width, bridge) => {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const ha = heights[i - 1];
      const hb = heights[i];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 0.01 || Math.max(ha, hb) < 0.3) continue;
      const nx = (-(by - ay) / len) * (width / 2);
      const ny = ((bx - ax) / len) * (width / 2);
      const la = bridge ? Math.max(0, ha - 0.9) : 0;
      const lb = bridge ? Math.max(0, hb - 0.9) : 0;
      const top = Y.road - 0.01;
      spread(layer, [[ax - nx, ay - ny, la], [bx - nx, by - ny, lb], [bx - nx, by - ny, hb + top], [ax - nx, ay - ny, ha + top]], '#8e8c87');
      spread(layer, [[bx + nx, by + ny, lb], [ax + nx, ay + ny, la], [ax + nx, ay + ny, ha + top], [bx + nx, by + ny, hb + top]], '#8e8c87');
      if (bridge) spread(layer, [[ax - nx, ay - ny, la], [ax + nx, ay + ny, la], [bx + nx, by + ny, lb], [bx - nx, by - ny, lb]], '#6f6d69');
    }
  };

  // Roads
  const roads = scene.roads.map((r) => ({ ...r, points: densify(r.points) }));
  const roadHeight = solveHeights(roads, 0.08);
  const degree = new Map();
  for (const r of roads) {
    if (!r.drivable || r.tunnel) continue;
    r.points.forEach((p, i) => {
      const k = `${p[0]},${p[1]}`;
      degree.set(k, (degree.get(k) ?? 0) + (i === 0 || i === r.points.length - 1 ? 1 : 2));
    });
  }
  const SIDEWALKED = /^(primary|secondary|tertiary|residential|unclassified|living_street)$/;
  for (const r of roads) {
    if (r.tunnel) continue;
    const heights = r.points.map(roadHeight);
    if (!r.drivable) {
      ribbon('paths', r.points, heights, r.width, Y.path, '#b9ac95');
      if (r.bridge) supports('paths', r.points, heights, r.width, true);
      continue;
    }
    if (SIDEWALKED.test(r.class) && !r.bridge) ribbon('sidewalks', r.points, heights, r.width + 4.4, Y.sidewalk, '#c4c0b8');
    ribbon('roads', r.points, heights, r.width, Y.road, '#404247');
    supports('roads', r.points, heights, r.width, r.bridge);
    if (r.width < 5.5 || r.class === 'service' || r.class === 'track') continue;

    // Lane markings, stopped short of junctions.
    const trim = r.width / 2 + 2;
    const junctions = r.points.filter((p) => degree.get(`${p[0]},${p[1]}`) >= 3);
    const clear = (p) => junctions.every((j) => Math.hypot(p[0] - j[0], p[1] - j[1]) > trim);
    const fine = densify(r.points, 3);
    const fineHeights = [];
    for (let i = 0, k = 0; i < fine.length; i++) {
      if (fine[i] === r.points[k]) { fineHeights.push(heights[k]); k++; continue; }
      const a = r.points[k - 1];
      const b = r.points[k];
      const t = Math.hypot(fine[i][0] - a[0], fine[i][1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      fineHeights.push(heights[k - 1] + (heights[k] - heights[k - 1]) * t);
    }
    for (let i = 1; i < fine.length; i++) {
      const seg = [fine[i - 1], fine[i]];
      const h = [fineHeights[i - 1], fineHeights[i]];
      if (!seg.every(clear)) continue;
      const opts = (offset) => ({ offset, joints: false });
      if (!r.oneway) ribbon('markings', seg, h, 0.18, Y.mark, '#e0b53a', opts(0));
      const perSide = r.lanes / (r.oneway ? 1 : 2);
      if (perSide >= 2 && i % 3 === 0) {
        const lane = r.width / r.lanes;
        for (let k = 1; k < r.lanes; k++) {
          if (!r.oneway && k === r.lanes / 2) continue;
          ribbon('markings', seg, h, 0.12, Y.mark, '#e6e6e2', opts(-r.width / 2 + k * lane));
        }
      }
    }
  }

  // Railways
  const rails = scene.railways.map((r) => ({ ...r, layer: 0, points: densify(r.points) }));
  const railHeight = solveHeights(rails, 0.035);
  for (const r of rails) {
    if (r.tunnel || r.kind === 'subway') continue;
    const heights = r.points.map(railHeight);
    ribbon('rail', r.points, heights, 3, Y.bed, '#77706a');
    for (const side of [-0.72, 0.72]) ribbon('rail', r.points, heights, 0.12, Y.rail, '#3a3532', { offset: side, joints: false });
    if (r.bridge) supports('rail', r.points, heights, 3.4, true);
  }

  for (const w of scene.waterways) {
    if (w.tunnel || w.kind === 'coastline') continue;
    const width = { river: 10, canal: 8, stream: 2, drain: 1.2, ditch: 1 }[w.kind] ?? 2;
    ribbon('water', w.points, w.points.map(() => 0), width, Y.water - 0.005, '#4f8fc0');
  }

  for (const b of scene.barriers) {
    const height = { wall: 2, city_wall: 5, retaining_wall: 1.5, fence: 1.4, guard_rail: 0.9, hedge: 1.2, jersey_barrier: 0.9 }[b.kind];
    if (!height) continue;
    const hex = b.kind === 'hedge' ? '#5d8247' : b.kind === 'fence' ? '#6b6f73' : '#a39d92';
    for (let i = 1; i < b.points.length; i++) {
      const [ax, ay] = b.points[i - 1];
      const [bx, by] = b.points[i];
      const quad = [[ax, ay, 0], [bx, by, 0], [bx, by, height], [ax, ay, height]];
      spread('barriers', quad, hex);
      spread('barriers', [...quad].reverse(), hex);
      tileFor([(ax + bx) / 2, (ay + by) / 2]).barriers.push([r2(ax), r2(-ay), r2(bx), r2(-by)]);
    }
  }

  // Buildings: whole, owned by the tile holding their centroid.
  const buildings = withoutReplacedOutlines(scene.buildings);
  for (const b of buildings) {
    const c = centroid(b.outer);
    if (!inWorld(c)) continue;
    const tile = tileFor(c);
    const top = Math.min(Math.max(b.height, 2), 600);
    let base = Math.max(0, Math.min(b.minHeight, top - 0.5));
    if (b.kind === 'roof') base = Math.max(base, top - 0.4);
    const hex = wallColour(b);
    const pitched = pitchedRoof(b, base, top);
    const wallTop = pitched ? pitched.eaves : top;
    for (const ring of [b.outer, ...b.holes]) {
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i];
        const [bx, by] = ring[(i + 1) % ring.length];
        tile.layers.walls.face([[ax, ay, base], [bx, by, base], [bx, by, wallTop], [ax, ay, wallTop]], hex);
      }
    }
    if (pitched) {
      const tiles = ROOF_TILES[hash(b.id) % ROOF_TILES.length];
      for (const f of pitched.slopes) tile.layers.roofs.face(f, tiles);
      for (const f of pitched.ends) (pitched.gable ? tile.layers.walls : tile.layers.roofs).face(f, pitched.gable ? hex : tiles);
    } else {
      const roofHex = top > 24 ? '#6e7074' : ['#7d6a60', '#8b8580', '#6f6b68', '#9a8f84'][hash(b.id) % 4];
      triangulate([b.outer, ...b.holes], (p, q, r) => {
        tile.layers.roofs.face([[...p, top], [...q, top], [...r, top]], roofHex);
        if (base > 0.5) tile.layers.roofs.face([[...r, base], [...q, base], [...p, base]], roofHex);
      });
    }
    const ring = (pts) => pts.map(([x, y]) => [r2(x), r2(-y)]);
    tile.buildings.push({ id: b.id, name: b.name, kind: b.kind, base: r2(base), height: r2(pitched ? pitched.ridge : top), heightSource: b.heightSource, footprint: ring(b.outer), holes: b.holes.map(ring) });
  }

  // Spatial hash of road segments, for placing props and trees beside roads.
  const CELL = 40;
  const grid = new Map();
  for (const r of roads) {
    if (r.tunnel) continue;
    for (let i = 1; i < r.points.length; i++) {
      const seg = { a: r.points[i - 1], b: r.points[i], half: r.width / 2, drivable: r.drivable };
      const k = `${Math.floor((seg.a[0] + seg.b[0]) / 2 / CELL)},${Math.floor((seg.a[1] + seg.b[1]) / 2 / CELL)}`;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(seg);
    }
  }
  const nearestRoad = ([x, y], drivableOnly) => {
    let best = null;
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    for (let i = cx - 1; i <= cx + 1; i++) {
      for (let j = cy - 1; j <= cy + 1; j++) {
        for (const s of grid.get(`${i},${j}`) ?? []) {
          if (drivableOnly && !s.drivable) continue;
          const dx = s.b[0] - s.a[0];
          const dy = s.b[1] - s.a[1];
          const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1)));
          const px = s.a[0] + t * dx;
          const py = s.a[1] + t * dy;
          const gap = Math.hypot(x - px, y - py) - s.half;
          if (!best || gap < best.gap) best = { gap, px, py, dx, dy, half: s.half };
        }
      }
    }
    return best;
  };

  const box = (mesh, x, y, z0, z1, half, hex, glow = false) => {
    const c = [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]];
    for (let i = 0; i < 4; i++) {
      const a = c[i];
      const b = c[(i + 1) % 4];
      mesh.face([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], hex, glow);
    }
    mesh.face(c.map((p) => [...p, z1]), hex, glow);
  };
  const tree = (p, seed) => {
    const tile = tileFor(p);
    const rnd = random(seed);
    const height = 4.5 + rnd() * 4;
    const radius = 1.3 + rnd() * 1.1;
    const hex = ['#4f8a3c', '#5c9646', '#457d38', '#6a9c4a'][seed % 4];
    const mesh = tile.layers.trees;
    box(mesh, p[0], p[1], 0, height * 0.45, 0.16, '#6d5039');
    const mid = height * 0.65;
    const ring = [];
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2;
      ring.push([p[0] + Math.cos(t) * radius, p[1] + Math.sin(t) * radius, mid]);
    }
    for (let i = 0; i < 6; i++) {
      mesh.face([ring[i], ring[(i + 1) % 6], [p[0], p[1], height]], hex);
      mesh.face([ring[(i + 1) % 6], ring[i], [p[0], p[1], height * 0.35]], hex);
    }
    tile.props.push({ kind: 'tree', x: r2(p[0]), z: r2(-p[1]), radius: 0.2 });
  };

  // Repair spots go on the nearest drivable road (including parking aisles), so a car can
  // always reach them; the mapped place itself is often inside a building.
  const garages = [];
  const addGarage = (info, [x, y]) => {
    const near = nearestRoad([x, y], true);
    if (!near || near.gap > 60) return false;
    const spot = { ...info, x: r2(near.px), z: r2(-near.py) };
    if (!inWorld([near.px, near.py]) || garages.some((g) => Math.hypot(g.x - spot.x, g.z - spot.z) < 40)) return false;
    garages.push(spot);
    tileFor([near.px, near.py]).pois.push(spot);
    return true;
  };
  for (const p of scene.points) {
    let at = [p.x, p.y];
    if (!inWorld(at)) continue;
    const isProp = ['tree', 'traffic_signals', 'stop', 'street_lamp', 'fire_hydrant'].includes(p.kind);
    if (!isProp) {
      if (GARAGE_KINDS.test(p.kind)) addGarage({ kind: p.kind, name: p.name }, at);
      else if (p.name || (/^(amenity|shop|tourism):/.test(p.kind) && !/bench|waste|entrance|vending|bicycle_parking|post_box|drinking|shelter|toilets|telephone|recycling|parking_space|clock|bbq|fountain|table/.test(p.kind))) {
        const label = p.name ?? p.kind.split(':').pop().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
        tileFor(at).pois.push({ kind: p.kind, name: label, x: r2(p.x), z: r2(-p.y) });
      }
      continue;
    }
    if (p.kind === 'tree') { tree(at, hash(p.id)); continue; }
    // Signals and signs are usually mapped on the carriageway. Move them to a kerb that is
    // clear of every road, including the crossing street; drop any that cannot be placed.
    let near = nearestRoad(at, true);
    if (near && near.gap < 0.6) {
      const len = Math.hypot(near.dx, near.dy) || 1;
      const dir = p.direction === 'backward' ? -1 : 1;
      const tx = (near.dx / len) * dir;
      const ty = (near.dy / len) * dir;
      const side = near.half + 0.8;
      const spots = [0, -4, 4, -8, 8, -12, 12].flatMap((along) => [1, -1].map((s) => // right-hand side first
        [near.px + tx * along + ty * side * s, near.py + ty * along - tx * side * s]));
      at = spots.find((q) => { near = nearestRoad(q, true); return !near || near.gap >= 0.6; });
      if (!at || !inWorld(at)) continue;
    }
    const tile = tileFor(at);
    const mesh = tile.layers.props;
    const [x, y] = at;
    if (p.kind === 'traffic_signals') { box(mesh, x, y, 0, 4.6, 0.09, '#2f3133'); box(mesh, x, y, 4.6, 5.7, 0.24, '#d2a52c', true); }
    else if (p.kind === 'stop') { box(mesh, x, y, 0, 2.1, 0.05, '#777777'); box(mesh, x, y, 2.1, 2.75, 0.3, '#b3231c'); }
    else if (p.kind === 'street_lamp') { box(mesh, x, y, 0, 5.5, 0.08, '#44474a'); box(mesh, x, y, 5.5, 5.8, 0.28, '#f3e7b0', true); }
    else box(mesh, x, y, 0, 0.75, 0.18, '#c2362b');
    tile.props.push({ kind: p.kind, x: r2(x), z: r2(-y), radius: 0.25 });
  }

  // Gas stations mapped as areas rather than points.
  for (const f of scene.areas) {
    if (f.kind !== 'fuel') continue;
    const c = centroid(f.outer);
    if (inWorld(c)) addGarage({ kind: 'amenity:fuel', name: f.name ?? null }, c);
  }

  // Few garages mapped (common downtown): also repair in the largest parking lots, spread out.
  const lots = scene.areas.filter((f) => f.kind === 'parking')
    .map((f) => ({ f, c: centroid(f.outer), area: Math.abs(signedArea(f.outer)) }))
    .filter((l) => l.area > 800 && inWorld(l.c) && pointInRing(l.c, l.f.outer))
    .sort((p, q) => q.area - p.area);
  for (const l of lots) {
    if (garages.length >= 4) break;
    if (garages.some((g) => Math.hypot(g.x - l.c[0], g.z + l.c[1]) < 300)) continue;
    addGarage({ kind: 'repair:parking', name: l.f.name ?? 'Parking lot' }, l.c);
  }

  // Decorative planting where OSM maps the vegetation area but not single trees.
  const footprints = new Map();
  for (const b of buildings) {
    const xs = b.outer.map((p) => p[0]);
    const ys = b.outer.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) {
      for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) {
        const k = `${i},${j}`;
        if (!footprints.has(k)) footprints.set(k, []);
        footprints.get(k).push(b.outer);
      }
    }
  }
  const spacing = { wood: 9, forest: 9, park: 22 };
  const blockers = [...scene.water, ...scene.areas.filter((a) => a.kind === 'pitch' || a.kind === 'parking')];
  for (const f of scene.areas) {
    const step = Object.hasOwn(spacing, f.kind) ? spacing[f.kind] : 0;
    if (!step) continue;
    const xs = f.outer.map((p) => p[0]);
    const ys = f.outer.map((p) => p[1]);
    const rnd = random(hash(f.id));
    for (let x = Math.max(Math.min(...xs), world[0]); x < Math.min(Math.max(...xs), world[2]); x += step) {
      for (let y = Math.max(Math.min(...ys), world[1]); y < Math.min(Math.max(...ys), world[3]); y += step) {
        const p = [x + rnd() * step * 0.8, y + rnd() * step * 0.8];
        const seed = Math.floor(rnd() * 1e9);
        const inside = (g) => pointInRing(p, g.outer) && !g.holes.some((h) => pointInRing(p, h));
        if (!inWorld(p) || !inside(f) || blockers.some(inside)) continue;
        if ((footprints.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) ?? []).some((o) => pointInRing(p, o))) continue;
        if ((nearestRoad(p, false)?.gap ?? 99) < 2) continue;
        tree(p, seed);
        tileFor(p).props.at(-1).generated = true;
      }
    }
  }

  // Street lamps are rarely mapped. Where a town street has buildings along it and no mapped
  // lamp nearby, add one every 40 m on alternating sides (flagged generated in the tile data).
  const mappedLamps = scene.points.filter((p) => p.kind === 'street_lamp').map((p) => [p.x, p.y]);
  const lamps = [];
  const LIT = /^(primary|secondary|tertiary|residential|unclassified|living_street)$/;
  for (const r of roads) {
    if (!r.drivable || r.tunnel || r.bridge || !LIT.test(r.class)) continue;
    let next = 20; // metres along the road of the next lamp
    let walked = 0;
    let side = 1;
    for (let i = 1; i < r.points.length; i++) {
      const [ax, ay] = r.points[i - 1];
      const [bx, by] = r.points[i];
      const len = Math.hypot(bx - ax, by - ay);
      for (; next < walked + len; next += 40) {
        const t = (next - walked) / len;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const off = r.width / 2 + 1.3;
        const q = [ax + (bx - ax) * t + nx * off * side, ay + (by - ay) * t + ny * off * side];
        side = -side;
        if (!inWorld(q)) continue;
        const cellHas = (x, y) => (footprints.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []).length > 0;
        if (!cellHas(q[0], q[1]) && !cellHas(q[0] + nx * 25 * -side, q[1] + ny * 25 * -side)) continue; // nothing built here
        if ((footprints.get(`${Math.floor(q[0] / CELL)},${Math.floor(q[1] / CELL)}`) ?? []).some((o) => pointInRing(q, o))) continue;
        if ((nearestRoad(q, false)?.gap ?? 99) < 0.4) continue;
        if (mappedLamps.some((m) => Math.hypot(m[0] - q[0], m[1] - q[1]) < 30)) continue;
        if (lamps.some((m) => Math.hypot(m[0] - q[0], m[1] - q[1]) < 18)) continue;
        lamps.push(q);
        const tile = tileFor(q);
        box(tile.layers.props, q[0], q[1], 0, 5.5, 0.08, '#44474a');
        box(tile.layers.props, q[0], q[1], 5.5, 5.8, 0.28, '#f3e7b0', true);
        tile.props.push({ kind: 'street_lamp', x: r2(q[0]), z: r2(-q[1]), radius: 0.25, generated: true });
      }
      walked += len;
    }
  }

  // Places where a drivable centreline is inside a footprint: passages OSM did not tag.
  // The simulation lets traffic through the wall there instead of leaving a dead end.
  const openings = [];
  for (const r of roads) {
    if (!r.drivable || r.tunnel || r.bridge) continue;
    for (const p of densify(r.points, 1.5)) {
      const near = footprints.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) ?? [];
      if (near.some((o) => pointInRing(p, o)) && !openings.some((o) => Math.hypot(o[0] - p[0], o[1] + p[1]) < 2)) openings.push([r2(p[0]), r2(-p[1])]);
    }
  }

  // Routable road graph in world coordinates [x, y(up), z].
  const graph = {
    nodes: scene.roadGraph.nodes.map((n) => [r2(n.x), r2(roadHeight([n.x, n.y])), r2(-n.y)]),
    edges: scene.roadGraph.edges.map((e) => {
      const pts = densify(e.points);
      let length = 0;
      const points = pts.map((p, i) => {
        const h = e.tunnel ? 0 : roadHeight(p);
        if (i) length += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
        return [r2(p[0]), r2(h + Y.road), r2(-p[1])];
      });
      const { way, from, to, oneway, speedKmh, ref, class: cls, width, lanes, bridge, tunnel, passage } = e;
      // Unnamed highways (common on rural routes) go by their route number, e.g. "US 119".
      const name = e.name ?? (ref ? ref.split(';')[0] : null);
      return { way, from, to, oneway, speedKmh, name, ref, class: cls, width, lanes, bridge, tunnel, passage, private: e.private, length: r2(length), points };
    }),
    nodeIds: scene.roadGraph.nodes.map((n) => n.id),
    openings,
    signals: scene.points.filter((p) => p.kind === 'traffic_signals').map((p) => [r2(p.x), r2(-p.y)]),
    turnRestrictions: scene.turnRestrictions,
  };

  return { tiles: [...tiles.values()], graph, bounds: { minX: r2(world[0]), maxX: r2(world[2]), minZ: r2(-world[3]), maxZ: r2(-world[1]) }, tileSize };
}

/** Points on ordinary streets, facing along a legal direction of travel. */
export function spawnPoints(graph, bounds, count = 12) {
  const inside = ([x, , z]) => x > bounds.minX + 20 && x < bounds.maxX - 20 && z > bounds.minZ + 20 && z < bounds.maxZ - 20;
  const candidates = graph.edges
    .filter((e) => !e.tunnel && !e.bridge && e.length > 15 && /^(primary|secondary|tertiary|residential)$/.test(e.class) && e.points.every(inside))
    .map((e) => {
      const i = Math.floor((e.points.length - 1) / 2);
      let a = e.points[i];
      let b = e.points[i + 1];
      if (e.oneway === -1) [a, b] = [b, a];
      // Heading in radians about +Y; 0 faces -Z (north), positive turns left.
      return { street: e.name, position: [r2((a[0] + b[0]) / 2), a[1], r2((a[2] + b[2]) / 2)], heading: r2(Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]))) };
    })
    .sort((p, q) => Math.hypot(p.position[0], p.position[2]) - Math.hypot(q.position[0], q.position[2]));
  const out = [];
  for (const c of candidates) {
    if (out.every((o) => Math.hypot(o.position[0] - c.position[0], o.position[2] - c.position[2]) > 120)) out.push(c);
    if (out.length === count) break;
  }
  return out;
}
