// Browser runtime for baked worlds. No dependencies; a game can import it as-is.
// (Keep imports out of this file: the single-file exporter inlines it.)

/** Parse a .glb from this baker into {layerName: {positions, normals, colours, indices}}. */
export function parseGlb(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) throw new Error('not a glTF 2.0 binary');
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  const bin = 20 + jsonLength + 8;
  const array = (index) => {
    const a = json.accessors[index];
    const v = json.bufferViews[a.bufferView];
    const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    const width = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    return new Type(buffer, bin + v.byteOffset, a.count * width);
  };
  const layers = {};
  for (const node of json.nodes ?? []) {
    const p = json.meshes[node.mesh].primitives[0];
    layers[node.name] = {
      positions: array(p.attributes.POSITION), normals: array(p.attributes.NORMAL),
      colours: array(p.attributes.COLOR_0), indices: array(p.indices),
    };
  }
  return layers;
}

export const geoToWorld = (m, lat, lon) => ({
  x: (lon - m.origin.lon) * m.metresPerDegree.lon,
  z: -(lat - m.origin.lat) * m.metresPerDegree.lat,
});
export const worldToGeo = (m, x, z) => ({
  lat: m.origin.lat - z / m.metresPerDegree.lat,
  lon: m.origin.lon + x / m.metresPerDegree.lon,
});

function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Keeps the tiles around a position loaded.
 * read(path) -> Promise<ArrayBuffer>; onLoad(tile) / onUnload(tile) manage your renderer's objects.
 */
export class WorldStreamer {
  constructor(manifest, read, { radius = 600, concurrency = 4, onLoad = () => {}, onUnload = () => {}, onError = console.error } = {}) {
    Object.assign(this, { manifest, read, radius, concurrency, onLoad, onUnload, onError });
    this.loaded = new Map();
    this.pending = new Set();
    this.failed = new Set();
  }

  distance(tile, x, z) {
    const b = tile.bounds;
    return Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
  }

  update(x, z) {
    this.position = [x, z];
    for (const [key, tile] of this.loaded) {
      if (this.distance(tile.info, x, z) > this.radius * 1.3) { this.loaded.delete(key); this.onUnload(tile); }
    }
    const wanted = this.manifest.tiles
      .filter((t) => !this.loaded.has(t.key) && !this.pending.has(t.key) && !this.failed.has(t.key) && this.distance(t, x, z) <= this.radius)
      .sort((a, b) => this.distance(a, x, z) - this.distance(b, x, z));
    for (const info of wanted) {
      if (this.pending.size >= this.concurrency) break;
      this.load(info);
    }
  }

  async load(info) {
    this.pending.add(info.key);
    try {
      const [mesh, data] = await Promise.all([this.read(info.mesh), this.read(info.data)]);
      const tile = { info, layers: parseGlb(mesh), ...JSON.parse(new TextDecoder().decode(data)) };
      this.loaded.set(info.key, tile);
      this.onLoad(tile);
    } catch (err) {
      this.failed.add(info.key);
      this.onError(err);
    } finally {
      this.pending.delete(info.key);
      if (this.position) this.update(...this.position);
    }
  }

  /** Building occupying the point (x, y, z) among loaded tiles, or null. For collision and picking. */
  buildingAt(x, z, y = 1) {
    for (const tile of this.loaded.values()) {
      for (const b of tile.buildings) {
        if (y >= b.base && y <= b.height && inRing(x, z, b.footprint) && !b.holes.some((h) => inRing(x, z, h))) return b;
      }
    }
    return null;
  }
}

/** Nearest road-graph edge to (x, z): street names, snapping, traffic placement. */
export function nearestRoad(graph, x, z, maxDistance = 40) {
  let best = null;
  for (const edge of graph.edges) {
    const p = edge.points;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0];
      const dz = p[i][2] - p[i - 1][2];
      const t = Math.max(0, Math.min(1, ((x - p[i - 1][0]) * dx + (z - p[i - 1][2]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - p[i - 1][0] - t * dx, z - p[i - 1][2] - t * dz);
      if (d <= maxDistance && (!best || d < best.distance)) best = { edge, distance: d };
    }
  }
  return best;
}
