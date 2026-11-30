// Cut a playable area out of a state-sized extract in bounded memory.
import { OsmPbfReader } from './reader.js';
import { makeProjection, assembleRings, groupRings } from './geometry.js';
import * as classify from './classify.js';
import { PbfError } from './errors.js';

/** Index of id in a sorted Float64Array, or -1. */
function find(sorted, id) {
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const v = sorted[mid];
    if (v < id) lo = mid + 1;
    else if (v > id) hi = mid - 1;
    else return mid;
  }
  return -1;
}

const sortedIds = (ids) => Float64Array.from(ids).sort();

export function validateBbox(b) {
  const values = [b?.minLon, b?.minLat, b?.maxLon, b?.maxLat];
  if (!values.every(Number.isFinite)) throw new PbfError('bbox needs numeric minLon,minLat,maxLon,maxLat');
  if (b.minLon >= b.maxLon || b.minLat >= b.maxLat) throw new PbfError('bbox min must be less than max');
  if (b.minLat < -90 || b.maxLat > 90 || b.minLon < -180 || b.maxLon > 180) throw new PbfError('bbox out of range');
  return b;
}

export function bboxAround(lat, lon, radiusM) {
  const dLat = radiusM / 111320;
  const dLon = dLat / Math.cos((lat * Math.PI) / 180);
  return validateBbox({ minLon: lon - dLon, minLat: lat - dLat, maxLon: lon + dLon, maxLat: lat + dLat });
}

const isAreaRelation = (t) => (t.type === 'multipolygon' || t.type === 'boundary')
  && (classify.building(t) !== null || classify.area(t) !== null);

/**
 * Four passes: candidate relations, node ids in the box, ways, node coordinates.
 * Ways and polygons that cross the box edge are kept whole (not clipped).
 * A multipolygon that surrounds the box with no member node inside it is not found.
 */
/** Record the id and coordinate range of a node block, so later extracts can skip it. */
function noteNodes(blob, nodes) {
  if (blob.nodeStats || !nodes.ids.length) return;
  const s = { minId: Infinity, maxId: -Infinity, minLat: Infinity, maxLat: -Infinity, minLon: Infinity, maxLon: -Infinity };
  for (let i = 0; i < nodes.ids.length; i++) {
    const id = nodes.ids[i]; const lat = nodes.lats[i]; const lon = nodes.lons[i];
    if (id < s.minId) s.minId = id; if (id > s.maxId) s.maxId = id;
    if (lat < s.minLat) s.minLat = lat; if (lat > s.maxLat) s.maxLat = lat;
    if (lon < s.minLon) s.minLon = lon; if (lon > s.maxLon) s.maxLon = lon;
  }
  blob.nodeStats = s;
}

/** Relations do not depend on the box, so they are read once per reader and kept. */
async function relationsOf(reader) {
  if (reader.relationCache) return reader.relationCache;
  const areaRelations = [];
  const restrictionRelations = [];
  const memberWays = new Set();
  for await (const { relations } of reader.blocks({ types: ['relation'] })) {
    for (const rel of relations) {
      if (isAreaRelation(rel.tags)) {
        areaRelations.push(rel);
        for (const m of rel.members) if (m.type === 'way') memberWays.add(m.ref);
      } else if (rel.tags.type === 'restriction') {
        restrictionRelations.push(rel);
      }
    }
  }
  reader.relationCache = { areaRelations, restrictionRelations, memberWays };
  return reader.relationCache;
}

/**
 * Pass a path, or an OsmPbfReader to reuse: a reused reader remembers which parts of the
 * file hold what, so later extracts from the same file are much faster.
 */
