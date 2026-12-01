// Road atlas overlay: states, counties, major roads, towns; search and click-to-travel.
const $ = id => document.getElementById(id);
import { LANDMARKS } from './life3.js';
import { NOTABLE } from './places500.js';
import { CFG, RT, loadJSON, tileToLonLat, lonlatToTile } from './world.js';
const PTN = ['City', 'Town', 'Village', 'Hamlet', 'Suburb', 'Neighbourhood', 'Landmark', 'Place of note'];
// v4: modelled landmarks appear on the atlas as gold stars, and can be searched by any word in their name
const LM = LANDMARKS.map(l => [Math.round(l[1] * 1e5), Math.round(l[2] * 1e5), l[0], 6, 0]);
// v6: 526 more places of note (peaks, falls, museums, parks, dams, bridges, historic sites) drawn as coloured dots and searchable
const NK = { Peak: '#c9b28a', Waterfall: '#5ab0ff', Park: '#6fe08a', 'Nature reserve': '#6fe08a', Museum: '#ff9ad5', Attraction: '#ffc23d', Viewpoint: '#ffc23d', Dam: '#9aa6b2', Bridge: '#9aa6b2', Campground: '#8fd16a', University: '#c79bff', Airport: '#e9e4da' };
const NT = NOTABLE.map(n => [Math.round(n[1] * 1e5), Math.round(n[2] * 1e5), n[0], 7, 0, n[3]]);
const SAVED_KEY = 'rr.saved';
const getSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch (e) { return []; } };
export class Atlas {
  constructor(cb) {
    this.cb = cb; this.d = null; this.cv = $('atlasC'); this.g = this.cv.getContext('2d');
    this.cx = -80; this.cy = 39; this.z = 120; // px per degree lon
    this.sel = null; this.me = null; this.rot = 0;
    const cv = this.cv; let drag = null, moved = 0;
    // v4: multi-touch aware: one finger pans, two fingers pinch-zoom around their midpoint, double-tap zooms in
    const pts = new Map(); let pinch = null, lastTap = 0, twist = 0;
    cv.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId);
      if (pts.size === 1) { drag = [e.clientX, e.clientY]; moved = 0; }
      else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); twist = Math.atan2(b[1] - a[1], b[0] - a[0]); drag = null; moved = 99; }
    });
    const tip = document.createElement('div'); tip.style.cssText = 'position:fixed;z-index:30;pointer-events:none;padding:4px 9px;border-radius:8px;background:rgba(16,24,26,.92);color:#fffaf0;font:600 13px Archivo,sans-serif;display:none;white-space:nowrap'; document.body.appendChild(tip);
    cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; let best = null, bd = 11; const chk = (arr, nm) => { for (const p of arr) { const [x, y] = this.proj(p[0] / 1e5, p[1] / 1e5), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = nm(p); } } }; if (this.z > 250) chk(LM, p => '⭐ ' + p[2]); if (this.z > 700 && this.showNotable !== false) chk(NT, p => p[2]); if (this.houses) for (const hs of this.houses) { const [x, y] = this.proj(hs.lon, hs.lat), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = '🏠 ' + hs.n; } } if (best) { tip.textContent = best; tip.style.display = 'block'; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY + 12 + 'px'; } else tip.style.display = 'none'; });
    cv.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
    cv.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !pts.size) { const [lo, la] = this.unproj(e.clientX, e.clientY); const h = $('atlasCoord'); if (h) h.textContent = `${la.toFixed(5)}°, ${lo.toFixed(5)}°`; }
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size >= 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 10) { const [lon, lat] = this.unproj((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); this.zoom(d / pinch, lon, lat); pinch = d; } const an = Math.atan2(b[1] - a[1], b[0] - a[0]); let da = an - twist; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; if (Math.abs(da) < 1) this.rot += da; twist = an; this.draw(); return; }
      if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (e.pointerType === 'mouse' && (e.buttons & 2 || e.shiftKey || e.altKey)) { this.rot += dx * 0.008; }
      else { const a = this.unproj(drag[0], drag[1]), b = this.unproj(e.clientX, e.clientY); this.cx += a[0] - b[0]; this.cy += a[1] - b[1]; }
      drag = [e.clientX, e.clientY]; this.draw();
    });
    const end = e => {
      const was = pts.has(e.pointerId); pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (!was || e.type === 'pointercancel') { drag = null; return; }
      if (pts.size === 0) {
        if (drag && moved < 6) {
          const n = performance.now(), [lon, lat] = this.unproj(e.clientX, e.clientY);
          if (e.pointerType === 'touch' && n - lastTap < 300) this.zoom(2, lon, lat); else this.pick(lon, lat);
          lastTap = n;
        }
        drag = null;
      } else if (pts.size === 1) { const p = [...pts.values()][0]; drag = [p[0], p[1]]; }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey && !e.metaKey && e.shiftKey) { this.rotate(e.deltaY * 0.004); return; } const [lon, lat] = this.unproj(e.clientX, e.clientY); this.zoom(e.deltaY < 0 ? 1.25 : 0.8, lon, lat); }, { passive: false });
    $('zin').onclick = () => this.zoom(1.5); $('zout').onclick = () => this.zoom(1 / 1.5);
    $('rotL').onclick = () => this.rotate(-Math.PI / 12); $('rotR').onclick = () => this.rotate(Math.PI / 12); $('rotN').onclick = () => { this.rot = 0; this.draw(); };
    $('closeAtlas').onclick = () => this.close();
    $('goBtn').onclick = () => { if (this.sel) cb.onTravel(this.sel.lon, this.sel.lat, this.sel.name); };
    // v5: waypoints (a route of up to 12 stops shown on the map, minimap and in the world) and a seasons time-lapse at any spot
    this.wps = []; this.det = new Map(); this.detBusy = 0;
    const info = $('atlasInfo'), btn = (id, txt) => { const b = document.createElement('button'); b.id = id; b.textContent = txt; b.hidden = true; b.className = 'alt2'; info.appendChild(b); return b; };
    const st = document.createElement('style'); st.textContent = '#atlasInfo .alt2{margin-left:6px}#wpList{position:absolute;left:12px;bottom:12px;max-width:min(360px,60vw);font:600 12px system-ui;color:#f4ecdc;background:rgba(14,26,30,.8);border-radius:10px;padding:8px 10px;display:none}#wpList.on{display:block}#wpList ol{margin:4px 0 0;padding-left:18px}'; document.head.appendChild(st);
    btn('wpBtn', '📍 Add waypoint').onclick = () => { if (!this.sel || this.wps.length >= 12) return; this.wps.push({ lon: this.sel.lon, lat: this.sel.lat, name: this.sel.name }); this.listWps(); cb.onWaypoints && cb.onWaypoints(this.wps); this.draw(); };
    btn('saveBtn', '⭐ Save place').onclick = () => { if (!this.sel) return; const a = getSaved().filter(x => x.name !== this.sel.name); a.unshift({ lon: this.sel.lon, lat: this.sel.lat, name: this.sel.name }); try { localStorage.setItem(SAVED_KEY, JSON.stringify(a.slice(0, 40))); } catch (e) {} $('atlasHint').textContent = 'Saved: ' + this.sel.name + ' (search with an empty box to see saved places)'; };
    btn('revBtn', '⇅ Reverse route').onclick = () => { this.wps = (this.me ? [{ lon: this.me[0], lat: this.me[1], name: 'Start' }] : []).concat(this.wps).reverse(); if (this.me && this.wps.length) { const f = this.wps.pop(); } this.route = null; this.routeInfo = null; this.listWps(); cb.onWaypoints && cb.onWaypoints(this.wps); this.planRoute(); };
    btn('notBtn', '◉ Places of note: on').hidden = false; $('notBtn').onclick = () => { this.showNotable = this.showNotable === false; $('notBtn').textContent = '◉ Places of note: ' + (this.showNotable === false ? 'off' : 'on'); this.draw(); };
    { const c = document.createElement('span'); c.id = 'atlasCoord'; c.style.cssText = 'position:absolute;right:12px;top:64px;font:600 12px system-ui;color:#f4ecdc;background:rgba(14,26,30,.7);padding:3px 8px;border-radius:8px'; $('atlas').appendChild(c); }
    btn('routeBtn', '🧭 Find route').onclick = () => this.planRoute();
    btn('wpClr', '✕ Clear route').onclick = () => { this.route = null; this.routeInfo = null; this.wps = []; this.listWps(); cb.onWaypoints && cb.onWaypoints(this.wps); this.draw(); };
    btn('rideA', '🅰 Ride along: start here').onclick = () => { if (!this.sel) return; this.rideA = { lon: this.sel.lon, lat: this.sel.lat, name: this.sel.name }; $('atlasHint').textContent = 'Ride start set: ' + this.sel.name + '. Now pick the destination and press 🚗 Ride along to here.'; };
    btn('rideB', '🚗 Ride along to here').onclick = () => { if (!this.sel) return; const st = this.rideA ? [this.rideA.lon, this.rideA.lat] : this.me; if (!st) { $('atlasHint').textContent = 'Pick a start first (🅰 Ride along: start here).'; return; } const l = this.leg(st, [this.sel.lon, this.sel.lat]); if (!l) { $('atlasHint').textContent = 'No road route found between those two places.'; return; } cb.onRide && cb.onRide({ start: st, startName: this.rideA ? this.rideA.name : 'your position', end: [this.sel.lon, this.sel.lat], name: this.sel.name, pts: l.pts, mi: l.mi, h: l.h }); this.rideA = null; };
    btn('spinBtn', '🔄 Street view & spin').onclick = () => { if (this.sel) cb.onSpin && cb.onSpin(this.sel.lon, this.sel.lat, this.sel.name); };
    btn('lapseBtn', '🍂 Time-lapse here').onclick = () => { if (this.sel) cb.onLapse && cb.onLapse(this.sel.lon, this.sel.lat, this.sel.name); };
    { const d = document.createElement('div'); d.id = 'wpList'; $('atlas').appendChild(d); }
    $('search').addEventListener('input', () => this.search($('search').value)); $('search').addEventListener('focus', () => { if (!$('search').value) this.search(''); });
    $('search').addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('results').querySelector('button'); if (b) b.click(); } });
    addEventListener('keydown', e => { if (this.isOpen && e.code === 'KeyM' && e.target.tagName !== 'INPUT') { e.stopImmediatePropagation(); this.close(); } }, true);
    addEventListener('resize', () => this.isOpen && this.draw());
  }
  // ---------- v6 road routing over the atlas road network (motorways, trunk, primary, secondary roads) ----------
  graph() {
    if (this.G) return this.G; const roads = this.d.roads, nodes = [], idx = new Map(), adj = [];
    const node = (x, y) => { const k = (x + 2e6) * 1e6 + (y + 1e6); let i = idx.get(k); if (i === undefined) { i = nodes.length; idx.set(k, i); nodes.push([x, y]); adj.push([]); } return i; };
    const SPD = [65, 50, 40];
    for (const r of roads) {
      let x = r[1], y = r[2], a = node(x, y); const sp = SPD[r[0]] || 35, c = Math.cos(y / 1e4 * Math.PI / 180);
      for (let i = 3; i < r.length; i += 2) { const px = x, py = y; x += r[i]; y += r[i + 1]; const b = node(x, y), mi = Math.hypot((x - px) * c, y - py) * 1e-4 * 69.05, w = mi / sp; adj[a].push(b, w, mi); adj[b].push(a, w, mi); a = b; }
    }
    const cell = new Map(); nodes.forEach((n, i) => { const k = Math.floor(n[0] / 1000) * 10000 + Math.floor(n[1] / 1000); let a = cell.get(k); if (!a) cell.set(k, a = []); a.push(i); });
    return this.G = { nodes, adj, cell };
  }
  snap(lon, lat) {
    const g = this.graph(), X = lon * 1e4, Y = lat * 1e4, cx = Math.floor(X / 1000), cy = Math.floor(Y / 1000); let best = -1, bd = 1e18;
    for (let r = 0; r < 6 && best < 0; r++) for (let i = cx - r; i <= cx + r; i++) for (let j = cy - r; j <= cy + r; j++) { if (Math.max(Math.abs(i - cx), Math.abs(j - cy)) !== r) continue; const a = g.cell.get(i * 10000 + j); if (!a) continue; for (const n of a) { const d = (g.nodes[n][0] - X) ** 2 + (g.nodes[n][1] - Y) ** 2; if (d < bd) { bd = d; best = n; } } }
    return best;
  }
  leg(a, b) { // Dijkstra with a binary heap; returns {pts, mi, h} or null
    const g = this.graph(), s = this.snap(a[0], a[1]), t = this.snap(b[0], b[1]); if (s < 0 || t < 0) return null;
    const dist = new Float64Array(g.nodes.length).fill(1e18), prev = new Int32Array(g.nodes.length).fill(-1), heap = [[0, s]]; dist[s] = 0;
    const push = it => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) { const [d, u] = pop(); if (u === t) break; if (d > dist[u]) continue; const A = g.adj[u]; for (let i = 0; i < A.length; i += 3) { const v = A[i], nd = d + A[i + 1]; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } } }
    if (dist[t] >= 1e17) return null;
    const path = []; for (let u = t; u !== -1; u = prev[u]) path.push(u); path.reverse();
    let mi = 0; const pts = [a]; for (let i = 0; i < path.length; i++) { const n = g.nodes[path[i]]; pts.push([n[0] / 1e4, n[1] / 1e4]); if (i) { const p = g.nodes[path[i - 1]]; mi += Math.hypot((n[0] - p[0]) * Math.cos(n[1] / 1e4 * Math.PI / 180), n[1] - p[1]) * 1e-4 * 69.05; } }
    pts.push(b); const e0 = g.nodes[s], e1 = g.nodes[t]; mi += miles(a[0], a[1], e0[0] / 1e4, e0[1] / 1e4) + miles(b[0], b[1], e1[0] / 1e4, e1[1] / 1e4);
    return { pts, mi, h: dist[t] + (miles(a[0], a[1], e0[0] / 1e4, e0[1] / 1e4) + miles(b[0], b[1], e1[0] / 1e4, e1[1] / 1e4)) / 25 };
  }
  planRoute() {
    const stops = (this.me ? [this.me] : []).concat(this.wps.map(w => [w.lon, w.lat])); if (stops.length < 2) { $('atlasHint').textContent = 'Add at least one waypoint or destination first (pick a spot, then 📍 Add waypoint).'; return; }
    this.route = []; this.legs = []; let tot = 0, th = 0;
    for (let i = 0; i < stops.length - 1; i++) { const l = this.leg(stops[i], stops[i + 1]); if (!l) { this.legs.push(null); continue; } this.route.push(l.pts); this.legs.push(l); tot += l.mi; th += l.h; }
    this.routeInfo = { mi: tot, h: th }; this.listWps(); this.draw();
  }
  k() { return 1 / Math.cos(this.cy * Math.PI / 180); }
  // v6: the map can be rotated (this.rot, radians). Labels stay upright; roads and outlines turn.
  proj(lon, lat) { const dx = (lon - this.cx) * this.z, dy = -(lat - this.cy) * this.z * this.k(), c = Math.cos(this.rot), s = Math.sin(this.rot); return [dx * c - dy * s + this.cv.width / 2 / devicePixelRatio, dx * s + dy * c + this.cv.height / 2 / devicePixelRatio]; }
  unproj(x, y) { const ux = x - this.cv.width / 2 / devicePixelRatio, uy = y - this.cv.height / 2 / devicePixelRatio, c = Math.cos(this.rot), s = Math.sin(this.rot); const dx = ux * c + uy * s, dy = -ux * s + uy * c; return [dx / this.z + this.cx, -dy / this.z / this.k() + this.cy]; }
  rotate(d) { this.rot = (this.rot + d) % (Math.PI * 2); this.draw(); }
  zoom(f, lon, lat) {
    const nz = Math.max(40, Math.min(120000, this.z * f));
    if (lon !== undefined) { this.cx = lon + (this.cx - lon) * this.z / nz; this.cy = lat + (this.cy - lat) * this.z / nz; }
    this.z = nz; this.draw();
  }
  setData(d) {
    this.d = d;
    this.names = d.places.map(p => [p[2].toLowerCase(), p]);
    // which state each place is in is resolved lazily on search
  }
  open(me) {
    this.isOpen = true; $('atlas').classList.add('on'); this.me = me;
    if (matchMedia('(pointer:coarse)').matches && !this.sel) $('atlasHint').textContent = 'Drag to pan, pinch or double-tap to zoom, tap a town or star to pick it.';
    if (me) { this.cx = me[0]; this.cy = me[1]; this.z = Math.max(this.z, 300); }
    this.draw(); if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => $('search').focus(), 50); // no pop-up keyboard on phones
  }
  close() { this.isOpen = false; $('atlas').classList.remove('on'); $('results').innerHTML = ''; $('search').value = ''; $('search').blur(); this.cb.onClose(); }
  pick(lon, lat, name) {
    let near = null;
    if (!name && this.d) for (const p of (this.z > 250 ? LM : []).concat(this.z > 700 ? NT : []).concat(this.d.places)) { const [x, y] = this.proj(p[0] / 1e5, p[1] / 1e5), [mx, my] = this.proj(lon, lat); const d = Math.hypot(x - mx, y - my); if (d < 14 && (!near || d < near.d)) near = { d, p }; }
    if (near) { lon = near.p[0] / 1e5; lat = near.p[1] / 1e5; name = near.p[2]; }
    if (!name && this.z > 9000) { const [mx, my] = this.proj(lon, lat); let best = null; for (const d of this.det.values()) if (d) for (const [cls, pts, nm] of d) { if (!nm || cls > 4) continue; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = this.proj(...pts[i]), [bx, by] = this.proj(...pts[i + 1]); const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((mx - ax) * vx + (my - ay) * vy) / l2)), dd = Math.hypot(mx - ax - t * vx, my - ay - t * vy); if (dd < 18 && (!best || dd < best.d)) best = { d: dd, nm }; } } if (best) name = best.nm + ' (street)'; }
    this.sel = { lon, lat, name: name || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°` };
    $('atlasHint').textContent = this.sel.name; $('goBtn').hidden = false; $('wpBtn').hidden = false; $('lapseBtn').hidden = false; $('spinBtn').hidden = false; $('saveBtn').hidden = false; if (!this.onTitleMode) { $('rideA').hidden = false; $('rideB').hidden = false; } this.draw();
  }
  search(q) {
    const r = $('results'); r.innerHTML = ''; q = q.trim().toLowerCase(); if (!q) { for (const sp of getSaved().slice(0, 8)) { const b = document.createElement('button'); b.className = 'alt'; b.textContent = '⭐ ' + sp.name; b.onclick = () => { this.cx = sp.lon; this.cy = sp.lat; this.z = Math.max(this.z, 900); r.innerHTML = ''; this.pick(sp.lon, sp.lat, sp.name); }; r.appendChild(b); } return; } if (!this.names) return;
    const lmh = LM.filter(p => p[2].toLowerCase().split(/[\s']+/).some(w => w.startsWith(q)) || p[2].toLowerCase().startsWith(q)).map(p => [p[2], p]);
    const nth = NT.filter(p => p[2].toLowerCase().split(/[\s'\-]+/).some(w => w.startsWith(q)) || p[2].toLowerCase().startsWith(q)).slice(0, 6).map(p => [p[2], p]);
    const hits = lmh.concat(nth).concat(this.names.filter(([n]) => n.startsWith(q)).sort((a, b) => a[1][3] - b[1][3] || b[1][4] - a[1][4])).slice(0, 8);
    for (const [, p] of hits) {
      const b = document.createElement('button'); b.className = 'alt'; b.textContent = `${p[2]} · ${PTN[p[3]]}${p[5] ? ' · ' + p[5] : ''}${this.stateOf(p) ? ', ' + this.stateOf(p) : ''}`;
      b.onclick = () => { this.cx = p[0] / 1e5; this.cy = p[1] / 1e5; this.z = Math.max(this.z, 900); r.innerHTML = ''; this.pick(this.cx, this.cy, p[2]); };
      r.appendChild(b);
    }
  }
  setWaypoints(l, quiet) { this.wps = l.slice(); if (!l.length) { this.route = null; this.routeInfo = null; } this.listWps(); if (this.isOpen) this.draw(); }
  listWps() {
    const el = $('wpList'); $('wpClr').hidden = !this.wps.length; $('routeBtn').hidden = !this.wps.length; $('revBtn').hidden = this.wps.length < 2; el.classList.toggle('on', this.wps.length > 0); if (!this.wps.length) return;
    let tot = 0, prev = this.me; for (const w of this.wps) { if (prev) tot += Math.hypot((w.lon - prev[0]) * Math.cos(w.lat * Math.PI / 180), w.lat - prev[1]) * 69.05; prev = [w.lon, w.lat]; }
    const fh = h => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')} min`, R = this.routeInfo;
    el.innerHTML = `Route · ${this.wps.length} stop${this.wps.length > 1 ? 's' : ''} · ${R ? `<b>${R.mi.toFixed(R.mi < 10 ? 1 : 0)} mi by road · about ${fh(R.h)}</b>` : `about ${tot.toFixed(tot < 10 ? 1 : 0)} mi straight-line (press 🧭 Find route)`}<ol>${this.wps.map((w, i) => { const l = this.legs && this.legs[i]; return `<li>${w.name}${R ? (l ? ` · ${l.mi.toFixed(1)} mi, ${fh(l.h)}` : ' · no road route found') : ''}</li>`; }).join('')}</ol>`;
  }
  // street-level detail: once zoomed in, every road from the game's own map tiles is drawn, coloured by class
  detail(g, W, H) {
    if (this.z < 2500) return;
    const cr = [[0, 0], [W, 0], [0, H], [W, H]].map(c => lonlatToTile(...this.unproj(c[0], c[1])));
    const tx0 = Math.floor(Math.min(...cr.map(c => c[0]))), tx1 = Math.floor(Math.max(...cr.map(c => c[0]))), ty0 = Math.floor(Math.min(...cr.map(c => c[1]))), ty1 = Math.floor(Math.max(...cr.map(c => c[1])));
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 80) return;
    const cols = { 0: '#ff9a3d', 1: '#ffc23d', 2: '#ffe08a', 3: '#fff1c4', 4: '#fffaf0' };
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) {
      const key = tx + ',' + ty, d = this.det.get(key);
      if (d === undefined) { if (this.detBusy < 6) { this.det.set(key, null); this.detBusy++; loadJSON(CFG.tiles.replace('{x}', tx).replace('{y}', ty)).then(j => { this.detBusy--; const out = []; for (const r of (j && j.r) || []) { const t = RT[r[0]] || 'road', cls = /motorway|trunk/.test(t) ? 0 : /primary/.test(t) ? 1 : /secondary/.test(t) ? 2 : /tertiary/.test(t) ? 3 : /residential|unclassified|living|road/.test(t) ? 4 : /service/.test(t) ? 5 : 6; if (cls > 5) continue; const pts = []; let x = r[6], y = r[7]; pts.push(tileToLonLat(tx + x / 4096, ty + y / 4096)); for (let i = 8; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push(tileToLonLat(tx + x / 4096, ty + y / 4096)); } out.push([cls, pts, r[2] || '']); } this.det.set(key, out); if (this.isOpen) this.draw(); }); } continue; }
      if (!d) continue;
      for (const pass of [5, 4, 3, 2, 1, 0]) for (const [cls, pts] of d) { if (cls !== pass) continue;
        g.strokeStyle = cls === 5 ? 'rgba(255,250,240,.35)' : cols[cls]; g.lineWidth = Math.max(1, [5, 4, 3.2, 2.6, 2, 1][cls] * Math.min(2.2, this.z / 9000));
        g.beginPath(); pts.forEach((q, i) => { const [px, py] = this.proj(q[0], q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); }
      if (this.z > 14000) { g.font = '600 11px Archivo'; g.textAlign = 'center'; const seen = this._seen || (this._seen = { b: [], n: new Map() }); for (const [cls, pts, nm] of d) { if (!nm || cls > 4 || pts.length < 2) continue; const m = pts[Math.floor(pts.length / 2)], n = pts[Math.min(pts.length - 1, Math.floor(pts.length / 2) + 1)]; const [ax, ay] = this.proj(m[0], m[1]), [bx, by] = this.proj(n[0], n[1]); if (ax < 0 || ay < 0 || ax > W || ay > H) continue; const tw = g.measureText(nm).width / 2 + 4; if (seen.b.some(q => Math.abs(q[0] - ax) < tw + q[2] && Math.abs(q[1] - ay) < 14)) continue; const pn = seen.n.get(nm); if (pn && Math.hypot(pn[0] - ax, pn[1] - ay) < 260) continue; seen.b.push([ax, ay, tw]); seen.n.set(nm, [ax, ay]); let a = Math.atan2(by - ay, bx - ax); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; g.save(); g.translate(ax, ay); g.rotate(a); g.lineWidth = 3; g.strokeStyle = 'rgba(26,42,46,.9)'; g.strokeText(nm, 0, 0); g.fillStyle = '#fffaf0'; g.fillText(nm, 0, 0); g.restore(); } g.textAlign = 'left'; }
    }
  }
  stateOf(p) { if (!this.d) return ''; const lon = p[0] / 1e5, lat = p[1] / 1e5; const s = this.d.states.find(s => inRings(s.r, lon, lat)); return s ? s.n : ''; }
  draw() {
    const cv = this.cv, g = this.g, dpr = devicePixelRatio, W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#1a2a2e'; g.fillRect(0, 0, W, H);
    if (!this.d) { g.fillStyle = '#fffaf0'; g.font = '18px Archivo'; g.fillText('Loading atlas…', 20, 120); return; }
    const ring = (r, close) => { let x = r[0], y = r[1]; g.beginPath(); let [px, py] = this.proj(x / 1e4, y / 1e4); g.moveTo(px, py); for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; [px, py] = this.proj(x / 1e4, y / 1e4); g.lineTo(px, py); } if (close) g.closePath(); };
    const fills = { 'West Virginia': '#3c4a32', Kentucky: '#4a4a34', Maryland: '#3a4440', Ohio: '#454a36', Pennsylvania: '#3e4638', Virginia: '#48443a' };
    for (const s of this.d.states) { g.fillStyle = fills[s.n] || '#3f4636'; for (const r of s.r) { ring(r, true); g.fill(); } }
    if (this.z > 250) { g.strokeStyle = 'rgba(255,250,240,.12)'; g.lineWidth = 1; for (const c of this.d.counties) for (const r of c.r) { ring(r, true); g.stroke(); } }
    g.strokeStyle = 'rgba(255,250,240,.55)'; g.lineWidth = 1.6; for (const s of this.d.states) for (const r of s.r) { ring(r, true); g.stroke(); }
    const RC = ['#ffc23d', '#f0a040', '#e9e4da'], RW = [2.2, 1.6, 1];
    for (let pass = 2; pass >= 0; pass--) {
      if (pass === 2 && this.z < 300) continue;
      g.strokeStyle = RC[pass]; g.lineWidth = RW[pass] * Math.min(2, Math.max(0.7, this.z / 400));
      for (const r of this.d.roads) if (r[0] === pass) {
        let x = r[1], y = r[2]; let [px, py] = this.proj(x / 1e4, y / 1e4);
        g.beginPath(); g.moveTo(px, py); for (let i = 3; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; [px, py] = this.proj(x / 1e4, y / 1e4); g.lineTo(px, py); } g.stroke();
      }
    }
    this._seen = null; this.detail(g, W, H);
    // labels
    const maxType = this.z < 160 ? 0 : this.z < 500 ? 1 : this.z < 1800 ? 2 : this.z < 6000 ? 3 : 5;
    g.textBaseline = 'middle'; const boxes = [];
    const ps = this.d.places.filter(p => p[3] <= maxType).sort((a, b) => a[3] - b[3] || b[4] - a[4]);
    for (const p of ps) {
      const [x, y] = this.proj(p[0] / 1e5, p[1] / 1e5); if (x < -50 || y < -20 || x > W + 50 || y > H + 20) continue;
      g.font = p[3] === 0 ? '600 15px Archivo' : p[3] === 1 ? '600 13px Archivo' : '12px Archivo';
      const w = g.measureText(p[2]).width, b = [x + 6, y - 9, x + 10 + w, y + 9];
      if (boxes.some(o => !(b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]))) continue; boxes.push(b);
      g.fillStyle = p[3] === 0 ? '#ffc23d' : '#fffaf0'; g.beginPath(); g.arc(x, y, p[3] === 0 ? 4 : 2.5, 0, 7); g.fill();
      g.fillStyle = p[3] <= 1 ? '#fffaf0' : 'rgba(255,250,240,.8)'; g.fillText(p[2], x + 8, y);
      if (boxes.length > 600) break;
    }
    // state names
    g.font = "16px 'Archivo Black'"; g.fillStyle = 'rgba(255,250,240,.35)';
    if (this.z < 400) for (const s of this.d.states) { let mx = 0, my = 0, n = 0, x = s.r[0][0], y = s.r[0][1]; for (let i = 2; i < s.r[0].length; i += 2) { x += s.r[0][i]; y += s.r[0][i + 1]; mx += x; my += y; n++; } const [px, py] = this.proj(mx / n / 1e4, my / n / 1e4); g.fillText(s.n.toUpperCase(), px - 50, py); }
    if (this.houses) for (const hs of this.houses) { const [x, y] = this.proj(hs.lon, hs.lat); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText('🏠', x, y + 6); g.textAlign = 'start'; }
    if (this.z > 700 && this.showNotable !== false) { g.font = '11px Archivo'; for (const p of NT) { const [x, y] = this.proj(p[0] / 1e5, p[1] / 1e5); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; g.fillStyle = NK[p[5]] || '#d8d2c4'; g.strokeStyle = '#10181a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.stroke();
    } }
    // landmarks (zoomed in past state level)
    if (this.z > 250) { g.font = "600 12px Archivo"; for (const p of LM) { const [x, y] = this.proj(p[0] / 1e5, p[1] / 1e5); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      g.fillStyle = '#ffc23d'; g.strokeStyle = '#1b1405'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 3 : 7.5, a = i * Math.PI / 5 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
    } }
    // scale bar in miles, bottom left
    { const mi = 1609.34, degPerMi = mi / 111320 / Math.cos(this.cy * Math.PI / 180), pxPerMi = degPerMi * this.z; const steps = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50, 100]; let m = steps.find(v => v * pxPerMi > 70) || 100;
      const L = m * pxPerMi, x0 = W - L - 26, y0 = H - 78; g.fillStyle = 'rgba(14,26,30,.7)'; g.fillRect(x0 - 8, y0 - 22, L + 16, 32); g.strokeStyle = '#fffaf0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - 4); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.lineTo(x0 + L, y0 - 4); g.stroke();
      g.fillStyle = '#fffaf0'; g.font = '600 12px Archivo'; g.textBaseline = 'alphabetic'; g.fillText(m + (m === 1 ? ' mile' : ' miles'), x0, y0 - 8); g.textBaseline = 'middle'; }
    { const cx0 = 38, cy0 = 150; g.save(); g.translate(cx0, cy0); g.fillStyle = 'rgba(14,26,30,.75)'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.rotate(this.rot); g.fillStyle = '#ff5c5c'; g.beginPath(); g.moveTo(0, -20); g.lineTo(6, 2); g.lineTo(-6, 2); g.closePath(); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(0, 20); g.lineTo(6, 2); g.lineTo(-6, 2); g.closePath(); g.fill(); g.restore(); }
    if (this.route && this.route.length) for (const [w, c] of [[7, 'rgba(255,255,255,.9)'], [4, '#2f7df6']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; for (const pts of this.route) { g.beginPath(); pts.forEach((q, i) => { const [px, py] = this.proj(q[0], q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); } }
    const mark = (ll, c) => { if (!ll) return; const [x, y] = this.proj(ll[0], ll[1]); g.fillStyle = c; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); };
    if (this.wps.length) { g.strokeStyle = '#5ab0ff'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); let first = true; for (const q of (this.me ? [this.me] : []).concat(this.wps.map(w => [w.lon, w.lat]))) { const [x, y] = this.proj(q[0], q[1]); first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; } g.stroke(); g.setLineDash([]);
      this.wps.forEach((w, i) => { const [x, y] = this.proj(w.lon, w.lat); g.fillStyle = '#5ab0ff'; g.strokeStyle = '#0b1a2a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0b1a2a'; g.font = '800 12px Archivo'; g.textAlign = 'center'; g.fillText(String(i + 1), x, y + 1); g.textAlign = 'left'; }); }
    mark(this.me, '#3fd3c6'); if (this.sel) mark([this.sel.lon, this.sel.lat], '#ff5c5c');
  }
}
const miles = (a, b, c, d) => Math.hypot((c - a) * Math.cos((b + d) / 2 * Math.PI / 180), d - b) * 69.05;
export function inRings(rings, lon, lat) {
  let inside = false; const X = lon * 1e4, Y = lat * 1e4;
  for (const r of rings) {
    let x = r[0], y = r[1], px = x, py = y;
    for (let i = 2; i <= r.length; i += 2) {
      if (i < r.length) { x += r[i]; y += r[i + 1]; } else { x = r[0]; y = r[1]; }
      if ((y > Y) !== (py > Y) && X < (px - x) * (Y - y) / (py - y) + x) inside = !inside;
      px = x; py = y;
    }
  }
  return inside;
}
