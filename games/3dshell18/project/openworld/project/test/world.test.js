import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { triangulate, clipConvex } from '../src/world/triangulate.js';
import { solveHeights, densify } from '../src/world/heights.js';
import { writeWorld, exportHtml, serve } from '../src/index.js';
import { signedArea } from '../src/geometry.js';
import { parseGlb, geoToWorld, worldToGeo, WorldStreamer, nearestRoad } from '../viewer/client.js';

const square = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const arrayBuffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);

test('triangulation: holes preserved, all triangles counter-clockwise', () => {
  for (const rings of [[square(0, 0, 10, 10), square(2, 2, 5, 5).reverse()], [[[0, 0], [10, 0], [10, 10], [5, 2], [0, 10]]]]) {
    let area = 0;
    triangulate(rings, (a, b, c) => { const s = signedArea([a, b, c]); assert.ok(s > 0); area += s; });
    assert.ok(Math.abs(area - rings.reduce((n, r) => n + signedArea(r), 0)) < 1e-9);
  }
});

test('clipping interpolates extra coordinates', () => {
  const out = clipConvex([[-5, 0, 0], [5, 0, 10], [5, 1, 10], [-5, 1, 0]], [0, 0, 10, 10]);
  assert.ok(out.every((p) => p[0] >= 0));
  assert.ok(out.some((p) => p[0] === 0 && p[2] === 5));
  assert.deepEqual(clipConvex(square(20, 20, 30, 30), [0, 0, 10, 10]), []);
});

test('bridges rise and connected roads ramp down', () => {
  const road = (a, b, bridge) => ({ points: densify([a, b]), bridge, layer: bridge ? 1 : 0 });
  const h = solveHeights([road([0, 0], [120, 0], false), road([120, 0], [200, 0], true), road([160, -50], [160, 50], false)], 0.08);
  assert.equal(h([120, 0]), 5.5);
  assert.equal(h([0, 0]), 0);
  assert.ok(h([84, 0]) > 2 && h([84, 0]) < 3);
  assert.equal(h([160, -50]), 0);
});

const scene = () => ({
  meta: { attribution: '© OpenStreetMap contributors, ODbL 1.0', bbox: { minLon: -0.003, minLat: -0.003, maxLon: 0.003, maxLat: 0.003 }, origin: { lat: 0, lon: 0 }, metresPerDegree: { lat: 110574, lon: 111320 } },
  roads: [{ id: 'w1', class: 'residential', drivable: true, width: 7, lanes: 2, oneway: 0, layer: 0, points: [[-300, 0], [300, 0]] }],
  buildings: [
    { id: 'w2', kind: 'yes', height: 20, minHeight: 0, heightSource: 'default', name: '</script><b>$&', outer: square(10, 10, 40, 40), holes: [] },
  ],
  water: [{ id: 'w3', outer: square(-9999, 100, 9999, 9999), holes: [] }],
  areas: [], waterways: [], railways: [], barriers: [],
  points: [{ id: 'n4', kind: 'traffic_signals', x: 0, y: 0, name: null }],
  roadGraph: { nodes: [{ x: -300, y: 0 }, { x: 300, y: 0 }], edges: [{ way: 'w1', from: 0, to: 1, oneway: 0, name: 'Test Street', class: 'residential', width: 7, points: [[-300, 0], [300, 0]] }] },
  turnRestrictions: [],
});

test('bake, load, stream, collide, export, serve', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'world-'));
  const manifest = await writeWorld(scene(), dir, { tileSize: 200, name: 'T <x>' });
  await writeWorld(scene(), dir, { tileSize: 200, name: 'T <x>' }); // re-bake into the same folder
  assert.equal(manifest.tiles.length, 16);
  assert.equal(manifest.spawnPoints.length, 1);

  const read = async (p) => arrayBuffer(await readFile(join(dir, p)));
  for (const t of manifest.tiles) {
    for (const [name, l] of Object.entries(parseGlb(await read(t.mesh)))) {
      assert.ok(l.indices.every((i) => i < l.positions.length / 3), name);
      assert.ok(l.positions.every(Number.isFinite));
      if (name === 'water') for (let i = 0; i < l.positions.length; i += 3) assert.ok(Math.abs(l.positions[i]) <= 335);
      if (name === 'terrain') assert.ok(l.normals[1] > 0.99, 'ground faces up');
    }
  }

  const streamer = new WorldStreamer(manifest, read, { radius: 1000, concurrency: 2 });
  streamer.update(0, 0);
  while (streamer.loaded.size < manifest.tiles.length) await new Promise((r) => setTimeout(r, 5));
  assert.equal(streamer.buildingAt(25, -25).id, 'w2'); // north is -Z
  assert.equal(streamer.buildingAt(25, 25), null);
  assert.equal(streamer.buildingAt(25, -25, 50), null);
  streamer.update(5000, 5000);
  assert.equal(streamer.loaded.size, 0);

  const graph = JSON.parse(await readFile(join(dir, 'roads.json'), 'utf8'));
  assert.equal(nearestRoad(graph, 5, 5).edge.name, 'Test Street');
  const g = worldToGeo(manifest, 100, -200);
  const back = geoToWorld(manifest, g.lat, g.lon);
  assert.ok(Math.abs(back.x - 100) < 1e-6 && Math.abs(back.z + 200) < 1e-6);

  await exportHtml(dir, join(dir, 'map.html'));
  const html = await readFile(join(dir, 'map.html'), 'utf8');
  assert.ok(html.includes('<title>T &lt;x&gt;</title>'));
  assert.equal(html.match(/<\/script>/g).length, 2, 'map text cannot break out of the page');
  assert.ok(!/^import /m.test(html));

  const server = await serve(dir, { port: 0 });
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/world/manifest.json`)).status, 200);
  assert.equal((await fetch(`${base}/..%2f..%2fcli.js`)).status, 404);
  server.close();
  server.closeAllConnections();
});

test('signals on a junction are placed clear of both streets', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'world-'));
  const s = scene();
  s.roads.push({ ...s.roads[0], id: 'w9', points: [[0, -300], [0, 300]] });
  await writeWorld(s, dir);
  const m = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  const props = (await Promise.all(m.tiles.map(async (t) => JSON.parse(await readFile(join(dir, t.data), 'utf8')).props))).flat().filter((p) => !p.generated);
  assert.equal(props.length, 1);
  assert.ok(Math.abs(props[0].x) > 3.9 && Math.abs(props[0].z) > 3.9);
});

test('driveway start: car outside the house, facing the road', async () => {
  const { addDriveway } = await import('../src/world/bake.js');
  const s = scene(); // road along y = 0; building w2 spans x 10..40, y 10..40
  const start = addDriveway(s, { lat: 25 / 110574, lon: 25 / 111320, label: '1 Test Lane' });
  assert.ok(start && start.label === '1 Test Lane');
  assert.ok(Math.abs(start.x - 25) < 0.1 && -start.z < 10 && -start.z > 3, `car at ${start.x},${-start.z}`);
  assert.ok(Math.abs(Math.abs(start.heading) - Math.PI) < 0.01, 'faces south, toward the road');
  const drive = s.roads.at(-1);
  assert.equal(drive.id, 'driveway');
  assert.ok(Math.abs(drive.points[1][1]) < 1, 'reaches the road');
});
