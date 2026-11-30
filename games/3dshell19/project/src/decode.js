// Decoders for HeaderBlock and PrimitiveBlock (osmformat.proto).
import { Reader } from './protobuf.js';
import { PbfError } from './errors.js';

export const SUPPORTED_FEATURES = new Set(['OsmSchema-V0.6', 'DenseNodes', 'HistoricalInformation', 'LocationsOnWays']);
const MEMBER_TYPES = ['node', 'way', 'relation'];

export function decodeHeader(buf) {
  const r = new Reader(buf);
  const header = { bbox: null, requiredFeatures: [], optionalFeatures: [] };
  while (r.more) {
    const k = r.key();
    switch (k >>> 3) {
      case 1: {
        const b = r.sub();
        const v = [0, 0, 0, 0];
        while (b.more) {
          const bk = b.key();
          const f = bk >>> 3;
          if (f >= 1 && f <= 4) v[f - 1] = b.sint(); else b.skip(bk & 7);
        }
        const [left, right, top, bottom] = v.map((n) => n / 1e9);
        header.bbox = { minLon: left, minLat: bottom, maxLon: right, maxLat: top };
        break;
      }
      case 4: header.requiredFeatures.push(r.string()); break;
      case 5: header.optionalFeatures.push(r.string()); break;
      case 16: header.writingProgram = r.string(); break;
      case 17: header.source = r.string(); break;
      case 32: header.replicationTimestamp = new Date(r.int() * 1000).toISOString(); break;
      case 33: header.replicationSequence = r.int(); break;
      case 34: header.replicationUrl = r.string(); break;
      default: r.skip(k & 7);
    }
  }
  const unknown = header.requiredFeatures.filter((f) => !SUPPORTED_FEATURES.has(f));
  if (unknown.length) throw new PbfError(`file requires unsupported features: ${unknown.join(', ')}`);
  return header;
}

// Null prototype: tag keys are user-supplied, so "__proto__" must be an ordinary key.
const newTags = () => Object.create(null);

function lookup(strings, i) {
  const s = strings[i];
  if (s === undefined) throw new PbfError(`string table index ${i} out of range`);
  return s;
}

function makeTags(strings, keys, vals) {
  if (keys.length !== vals.length) throw new PbfError('tag keys/values length mismatch');
  const tags = newTags();
  for (let i = 0; i < keys.length; i++) tags[lookup(strings, keys[i])] = lookup(strings, vals[i]);
  return tags;
}

function decodeInfo(r, ctx) {
  const info = {};
  while (r.more) {
    const k = r.key();
    switch (k >>> 3) {
      case 1: info.version = r.int(); break;
      case 2: info.timestamp = r.int() * ctx.dateGranularity; break;
      case 3: info.changeset = r.int(); break;
      case 4: info.uid = r.int(); break;
      case 5: info.user = lookup(ctx.strings, r.varint()); break;
      case 6: info.visible = r.varint() !== 0; break;
      default: r.skip(k & 7);
    }
  }
  return info;
}

const toLat = (ctx, v) => (ctx.latOffset + ctx.granularity * v) / 1e9;
const toLon = (ctx, v) => (ctx.lonOffset + ctx.granularity * v) / 1e9;

function decodeNode(r, ctx, out) {
  let id = null;
  let lat = 0;
  let lon = 0;
  let info;
  const keys = [];
  const vals = [];
  while (r.more) {
    const k = r.key();
    const wire = k & 7;
    switch (k >>> 3) {
      case 1: id = r.sint(); break;
      case 2: r.repeated(wire, keys); break;
      case 3: r.repeated(wire, vals); break;
      case 4: if (ctx.metadata) info = decodeInfo(r.sub(), ctx); else r.skip(wire); break;
      case 8: lat = r.sint(); break;
      case 9: lon = r.sint(); break;
      default: r.skip(wire);
    }
  }
  if (id === null) throw new PbfError('node without id');
  out.ids.push(id);
  out.lats.push(toLat(ctx, lat));
  out.lons.push(toLon(ctx, lon));
  out.tags.push(keys.length ? makeTags(ctx.strings, keys, vals) : null);
  if (ctx.metadata) out.info.push(info ?? null);
}