export async function extractArea(path, bbox, { log = () => {}, maxNodes = 4_000_000 } = {}) {
  validateBbox(bbox);
  const reader = path instanceof OsmPbfReader ? await path.open() : await new OsmPbfReader(path).open();
  const inBox = (lat, lon) => lat >= bbox.minLat && lat <= bbox.maxLat && lon >= bbox.minLon && lon <= bbox.maxLon;

  log('pass 1/4: relations');
  const { areaRelations, restrictionRelations, memberWays } = await relationsOf(reader);

  log('pass 2/4: nodes inside the box');
  const insideList = [];
  const points = [];
  const outside = (b) => b.nodeStats && (b.nodeStats.maxLat < bbox.minLat || b.nodeStats.minLat > bbox.maxLat
    || b.nodeStats.maxLon < bbox.minLon || b.nodeStats.minLon > bbox.maxLon);
  for await (const { nodes, blob } of reader.blocks({ types: ['node'], skip: outside })) {
    noteNodes(blob, nodes);
    for (let i = 0; i < nodes.ids.length; i++) {
      if (!inBox(nodes.lats[i], nodes.lons[i])) continue;
      if (insideList.length >= maxNodes) throw new PbfError(`area too large: more than ${maxNodes} nodes; use a smaller bbox or tile it`);
      insideList.push(nodes.ids[i]);
      const tags = nodes.tags[i];
      const p = tags && classify.point(tags);
      if (p) points.push({ id: nodes.ids[i], lat: nodes.lats[i], lon: nodes.lons[i], ...p, tags });
    }
  }
  const inside = sortedIds(insideList);
  insideList.length = 0;

  log('pass 3/4: ways');
  const ways = new Map();   // ways that touch the box and mean something
  const members = new Map(); // every way belonging to a candidate relation
  const touching = new Set();
  for await (const block of reader.blocks({ types: ['way'] })) {
    for (const way of block.ways) {
      const isMember = memberWays.has(way.id);
      const touches = way.refs.some((ref) => find(inside, ref) >= 0);
      if (isMember) members.set(way.id, way);
      if (!touches) continue;
      touching.add(way.id);
      const t = way.tags;
      if (t.highway || t.building || t['building:part'] || classify.area(t) || classify.line(t)) ways.set(way.id, way);
    }
  }
  const relations = areaRelations.filter((r) => r.members.some((m) => m.type === 'way' && touching.has(m.ref)));
  const needed = new Set();
  for (const way of ways.values()) for (const ref of way.refs) needed.add(ref);
  for (const rel of relations) {
    for (const m of rel.members) for (const ref of (m.type === 'way' && members.get(m.ref)?.refs) || []) needed.add(ref);
  }

  log('pass 4/4: node coordinates');
  const ids = sortedIds(needed);
  const lats = new Float64Array(ids.length).fill(NaN);
  const lons = new Float64Array(ids.length).fill(NaN);
  const noneNeeded = (b) => {
    if (!b.nodeStats) return false;
    let lo = 0; let hi = ids.length; // first needed id >= minId
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (ids[mid] < b.nodeStats.minId) lo = mid + 1; else hi = mid; }
    return lo === ids.length || ids[lo] > b.nodeStats.maxId;
  };
  for await (const { nodes, blob } of reader.blocks({ types: ['node'], skip: noneNeeded })) {
    noteNodes(blob, nodes);
    for (let i = 0; i < nodes.ids.length; i++) {
      const j = find(ids, nodes.ids[i]);
      if (j >= 0) { lats[j] = nodes.lats[i]; lons[j] = nodes.lons[i]; }
    }
  }

  const projection = makeProjection((bbox.minLat + bbox.maxLat) / 2, (bbox.minLon + bbox.maxLon) / 2);
  const coord = (ref) => {
    const j = find(ids, ref);
    return j < 0 || Number.isNaN(lats[j]) ? null : projection.project(lats[j], lons[j]);
  };
  return buildScene({ reader, bbox, projection, coord, ways, members, relations, points, restrictionRelations });
}

