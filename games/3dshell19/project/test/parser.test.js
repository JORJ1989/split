import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { OsmPbfReader, extractArea, PbfError } from '../src/index.js';
import { assembleRings, groupRings, signedArea } from '../src/geometry.js';
import * as classify from '../src/classify.js';
import { num, len, packed, packedS, zig, frame, headerFrame, block, file } from './encode.js';

async function all(path, options) {
  const out = [];
  for await (const e of new OsmPbfReader(path).elements(options)) out.push(e);
  return out;
}
const rejects = (path, pattern) => assert.rejects(all(path), (e) => e instanceof PbfError && pattern.test(e.message));
const dense = (ids, lats, lons, kv = []) => len(2, [packedS(1, ids), packedS(8, lats), packedS(9, lons), ...(kv.length ? [packed(10, kv)] : [])]);
const simple = (codec) => file(headerFrame(), frame('OSMData', block([''], [dense([1], [10], [20])]), codec));

test('dense nodes: deltas, tags, 64-bit ids', async () => {
  const b = block(['', 'highway', 'stop', '__proto__', 'x'], [dense([12_000_000_000, 5, -2], [400000000, 10, -30], [-800000000, -5, 7], [1, 2, 0, 0, 3, 4, 0])]);
  const [a, c, d] = await all(file(headerFrame(), frame('OSMData', b)));
  assert.deepEqual([a.id, c.id, d.id], [12_000_000_000, 12_000_000_005, 12_000_000_003]);
  assert.equal(a.lat, 40);
  assert.equal(d.lon, -79.9999998);
  assert.equal(a.tags.highway, 'stop');
  assert.deepEqual(Object.keys(c.tags), []);
  assert.equal(d.tags.__proto__, 'x');
});

test('plain nodes, negative ids and offsets, custom granularity', async () => {
  const node = len(1, [num(1, zig(-7)), packed(2, [1]), packed(3, [2]), num(8, zig(5)), num(9, zig(-5))]);
  const b = block(['', 'name', 'Café 🚗'], [node], [num(17, 1000), num(19, -2_000_000_000), num(20, 3_000_000_000)]);
  const [n] = await all(file(headerFrame(), frame('OSMData', b)));
  assert.equal(n.id, -7);
  assert.equal(n.lat, -1.999995);
  assert.equal(n.lon, 2.999995);
  assert.equal(n.tags.name, 'Café 🚗');
});

test('ways (incl. LocationsOnWays), relations, unpacked fields', async () => {
  const way = len(3, [num(1, 9), packedS(8, [100, 1, -1]), packedS(9, [10, 1, 1]), packedS(10, [20, 1, 1])]);
  const unpacked = len(3, [num(1, 10), num(8, zig(50)), num(8, zig(2))]);
  const rel = len(4, [num(1, 3), packed(8, [1, 2]), packedS(9, [9, 1]), packed(10, [1, 0])]);
  const b = block(['', 'outer', 'label'], [way, unpacked, rel]);
  const [w, u, r] = await all(file(headerFrame(['OsmSchema-V0.6', 'LocationsOnWays']), frame('OSMData', b)));
  assert.deepEqual(w.refs, [100, 101, 100]);
  assert.equal(w.lats[2], 12 * 100 / 1e9);
  assert.deepEqual(u.refs, [50, 52]);
  assert.deepEqual(r.members, [{ type: 'way', ref: 9, role: 'outer' }, { type: 'node', ref: 10, role: 'label' }]);
});

test('metadata is decoded on request', async () => {
  const info = len(5, [packed(1, [3, 4]), packedS(2, [1000, 1]), packedS(3, [7, 1]), packedS(4, [5, 0]), packedS(5, [1, 0])]);
  const d = len(2, [packedS(1, [1, 1]), info, packedS(8, [0, 0]), packedS(9, [0, 0])]);
  const [, b] = await all(file(headerFrame(), frame('OSMData', block(['', 'bob'], [d]))), { metadata: true });
  assert.deepEqual(b.info, { version: 4, timestamp: 1001000, changeset: 8, uid: 5, user: 'bob' });
});

test('type filter, unknown blob types, raw and zstd compression', async () => {
  const b = block([''], [dense([1], [0], [0]), len(3, [num(1, 2)])]);
  const path = file(headerFrame(), frame('FutureThing', Buffer.from('x')), frame('OSMData', b, 'raw'));
  assert.deepEqual((await all(path, { types: ['way'] })).map((e) => e.type), ['way']);
  assert.equal((await all(simple('raw'))).length, 1);
  if (zlib.zstdCompressSync) assert.equal((await all(simple('zstd'))).length, 1);
});

test('reader can be iterated repeatedly and abandoned early', async () => {
  const data = frame('OSMData', block([''], [dense([1], [0], [0])]));
  const reader = new OsmPbfReader(file(headerFrame(), data, data, data, data, data, data));
  for await (const _ of reader.blocks()) break;
  let count = 0;
  for await (const _ of reader.blocks()) count++;
  assert.equal(count, 6);
});

