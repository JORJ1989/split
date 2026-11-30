// Bridge decks and their ramps. OSM has no elevation, so these are approximations:
// a deck sits at layer * DECK metres and connected ways slope down from it.

const DECK = 5.5;
const keyOf = (p) => `${p[0]},${p[1]}`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function densify(points, step = 6) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const n = Math.ceil(dist(a, b) / step);
    for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    out.push(b);
  }
  return out;
}

/** features: [{points, bridge, layer}] already densified. Returns (point) => height. */
export function solveHeights(features, slope) {
  const live = features.filter((f) => !f.tunnel);
  const parent = new Map();
  const root = (k) => {
    if (!parent.has(k)) parent.set(k, k);
    while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); }
    return k;
  };
  // Total length of each connected bridge structure; very short ones stay flat.
  for (const f of live) if (f.bridge) for (const p of f.points) parent.set(root(keyOf(p)), root(keyOf(f.points[0])));
  const length = new Map();
  for (const f of live) {
    if (!f.bridge) continue;
    const r = root(keyOf(f.points[0]));
    let l = 0;
    for (let i = 1; i < f.points.length; i++) l += dist(f.points[i - 1], f.points[i]);
    length.set(r, (length.get(r) ?? 0) + l);
  }

  const links = new Map();
  const height = new Map();
  const link = (a, b, d) => { if (!links.has(a)) links.set(a, []); links.get(a).push([b, d]); };
  for (const f of live) {
    for (let i = 1; i < f.points.length; i++) {
      const a = keyOf(f.points[i - 1]);
      const b = keyOf(f.points[i]);
      const d = dist(f.points[i - 1], f.points[i]);
      link(a, b, d);
      link(b, a, d);
    }
    if (f.bridge) {
      const scale = Math.min(1, Math.max(0, (length.get(root(keyOf(f.points[0]))) - 15) / 45));
      const h = DECK * Math.min(Math.max(f.layer, 1), 4) * scale;
      for (const p of f.points) if (h > (height.get(keyOf(p)) ?? 0)) height.set(keyOf(p), h);
    }
  }

  // Max-propagation: h(n) >= h(m) - slope * distance(m, n).
  const heap = [];
  const push = (item) => {
    let i = heap.push(item) - 1;
    for (let p = (i - 1) >> 1; i > 0 && heap[p][0] < heap[i][0]; i = p, p = (i - 1) >> 1) [heap[p], heap[i]] = [heap[i], heap[p]];
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] > heap[m][0]) m = c;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const [k, h] of height) push([h, k]);
  while (heap.length) {
    const [h, k] = pop();
    if (h < height.get(k)) continue;
    for (const [n, d] of links.get(k) ?? []) {
      const next = h - slope * d;
      if (next > 0.01 && next > (height.get(n) ?? 0)) { height.set(n, next); push([next, n]); }
    }
  }
  return (p) => height.get(keyOf(p)) ?? 0;
}