function buildScene({ reader, bbox, projection, coord, ways, members, relations, points, restrictionRelations }) {
  const scene = {
    meta: {
      format: 'osm-game-scene', version: 1,
      source: reader.header.replicationUrl ?? null,
      dataTimestamp: reader.header.replicationTimestamp ?? null,
      attribution: '© OpenStreetMap contributors, ODbL 1.0',
      bbox, origin: projection.origin, metresPerDegree: projection.metresPerDegree,
      units: 'metres; x = east, y = north',
    },
    roads: [], buildings: [], water: [], areas: [], waterways: [], railways: [], barriers: [], points: [],
    roadGraph: { nodes: [], edges: [] }, turnRestrictions: [],
  };
  const warnings = { missingNodes: 0, incompletePolygons: 0, openRelationRings: 0, brokenRelations: 0 };

  // Relations first, so outer ways carrying the same meaning are not emitted twice.
  const covered = new Set();
  for (const rel of relations) {
    const b = classify.building(rel.tags);
    const a = b ? null : classify.area(rel.tags);
    const segments = [];
    let incomplete = false;
    for (const m of rel.members) {
      if (m.type !== 'way') continue;
      const way = members.get(m.ref);
      if (!way) { incomplete = true; continue; }
      if (way.refs.length >= 2) segments.push(way.refs);
    }
    const { rings, open } = assembleRings(segments);
    warnings.openRelationRings += open;
    const projected = [];
    for (const ring of rings) {
      const pts = ring.slice(0, -1).map(coord);
      if (pts.every(Boolean)) projected.push(pts); else incomplete = true;
    }
    if (incomplete || open) warnings.brokenRelations++;
    const polygons = groupRings(projected);
    if (!polygons.length) continue;
    for (const polygon of polygons) {
      const feature = { id: `r${rel.id}`, ...(b ?? a), ...polygon };
      delete feature.group;
      (b ? scene.buildings : scene[a.group]).push(feature);
    }
    for (const m of rel.members) {
      const way = m.type === 'way' && m.role !== 'inner' && members.get(m.ref);
      if (!way) continue;
      if (b && classify.building(way.tags)) covered.add(`b${m.ref}`);
      if (a && classify.area(way.tags)?.kind === a.kind) covered.add(`a${m.ref}`);
    }
  }

  const drivable = [];
  for (const way of ways.values()) {
    const { tags, refs, id } = way;
    const coords = refs.map(coord);
    const missing = coords.filter((c) => !c).length;
    warnings.missingNodes += missing;
    const closed = refs.length >= 4 && refs[0] === refs[refs.length - 1];

    const b = classify.building(tags);
    const a = classify.area(tags);
    if (closed && (b || a)) {
      if (missing) warnings.incompletePolygons++;
      else {
        const [polygon] = groupRings([coords.slice(0, -1)]);
        if (polygon && b && !covered.has(`b${id}`)) scene.buildings.push({ id: `w${id}`, ...b, ...polygon });
        if (polygon && a && !b && !covered.has(`a${id}`)) {
          const { group, ...rest } = a;
          scene[group].push({ id: `w${id}`, ...rest, ...polygon });
        }
      }
    }

    // Split linear features wherever a node is missing rather than bridging the gap.
    const runs = [];
    let run = null;
    coords.forEach((c, i) => {
      if (!c) { run = null; return; }
      if (!run) runs.push((run = { refs: [], points: [] }));
      run.refs.push(refs[i]);
      run.points.push(c);
    });
    const usable = runs.filter((r) => r.points.length >= 2);

    const rd = tags.area === 'yes' ? null : classify.road(tags);
    const ln = classify.line(tags);
    for (const part of usable) {
      if (rd) {
        scene.roads.push({ id: `w${id}`, ...rd, points: part.points });
        if (rd.drivable) drivable.push({ id, road: rd, ...part });
      }
      if (ln) {
        const { group, ...rest } = ln;
        scene[group].push({ id: `w${id}`, ...rest, points: part.points });
      }
    }
  }

  buildRoadGraph(scene, drivable);

  scene.points = points.map(({ id, lat, lon, kind, name, tags }) => {
    const [x, y] = projection.project(lat, lon);
    const out = { id: `n${id}`, kind, name, x, y };
    if (tags.direction) out.direction = tags.direction;
    return out;
  });

  const roadIds = new Set(drivable.map((d) => d.id));
  for (const rel of restrictionRelations) {
    const by = (role) => rel.members.filter((m) => m.role === role);
    const [from] = by('from');
    const [to] = by('to');
    const via = by('via');
    if (!from || !to || !via.length || !roadIds.has(from.ref) || !roadIds.has(to.ref)) continue;
    scene.turnRestrictions.push({
      id: `r${rel.id}`,
      restriction: rel.tags.restriction ?? rel.tags['restriction:motorcar'] ?? null,
      from: `w${from.ref}`,
      to: `w${to.ref}`,
      via: via.map((m) => `${m.type[0]}${m.ref}`),
    });
  }

  scene.meta.counts = Object.fromEntries(
    ['roads', 'buildings', 'water', 'areas', 'waterways', 'railways', 'barriers', 'points', 'turnRestrictions'].map((k) => [k, scene[k].length]),
  );
  scene.meta.counts.graphNodes = scene.roadGraph.nodes.length;
  scene.meta.counts.graphEdges = scene.roadGraph.edges.length;
  scene.meta.warnings = warnings;
  return scene;
}

/** Split drivable roads at junctions so traffic can route over them. */
function buildRoadGraph(scene, drivable) {
  const uses = new Map();
  for (const { refs } of drivable) {
    refs.forEach((ref, i) => {
      const weight = i === 0 || i === refs.length - 1 ? 2 : 1; // endpoints are always vertices
      uses.set(ref, (uses.get(ref) ?? 0) + weight);
    });
  }
  const vertex = new Map();
  const { nodes, edges } = scene.roadGraph;
  const vertexFor = (ref, [x, y]) => {
    if (!vertex.has(ref)) {
      vertex.set(ref, nodes.length);
      nodes.push({ id: `n${ref}`, x, y });
    }
    return vertex.get(ref);
  };
  for (const { id, road, refs, points } of drivable) {
    let start = 0;
    for (let i = 1; i < refs.length; i++) {
      if (uses.get(refs[i]) < 2 && i < refs.length - 1) continue;
      const path = points.slice(start, i + 1);
      let length = 0;
      for (let k = 1; k < path.length; k++) length += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]);
      edges.push({
        way: `w${id}`,
        from: vertexFor(refs[start], points[start]),
        to: vertexFor(refs[i], points[i]),
        length: Math.round(length * 100) / 100,
        oneway: road.oneway, // 1: from->to only, -1: to->from only, 0: both
        speedKmh: road.speedKmh,
        name: road.name,
        ref: road.ref,
        class: road.class,
        width: road.width,
        lanes: road.lanes,
        bridge: road.bridge,
        tunnel: road.tunnel,
        passage: road.passage,
        private: road.private,
        layer: road.layer,
        points: path,
      });
      start = i;
    }
  }
}
