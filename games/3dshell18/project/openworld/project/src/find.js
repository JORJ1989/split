import { OsmPbfReader } from './reader.js';

/** Look up place=* nodes (cities, towns, neighbourhoods) by name. */
export async function findPlaces(path, query, { limit = 20 } = {}) {
  const needle = query.toLocaleLowerCase();
  const hits = [];
  const reader = new OsmPbfReader(path);
  for await (const { nodes } of reader.blocks({ types: ['node'] })) {
    for (let i = 0; i < nodes.ids.length; i++) {
      const t = nodes.tags[i];
      if (!t?.place || !t.name?.toLocaleLowerCase().includes(needle)) continue;
      hits.push({ name: t.name, place: t.place, lat: nodes.lats[i], lon: nodes.lons[i], population: Number(t.population) || null });
    }
  }
  const exact = (h) => (h.name.toLocaleLowerCase() === needle ? 1 : 0);
  return hits.sort((a, b) => exact(b) - exact(a) || (b.population ?? 0) - (a.population ?? 0)).slice(0, limit);
}
