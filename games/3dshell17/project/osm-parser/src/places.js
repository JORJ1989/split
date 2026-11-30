// Searchable index of named places across one or more PBF files.
import { OsmPbfReader } from './reader.js';

const RANK = { city: 9, town: 8, borough: 8, suburb: 7, village: 7, quarter: 6, neighbourhood: 6, hamlet: 5, island: 5, locality: 3, isolated_dwelling: 2 };
const LANDMARK = {
  amenity: ['school', 'college', 'university', 'hospital', 'townhall', 'courthouse', 'police', 'fire_station', 'library', 'fuel', 'cinema', 'theatre', 'marketplace', 'bus_station', 'ferry_terminal'],
  tourism: ['attraction', 'museum', 'hotel', 'motel', 'viewpoint', 'zoo', 'theme_park', 'camp_site'],
  leisure: ['stadium', 'park', 'golf_course', 'marina', 'sports_centre'],
  aeroway: ['aerodrome'],
  railway: ['station'],
  shop: ['mall', 'supermarket', 'department_store'],
  historic: ['monument', 'memorial', 'castle', 'fort'],
};

function kindOf(tags) {
  if (tags.place && Object.hasOwn(RANK, tags.place)) return tags.place;
  for (const [key, values] of Object.entries(LANDMARK)) if (values.includes(tags[key])) return tags[key];
  return null;
}

/** files: [{path, label}]. Returns [{name, kind, rank, lat, lon, label, population}]. */
export async function buildPlaceIndex(files, { log = () => {} } = {}) {
  const out = [];
  for (const { path, label } of files) {
    log(`indexing places in ${label}`);
    const reader = new OsmPbfReader(path);
    const pending = new Map(); // first node of a landmark way -> entry
    for await (const { nodes, ways } of reader.blocks({ types: ['node', 'way'] })) {
      for (let i = 0; i < nodes.ids.length; i++) {
        const t = nodes.tags[i];
        if (!t?.name) continue;
        const kind = kindOf(t);
        if (kind) out.push({ name: t.name, kind, rank: RANK[kind] ?? 4, lat: nodes.lats[i], lon: nodes.lons[i], label, population: Number(t.population) || 0 });
      }
      for (const w of ways) {
        if (!w.tags.name || w.tags.place) continue;
        const kind = kindOf(w.tags);
        if (!kind) continue;
        const entry = { name: w.tags.name, kind, rank: 4, label, population: 0 };
        pending.set(w.refs[Math.floor(w.refs.length / 2)], entry);
      }
    }
    for await (const { nodes } of reader.blocks({ types: ['node'] })) {
      for (let i = 0; i < nodes.ids.length; i++) {
        const entry = pending.get(nodes.ids[i]);
        if (entry) { entry.lat = nodes.lats[i]; entry.lon = nodes.lons[i]; out.push(entry); }
      }
    }
  }
  for (const p of out) { p.lat = Math.round(p.lat * 1e5) / 1e5; p.lon = Math.round(p.lon * 1e5) / 1e5; }
  return out;
}

const fold = (s) => s.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim();

/** Best matches for free text: whole words first, then important places, then bigger ones. */
export function searchPlaces(index, query, limit = 30) {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored = [];
  for (const p of index) {
    p.folded ??= fold(p.name);
    // Every word must be in the name, except words naming the state or kind ("columbus ohio").
    const extra = `${fold(p.label)} ${p.kind}`;
    const inName = words.filter((w) => p.folded.includes(w));
    if (!inName.length || !words.every((w) => inName.includes(w) || extra.includes(w))) continue;
    let score = p.rank * 10 + Math.log10(1 + p.population) * 3 + (inName.length === words.length ? 50 : 0);
    if (p.folded === q) score += 100;
    else if (p.folded.startsWith(q)) score += 60;
    else if (words.every((w) => p.folded.split(' ').includes(w))) score += 30;
    scored.push([score, p]);
  }
  const out = [];
  for (const [, p] of scored.sort((a, b) => b[0] - a[0])) { // one entry per name and kind within ~500 m
    if (out.some((o) => o.name === p.name && o.kind === p.kind && Math.abs(o.lat - p.lat) < 0.005 && Math.abs(o.lon - p.lon) < 0.006)) continue;
    out.push({ name: p.name, kind: p.kind, lat: p.lat, lon: p.lon, label: p.label });
    if (out.length === limit) break;
  }
  return out;
}
