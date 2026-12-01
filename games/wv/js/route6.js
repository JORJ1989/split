// v6.2 mission route: builds a routing graph from the road pieces of the loaded tiles and draws the shortest drivable path to each
// mission waypoint on the minimap, one colour per leg (you -> first stop, first -> second, ...).
import { TS, DRIVE } from './world.js';

export const LEG_COLORS = ['#ffc23d', '#3dc2ff', '#ff5a8a', '#7dff6a', '#c28bff'];

export function initRoute(G) {
  const { world } = G;
  let graph = null, gsig = '', legs = [], lastKey = '', rt = 0, pts = [];
  function build() {
    const idx = new Map(), xs = [], zs = [], adj = [], cell = new Map(); const GR = 1.5;
    const node = (x, z) => { const k = Math.round(x / GR) + ',' + Math.round(z / GR); let i = idx.get(k); if (i !== undefined) return i; i = xs.length; idx.set(k, i); xs.push(x); zs.push(z); adj.push([]); const ck = Math.floor(x / 40) + ',' + Math.floor(z / 40); let a = cell.get(ck); if (!a) cell.set(ck, a = []); a.push(i); return i; };
    const link = (a, b) => { if (a === b) return; const w = Math.hypot(xs[a] - xs[b], zs[a] - zs[b]); adj[a].push(b, w); adj[b].push(a, w); };
    for (const t of world.tiles.values()) {
      if (!t.pieces || !t.group) continue; const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
      for (const p of t.pieces) {
        if (!p.pts || p.pts.length < 2 || !DRIVE.has(p.type) || p.type === 'track' && false) continue;
        let prev = -1; for (const q of p.pts) { const n = node(q[0] + ox, q[1] + oz); if (prev >= 0) link(prev, n); prev = n; }
      }
    }
    return { xs, zs, adj, cell };
  }
  function nearest(g, x, z) {
    let best = -1, bd = 1e18; const cx = Math.floor(x / 40), cz = Math.floor(z / 40);
    for (let r = 0; r <= 6 && best < 0; r++) for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) { if (r && Math.abs(i - cx) < r && Math.abs(j - cz) < r) continue; const a = g.cell.get(i + ',' + j); if (!a) continue; for (const n of a) { const d = (g.xs[n] - x) ** 2 + (g.zs[n] - z) ** 2; if (d < bd) { bd = d; best = n; } } }
    return best;
  }
  function astar(g, s, e) {
    const N = g.xs.length, dist = new Float32Array(N).fill(1e18), from = new Int32Array(N).fill(-1), done = new Uint8Array(N); const hp = [], push = (f, n) => { hp.push([f, n]); let i = hp.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } };
    const pop = () => { const top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < hp.length && hp[l][0] < hp[m][0]) m = l; if (r < hp.length && hp[r][0] < hp[m][0]) m = r; if (m === i) break; [hp[m], hp[i]] = [hp[i], hp[m]]; i = m; } } return top; };
    const H = n => Math.hypot(g.xs[n] - g.xs[e], g.zs[n] - g.zs[e]); dist[s] = 0; push(H(s), s);
    while (hp.length) { const [, n] = pop(); if (done[n]) continue; done[n] = 1; if (n === e) break; const a = g.adj[n]; for (let i = 0; i < a.length; i += 2) { const m = a[i], d = dist[n] + a[i + 1]; if (d < dist[m]) { dist[m] = d; from[m] = n; push(d + H(m), m); } } }
    if (from[e] < 0 && s !== e) return null; const out = []; for (let n = e; n >= 0; n = from[n]) { out.push([g.xs[n], g.zs[n]]); if (n === s) break; } return out.reverse();
  }
  function plan() {
    pts = G.missionPts(); const me = G.pos();
    if (!pts.length) { legs = []; lastKey = ''; return; }
    let sig = ''; for (const t of world.tiles.values()) if (t.pieces && t.group) sig += t.key + ';';
    if (sig !== gsig || !graph) { graph = build(); gsig = sig; lastKey = ''; }
    const key = pts.map(p => Math.round(p.x) + ':' + Math.round(p.z)).join('|') + '@' + Math.round(me.x / 40) + ',' + Math.round(me.z / 40);
    if (key === lastKey) return; lastKey = key;
    const out = []; let cur = { x: me.x, z: me.z };
    for (let i = 0; i < Math.min(5, pts.length); i++) {
      const a = nearest(graph, cur.x, cur.z), b = nearest(graph, pts[i].x, pts[i].z); let path = null;
      if (a >= 0 && b >= 0) path = astar(graph, a, b);
      const pl = path ? [[cur.x, cur.z]].concat(path, [[pts[i].x, pts[i].z]]) : [[cur.x, cur.z], [pts[i].x, pts[i].z]];
      out.push({ pl, ok: !!path, to: pts[i] }); cur = pts[i];
    }
    legs = out;
  }
  // drivable path from the player to a point, in local metres, or null when the roads are not loaded
  function pathTo(x, z) {
    const me = G.pos(); let sg = ''; for (const t of world.tiles.values()) if (t.pieces && t.group) sg += t.key + ';';
    if (sg !== gsig || !graph) { graph = build(); gsig = sg; lastKey = ''; }
    const a = nearest(graph, me.x, me.z), b = nearest(graph, x, z); if (a < 0 || b < 0) return null;
    if (Math.hypot(graph.xs[a] - me.x, graph.zs[a] - me.z) > 80 || Math.hypot(graph.xs[b] - x, graph.zs[b] - z) > 120) return null;
    const p = astar(graph, a, b); return p ? [[me.x, me.z]].concat(p, [[x, z]]) : null;
  }
  function update(dt) { rt -= dt; if (rt <= 0) { rt = 1.2; try { plan(); } catch (e) { legs = []; if (!window.__routeWarned) { window.__routeWarned = 1; console.warn('route plan failed', e && e.message); } } } }
  // draws in minimap world space; sc is the minimap scale (so line widths stay constant on screen)
  function draw(ctx, sc) {
    if (!legs.length) return;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    legs.forEach((L, i) => { const c = LEG_COLORS[i % LEG_COLORS.length];
      for (const [w, col] of [[9, 'rgba(10,14,16,.85)'], [5.5, c]]) { ctx.strokeStyle = col; ctx.lineWidth = w / sc; ctx.setLineDash(L.ok ? [] : [10 / sc, 8 / sc]); ctx.beginPath(); L.pl.forEach((q, j) => ctx[j ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.stroke(); } });
    ctx.setLineDash([]);
    legs.forEach((L, i) => { const c = LEG_COLORS[i % LEG_COLORS.length], p = L.to, r = 9 / sc; ctx.fillStyle = c; ctx.strokeStyle = '#10181a'; ctx.lineWidth = 2.5 / sc; ctx.beginPath(); ctx.arc(p.x, p.z, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(p.x, p.z); ctx.rotate(-(G.miniRot ? G.miniRot() : 0)); ctx.fillStyle = '#10181a'; ctx.font = `700 ${12 / sc}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), 0, 0); ctx.restore(); });
  }
  return { update, draw, pathTo, legs: () => legs };
}