test('bad input produces PbfError', async () => {
  await rejects(file(), /no OSMHeader/);
  await rejects(file(Buffer.from('this is definitely not a pbf file')), /BlobHeader length/);
  await rejects(file(headerFrame(['OsmSchema-V0.6', 'Mystery'])), /unsupported features: Mystery/);
  await rejects(file(headerFrame(), frame('OSMData', Buffer.alloc(4), 'lz4')), /lz4/);
  await rejects(file(headerFrame(), frame('OSMData', Buffer.alloc(4), 'zlib', 99)), /raw_size/);
  await rejects(file(headerFrame(), frame('OSMData', block([''], [dense([1, 2], [0], [0])]))), /length mismatch/);
  await rejects(file(headerFrame(), frame('OSMData', block([''], [dense([1], [0], [0], [5, 6, 0])]))), /string table/);
  const good = headerFrame();
  const data = frame('OSMData', block([''], [dense([1], [0], [0])]));
  for (const cut of [1, 3, 10, data.length - 1]) await rejects(file(good, data.subarray(0, cut)), /truncated|past end|end of file/);
});

test('random corruption never throws anything but PbfError', async () => {
  const way = len(3, [num(1, 9), packed(2, [1]), packed(3, [2]), packedS(8, [1, 1, 1])]);
  const payload = block(['', 'a', 'b'], [dense([1, 1, 1], [5, 5, 5], [6, 6, 6], [1, 2, 0, 0, 0]), way]);
  let seed = 42;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 1500; i++) {
    const bad = Buffer.from(payload);
    for (let k = rand(4); k >= 0; k--) bad[rand(bad.length)] = rand(256);
    try {
      await all(file(headerFrame(), frame('OSMData', i % 2 ? bad : bad.subarray(0, rand(bad.length)), 'raw')));
    } catch (e) {
      assert.ok(e instanceof PbfError, `iteration ${i}: ${e.stack}`);
    }
  }
});

test('rings: reversed segments, holes, islands, winding', () => {
  const { rings, open } = assembleRings([[1, 2, 3], [1, 4, 3], [7, 8]]);
  assert.equal(open, 1);
  assert.equal(rings.length, 1);
  assert.equal(rings[0].length, 5);
  const sq = (a, b) => [[a, a], [a, b], [b, b], [b, a]]; // clockwise
  const polys = groupRings([sq(4, 6), sq(0, 10), sq(2, 8)]);
  assert.equal(polys.length, 2);
  assert.equal(polys[0].holes.length, 1);
  assert.ok(signedArea(polys[0].outer) > 0 && signedArea(polys[0].holes[0]) < 0);
});

test('tag interpretation', () => {
  assert.ok(Math.abs(classify.parseLength("12'6\"") - 3.81) < 1e-9);
  assert.equal(classify.parseLength('tall'), null);
  assert.equal(classify.parseSpeed('35 mph'), 56);
  assert.equal(classify.road({ highway: 'motorway' }).oneway, 1);
  assert.equal(classify.road({ highway: 'proposed' }), null);
  assert.equal(classify.road({ highway: 'constructor' }), null);
  assert.equal(classify.building({ building: 'yes', 'building:levels': '10' }).height, 32);
  assert.equal(classify.building({ building: 'toString' }).height, 6);
  assert.equal(classify.building({ building: 'no' }), null);
});

test('extract: junction splitting, multipolygon hole, turn restriction, missing node', async () => {
  // coordinates in units of 100 nanodegrees
  const pts = [[0, 0], [0, 1000], [0, 2000], [1000, 1000], [-1000, 1000],
    [100, 100], [100, 900], [900, 900], [900, 100], [300, 300], [300, 600], [600, 600], [600, 300]];
  const delta = (v) => v.map((x, i) => x - (v[i - 1] ?? 0));
  const nodes = dense(delta(pts.map((_, i) => i + 1)), delta(pts.map((p) => p[0])), delta(pts.map((p) => p[1])));
  const strings = ['', 'highway', 'residential', 'type', 'multipolygon', 'building', 'yes', 'outer', 'inner', 'restriction', 'no_left_turn', 'from', 'via', 'to'];
  const way = (id, refs, k = [], v = []) => len(3, [num(1, id), packed(2, k), packed(3, v), packedS(8, delta(refs))]);
  const ways = [way(1, [1, 2, 3, 99], [1], [2]), way(2, [4, 2, 5], [1], [2]), way(3, [6, 7, 8, 9, 6]), way(4, [10, 11, 12, 13, 10])];
  const rels = [
    len(4, [num(1, 1), packed(2, [3, 5]), packed(3, [4, 6]), packed(8, [7, 8]), packedS(9, delta([3, 4])), packed(10, [1, 1])]),
    len(4, [num(1, 2), packed(2, [3, 9]), packed(3, [9, 10]), packed(8, [11, 12, 13]), packedS(9, delta([1, 2, 2])), packed(10, [1, 0, 1])]),
  ];
  const path = file(headerFrame(), frame('OSMData', block(strings, [nodes])), frame('OSMData', block(strings, ways)), frame('OSMData', block(strings, rels)));
  const scene = await extractArea(path, { minLon: -0.001, minLat: -0.001, maxLon: 0.001, maxLat: 0.001 });
  assert.equal(scene.roads.length, 2);
  assert.equal(scene.roadGraph.edges.length, 4);
  assert.equal(scene.roadGraph.nodes.length, 5);
  assert.equal(scene.buildings.length, 1);
  assert.equal(scene.buildings[0].holes.length, 1);
  assert.equal(scene.turnRestrictions.length, 1);
  assert.equal(scene.meta.warnings.missingNodes, 1);
  await assert.rejects(extractArea(path, { minLon: 1, minLat: 1, maxLon: 0, maxLat: 2 }), PbfError);
  await assert.rejects(extractArea(path, { minLon: -1, minLat: -1, maxLon: 1, maxLat: 1 }, { maxNodes: 3 }), /too large/);
});
