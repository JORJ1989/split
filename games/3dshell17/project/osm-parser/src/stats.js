import { OsmPbfReader } from './reader.js';

/** Full read of a file: element counts, id ranges, coordinate bounds and feature totals. */
export async function collectStats(path, { onProgress } = {}) {
  const reader = await new OsmPbfReader(path).open();
  const s = {
    header: reader.header,
    nodes: 0, ways: 0, relations: 0, taggedNodes: 0, wayRefs: 0, relationMembers: 0, tags: 0,
    sums: { nodeId: 0n, latE7: 0n, lonE7: 0n, wayId: 0n, wayRef: 0n, relationId: 0n, memberRef: 0n },
    bounds: { minLat: Infinity, minLon: Infinity, maxLat: -Infinity, maxLon: -Infinity },
    features: { highways: 0, namedHighways: 0, highwaysWithMaxspeed: 0, buildings: 0, buildingsWithHeight: 0, buildingsWithLevels: 0 },
  };
  const f = s.features;
  const count = (tags) => { for (const _ in tags) s.tags++; };
  for await (const { nodes, ways, relations } of reader.blocks({ onProgress })) {
    // Per-block Number sums stay exact; BigInt accumulates across blocks. Used as checksums.
    let id = 0; let lat = 0; let lon = 0;
    const n = nodes.ids.length;
    for (let i = 0; i < n; i++) {
      id += nodes.ids[i] % 1e9;
      lat += Math.round(nodes.lats[i] * 1e7);
      lon += Math.round(nodes.lons[i] * 1e7);
      const b = s.bounds;
      if (nodes.lats[i] < b.minLat) b.minLat = nodes.lats[i];
      if (nodes.lats[i] > b.maxLat) b.maxLat = nodes.lats[i];
      if (nodes.lons[i] < b.minLon) b.minLon = nodes.lons[i];
      if (nodes.lons[i] > b.maxLon) b.maxLon = nodes.lons[i];
      if (nodes.tags[i]) { s.taggedNodes++; count(nodes.tags[i]); }
    }
    s.nodes += n;
    s.sums.nodeId += BigInt(id); s.sums.latE7 += BigInt(lat); s.sums.lonE7 += BigInt(lon);

    let wid = 0; let ref = 0;
    for (const way of ways) {
      s.ways++;
      wid += way.id % 1e9;
      s.wayRefs += way.refs.length;
      for (const r of way.refs) ref += r % 1e6;
      count(way.tags);
      const t = way.tags;
      if (t.highway) { f.highways++; if (t.name) f.namedHighways++; if (t.maxspeed) f.highwaysWithMaxspeed++; }
      if (t.building && t.building !== 'no') {
        f.buildings++;
        if (t.height) f.buildingsWithHeight++;
        if (t['building:levels']) f.buildingsWithLevels++;
      }
    }
    s.sums.wayId += BigInt(wid); s.sums.wayRef += BigInt(ref);

    let rid = 0; let mref = 0;
    for (const rel of relations) {
      s.relations++;
      rid += rel.id % 1e9;
      s.relationMembers += rel.members.length;
      for (const m of rel.members) mref += m.ref % 1e6;
      count(rel.tags);
    }
    s.sums.relationId += BigInt(rid); s.sums.memberRef += BigInt(mref);
  }
  return s;
}