function decodeDense(r, ctx, out) {
  const ids = [];
  const lats = [];
  const lons = [];
  const keysVals = [];
  let denseInfo = null;
  while (r.more) {
    const k = r.key();
    const wire = k & 7;
    switch (k >>> 3) {
      case 1: r.repeated(wire, ids, 'sint'); break;
      case 5: if (ctx.metadata) denseInfo = r.sub(); else r.skip(wire); break;
      case 8: r.repeated(wire, lats, 'sint'); break;
      case 9: r.repeated(wire, lons, 'sint'); break;
      case 10: r.repeated(wire, keysVals, 'int'); break;
      default: r.skip(wire);
    }
  }
  const n = ids.length;
  if (lats.length !== n || lons.length !== n) throw new PbfError('DenseNodes id/lat/lon length mismatch');
  const info = ctx.metadata ? decodeDenseInfo(denseInfo, ctx, n) : null;

  let id = 0;
  let lat = 0;
  let lon = 0;
  let kv = 0;
  for (let i = 0; i < n; i++) {
    id += ids[i];
    lat += lats[i];
    lon += lons[i];
    let tags = null;
    // keys_vals is (key val)* 0 per node, or entirely empty if no node in the block has tags.
    if (keysVals.length) {
      while (kv < keysVals.length && keysVals[kv] !== 0) {
        if (kv + 1 >= keysVals.length) throw new PbfError('dangling key in DenseNodes keys_vals');
        tags ??= newTags();
        tags[lookup(ctx.strings, keysVals[kv])] = lookup(ctx.strings, keysVals[kv + 1]);
        kv += 2;
      }
      kv++;
    }
    out.ids.push(id);
    out.lats.push(toLat(ctx, lat));
    out.lons.push(toLon(ctx, lon));
    out.tags.push(tags);
    if (info) out.info.push(info[i]);
  }
}

function decodeDenseInfo(r, ctx, n) {
  const cols = [[], [], [], [], [], []];
  const kinds = ['int', 'sint', 'sint', 'sint', 'sint', 'varint'];
  while (r?.more) {
    const k = r.key();
    const f = (k >>> 3) - 1;
    if (f >= 0 && f < 6) r.repeated(k & 7, cols[f], kinds[f]); else r.skip(k & 7);
  }
  const [version, timestamp, changeset, uid, userSid, visible] = cols;
  const out = new Array(n);
  let t = 0;
  let c = 0;
  let u = 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const info = {};
    if (version.length) info.version = version[i];
    if (timestamp.length) info.timestamp = (t += timestamp[i]) * ctx.dateGranularity;
    if (changeset.length) info.changeset = (c += changeset[i]);
    if (uid.length) info.uid = (u += uid[i]);
    if (userSid.length) info.user = lookup(ctx.strings, (s += userSid[i]));
    if (visible.length) info.visible = visible[i] !== 0;
    out[i] = info;
  }
  return out;
}

function undelta(values) {
  for (let i = 1; i < values.length; i++) values[i] += values[i - 1];
  return values;
}

function decodeWay(r, ctx) {
  let id = null;
  let info;
  const keys = [];
  const vals = [];
  const refs = [];
  const lats = [];
  const lons = [];
  while (r.more) {
    const k = r.key();
    const wire = k & 7;
    switch (k >>> 3) {
      case 1: id = r.int(); break;
      case 2: r.repeated(wire, keys); break;
      case 3: r.repeated(wire, vals); break;
      case 4: if (ctx.metadata) info = decodeInfo(r.sub(), ctx); else r.skip(wire); break;
      case 8: r.repeated(wire, refs, 'sint'); break;
      case 9: r.repeated(wire, lats, 'sint'); break;
      case 10: r.repeated(wire, lons, 'sint'); break;
      default: r.skip(wire);
    }
  }
  if (id === null) throw new PbfError('way without id');
  const way = { type: 'way', id, tags: makeTags(ctx.strings, keys, vals), refs: undelta(refs) };
  if (lats.length) { // LocationsOnWays
    if (lats.length !== refs.length || lons.length !== refs.length) throw new PbfError('way location count mismatch');
    way.lats = undelta(lats).map((v) => toLat(ctx, v));
    way.lons = undelta(lons).map((v) => toLon(ctx, v));
  }
  if (info) way.info = info;
  return way;
}

