// v6 start menu: State → City → Exact location (landmark, street or business), every game option in one place,
// a landmark Demo tour with a time-lapse toggle, and a street-level "look around and spin" view that the atlas can open.
import * as THREE from './three.module.min.js';
import { CFG, RT, loadJSON, lonlatToTile, tileToLonLat } from './world.js';
import { LANDMARKS } from './life3.js';
import { MODES } from './modes5.js';
import { NOTABLE } from './places500.js';

const $ = id => document.getElementById(id);
const STATES = ['West Virginia', 'Kentucky', 'Maryland', 'Ohio', 'Pennsylvania', 'Virginia'];
const ABBR = { 'West Virginia': 'WV', Kentucky: 'KY', Maryland: 'MD', Ohio: 'OH', Pennsylvania: 'PA', Virginia: 'VA' };
const TIMES = [['now', 'Real time of day'], ['6.3', 'Sunrise'], ['9', 'Morning'], ['12.5', 'Midday'], ['16', 'Afternoon'], ['18.4', 'Golden hour'], ['19.8', 'Dusk'], ['23', 'Night'], ['3', 'Deep night']];
const SEASONS = [['now', 'Today’s date'], ['4/18', 'Spring'], ['7/15', 'Summer'], ['10/22', 'Autumn'], ['1/20', 'Winter']];
const WX = [['live', 'Real weather'], ['clear', 'Clear'], ['fair', 'Fair'], ['cloudy', 'Partly cloudy'], ['overcast', 'Overcast'], ['rain', 'Rain'], ['storm', 'Thunderstorm'], ['fog', 'Fog'], ['snow', 'Snow']];
const CAMS = [[0, 'Chase'], [1, 'High chase'], [2, 'Hood'], [3, 'Cinematic'], [4, 'Orbit'], [5, 'Overhead'], [6, 'Drone'], [7, 'Side tracking']];
const GFX = [[0, 'Low (fastest, default)'], [1, 'Standard'], [2, 'High'], [3, 'Ultra (strong GPU only)']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const miles = (a, b, c, d) => Math.hypot((c - a) * Math.cos((b + d) / 2 * Math.PI / 180), d - b) * 69.05;

function decodeRing(r) { const o = new Float64Array(r.length); let x = r[0], y = r[1]; o[0] = x / 1e4; o[1] = y / 1e4; for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o[i] = x / 1e4; o[i + 1] = y / 1e4; } return o; }
function inRing(o, lon, lat) { let ins = false; const n = o.length; let px = o[n - 2], py = o[n - 1]; for (let i = 0; i < n; i += 2) { const x = o[i], y = o[i + 1]; if ((y > lat) !== (py > lat) && lon < (px - x) * (lat - y) / (py - y) + x) ins = !ins; px = x; py = y; } return ins; }

