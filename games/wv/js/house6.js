// v6 build-a-shack: buy lumber and hardware, build a one-room shack on any open ground you can afford, walk inside,
// keep things in storage, sleep, and save the game there. Shacks show on the minimap and the atlas and persist between visits.
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHOP = {
  lumber: ['🪵 Lumber yard', [['studs', '2×4 stud', 6], ['plywood', 'Plywood sheet', 32], ['roof', 'Roof panel', 48], ['found', 'Foundation block', 9]]],
  hardware: ['🔩 Hardware store', [['nails', 'Box of nails', 14], ['door', 'Door', 120], ['window', 'Window', 85], ['hinge', 'Hinges', 12], ['lock', 'Lock', 25], ['paint', 'Can of paint', 28], ['stove', 'Wood stove', 260], ['bed', 'Cot bed', 140], ['chest', 'Storage chest', 90], ['table', 'Table', 75], ['lantern', 'Lantern', 35]]],
};
const NAME = {}; const PRICE = {}; for (const [, [, items]] of Object.entries(SHOP)) for (const [id, n, p] of items) { NAME[id] = n; PRICE[id] = p; }
const KIT = { studs: 24, plywood: 10, roof: 6, found: 8, nails: 3, door: 1, window: 2, hinge: 3 };
const OPTIONAL = ['paint', 'bed', 'chest', 'table', 'stove', 'lantern', 'lock'];
const W = 6, D = 5, WH = 2.6, GAP = 1.1;
const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