function decodeRelation(r, ctx) {
  let id = null;
  let info;
  const keys = [];
  const vals = [];
  const roles = [];
  const memids = [];
  const types = [];
  while (r.more) {
    const k = r.key();
    const wire = k & 7;
    switch (k >>> 3) {
      case 1: id = r.int(); break;
      case 2: r.repeated(wire, keys); break;
      case 3: r.repeated(wire, vals); break;
      case 4: if (ctx.metadata) info = decodeInfo(r.sub(), ctx); else r.skip(wire); break;
      case 8: r.repeated(wire, roles, 'int'); break;
      case 9: r.repeated(wire, memids, 'sint'); break;
      case 10: r.repeated(wire, types); break;
      default: r.skip(wire);
    }
  }
  if (id === null) throw new PbfError('relation without id');
  if (roles.length !== memids.length || types.length !== memids.length) {
    throw new PbfError(`relation ${id}: member arrays differ in length`);
  }
  undelta(memids);
  const members = memids.map((ref, i) => {
    const type = MEMBER_TYPES[types[i]];
    if (!type) throw new PbfError(`relation ${id}: unknown member type ${types[i]}`);
    return { type, ref, role: lookup(ctx.strings, roles[i]) };
  });
  const relation = { type: 'relation', id, tags: makeTags(ctx.strings, keys, vals), members };
  if (info) relation.info = info;
  return relation;
}

export const KIND_NODE = 1;
export const KIND_WAY = 2;
export const KIND_RELATION = 4;

/**
 * Decode a PrimitiveBlock.
 * options.want    bitmask of KIND_* to decode (default all); other kinds are skipped cheaply.
 * options.metadata  also decode version/timestamp/changeset/user.
 * The returned `kinds` bitmask reports what the block contains, whether decoded or not.
 */
export function decodeBlock(buf, { want = 7, metadata = false } = {}) {
  const r = new Reader(buf);
  const ctx = { strings: [], granularity: 100, latOffset: 0, lonOffset: 0, dateGranularity: 1000, metadata };
  const groups = [];
  // Scalar fields may follow the groups on the wire, so collect first and decode second.
  while (r.more) {
    const k = r.key();
    switch (k >>> 3) {
      case 1: {
        const t = r.sub();
        while (t.more) {
          const tk = t.key();
          if (tk === 0x0a) ctx.strings.push(t.string()); else t.skip(tk & 7);
        }
        break;
      }
      case 2: groups.push(r.sub()); break;
      case 17: ctx.granularity = r.int(); break;
      case 18: ctx.dateGranularity = r.int(); break;
      case 19: ctx.latOffset = r.int(); break;
      case 20: ctx.lonOffset = r.int(); break;
      default: r.skip(k & 7);
    }
  }

  const nodes = { ids: [], lats: [], lons: [], tags: [] };
  if (metadata) nodes.info = [];
  const ways = [];
  const relations = [];
  let kinds = 0;
  for (const g of groups) {
    while (g.more) {
      const k = g.key();
      const field = k >>> 3;
      const kind = field === 1 || field === 2 ? KIND_NODE : field === 3 ? KIND_WAY : field === 4 ? KIND_RELATION : 0;
      kinds |= kind;
      if (!(kind & want)) { g.skip(k & 7); continue; }
      const body = g.sub();
      if (field === 1) decodeNode(body, ctx, nodes);
      else if (field === 2) decodeDense(body, ctx, nodes);
      else if (field === 3) ways.push(decodeWay(body, ctx));
      else relations.push(decodeRelation(body, ctx));
    }
  }
  return { kinds, nodes, ways, relations };
}