export function initStart(G) {
  const { world, S, P, keys, camera, truck, sky, ENV, MD, toast, atlas } = G;
  const el = $('title'), panel = el.querySelector('.panel'); let customLM = [];
  let map = null, byState = null, building = false;
  const sel = { state: 'West Virginia', city: null, spot: null, spotList: [] };
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('rr.start') || '{}'); } catch (e) {} try { if (localStorage.getItem('rr.gfxv') !== '2') { saved.gfx = 0; localStorage.setItem('rr.start', JSON.stringify(saved)); localStorage.setItem('rr.detail', '0'); localStorage.setItem('rr.gfx', 'low'); localStorage.setItem('rr.gfxv', '2'); } } catch (e) {}

  // ---------- markup ----------
  const opt = (arr, v) => arr.map(([k, n]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('');
  panel.innerHTML = `
  <h1>${CFG.customTitle || 'Ridgeline Roads'}</h1>
  <div class="stepbox"><div class="step"><label for="stMapSel"><b>🗺️</b> Map</label><select id="stMapSel"><option value=""${CFG.customMap ? '' : ' selected'}>All six states (full map)</option><option value="elk"${CFG.customMap === 'elk' ? ' selected' : ''}>Elk River Valley: your OSM files only, extra detail</option></select></div></div>
  <p class="lead">Drive, fly or walk across West Virginia, Kentucky, Maryland, Ohio, Pennsylvania and Virginia. Real roads, buildings and businesses from OpenStreetMap on real elevation.</p>
  <div class="stepbox">
    <div class="step"><label for="stS"><b>1</b> State</label><select id="stS">${opt(STATES.map(s => [s, `${s} (${ABBR[s]})`]), saved.state || 'West Virginia')}</select></div>
    <div class="step"><label for="stC"><b>2</b> City or town</label><input id="stCf" type="search" placeholder="Type to filter…" autocomplete="off"><select id="stC" size="1"></select></div>
    <div class="step"><label for="stL"><b>3</b> Exact location</label><input id="stLf" type="search" placeholder="Filter landmarks, streets, businesses…" autocomplete="off"><select id="stL" size="1"></select></div>
  </div>
  <p class="small" id="stInfo">Loading the atlas…</p>
  <div class="row2"><button class="alt" id="stMap">🗺️ Pick on the map</button><button id="stGo" class="go">▶ Start here</button></div>
  <details class="opts" open><summary>Game options</summary>
    <div class="grid2">
      <label>Vehicle<select id="oMode">${opt(MODES.map(m => [m.id, `${m.icon} ${m.name}`]), saved.mode || 'delivery')}</select></label>
      <label>Start<select id="oFoot"><option value="0">In the vehicle</option><option value="1"${saved.foot === '1' ? ' selected' : ''}>On foot</option></select></label>
      <label>Money<select id="oMoney"><option value="0">Earn it (normal)</option><option value="1">♾ Unlimited money</option></select></label>
      <label>Time of day<select id="oTime">${opt(TIMES, saved.time || 'now')}</select></label>
      <label>Season<select id="oSeason">${opt(SEASONS, saved.season || 'now')}</select></label>
      <label>Weather<select id="oWx">${opt(WX, saved.wx || 'live')}</select></label>
      <label>Camera<select id="oCam">${opt(CAMS, saved.cam || 0)}</select></label>
      <label>Graphics<select id="oGfx">${opt(GFX, saved.gfx ?? 0)}</select></label>
      <label>Sound<select id="oSnd"><option value="1">On</option><option value="0"${saved.snd === '0' ? ' selected' : ''}>Off</option></select></label>
      <label>Clock<select id="oLapse"><option value="0">Normal speed</option><option value="1"${saved.lapse === '1' ? ' selected' : ''}>Time-lapse (a day passes in ~90 s)</option></select></label>
    </div>
  </details>
  <div class="row2"><button class="alt" id="stDemo">🎬 Demo mode: tour every landmark</button><select id="stDemoAt" aria-label="Demo starts at"></select></div>
  <div class="row2"><select id="stQuick" aria-label="Quick start"></select></div>
  <details class="opts"><summary>Controls</summary>
    <div class="keys">
      <span><kbd>W A S D</kbd> / <kbd>arrows</kbd></span><span>Drive or walk · phones: left stick and pedals</span>
      <span><kbd>F</kbd></span><span>Get out of the vehicle, or back in</span>
      <span><kbd>Shift</kbd> / <kbd>Space</kbd></span><span>Run and jump on foot · Space is the handbrake</span>
      <span><kbd>M</kbd></span><span>Atlas: pan, zoom to street level, rotate, search, travel</span>
      <span><kbd>Tab</kbd></span><span>Modes, weather and calendar menu</span>
      <span><kbd>C</kbd> · <kbd>R</kbd> · <kbd>N</kbd> · <kbd>G</kbd></span><span>Camera · back on the road · sound · graphics</span>
      <span><kbd>T</kbd> · <kbd>[</kbd> <kbd>]</kbd></span><span>Time-lapse · move the clock an hour</span>
      <span><kbd>V</kbd> · <kbd>H</kbd> · <kbd>L</kbd> · <kbd>J</kbd></span><span>Weather · horn · headlights · delivery job</span>
    </div>
  </details>
  <p class="small" id="ldmsg"></p>`;
  const css = document.createElement('style'); css.textContent = `
  #title .panel{max-width:720px;max-height:calc(100vh - 24px);overflow:auto}
  #title .lead{margin:6px 0 12px}
  .stepbox{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  @media(max-width:640px){.stepbox{grid-template-columns:1fr}}
  .step{display:flex;flex-direction:column;gap:6px}.step label{font-weight:700;font-size:14px}.step label b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--gold,#ffc23d);color:#1b1405;font-size:12px;margin-right:6px}
  #title select,#title input[type=search]{width:100%;padding:10px 8px;border-radius:8px;border:1px solid rgba(255,250,240,.28);background:rgba(10,20,24,.7);color:var(--ink,#fffaf0);font:15px Archivo,system-ui,sans-serif}
  #title select{min-height:42px}
  .row2{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;align-items:center}.row2 select{flex:1;min-width:150px}.row2 button{flex:1;min-height:44px}
  .go{font-weight:800;font-size:17px}
  .opts{margin-top:10px;border-top:1px solid rgba(255,250,240,.15);padding-top:8px}.opts summary{cursor:pointer;font-weight:700;padding:6px 0}
  .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px 12px;margin-top:6px}.grid2 label{display:flex;flex-direction:column;gap:4px;font-size:13px;opacity:.95}
  #demoBar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:4;display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:min(96vw,760px);padding:10px 14px}
  #demoBar.on{display:flex}#demoBar b{font:17px/1.1 'Archivo Black',sans-serif}#demoBar small{opacity:.8}
  #demoBar button{min-height:40px;min-width:44px;padding:6px 12px;border-radius:10px;border:0;font:700 14px Archivo,sans-serif;cursor:pointer;background:rgba(255,250,240,.16);color:var(--ink,#fffaf0)}
  #demoBar button.on{background:#ffc23d;color:#1b1405}
  #demoBar .nm{flex:1 1 100%;text-align:center}`;
  document.head.appendChild(css);

  // ---------- places by state (via the county outlines in the atlas data) ----------
  function index() {
    if (byState || !map || building) return; building = true;
    const cs = map.counties.map(c => { const rings = c.r.map(decodeRing); let a = 1e9, b = 1e9, c2 = -1e9, d = -1e9; for (const r of rings) for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c2 = Math.max(c2, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return { n: c.n, s: c.s, rings, bb: [a, b, c2, d] }; });
    byState = {}; for (const s of STATES) byState[s] = [];
    for (const p of map.places) {
      if (p[3] > 3) continue; const lon = p[0] / 1e5, lat = p[1] / 1e5; if (CFG.previewBox && (lon < CFG.previewBox[0] || lon > CFG.previewBox[2] || lat < CFG.previewBox[1] || lat > CFG.previewBox[3])) continue;
      for (const c of cs) { const bb = c.bb; if (lon < bb[0] || lon > bb[2] || lat < bb[1] || lat > bb[3]) continue; if (c.rings.some(r => inRing(r, lon, lat))) { if (byState[c.s]) byState[c.s].push({ n: p[2], lon, lat, t: p[3], w: p[4], county: c.n }); break; }
      }
    }
    for (const s of STATES) byState[s].sort((a, b) => a.t - b.t || b.w - a.w || a.n.localeCompare(b.n));
    building = false; fillCities();
  }
  const TYPE = ['City', 'Town', 'Village', 'Hamlet'];
  function fillCities() {
    const cSel = $('stC'), f = $('stCf').value.trim().toLowerCase(); const list = (byState && byState[$('stS').value]) || [];
    const shown = list.filter(c => !f || c.n.toLowerCase().includes(f)).slice(0, 700);
    sel.cities = shown;
    cSel.innerHTML = shown.length ? shown.map((c, i) => `<option value="${i}">${esc(c.n)} · ${TYPE[c.t]}${c.county ? ', ' + esc(c.county.replace(' County', '')) + ' Co.' : ''}</option>`).join('') : '<option value="">No matches</option>';
    const want = saved.city && !f ? shown.findIndex(c => c.n === saved.city) : -1; saved.city = null;
    const pre = want >= 0 ? want : (!f && $('stS').value === 'West Virginia' ? Math.max(0, shown.findIndex(c => c.n === 'Charleston')) : 0);
    cSel.value = shown.length ? String(pre) : ''; pickCity();
  }
  let spotReq = 0;
  function pickCity() {
    const c = (sel.cities || [])[+$('stC').value]; sel.city = c || null; if (!c) { $('stL').innerHTML = ''; return; }
    const req = ++spotReq, spots = [];
    const lm = (CFG.customMap ? [] : LANDMARKS).map(l => ({ n: l[0], lon: l[1], lat: l[2], d: miles(c.lon, c.lat, l[1], l[2]) })).filter(l => l.d < 40).sort((a, b) => a.d - b.d);
    const near = (byState ? Object.values(byState).flat() : []).filter(p => p !== c && miles(c.lon, c.lat, p.lon, p.lat) < 5 && p.t >= 2);
    const base = () => {
      const groups = [['Centre', [{ n: `${c.n} city centre`, lon: c.lon, lat: c.lat }]], ['Landmarks near here', lm.map(l => ({ n: `⭐ ${l.n} · ${l.d < 0.2 ? 'here' : l.d.toFixed(1) + ' mi'}`, lon: l.lon, lat: l.lat }))]];
      if (near.length) groups.push(['Nearby places', near.slice(0, 20).map(p => ({ n: `${p.n} · ${miles(c.lon, c.lat, p.lon, p.lat).toFixed(1)} mi`, lon: p.lon, lat: p.lat }))]);
      return groups;
    };
    sel.groups = base(); renderSpots('Loading streets and businesses…');
    // streets and businesses come from the game's own map tiles around the city centre
    const [fx, fy] = lonlatToTile(c.lon, c.lat), tx0 = Math.floor(fx) - 2, ty0 = Math.floor(fy) - 2, streets = new Map(), biz = [], jobs = [];
    for (let tx = tx0; tx < tx0 + 5; tx++) for (let ty = ty0; ty < ty0 + 5; ty++) jobs.push(loadJSON(CFG.tiles.replace('{x}', tx).replace('{y}', ty)).then(j => {
      if (!j) return;
      for (const r of j.r || []) {
        const nm = r[2]; if (!nm) continue; const t = RT[r[0]] || 'road'; if (/path|foot|cycle|steps|track|pedestrian|bridleway|service|rail/.test(t)) continue;
        let x = r[6], y = r[7]; let best = null; const pts = [[x, y]]; for (let i = 8; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x, y]); }
        for (const q of pts) { const [lo, la] = tileToLonLat(tx + q[0] / 4096, ty + q[1] / 4096), d = miles(c.lon, c.lat, lo, la); if (!best || d < best.d) best = { d, lon: lo, lat: la }; }
        const m = pts[Math.floor(pts.length / 2)], [mlo, mla] = tileToLonLat(tx + m[0] / 4096, ty + m[1] / 4096), md = miles(c.lon, c.lat, mlo, mla);
        const old = streets.get(nm); if (!old || md < old.d) streets.set(nm, { n: nm, lon: mlo, lat: mla, d: md });
      }
      for (const p of j.p || []) { if (!p[4]) continue; const [lo, la] = tileToLonLat(tx + p[0] / 4096, ty + p[1] / 4096); biz.push({ n: p[4], k: p[3] || p[2], lon: lo, lat: la, d: miles(c.lon, c.lat, lo, la) }); }
    }));
    Promise.all(jobs).then(() => {
      if (req !== spotReq) return;
      const st = [...streets.values()].sort((a, b) => a.d - b.d).slice(0, 150).map(s => ({ n: `${s.n} · ${s.d.toFixed(1)} mi`, lon: s.lon, lat: s.lat }));
      const bz = biz.sort((a, b) => a.d - b.d).slice(0, 150).map(b => ({ n: `${b.n} · ${String(b.k).replace(/_/g, ' ')} · ${b.d.toFixed(1)} mi`, lon: b.lon, lat: b.lat }));
      sel.groups = base().concat(st.length ? [['Streets', st]] : [], bz.length ? [['Businesses and places', bz]] : []); renderSpots();
    });
  }
  function renderSpots(msg) {
    const f = $('stLf').value.trim().toLowerCase(); let i = 0; sel.spotList = []; let h = '';
    for (const [g, arr] of sel.groups || []) { const a = arr.filter(s => !f || s.n.toLowerCase().includes(f)); if (!a.length) continue; h += `<optgroup label="${esc(g)}">` + a.map(s => { sel.spotList.push(s); return `<option value="${i++}">${esc(s.n)}</option>`; }).join('') + '</optgroup>'; }
    $('stL').innerHTML = h || '<option value="">No matches</option>'; pickSpot();
    $('stInfo').textContent = msg || (sel.city ? `${sel.city.n}, ${ABBR[$('stS').value]}: ${sel.spotList.length} places to start from. Use the filter to find a street or business.` : '');
  }
  function pickSpot() { sel.spot = sel.spotList[+$('stL').value] || null; }

  // ---------- start ----------
  function opts() {
    const o = { mode: $('oMode').value, foot: $('oFoot').value === '1', time: $('oTime').value, season: $('oSeason').value, wx: $('oWx').value, cam: +$('oCam').value, gfx: +$('oGfx').value, snd: $('oSnd').value === '1', unlimited: $('oMoney').value === '1', lapse: $('oLapse').value === '1' };
    try { localStorage.setItem('rr.start', JSON.stringify({ state: $('stS').value, city: sel.city && sel.city.n, mode: o.mode, foot: o.foot ? '1' : '0', time: o.time, season: o.season, wx: o.wx, cam: o.cam, gfx: o.gfx, snd: o.snd ? '1' : '0', lapse: o.lapse ? '1' : '0' })); } catch (e) {}
    return o;
  }
  // when the time of day is left on "Real time", ask once per start whether to begin in the morning instead
  function askTime(go) {
    if ($('oTime').value !== 'now') return go();
    const d = document.createElement('div'); d.className = 'ov'; d.style.zIndex = 12;
    d.innerHTML = '<div class="panel" style="max-width:380px;text-align:center"><h2>Time of day</h2><p class="small">Start with your real local time and date, or begin on a bright morning?</p><div style="display:flex;gap:8px;justify-content:center;margin-top:10px"><button class="btn" id="tqNow">Real time and date</button><button class="btn alt" id="tqAm">☀️ Morning</button></div></div>';
    document.body.appendChild(d); const fin = m => { d.remove(); if (m) $('oTime').value = '9'; go(); if (m) $('oTime').value = 'now'; };
    d.querySelector('#tqNow').onclick = () => fin(false); d.querySelector('#tqAm').onclick = () => fin(true); d.querySelector('#tqNow').focus();
  }
  $('stMapSel').onchange = e => { const v = e.target.value; const u = new URL(location.href); if (v) u.searchParams.set('map', v); else u.searchParams.delete('map'); location.href = u.toString(); };
  if (CFG.customMap) { const lead = panel.querySelector('.lead'); if (lead) lead.textContent = 'A hand-built map of the Elk River valley around Clendenin, Elkview and Queen Shoals, made only from the supplied OpenStreetMap files: every mapped building, road, stream, power line, hydrant and fence, driven on real elevation.';
    loadJSON(CFG.meta).then(m => { if (!m) return; customLM = m.places.map(p => ({ name: p[0], lon: p[1], lat: p[2], kind: 'Towns and hamlets' })).concat(m.pois.map(p => ({ name: p[0], lon: p[1], lat: p[2], kind: 'Businesses and places' })), m.streets.map(p => ({ name: p[0], lon: p[1], lat: p[2], kind: 'Streets' })));
      $('stDemoAt').innerHTML = jumpOptions(customLM.map(l => ({ name: l.name, kind: l.kind })), 0); $('stDemo').textContent = `🎬 Demo mode: tour all ${customLM.length} places`; }); }
  $('stS').onchange = () => { $('stCf').value = ''; $('stLf').value = ''; fillCities(); };
  $('stCf').oninput = () => { fillCities(); }; $('stC').onchange = () => { $('stLf').value = ''; pickCity(); };
  $('stLf').oninput = () => renderSpots(); $('stL').onchange = pickSpot;
  $('stGo').onclick = () => { const s = sel.spot || sel.city; if (!s) { toast('Pick a city first', 1200); return; } askTime(() => G.begin(s.lon, s.lat, (s.n || '').replace(/ · .*$/, '').replace('⭐ ', ''), opts())); };
  $('stMap').onclick = () => { const c = sel.spot || sel.city; $('title').hidden = true; $('goBtn').textContent = 'Start here'; atlas.onCloseTitle = () => { $('title').hidden = false; $('goBtn').textContent = 'Travel here'; }; atlas.open(c ? [c.lon, c.lat] : null); };
  $('stDemo').onclick = () => G.begin(sel.city ? sel.city.lon : CFG.customMap ? -81.3482 : -81.6326, sel.city ? sel.city.lat : CFG.customMap ? 38.4887 : 38.3498, '', Object.assign(opts(), { demo: true, demoAt: +$('stDemoAt').value || 0 }));
  if (!CFG.customMap) { const all = LANDMARKS.map(l => ({ name: l[0], kind: '3D-modelled landmarks' })).concat(NOTABLE.map(l => ({ name: l[0], kind: l[3] }))); $('stDemoAt').innerHTML = jumpOptions(all, 0); $('stDemo').textContent = `🎬 Demo mode: tour all ${all.length} landmarks`; }
  { const sv = G.saved && G.saved(); if (sv) { const b = document.createElement('button'); b.className = 'alt'; b.textContent = '💾 Continue saved game'; b.onclick = () => G.begin(sv.lon, sv.lat, 'Saved game', Object.assign(opts(), { time: String(sv.hour ?? 'now') })); $('stGo').parentNode.appendChild(b); } }
  const q = $('stQuick'); q.innerHTML = '<option value="">Quick start…</option>' + G.startList.map(([n], i) => `<option value="${i}">${esc(n)}</option>`).join('');
  q.onchange = () => { const s = G.startList[+q.value]; if (s) askTime(() => G.begin(s[1], s[2], s[0], opts())); q.value = ''; };
  $('oWx').onchange = $('oTime').onchange = () => { };

  // ---------- apply options once the player is on the ground ----------
  function apply(o) {
    if (o.snd === false) G.setSound(false);
    if (o.unlimited) window.__setUnlimited && window.__setUnlimited(true);
    if (o.season && o.season !== 'now') { const [m, d] = o.season.split('/').map(Number); MD.applyDate(new Date(new Date().getFullYear(), m - 1, d, 12), true); }
    if (o.time && o.time !== 'now') { ENV.hour = +o.time; }
    if (o.wx && o.wx !== 'live') { MD.live = false; sky.weather = o.wx; sky.wT = 1e7; }
    if (o.mode && o.mode !== 'delivery') MD.setMode(o.mode, true);
    if (o.cam) G.setCam(o.cam);
    if (o.foot && !o.demo && S.mode === 'drive') G.toggleFoot();
    if (o.lapse) sky.rate = 900;
    if (o.demo) startDemo(o.demoAt || 0);
  }

  // ---------- demo tour and look-around ----------
  const bar = document.createElement('div'); bar.id = 'demoBar'; bar.className = 'hud card'; bar.style.pointerEvents = 'auto'; document.body.appendChild(bar);
  const D = { on: false, kind: 'tour', i: 0, t: 0, a: 0, R: 95, H: 38, pause: false, ready: false, list: [], dwell: 14, drag: null };
  const lmList = () => CFG.customMap ? customLM : LANDMARKS.map(l => ({ name: l[0], lon: l[1], lat: l[2], kind: '3D-modelled landmarks' })).concat(NOTABLE.map(l => ({ name: l[0], lon: l[1], lat: l[2], kind: l[3] })));
  function jumpOptions(list, cur) { const g = new Map(); list.forEach((l, i) => { const k = l.kind || 'Places'; if (!g.has(k)) g.set(k, []); g.get(k).push([i, l]); }); return [...g.entries()].map(([k, a]) => `<optgroup label="${esc(k)}">` + a.map(([i, l]) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(l.name)}</option>`).join('') + '</optgroup>').join(''); }
  function drawBar() {
    const L = D.list[D.i]; if (!L) return;
    const tour = D.kind === 'tour';
    bar.innerHTML = `<div class="nm"><b>${esc(L.name)}</b><br><small>${tour ? `Landmark ${D.i + 1} of ${D.list.length} · ` : ''}${tour ? 'drag to spin the view, scroll or pinch to zoom' : 'Drag to spin around, scroll or pinch to zoom, <kbd>Esc</kbd> to drive'}</small></div>`
      + (tour ? `<button data-a="prev" title="Previous (←)">◀</button><button data-a="pause" class="${D.pause ? 'on' : ''}" title="Pause (Space)">${D.pause ? '▶' : '⏸'}</button><button data-a="next" title="Next (→)">▶</button><select id="dmJump" aria-label="Jump to landmark">${jumpOptions(D.list, D.i)}</select>` : '')
      + `<button data-a="lapse" class="${sky.rate > 1 ? 'on' : ''}">⏩ Lapse time</button><button data-a="seasons" class="${MD.lapse ? 'on' : ''}">🍂 Seasons</button><button data-a="drive">🚚 Drive here</button><button data-a="exit">✕ Exit</button>`;
    const j = $('dmJump'); if (j) j.onchange = () => go(+j.value);
  }
  bar.addEventListener('click', e => {
    const a = e.target.closest('button'); if (!a) return; const k = a.dataset.a;
    if (k === 'prev') go(D.i - 1); else if (k === 'next') go(D.i + 1); else if (k === 'pause') { D.pause = !D.pause; drawBar(); }
    else if (k === 'lapse') { sky.rate = sky.rate > 1 ? 1 : 900; drawBar(); }
    else if (k === 'seasons') { MD.lapse ? MD.stopLapse() : MD.startLapseAt(); drawBar(); }
    else if (k === 'drive' || k === 'exit') stopDemo(k === 'drive');
    a.blur();
  });
  function go(i) { D.i = (i + D.list.length) % D.list.length; D.ready = false; D.t = 0; const L = D.list[D.i]; G.travel(L.lon, L.lat, ''); drawBar(); }
  function startDemo(i0 = 0) { D.list = lmList(); D.kind = 'tour'; D.R = 95; D.H = 38; D.on = true; D.pause = false; bar.classList.add('on'); G.setCam(0); go(i0); }
  function look(lon, lat, name) { D.list = [{ name: name || 'This spot', lon, lat }]; D.kind = 'look'; D.i = 0; D.R = 26; D.H = 5.5; D.on = true; D.ready = false; D.a = Math.random() * 6; bar.classList.add('on'); G.travel(lon, lat, ''); drawBar(); }
  function stopDemo(drive) {
    if (!D.on) return; D.on = false; bar.classList.remove('on'); truck.visible = S.mode === 'drive'; sky.rate = 1;
    if (MD.lapse) MD.stopLapse(); G.setCam(0);
    if (drive) toast('Your vehicle is here. Drive on!', 1800);
  }
  // pointer spin / zoom on the 3D canvas while the demo or look-around is on
  const cv = $('gl'); const ptr = new Map(); let pinch0 = 0, R0 = 0;
  cv.addEventListener('pointerdown', e => { if (!D.on) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); R0 = D.R; } });
  cv.addEventListener('pointermove', e => { if (!D.on || !ptr.has(e.pointerId)) return; const p = ptr.get(e.pointerId); const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) D.R = Math.min(600, Math.max(8, R0 * pinch0 / d)); return; }
    D.a -= dx * 0.008; D.H = Math.min(400, Math.max(1.6, D.H + dy * 0.2)); });
  const up = e => ptr.delete(e.pointerId); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (!D.on) return; e.preventDefault(); D.R = Math.min(600, Math.max(8, D.R * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
  addEventListener('keydown', e => {
    if (!D.on) return;
    if (e.code === 'Escape') { stopDemo(true); e.stopImmediatePropagation(); }
    else if (D.kind === 'tour' && e.code === 'ArrowRight') { go(D.i + 1); e.stopImmediatePropagation(); }
    else if (D.kind === 'tour' && e.code === 'ArrowLeft') { go(D.i - 1); e.stopImmediatePropagation(); }
    else if (e.code === 'Space') { D.pause = !D.pause; drawBar(); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3();
  function view(dt) {
    if (!D.on) return null;
    for (const k in keys) keys[k] = false;
    if (G.pending()) { D.ready = false; return null; }
    if (!D.ready) { D.ready = true; D.t = 0; G.snapCam(); if (D.kind === 'tour') D.a = Math.random() * 6; }
    truck.visible = false; if (G.walker) G.walker.visible = false;
    const L = D.list[D.i]; D.t += dt;
    if (D.kind === 'tour' && !D.pause) { D.a += dt * 0.2; if (D.t > D.dwell) go(D.i + 1); }
    const [x, z] = G.ll2w(L.lon, L.lat); let gy = world.heightAt(x, z); if (!(gy === gy)) gy = S.y;
    pos.set(x + Math.sin(D.a) * D.R, 0, z + Math.cos(D.a) * D.R); const ph = world.heightAt(pos.x, pos.z); pos.y = Math.max(gy, ph === ph ? ph : gy) + D.H;
    tgt.set(x, gy + Math.min(14, D.H * 0.35 + 3), z);
    return { pos, look: tgt };
  }

  return {
    mapReady(d) { map = d; $('ldmsg').textContent = `Atlas ready: ${d.places.length.toLocaleString()} towns and places.`; setTimeout(index, 30); },
    begin(lon, lat, label) { G.begin(lon, lat, label, opts()); },
    apply, view, look, stopDemo, isDemo: () => D.on,
  };
}
