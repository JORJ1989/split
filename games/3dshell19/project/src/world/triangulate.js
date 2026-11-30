// Even-odd trapezoidal decomposition. Handles holes, touching rings and collinear
// points without the failure cases of ear clipping.

/** rings: arrays of [x, y]. Calls emit(a, b, c) for counter-clockwise triangles. */
export function triangulate(rings, emit) {
  const edges = [];
  const ys = new Set();
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      let [x0, y0] = ring[j];
      let [x1, y1] = ring[i];
      ys.add(y1);
      if (y0 === y1) continue;
      if (y0 > y1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
      edges.push({ x0, y0, y1, slope: (x1 - x0) / (y1 - y0) });
    }
  }
  edges.sort((a, b) => a.y0 - b.y0);
  const levels = [...ys].sort((a, b) => a - b);
  let active = [];
  let next = 0;
  const x = (e, y) => e.x0 + (y - e.y0) * e.slope;
  for (let k = 0; k + 1 < levels.length; k++) {
    const lo = levels[k];
    const hi = levels[k + 1];
    while (next < edges.length && edges[next].y0 <= lo) active.push(edges[next++]);
    active = active.filter((e) => e.y1 > lo);
    const mid = (lo + hi) / 2;
    active.sort((a, b) => x(a, mid) - x(b, mid));
    for (let i = 0; i + 1 < active.length; i += 2) {
      const l = active[i];
      const r = active[i + 1];
      const a = [x(l, lo), lo];
      const b = [x(r, lo), lo];
      const c = [x(r, hi), hi];
      const d = [x(l, hi), hi];
      if (b[0] - a[0] > 1e-6) emit(a, b, c);
      if (c[0] - d[0] > 1e-6) emit(a, c, d);
    }
  }
}

/** Sutherland-Hodgman clip of a convex polygon of [x, y, ...extra] to a rectangle. */
export function clipConvex(poly, [minX, minY, maxX, maxY]) {
  for (const [axis, bound, sign] of [[0, minX, 1], [0, maxX, -1], [1, minY, 1], [1, maxY, -1]]) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const dp = (p[axis] - bound) * sign;
      const dq = (q[axis] - bound) * sign;
      if (dp >= 0) out.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
        const t = dp / (dp - dq);
        out.push(p.map((v, n) => v + (q[n] - v) * t));
      }
    }
    poly = out;
    if (poly.length < 3) return [];
  }
  return poly;
}
