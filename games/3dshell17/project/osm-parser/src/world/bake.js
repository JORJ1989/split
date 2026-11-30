// Write a world folder: manifest.json, roads.json, tiles/<i>_<j>.{glb,json}
import { mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { extractArea } from '../extract.js';
import { buildWorld, spawnPoints } from './build.js';
import { writeGlb } from './glb.js';
import { PbfError } from '../errors.js';
import { pointInRing } from '../geometry.js';

/**
 * A start in a driveway: from the house at `start` (lat/lon) to the nearest through road.
 * Adds the driveway to the scene's roads and returns {x, z, heading} in world coordinates,
 * with the car outside the house and facing the road.
 */
export function addDriveway(scene, start) {
  const { origin, metresPerDegree: m } = scene.meta;
  const h = [(start.lon - origin.lon) * m.lon, (start.lat - origin.lat) * m.lat];
  let best = null;
  for (const r of scene.roads) {
    if (!r.drivable || r.tunnel || r.bridge || /service|track|living/.test(r.class)) continue;
    for (let i = 1; i < r.points.length; i++) {
      const [ax, ay] = r.points[i - 1];
      const [bx, by] = r.points[i];
      const dx = bx - ax; const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((h[0] - ax) * dx + (h[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
      const p = [ax + dx * t, ay + dy * t];
      const d = Math.hypot(p[0] - h[0], p[1] - h[1]);
      if (!best || d < best.d) best = { d, p, road: r };
    }
  }
  if (!best || best.d > 400) return null;
  const ux = (best.p[0] - h[0]) / (best.d || 1);
  const uy = (best.p[1] - h[1]) / (best.d || 1);
  const inside = (q) => scene.buildings.some((b) => pointInRing(q, b.outer) && !b.holes.some((x) => pointInRing(q, x)));
  // Walk from the house toward the road until clear of every building, then leave room for the car.
  let s = 0;
  while (s < best.d && inside([h[0] + ux * s, h[1] + uy * s])) s += 0.5;
  const carAt = Math.min(s + 4, Math.max(best.d - best.road.width / 2 - 3, s));
  const from = [h[0] + ux * Math.max(0, carAt - 3), h[1] + uy * Math.max(0, carAt - 3)];
  const to = [best.p[0] + ux * 0.5, best.p[1] + uy * 0.5];
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) > 1) {
    scene.roads.push({ id: 'driveway', class: 'service', name: null, ref: null, oneway: 0, lanes: 1, width: 3.4, speedKmh: 15, speedTagged: false, surface: 'gravel', bridge: false, tunnel: false, passage: false, layer: 0, drivable: true, private: true, roundabout: false, points: [from, to] });
  }
  const car = [h[0] + ux * carAt, h[1] + uy * carAt];
  const r2 = (v) => Math.round(v * 100) / 100;
  // heading 0 faces north (-Z); positive turns left (toward west).
  return { x: r2(car[0]), z: r2(-car[1]), heading: Math.round(Math.atan2(-ux, uy) * 1000) / 1000, label: start.label ?? null, road: best.road.name ?? null, toRoad: r2(best.d - carAt) };
}

export const WORLD_FORMAT = 'osm-3d-world';

export async function writeWorld(scene, outDir, { tileSize = 250, name = 'world', start = null } = {}) {
  if (!(tileSize >= 50 && tileSize <= 2000)) throw new PbfError('tile size must be between 50 and 2000 metres');
  const startAt = start ? addDriveway(scene, start) : null;
  const world = buildWorld(scene, { tileSize });
  const tileDir = join(outDir, 'tiles');
  // Only clear a tiles folder that an earlier bake created.
  const previous = await readFile(join(outDir, 'manifest.json'), 'utf8').then(JSON.parse).catch(() => null);
  if (previous?.format === WORLD_FORMAT) await rm(tileDir, { recursive: true, force: true });
  await mkdir(tileDir, { recursive: true });

  const manifest = {
    format: WORLD_FORMAT, version: 1, name,
    attribution: scene.meta.attribution,
    source: scene.meta.source, dataTimestamp: scene.meta.dataTimestamp,
    coordinates: 'metres; +X east, +Y up, +Z south; origin at the area centre',
    origin: scene.meta.origin, metresPerDegree: scene.meta.metresPerDegree, geoBounds: scene.meta.bbox,
    bounds: world.bounds, tileSize: world.tileSize,
    spawnPoints: spawnPoints(world.graph, world.bounds),
    start: startAt,
    totals: { tiles: 0, triangles: 0, bytes: 0, buildings: 0 },
    tiles: [],
  };
  for (const t of world.tiles) {
    const glb = writeGlb(t.layers, { extras: { tile: t.key } });
    const data = JSON.stringify({ buildings: t.buildings, props: t.props, pois: t.pois, barriers: t.barriers });
    await writeFile(join(tileDir, `${t.key}.glb`), glb);
    await writeFile(join(tileDir, `${t.key}.json`), data);
    const triangles = Object.values(t.layers).reduce((n, m) => n + m.triangles, 0);
    const [x0, y0, x1, y1] = t.rect;
    manifest.tiles.push({ key: t.key, bounds: { minX: x0, maxX: x1, minZ: -y1, maxZ: -y0 }, mesh: `tiles/${t.key}.glb`, data: `tiles/${t.key}.json`, triangles });
    manifest.totals.tiles++;
    manifest.totals.triangles += triangles;
    manifest.totals.bytes += glb.length + Buffer.byteLength(data);
    manifest.totals.buildings += t.buildings.length;
  }
  // Places inside this world to warp to: every named street and named place.
  const streets = new Map();
  for (const e of world.graph.edges) {
    if (!e.name || e.tunnel) continue;
    const best = streets.get(e.name);
    if (!best || e.length > best.length) streets.set(e.name, e);
  }
  manifest.places = [...streets.values()].map((e) => {
    const p = e.points[Math.floor(e.points.length / 2)];
    return { name: e.name, kind: 'street', x: p[0], z: p[2] };
  });
  for (const t of world.tiles) {
    for (const p of t.pois) if (p.name) manifest.places.push({ name: p.name, kind: p.kind.split(':').pop(), x: p.x, z: p.z });
  }
  manifest.places.sort((a, b) => a.name.localeCompare(b.name));
  const roads = JSON.stringify(world.graph);
  await writeFile(join(outDir, 'roads.json'), roads);
  manifest.totals.bytes += Buffer.byteLength(roads);
  await writeFile(join(outDir, 'manifest.json'), JSON.stringify(manifest));
  return manifest;
}

/** pbf may be a path or a reused OsmPbfReader. */
export async function bake(pbf, bbox, outDir, { log = () => {}, tileSize, name, start } = {}) {
  const scene = await extractArea(pbf, bbox, { log });
  if (!scene.roads.length && !scene.buildings.length) throw new PbfError('nothing found: is the area inside this file?');
  log('building 3D tiles');
  return writeWorld(scene, outDir, { tileSize, name, start });
}