export function initHouse(G) {
  const { scene, world, S, P, toast } = G;
  let houses = ld('rr.houses', []), inv = ld('rr.inv', {});
  const saveAll = () => { sv('rr.houses', houses.map(h => ({ id: h.id, lon: h.lon, lat: h.lat, h: h.h, fy: h.fy, own: h.own, store: h.store, n: h.n }))); sv('rr.inv', inv); };
  const css = document.createElement('style'); css.textContent = `
  #shopUI .panel{max-width:760px;max-height:calc(100vh - 24px);overflow:auto}#shopUI h2{margin:0 0 6px}
  .shRow{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,250,240,.1)}.shRow b{flex:1}.shRow button,.stRow button{padding:6px 10px;border-radius:8px;border:0;background:rgba(255,250,240,.16);color:inherit;font:700 13px Archivo,sans-serif;cursor:pointer}
  .shTabs{display:flex;gap:8px;margin:8px 0}.shTabs button{flex:1;padding:10px;border-radius:10px;border:0;background:rgba(255,250,240,.12);color:inherit;font:700 14px Archivo,sans-serif}.shTabs button.on{background:#ffc23d;color:#1b1405}
  .kit{font-size:13px;opacity:.95;margin:6px 0;display:flex;flex-wrap:wrap;gap:6px}.kit span{padding:3px 8px;border-radius:999px;background:rgba(255,250,240,.12)}.kit span.ok{background:rgba(111,224,138,.3)}
  .stRow{display:flex;gap:8px;align-items:center;padding:5px 0}.stRow b{flex:1}
  #hsPrompt{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:4;display:none;pointer-events:auto;padding:10px 16px;cursor:pointer;font:700 15px Archivo,sans-serif}`;
  document.head.appendChild(css);
  const ui = document.createElement('div'); ui.id = 'shopUI'; ui.className = 'ov'; ui.hidden = true; ui.style.zIndex = 9; document.body.appendChild(ui);
  const prompt = document.createElement('div'); prompt.id = 'hsPrompt'; prompt.className = 'hud card'; document.body.appendChild(prompt);

  // ---------- 3D shack ----------
  const lam = (c, em) => new THREE.MeshLambertMaterial({ color: c, emissive: em || 0x000000 });
  const bx = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const lamp = new THREE.PointLight(0xffb060, 0, 14, 1.6); lamp.visible = false; scene.add(lamp);
  function buildMesh(h) {
    const g = new THREE.Group(), wood = lam(h.own.paint ? 0xb23a2e : 0x9a7a52), dark = lam(0x5a4430), floor = lam(0x6f5a3e), roofM = lam(0x4a4f56), glass = lam(0x9fd0ee, 0x203040), conc = lam(0x8a8a86);
    const drop = 2.5; // foundation hides slopes
    bx(g, W + 0.3, drop, D + 0.3, conc, 0, -drop / 2 + 0.02, 0);
    bx(g, W - 0.1, 0.12, D - 0.1, floor, 0, 0.06, 0);
    bx(g, W, WH, 0.15, wood, 0, WH / 2, -D / 2); bx(g, 0.15, WH, D, wood, -W / 2, WH / 2, 0); bx(g, 0.15, WH, D, wood, W / 2, WH / 2, 0);
    const fw = (W - GAP) / 2; bx(g, fw, WH, 0.15, wood, -(GAP / 2 + fw / 2), WH / 2, D / 2); bx(g, fw, WH, 0.15, wood, GAP / 2 + fw / 2, WH / 2, D / 2); bx(g, GAP, WH - 2.1, 0.15, wood, 0, 2.1 + (WH - 2.1) / 2, D / 2);
    bx(g, GAP - 0.08, 2.08, 0.06, dark, 0, 1.04, D / 2 - 0.06); // the door, ajar look
    for (const sx of [-1, 1]) bx(g, 0.04, 0.8, 1.0, glass, sx * (W / 2 + 0.01), 1.5, 0);
    bx(g, 1.0, 0.8, 0.04, glass, -1.7, 1.5, -D / 2 - 0.01);
    const roof = new THREE.Group(); const sl = Math.atan2(1.1, D / 2), len = Math.hypot(1.1, D / 2) + 0.35;
    for (const s of [-1, 1]) { const p = bx(roof, W + 0.5, 0.1, len, roofM, 0, WH + 0.55, s * D / 4 - 0.0); p.rotation.x = s * sl; p.position.z = s * (D / 4 + 0.05); }
    bx(roof, W, 0.5, 0.1, wood, 0, WH + 0.3, -D / 2 + 0.05); g.add(roof); g.userData.roof = roof;
    // furniture and light: whatever you bought is built in
    if (h.own.bed) { bx(g, 1.0, 0.35, 2.0, dark, -W / 2 + 0.9, 0.3, -D / 2 + 1.2); bx(g, 0.9, 0.18, 1.5, lam(0xd8d2c4), -W / 2 + 0.9, 0.55, -D / 2 + 1.0); }
    if (h.own.chest) { bx(g, 0.9, 0.5, 0.55, dark, W / 2 - 0.7, 0.35, -D / 2 + 0.5); bx(g, 0.92, 0.14, 0.57, lam(0x7a5a38), W / 2 - 0.7, 0.66, -D / 2 + 0.5); }
    if (h.own.table) { bx(g, 1.3, 0.08, 0.8, lam(0x8a6a44), 0.6, 0.78, 0.2); for (const [a, b] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) bx(g, 0.07, 0.75, 0.07, dark, 0.6 + a, 0.4, 0.2 + b); }
    if (h.own.stove) { bx(g, 0.7, 0.9, 0.6, lam(0x2a2a2e), W / 2 - 0.6, 0.5, D / 2 - 0.7); const pipe = bx(g, 0.14, 2.6, 0.14, lam(0x2a2a2e), W / 2 - 0.6, 1.9, D / 2 - 0.7); }
    if (h.own.lantern) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890 })); l.position.set(0, WH - 0.35, 0); g.add(l); bx(g, 0.03, 0.3, 0.03, dark, 0, WH - 0.15, 0); }
    return g;
  }
  const segs = []; // world-local wall and furniture segments, rebuilt as the origin moves
  function rect(c, s, lx, lz, w, d, top) { const co = Math.cos(c.h), si = Math.sin(c.h), P1 = (a, b) => [c.x + a * co + b * si, c.z - a * si + b * co]; const q = [P1(lx - w / 2, lz - d / 2), P1(lx + w / 2, lz - d / 2), P1(lx + w / 2, lz + d / 2), P1(lx - w / 2, lz + d / 2)]; for (let i = 0; i < 4; i++) s.push([q[i][0], q[i][1], q[(i + 1) % 4][0], q[(i + 1) % 4][1], top]); }
  function line(c, s, a, b, e, f, top) { const co = Math.cos(c.h), si = Math.sin(c.h), P1 = (u, v) => [c.x + u * co + v * si, c.z - u * si + v * co]; const p = P1(a, b), q = P1(e, f); s.push([p[0], p[1], q[0], q[1], top]); }
  function wallsFor(hs, out) {
    const top = hs.fy + WH + 0.2, c = { x: hs.x, z: hs.z, h: hs.h };
    line(c, out, -W / 2, -D / 2, W / 2, -D / 2, top); line(c, out, -W / 2, -D / 2, -W / 2, D / 2, top); line(c, out, W / 2, -D / 2, W / 2, D / 2, top);
    line(c, out, -W / 2, D / 2, -GAP / 2, D / 2, top); line(c, out, GAP / 2, D / 2, W / 2, D / 2, top);
    if (hs.own.bed) rect(c, out, -W / 2 + 0.9, -D / 2 + 1.2, 1.0, 2.0, hs.fy + 0.7); if (hs.own.chest) rect(c, out, W / 2 - 0.7, -D / 2 + 0.5, 0.9, 0.55, hs.fy + 0.7);
    if (hs.own.table) rect(c, out, 0.6, 0.2, 1.3, 0.8, hs.fy + 0.9); if (hs.own.stove) rect(c, out, W / 2 - 0.6, D / 2 - 0.7, 0.7, 0.6, hs.fy + 1.0);
  }
  const inside = (hs, x, z, m = 0.1) => { const dx = x - hs.x, dz = z - hs.z, co = Math.cos(hs.h), si = Math.sin(hs.h), lx = dx * co - dz * si, lz = dx * si + dz * co; return Math.abs(lx) < W / 2 - m && Math.abs(lz) < D / 2 - m; };
  const loc = (hs, x, z) => { const dx = x - hs.x, dz = z - hs.z, co = Math.cos(hs.h), si = Math.sin(hs.h); return [dx * co - dz * si, dx * si + dz * co]; };
  world.extraSegs = segs;
  world.floorAt = (x, z, cy) => { for (const hs of houses) if (hs.mesh && hs.near && inside(hs, x, z) && cy > hs.fy - 1.2) return hs.fy + 0.12; return null; };

  // ---------- state ----------
  const pos = () => (S.mode === 'drive' ? S : P);
  function relocate() { // recompute each shack's local position from lon/lat (the world origin moves when you travel)
    segs.length = 0; const me = pos();
    for (const hs of houses) {
      const [x, z] = G.ll2w(hs.lon, hs.lat); hs.x = x; hs.z = z; const d = Math.hypot(x - me.x, z - me.z); hs.near = d < 700;
      if (hs.near && !hs.mesh) { hs.mesh = buildMesh(hs); scene.add(hs.mesh); hs.born = performance.now(); }
      if (!hs.near && hs.mesh) { scene.remove(hs.mesh); hs.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); hs.mesh = null; }
      if (hs.mesh) { hs.mesh.position.set(x, hs.fy, z); hs.mesh.rotation.y = hs.h; if (d < 80) wallsFor(hs, segs); }
    }
  }
  let rt = 0, nearHs = null, inHs = null;
  function update(dt) {
    if (!houses.length) { prompt.style.display = 'none'; return; }
    rt -= dt; if (rt < 0) { rt = 0.5; relocate(); }
    const me = pos(); inHs = null; nearHs = null; let lampOn = null;
    for (const hs of houses) { if (!hs.mesh) continue;
      const age = (performance.now() - (hs.born || 0)) / 1500; hs.mesh.scale.y = age < 1 ? 0.05 + 0.95 * (1 - Math.pow(1 - age, 3)) : 1;
      const isIn = S.mode === 'walk' && inside(hs, me.x, me.z, -0.6); hs.mesh.userData.roof.visible = !isIn; if (isIn) inHs = hs;
      if (hs.own.lantern && Math.hypot(hs.x - me.x, hs.z - me.z) < 120 && (!lampOn || Math.hypot(hs.x - me.x, hs.z - me.z) < Math.hypot(lampOn.x - me.x, lampOn.z - me.z))) lampOn = hs;
      if (isIn || Math.hypot(hs.x - me.x, hs.z - me.z) < 5) { const [lx, lz] = loc(hs, me.x, me.z); const spots = []; if (hs.own.chest) spots.push([W / 2 - 0.7, -D / 2 + 0.5, 'chest']); if (hs.own.bed) spots.push([-W / 2 + 0.9, -D / 2 + 1.2, 'bed']); for (const sp of spots) if (Math.hypot(lx - sp[0], lz - sp[1]) < 2.0 && isIn) nearHs = { hs, kind: sp[2] }; } }
    if (lampOn) { lamp.visible = true; lamp.position.set(lampOn.x, lampOn.fy + 2.2, lampOn.z); lamp.intensity = 1.6; } else lamp.visible = false;
    prompt.style.display = nearHs && ui.hidden ? 'block' : 'none';
    if (nearHs && ui.hidden) prompt.innerHTML = nearHs.kind === 'chest' ? '📦 Storage · 💾 Save game (Enter)' : '🛏️ Sleep · 💾 Save game (Enter)';
  }
  prompt.onclick = () => openStorage();
  addEventListener('keydown', e => { if (e.code === 'Enter' && nearHs && ui.hidden && !e.target.tagName.match(/INPUT|SELECT/)) { openStorage(); e.stopImmediatePropagation(); e.preventDefault(); } if (e.code === 'Escape' && !ui.hidden) { ui.hidden = true; e.stopImmediatePropagation(); } }, true);

  // ---------- shop ----------
  const have = id => inv[id] || 0;
  function openShop(tab = 'lumber') {
    ui.hidden = false; const items = SHOP[tab][1], unl = G.unlimited();
    const kit = Object.entries(KIT).map(([id, n]) => `<span class="${have(id) >= n || unl ? 'ok' : ''}">${NAME[id]} ${unl ? n : Math.min(have(id), n)}/${n}</span>`).join('');
    ui.innerHTML = `<div class="panel"><h2>Build a shack</h2><p class="small">Buy materials from the lumber yard and hardware store, then build on open ground. Cash: <b>${unl ? '∞' : '$' + G.cash()}</b></p>
      <div class="kit">${kit}</div><div class="kit">Optional, built in if you own them: ${OPTIONAL.map(id => `<span class="${have(id) ? 'ok' : ''}">${NAME[id]} ${have(id)}</span>`).join('')}</div>
      <div class="shTabs">${Object.entries(SHOP).map(([k, [n]]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${items.map(([id, n, p]) => `<div class="shRow"><b>${n}</b><span>$${p}</span><span style="opacity:.7;min-width:48px;text-align:right">own ${have(id)}</span><button data-b="${id}" data-q="1">Buy</button><button data-b="${id}" data-q="10">×10</button></div>`).join('')}
      <div class="row2" style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="shBuildKit">🧰 Buy the whole shack kit</button><button class="btn" id="shBuild">🔨 Build here</button><button class="btn alt" id="shX">Close</button></div>
      <p class="small">Build spot: in front of you, about 9 m ahead. It needs flat, open ground away from roads, buildings, water and trees.</p></div>`;
    ui.querySelectorAll('.shTabs button').forEach(b => b.onclick = () => openShop(b.dataset.t));
    ui.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const id = b.dataset.b, q = +b.dataset.q, cost = PRICE[id] * q; if (!G.spend(cost)) { toast('Not enough cash', 1000); return; } inv[id] = have(id) + q; saveAll(); openShop(tab); });
    $('shBuildKit').onclick = () => { let tot = 0; for (const [id, n] of Object.entries(KIT)) tot += Math.max(0, n - have(id)) * PRICE[id]; if (!tot) { toast('You already have the kit', 1000); return; } if (!G.spend(tot)) { toast(`The kit costs $${tot}`, 1400); return; } for (const [id, n] of Object.entries(KIT)) inv[id] = Math.max(have(id), n); saveAll(); openShop(tab); };
    $('shBuild').onclick = () => build(); $('shX').onclick = () => { ui.hidden = true; };
  }
  function spotOK(x, z, h) {
    const co = Math.cos(h), si = Math.sin(h); let lo = 1e9, hi = -1e9;
    for (const [a, b] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2], [0, 0], [0, -D / 2], [0, D / 2], [-W / 2, 0], [W / 2, 0]]) {
      const px = x + a * co + b * si, pz = z - a * si + b * co, y = world.heightAt(px, pz); if (!(y === y)) return ['The ground has not loaded here yet', 0];
      lo = Math.min(lo, y); hi = Math.max(hi, y); const wl = world.waterLevelAt(px, pz); if (wl === wl && y < wl + 1) return ['Too close to water', 0];
      const r = world.nearestRoad(px, pz, p => true); if (r && r.d < 9) return ['Too close to a road', 0];
    }
    if (hi - lo > 2.2) return ['Too steep. Find flatter ground', 0];
    for (let a = -W / 2 - 1.5; a <= W / 2 + 1.5; a += 1.5) for (let b = -D / 2 - 1.5; b <= D / 2 + 1.5; b += 1.5) { const px = x + a * co + b * si, pz = z - a * si + b * co; if (world.collide(px, pz, 0.6, hi + 0.3).hit) return ['Something is in the way (building, tree or rock)', 0]; }
    for (const o of houses) if (Math.hypot(o.x - x, o.z - z) < 14) return ['Too close to another shack', 0];
    return [null, (lo + hi) / 2];
  }
  function build() {
    const unl = G.unlimited(); for (const [id, n] of Object.entries(KIT)) if (!unl && have(id) < n) { toast(`Missing ${n - have(id)} × ${NAME[id]}`, 1800); return; }
    const me = pos(), h = me.h || 0, x = me.x + Math.sin(h) * 9, z = me.z + Math.cos(h) * 9, [err, fy] = spotOK(x, z, h + Math.PI);
    if (err) { toast('🚫 ' + err, 2200); return; }
    if (!unl) { for (const [id, n] of Object.entries(KIT)) inv[id] -= n; }
    const own = {}; for (const id of OPTIONAL) if (have(id) > 0) { own[id] = 1; if (!unl) inv[id] -= 1; }
    // lat/lon of the spot, from the world origin
    const ll = G.w2ll(x, z), hs = { id: Date.now(), lon: ll[0], lat: ll[1], h: h + Math.PI, fy: fy, own, store: {}, n: 'Shack ' + (houses.length + 1), x, z };
    houses.push(hs); saveAll(); ui.hidden = true; relocate(); toast(`🏠 ${hs.n} built${Object.keys(own).length ? ' with ' + Object.keys(own).map(k => NAME[k].toLowerCase()).join(', ') : ''}`, 2600); G.refreshMap && G.refreshMap();
  }
  // ---------- storage, sleep and save ----------
  function openStorage() {
    const nh = nearHs; if (!nh) return; const hs = nh.hs; ui.hidden = false; const unl = G.unlimited();
    const row = (id, n, dir) => `<div class="stRow"><b>${esc(NAME[id] || id)}</b><span>${n}</span><button data-${dir}="${id}">${dir === 'dep' ? 'Store 1' : 'Take 1'}</button><button data-${dir}="${id}" data-all="1">${dir === 'dep' ? 'All' : 'All'}</button></div>`;
    ui.innerHTML = `<div class="panel"><h2>${esc(hs.n)}</h2><p class="small">${nh.kind === 'chest' ? 'Your storage chest.' : 'Your cot.'} Cash: <b>${unl ? '∞' : '$' + G.cash()}</b></p>
      <h3>In your pack</h3>${Object.entries(inv).filter(([, n]) => n > 0).map(([id, n]) => row(id, n, 'dep')).join('') || '<p class="small">Nothing yet. Buy materials from the lumber yard and hardware store.</p>'}
      <h3>Stored here</h3>${Object.entries(hs.store).filter(([, n]) => n > 0).map(([id, n]) => row(id, n, 'tak')).join('') || '<p class="small">Empty.</p>'}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" id="stSave">💾 Save game</button><button class="btn" id="stSleep">🛏️ Sleep until morning</button><button class="btn alt" id="stShop">🛒 Shop</button><button class="btn alt" id="stX">Close</button></div></div>`;
    ui.querySelectorAll('[data-dep]').forEach(b => b.onclick = () => { const id = b.dataset.dep, q = b.dataset.all ? have(id) : 1; if (have(id) < q) return; inv[id] -= q; hs.store[id] = (hs.store[id] || 0) + q; saveAll(); openStorage(); });
    ui.querySelectorAll('[data-tak]').forEach(b => b.onclick = () => { const id = b.dataset.tak, q = b.dataset.all ? hs.store[id] : 1; if (!hs.store[id]) return; hs.store[id] -= q; inv[id] = have(id) + q; saveAll(); openStorage(); });
    $('stSave').onclick = () => { saveGame(); toast('💾 Game saved', 1500); }; $('stSleep').onclick = () => { G.ENV.hour = 7; G.sleep && G.sleep(); saveGame(); ui.hidden = true; toast('🌅 Good morning. Game saved.', 1800); };
    $('stShop').onclick = () => openShop(); $('stX').onclick = () => { ui.hidden = true; };
  }
  function saveGame() { const ll = G.here(); sv('rr.save', { lon: ll[0], lat: ll[1], cash: G.cash(), hour: G.ENV.hour, t: Date.now(), houses: houses.length }); saveAll(); }
  return { update, openShop, saveGame, houses: () => houses, relocate, saved: () => ld('rr.save', null), nearest() { const me = pos(); let b = null; for (const h of houses) { const d = Math.hypot(h.x - me.x, h.z - me.z); if (!b || d < b.d) b = { h, d }; } return b && b.h; } };
}
