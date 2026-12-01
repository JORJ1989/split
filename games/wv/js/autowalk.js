// Auto-walk: the player walks by itself along paths and roads, or follows the map waypoints you set,
// and the camera moves to the next ticked view every N seconds (15 by default).
import { TS, DRIVE, WALK } from './world.js';

const LS = 'rr.aw', NO_WALK = new Set(['motorway', 'trunk', 'motorway_link', 'trunk_link']);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function initAutoWalk(G) {
  const { world, P, S, toast } = G, names = G.camNames;
  const st = { on: false, src: 'auto', cycle: true, secs: 15, views: new Set(names.map((_, i) => i)), tNext: 0, ci: 0, wpi: 0 };
  try { const o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) { if (['auto', 'wander', 'waypoint'].includes(o.src)) st.src = o.src; st.cycle = o.cycle !== false; if ([5, 10, 15, 30, 60].includes(o.secs)) st.secs = o.secs; if (Array.isArray(o.views)) st.views = new Set(o.views.filter(i => i >= 0 && i < names.length)); } } catch (e) {}
  const save = () => { try { localStorage.setItem(LS, JSON.stringify({ src: st.src, cycle: st.cycle, secs: st.secs, views: [...st.views] })); } catch (e) {} };

  // ---- walkable graph (footpaths, tracks, cycleways and ordinary roads, but not motorways) ----
  let graph = null, gsig = '', gT = 0;
  function build() {
    const idx = new Map(), xs = [], zs = [], adj = [], cell = new Map(), GR = 1.5;
    const node = (x, z) => { const k = Math.round(x / GR) + ',' + Math.round(z / GR); let i = idx.get(k); if (i !== undefined) return i; i = xs.length; idx.set(k, i); xs.push(x); zs.push(z); adj.push([]); const ck = Math.floor(x / 40) + ',' + Math.floor(z / 40); let a = cell.get(ck); if (!a) cell.set(ck, a = []); a.push(i); return i; };
    for (const t of world.tiles.values()) {
      if (!t.pieces || !t.group) continue; const ox = (t.tx - world.ox) * TS, oz = (t.ty - world.oy) * TS;
      for (const p of t.pieces) {
        if (!p.pts || p.pts.length < 2 || NO_WALK.has(p.type) || !(WALK.has(p.type) || DRIVE.has(p.type))) continue;
        let prev = -1; for (const q of p.pts) { const n = node(q[0] + ox, q[1] + oz); if (prev >= 0 && prev !== n) { adj[prev].push(n); adj[n].push(prev); } prev = n; }
      }
    }
    return { xs, zs, adj, cell };
  }
  function ensureGraph(force) {
    const now = performance.now(); if (!force && graph && now - gT < 2500) return graph; gT = now;
    let sig = ''; for (const t of world.tiles.values()) if (t.pieces && t.group) sig += t.key + ';';
    if (sig !== gsig || !graph) { graph = build(); gsig = sig; } return graph;
  }
  function nearest(g, x, z, maxR) {
    let best = -1, bd = maxR * maxR; const cx = Math.floor(x / 40), cz = Math.floor(z / 40), R = Math.ceil(maxR / 40);
    for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) { const a = g.cell.get(i + ',' + j); if (!a) continue; for (const n of a) { const d = (g.xs[n] - x) ** 2 + (g.zs[n] - z) ** 2; if (d < bd) { bd = d; best = n; } } }
    return best;
  }

  // ---- wandering along paths ----
  let seg = null, still = { x: 0, z: 0, t: 0 };
  function wanderHeading() {
    const g = ensureGraph(); if (!g.xs.length) return null;
    if (!seg) {
      const n = nearest(g, P.x, P.z, 90); if (n < 0) return null;
      seg = { ax: P.x, az: P.z, bx: g.xs[n], bz: g.zs[n] };
    }
    if (Math.hypot(seg.bx - P.x, seg.bz - P.z) < 3.5) { // reached the end of this stretch: choose the straightest way on
      const n = nearest(g, seg.bx, seg.bz, 5); if (n < 0) { seg = null; return null; }
      const h0 = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az); let best = -1, bs = 1e9;
      for (const m of g.adj[n]) {
        const dx = g.xs[m] - g.xs[n], dz = g.zs[m] - g.zs[n]; if (dx * dx + dz * dz < 1) continue;
        const back = Math.hypot(g.xs[m] - seg.ax, g.zs[m] - seg.az) < 3; let sc = Math.abs(angDiff(Math.atan2(dx, dz), h0)) + Math.random() * 0.5; if (back) sc += 3.5;
        if (sc < bs) { bs = sc; best = m; }
      }
      if (best < 0) { seg = null; return null; }
      seg = { ax: g.xs[n], az: g.zs[n], bx: g.xs[best], bz: g.zs[best] };
    }
    const dx = seg.bx - seg.ax, dz = seg.bz - seg.az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, t = Math.max(0, Math.min(L, (P.x - seg.ax) * ux + (P.z - seg.az) * uz)), a = Math.min(L, t + 5);
    return Math.atan2(seg.ax + ux * a - P.x, seg.az + uz * a - P.z);
  }

  // ---- following waypoints ----
  let wpath = null, wpT = 0;
  function targets() {
    const out = []; try { for (const w of G.waypoints()) out.push(w); } catch (e) {}
    if (!out.length) try { const L = G.legs(); if (L && L.length) out.push(L[L.length - 1].to); } catch (e) {}
    return out.filter(p => p && p.x === p.x && p.z === p.z);
  }
  function waypointHeading() {
    const T = targets(); if (st.wpi >= T.length) return null; const tg = T[st.wpi];
    if (Math.hypot(tg.x - P.x, tg.z - P.z) < 8) { st.wpi++; wpath = null; toast(st.wpi >= T.length ? 'Auto-walk: reached the last waypoint' : 'Auto-walk: reached waypoint ' + st.wpi, 2200); return st.wpi >= T.length ? null : waypointHeading(); }
    const now = performance.now(); if (!wpath || now - wpT > 3000) { wpT = now; try { wpath = G.pathTo(tg.x, tg.z); } catch (e) { wpath = null; } }
    if (!wpath || wpath.length < 2) return Math.atan2(tg.x - P.x, tg.z - P.z);
    let bi = 0, bd = 1e18; for (let i = 0; i < wpath.length; i++) { const d = (wpath[i][0] - P.x) ** 2 + (wpath[i][1] - P.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    let j = bi; while (j < wpath.length - 1 && Math.hypot(wpath[j][0] - P.x, wpath[j][1] - P.z) < 7) j++;
    return Math.atan2(wpath[j][0] - P.x, wpath[j][1] - P.z);
  }

  // ---- public ----
  function heading(dt) {
    if (!st.on) return null; let h = null;
    if (st.src !== 'wander') { h = waypointHeading(); if (h === null && st.src === 'waypoint' && !st.warned) { st.warned = 1; toast('No waypoint set. Add one in the map (M), then start again. Walking the paths meanwhile.', 3200); } }
    if (h === null) h = wanderHeading();
    still.t += dt; if (still.t > 3) { const moved = Math.hypot(P.x - still.x, P.z - still.z); still.x = P.x; still.z = P.z; still.t = 0; if (moved < 1.2) { seg = null; wpath = null; if (h !== null) h += (Math.random() - 0.5) * 2.4; } }
    return h;
  }
  function camList() { return [...st.views].sort((a, b) => a - b); }
  function nextView(announce) {
    const l = camList(); if (!l.length) return; const cur = G.getCam(); const nx = l.find(i => i > cur) ?? l[0]; G.setCam(nx); st.ci = nx; if (announce) toast('View: ' + names[nx], 1100);
  }
  function start() {
    if (G.mode() !== 'walk') G.toggleFoot();
    st.on = true; st.wpi = 0; st.warned = 0; seg = null; wpath = null; st.tNext = st.secs;
    const l = camList(); if (st.cycle && l.length && !st.views.has(G.getCam())) G.setCam(l[0]);
    pill.style.display = 'block'; toast('Auto-walk on. Press S or ↓ to stop.', 2200);
  }
  function stop(msg) { if (!st.on) return; st.on = false; pill.style.display = 'none'; if (msg !== false) toast(msg || 'Auto-walk off', 1300); }
  function toggle() { st.on ? stop() : start(); }
  function update(dt) {
    if (!st.on) return;
    if (G.mode() !== 'walk' || G.state() !== 'play') { if (G.mode() !== 'walk') stop('Auto-walk off'); return; }
    if (st.cycle && st.views.size) { st.tNext -= dt; if (st.tNext <= 0) { st.tNext = st.secs; if (st.views.size > 1 || !st.views.has(G.getCam())) nextView(true); } }
    pill.textContent = '🚶 Auto-walk · ' + names[G.getCam()] + (st.cycle && st.views.size > 1 ? ' · next view in ' + Math.max(0, Math.ceil(st.tNext)) + 's' : '') + ' · tap to stop';
  }

  // ---- HUD pill ----
  const pill = document.createElement('div'); pill.id = 'awPill';
  pill.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:30;padding:7px 14px;border-radius:999px;background:rgba(20,24,30,.8);color:#fff;font:600 13px system-ui,Arial,sans-serif;display:none;cursor:pointer;border:1px solid rgba(255,250,240,.3)';
  pill.onclick = () => stop(); document.body.appendChild(pill);

  // ---- settings panel with a checkbox per view ----
  let panel = null;
  function openPanel() {
    if (panel) { panel.remove(); panel = null; }
    panel = document.createElement('div'); panel.id = 'awPanel';
    panel.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font:14px system-ui,Arial,sans-serif;color:#fff';
    const opt = (v, t, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${t}</option>`;
    panel.innerHTML = `<div style="width:min(620px,94vw);max-height:90vh;overflow:auto;background:#1b2128;border:1px solid rgba(255,255,255,.25);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px">
      <b style="font-size:17px">🚶 Auto-walk</b>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">
        <label style="display:flex;flex-direction:column;gap:4px">Where to walk<select id="awSrc" style="padding:8px;border-radius:8px">${opt('auto', 'Waypoint if set, else paths and roads', st.src)}${opt('wander', 'Paths and roads only', st.src)}${opt('waypoint', 'Follow my map waypoints', st.src)}</select></label>
        <label style="display:flex;flex-direction:column;gap:4px">Change view every<select id="awSecs" style="padding:8px;border-radius:8px">${[5, 10, 15, 30, 60].map(s => opt(String(s), s + ' seconds', String(st.secs))).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="awCyc"${st.cycle ? ' checked' : ''}> Cycle through the ticked views</label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>Views to include</b><span id="awCount" style="opacity:.75"></span>
        <button type="button" class="btn" id="awAll">All</button><button type="button" class="btn" id="awNone">None</button><button type="button" class="btn" id="awNew">Only the 15 new ones</button></div>
      <div id="awList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:4px 10px;max-height:38vh;overflow:auto;padding:6px;border:1px solid rgba(255,255,255,.15);border-radius:8px">
        ${names.map((n, i) => `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-i="${i}"${st.views.has(i) ? ' checked' : ''}> <span style="opacity:.6;min-width:20px">${i + 1}</span>${n}</label>`).join('')}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" id="awClose">Close</button><button type="button" class="btn" id="awGo">${st.on ? '⏹ Stop auto-walk' : '▶ Start auto-walk'}</button></div></div>`;
    document.body.appendChild(panel);
    const cnt = () => { panel.querySelector('#awCount').textContent = st.views.size + ' of ' + names.length + ' selected'; }; cnt();
    panel.addEventListener('change', e => {
      const el = e.target;
      if (el.id === 'awSrc') st.src = el.value; else if (el.id === 'awSecs') { st.secs = +el.value; st.tNext = Math.min(st.tNext, st.secs); } else if (el.id === 'awCyc') st.cycle = el.checked;
      else if (el.dataset.i !== undefined) { el.checked ? st.views.add(+el.dataset.i) : st.views.delete(+el.dataset.i); cnt(); }
      save();
    });
    const setAll = f => { st.views = new Set(names.map((_, i) => i).filter(f)); panel.querySelectorAll('[data-i]').forEach(c => { c.checked = st.views.has(+c.dataset.i); }); cnt(); save(); };
    panel.querySelector('#awAll').onclick = () => setAll(() => true); panel.querySelector('#awNone').onclick = () => setAll(() => false); panel.querySelector('#awNew').onclick = () => setAll(i => i >= 28);
    const close = () => { panel.remove(); panel = null; };
    panel.querySelector('#awClose').onclick = close; panel.querySelector('#awGo').onclick = () => { close(); toggle(); };
    ['keydown', 'keyup'].forEach(t => panel.addEventListener(t, e => { if (e.code === 'Escape' && t === 'keydown') close(); e.stopPropagation(); }));
    panel.addEventListener('mousedown', e => e.stopPropagation());
  }
  return { st, heading, update, toggle, start, stop, openPanel, get on() { return st.on; } };
}
