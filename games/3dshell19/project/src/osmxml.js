// OSM XML (.osm, as exported from openstreetmap.org) read through the same interface as OsmPbfReader.
// Several files may be merged into one reader; duplicate ids keep the highest version.
import { readFile } from 'node:fs/promises';
import { OsmPbfReader } from './reader.js';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescape = (s) => (s.includes('&') ? s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m)) : s);
const attrs = (s) => { const o = {}; for (const m of s.matchAll(/([\w:]+)="([^"]*)"/g)) o[m[1]] = unescape(m[2]); return o; };

export function parseOsmXml(text, into = { nodes: new Map(), ways: new Map(), relations: new Map(), rects: [] }) {
  const keep = (map, el) => { const old = map.get(el.id); if (!old || el.version >= old.version) map.set(el.id, el); };
  let cur = null;
  for (const m of text.matchAll(/<(node|way|relation|nd|tag|member|bounds)\b([^>]*?)(\/?)>|<\/(node|way|relation)>/g)) {
    const [, tag, body, selfClose, closing] = m;
    if (closing) { if (cur) keep(into[`${cur.type}s`], cur); cur = null; continue; }
    const a = attrs(body);
    if (tag === 'bounds') { into.rects.push({ minLat: +a.minlat, minLon: +a.minlon, maxLat: +a.maxlat, maxLon: +a.maxlon }); continue; }
    if (tag === 'nd') { cur?.refs.push(Number(a.ref)); continue; }
    if (tag === 'tag') { if (cur) cur.tags[a.k] = a.v; continue; }
    if (tag === 'member') { cur?.members.push({ type: a.type, ref: Number(a.ref), role: a.role ?? '' }); continue; }
    if (a.visible === 'false') { cur = null; continue; }
    cur = { type: tag, id: Number(a.id), version: Number(a.version) || 0, tags: Object.create(null), lat: Number(a.lat), lon: Number(a.lon), refs: [], members: [] };
    if (selfClose) { keep(into[`${tag}s`], cur); cur = null; }
  }
  return into;
}

export class OsmXmlReader extends OsmPbfReader {
  /** paths: one .osm path or several to merge. */
  constructor(paths) {
    const list = [].concat(paths);
    super(list[0]);
    this.paths = list;
    this.concurrency = 1;
  }

  async open() {
    if (this.index) return this;
    const data = { nodes: new Map(), ways: new Map(), relations: new Map(), rects: [] };
    for (const p of this.paths) parseOsmXml(await readFile(p, 'utf8'), data);
    const nodes = [...data.nodes.values()].sort((a, b) => a.id - b.id);
    const ids = Float64Array.from(nodes, (n) => n.id);
    this.block = {
      kinds: 7,
      nodes: { ids, lats: Float64Array.from(nodes, (n) => n.lat), lons: Float64Array.from(nodes, (n) => n.lon), tags: nodes.map((n) => (Object.keys(n.tags).length ? n.tags : undefined)) },
      ways: [...data.ways.values()].sort((a, b) => a.id - b.id).map((w) => ({ type: 'way', id: w.id, tags: w.tags, refs: w.refs })),
      relations: [...data.relations.values()].sort((a, b) => a.id - b.id).map((r) => ({ type: 'relation', id: r.id, tags: r.tags, members: r.members })),
    };
    this.rects = data.rects;
    const r = data.rects;
    this.header = {
      bbox: r.length ? { minLat: Math.min(...r.map((x) => x.minLat)), minLon: Math.min(...r.map((x) => x.minLon)), maxLat: Math.max(...r.map((x) => x.maxLat)), maxLon: Math.max(...r.map((x) => x.maxLon)) } : null,
      requiredFeatures: [], optionalFeatures: [], source: 'openstreetmap.org XML export',
    };
    this.index = [{ index: 0, kinds: 7 }];
    return this;
  }

  async *blocks({ types = ['node', 'way', 'relation'], skip } = {}) {
    await this.open();
    const want = types.reduce((m, t) => m | ({ node: 1, way: 2, relation: 4 }[t] ?? 0), 0);
    if (skip?.(this.index[0])) return;
    const b = this.block;
    yield { kinds: 7 & want ? 7 : 0, nodes: want & 1 ? b.nodes : { ids: [], lats: [], lons: [], tags: [] }, ways: want & 2 ? b.ways : [], relations: want & 4 ? b.relations : [], blob: this.index[0] };
  }

  /** True if the box lies inside one of the exported rectangles. */
  covers(box) { return this.rects.some((r) => box.minLat >= r.minLat && box.maxLat <= r.maxLat && box.minLon >= r.minLon && box.maxLon <= r.maxLon); }
  touches(lat, lon) { return this.rects.some((r) => lat >= r.minLat && lat <= r.maxLat && lon >= r.minLon && lon <= r.maxLon); }
}

export const isXml = (p) => /\.osm(\.xml)?$/i.test(p) && !/\.pbf$/i.test(p);
