// Local metric projection and polygon utilities.

/** Equirectangular projection about an origin using WGS84 radii: x = metres east, y = metres north. */
export function makeProjection(lat0, lon0) {
  const a = 6378137;
  const e2 = 0.00669437999014;
  const phi = (lat0 * Math.PI) / 180;
  const w = 1 - e2 * Math.sin(phi) ** 2;
  const mPerDegLat = (Math.PI / 180) * (a * (1 - e2)) / w ** 1.5;
  const mPerDegLon = (Math.PI / 180) * (a / Math.sqrt(w)) * Math.cos(phi);
  const round = (v) => Math.round(v * 100) / 100; // 1 cm
  return {
    origin: { lat: lat0, lon: lon0 },
    metresPerDegree: { lat: mPerDegLat, lon: mPerDegLon },
    project: (lat, lon) => [round((lon - lon0) * mPerDegLon), round((lat - lat0) * mPerDegLat)],
  };
}

export function signedArea(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return sum / 2;
}

export function pointInRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Join ways (arrays of node ids) end to end into closed rings. */
export function assembleRings(segments) {
  const ends = new Map();
  const used = new Array(segments.length).fill(false);
  segments.forEach((s, i) => {
    for (const id of [s[0], s[s.length - 1]]) {
      if (!ends.has(id)) ends.set(id, []);
      ends.get(id).push(i);
    }
  });
  const rings = [];
  let open = 0;
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const ring = segments[i].slice();
    while (ring[0] !== ring[ring.length - 1]) {
      const tail = ring[ring.length - 1];
      const j = ends.get(tail)?.find((c) => !used[c]);
      if (j === undefined) break;
      used[j] = true;
      const seg = segments[j];
      if (seg[0] === tail) for (let k = 1; k < seg.length; k++) ring.push(seg[k]);
      else for (let k = seg.length - 2; k >= 0; k--) ring.push(seg[k]);
    }
    if (ring.length >= 4 && ring[0] === ring[ring.length - 1]) rings.push(ring);
    else open++;
  }
  return { rings, open };
}

/**
 * Group projected rings (without repeated closing point) into polygons.
 * Nesting depth decides outer vs hole, so wrong member roles don't matter.
 * Outers come out counter-clockwise, holes clockwise.
 */
export function groupRings(rings) {
  const items = rings
    .map((ring) => ({ ring, area: Math.abs(signedArea(ring)), parent: null, depth: 0 }))
    .filter((r) => r.area > 0)
    .sort((a, b) => b.area - a.area);
  items.forEach((item, i) => {
    // Midpoint of an edge: rings may legally share vertices.
    const [a, b] = item.ring;
    const probe = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let j = i - 1; j >= 0; j--) {
      if (pointInRing(probe, items[j].ring)) {
        item.parent = items[j];
        item.depth = items[j].depth + 1;
        break;
      }
    }
  });
  const orient = (ring, ccw) => (signedArea(ring) > 0 === ccw ? ring : ring.slice().reverse());
  const polygons = [];
  for (const item of items) {
    if (item.depth % 2 === 0) {
      item.polygon = { outer: orient(item.ring, true), holes: [] };
      polygons.push(item.polygon);
    } else {
      item.parent.polygon.holes.push(orient(item.ring, false));
    }
  }
  return polygons;
}
