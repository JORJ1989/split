// Hawaiʻi Trails — game loop, player, survival systems, HUD, map and journal.
import { Sound } from './audio.js';
import { Post } from './post.js';
import { buildCatalog, dailyPicks, CATS } from './expeditions.js';
import { createGL, perspective, mul, viewRot, invert } from './gl.js';
import { World, fetchBytes, gunzip, LC, LC_NAMES, hash2, vnoise } from './data.js';
import { Terrain, PALETTE } from './terrain.js';
import { Sky } from './sky.js';
import { Lines } from './lines.js';
import { Flora, SP } from './flora.js';

const $ = (id) => document.getElementById(id);
const BASE = 'data';
const TIMESCALE = 24;            // game seconds per real second (a day lasts one real hour)
const SAVE_KEY = 'hawaiiTrails.v1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtKm = (m) => m >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 0 : 1) + ' km' : Math.round(m) + ' m';

const POI = {
  peak: { name: 'Summit', col: '#efe6cf', r: 60, xp: 20 }, volcano: { name: 'Volcanic crater', col: '#ff6a3d', r: 220, xp: 80 },
  waterfall: { name: 'Waterfall', col: '#6fd3ff', r: 90, xp: 40 }, view: { name: 'Viewpoint', col: '#ffd36a', r: 55, xp: 20 },
  spring: { name: 'Spring', col: '#3fa9ff', r: 25, xp: 10 }, water: { name: 'Water tap', col: '#3fa9ff', r: 25, xp: 5 },
  camp: { name: 'Campsite', col: '#ff9a3c', r: 45, xp: 15 }, shelter: { name: 'Shelter', col: '#d8b07a', r: 30, xp: 10 },
  trailhead: { name: 'Trailhead', col: '#9fe870', r: 40, xp: 10 }, cave: { name: 'Cave', col: '#b08cff', r: 40, xp: 35 },
  heritage: { name: 'Heritage site', col: '#e7b6ff', r: 45, xp: 30 }, beach: { name: 'Beach', col: '#ffe6a0', r: 140, xp: 15 },
  lighthouse: { name: 'Lighthouse', col: '#ffffff', r: 50, xp: 30 }, attraction: { name: 'Landmark', col: '#ffb7c5', r: 50, xp: 15 },
  picnic: { name: 'Picnic area', col: '#cfe8a0', r: 30, xp: 5 }, saddle: { name: 'Saddle', col: '#efe6cf', r: 60, xp: 15 },
};
const HIDDEN_UNTIL_FOUND = new Set(['waterfall', 'cave', 'heritage', 'view', 'attraction']);
const RANKS = [[0, 'Malihini', 'newcomer'], [150, 'Day hiker', ''], [450, 'Trail walker', ''], [1000, 'Ridge runner', ''], [2000, 'Kamaʻāina', 'one of the land'], [3800, 'Trail legend', '']];

// ---------------------------------------------------------------- boot
let world, gl, terrain, sky, lines, flora, index, mapLines;
const canvas = $('gl');
async function boot() {
  const bar = $('loadbar').firstElementChild, txt = $('loadtxt');
  try {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old (no DecompressionStream). Try a current Chrome, Edge, Firefox or Safari.');
    txt.textContent = 'Reading trail index…';
    index = await (await fetch(BASE + '/index.json')).json();
    bar.style.width = '20%';
    txt.textContent = 'Unpacking the island overview…';
    const ov = await gunzip(await fetchBytes(BASE + '/overview.bin', (g, t) => { bar.style.width = (20 + 50 * (t ? g / t : 0.5)) + '%'; }));
    const ml = await gunzip(await fetchBytes(BASE + '/maplines.bin'));
    mapLines = ml;
    bar.style.width = '80%';
    world = new World(BASE, index, ov);
    gl = createGL(canvas);
    txt.textContent = 'Building the islands…';
    await new Promise(r => setTimeout(r, 20));
    terrain = new Terrain(gl, world);
    sky = new Sky(gl, world, terrain.noiseTex);
    lines = new Lines(gl, world, terrain.noiseTex);
    flora = new Flora(gl, world);
    post = new Post(gl);
    bar.style.width = '100%';
    catalog = buildCatalog(index); catById = new Map(catalog.map(e => [e.id, e]));
    initPoiGrid(); initUI(); initInput(); buildMapBase();
    load();
    $('loading').style.display = 'none';
    showStart();
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    txt.textContent = 'Could not start: ' + e.message;
    txt.style.color = '#ff9b85';
  }
}

// ---------------------------------------------------------------- state
const S = {
  playing: false, paused: false, photo: false,
  p: { x: 0, y: 0, h: 0, vz: 0, yaw: 0, pitch: -0.05, ground: true, swim: false, bob: 0, vx: 0, vy: 0, eye: 1.68, ch: 0, sx: 0, sy: 0, sh: 0, coyote: 0, jbuf: 0, dip: 0, runK: 0, winded: false, crouch: false, lastX: 0, lastY: 0 },
  clock: 7 * 60, day: 1,                     // game minutes within day
  hyd: 90, food: 85, stam: 100, warm: 100, hp: 100,
  water: 2.0, waterCap: 3.0, rations: 4, tablets: 4, battery: 100, lamp: false, sick: 0,
  xp: 0, found: new Set(), trails: {}, done: new Set(), unlocked: new Set(), islands: new Set(),
  dist: 0, lavaDist: 0, rescues: 0, highest: 0, nightsHigh: 0, daysSurvived: 0, foraged: new Set(),
  waypoint: null, log: [], trailStartId: null, stars: {}, mission: null, auto: false, force: null, xpTotalExp: 0,
};
const settings = { fov: 72, q: matchMedia('(pointer:coarse)').matches ? 0 : 1, sens: 1, invY: false, third: false };
const Q = [{ ring: 2, fl: 0.55, near: 450, far: 900, dpr: 1 }, { ring: 3, fl: 1, near: 700, far: 1700, dpr: 1.5 }, { ring: 3, fl: 1.25, near: 900, far: 2300, dpr: 2 }];
const env = { rain: 0, cloud: 0.35, temp: 25, wx: '', wind: 3, gust: 4, windFrom: 62, windV: [0, 0, 0], cloudOff: [0, 0], humidity: 60 };
// calendar: day 1 of the trek is Saturday 22 August 2026
const DAY1 = Date.UTC(2026, 7, 22);
const gameDate = (d = S.day) => new Date(DAY1 + (d - 1) * 86400000);
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const COMPASS16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const compass16 = (deg) => COMPASS16[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
const fmt12 = (min) => { const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
function declAt(day) { const d = gameDate(day), doy = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000); return 23.44 * Math.sin(2 * Math.PI * (doy - 81) / 365) * Math.PI / 180; }
function sunTimes(day) { const lat = 20.6 * Math.PI / 180, dec = declAt(day), H0 = Math.acos(-Math.tan(lat) * Math.tan(dec)); return [(12.4 - H0 * 12 / Math.PI) * 60, (12.4 + H0 * 12 / Math.PI) * 60]; }
function moonPhase(d) { const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14); return (((d.getTime() - ref) / 86400000) % syn + syn) % syn / syn; }

function save() {
  try {
    const o = { ...S, p: S.p, found: [...S.found], done: [...S.done], unlocked: [...S.unlocked], islands: [...S.islands], foraged: [...S.foraged].slice(-400), log: S.log.slice(-30), settings };
    delete o.playing; delete o.paused; delete o.photo;
    localStorage.setItem(SAVE_KEY, JSON.stringify(o));
  } catch (e) { /* storage unavailable */ }
}
let hasSave = false;
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return;
    const o = JSON.parse(raw);
    Object.assign(S, o, { found: new Set(o.found), done: new Set(o.done), unlocked: new Set(o.unlocked), islands: new Set(o.islands), foraged: new Set(o.foraged), playing: false, paused: false, photo: false });
    if (o.settings) Object.assign(settings, o.settings);
    hasSave = true;
  } catch (e) { hasSave = false; }
}

// ---------------------------------------------------------------- POIs
let poiGrid = new Map();
function initPoiGrid() {
  index.pois.forEach((p, i) => {
    const k = Math.floor(p[1] / 1000) + ',' + Math.floor(p[2] / 1000);
    if (!poiGrid.has(k)) poiGrid.set(k, []);
    poiGrid.get(k).push(i);
  });
}
function poisNear(x, y, r) {
  const out = [], c0 = Math.floor((x - r) / 1000), c1 = Math.floor((x + r) / 1000), r0 = Math.floor((y - r) / 1000), r1 = Math.floor((y + r) / 1000);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    const l = poiGrid.get(cx + ',' + cy); if (!l) continue;
    for (const i of l) { const p = index.pois[i]; const d = Math.hypot(p[1] - x, p[2] - y); if (d <= r) out.push([i, d]); }
  }
  return out.sort((a, b) => a[1] - b[1]);
}
function poiName(i) {
  const p = index.pois[i], t = POI[p[0]] || { name: p[0] };
  if (p[3]) return p[3];
  return t.name + (p[0] === 'peak' ? ' (' + Math.round(p[4]).toLocaleString() + ' m)' : '');
}
function islandOf(x, y) {
  const C = [[-160.15, 21.9], [-159.53, 22.06], [-157.97, 21.47], [-157.0, 21.13], [-156.93, 20.83], [-156.33, 20.8], [-156.6, 20.55], [-155.5, 19.6]];
  const KX = 111320 * Math.cos(20.6 * Math.PI / 180);
  let b = 0, bd = 1e18;
  C.forEach(([lo, la], i) => { const d = ((lo + 157.5) * KX - x) ** 2 + ((la - 20.6) * 110574 - y) ** 2; if (d < bd) { bd = d; b = i; } });
  return b;
}
function propsAround(x, y) {
  const list = [];
  for (const [i] of poisNear(x, y, 2600)) {
    const p = index.pois[i], t = p[0];
    const sp = t === 'camp' ? SP.TENT : t === 'shelter' ? SP.HUT : t === 'trailhead' ? SP.SIGN : (t === 'peak' || t === 'saddle') ? SP.CAIRN : (t === 'spring' || t === 'water') ? SP.WATER : -1;
    if (sp >= 0) list.push({ x: p[1] + (sp === SP.SIGN ? 6 : 0), y: p[2], sp, rot: hash2(i, 3) * 6.28 });
  }
  if (S.trailStartId != null) { const t = index.trails[S.trailStartId]; if (t && Math.hypot(t.x - x, t.y - y) < 2600) list.push({ x: t.x + 7, y: t.y - 5, sp: SP.SIGN, rot: 0.5 }); }
  return list;
}

// ---------------------------------------------------------------- start menu
let curIsland = 7;
function trailScore(t) { return Math.min(t.len, 20000) / 1000 + (t.hmax - t.hmin) / 250 - (t.road > 600 ? 5 : 0) - (/\b(road|rd|street|st|highway|hwy|avenue|ave)\b/i.test(t.name) ? 12 : 0) + (/trail/i.test(t.name) ? 2 : 0); }
let expCat = 'all', expIsl = -1, expQ = '', expSort = 'rec', expLimit = 36;
const diffDots = (d) => '●'.repeat(d) + '○'.repeat(3 - d);
const starStr = (n) => n ? '★'.repeat(n) + '☆'.repeat(3 - n) : '☆☆☆';
function expCard(e) {
  const c = CATS.find(x => x.id === e.cat), st = S.stars[e.id] || 0;
  return `<button class="exp" data-e="${esc(e.id)}"><span class="ic">${c.icon}</span><b>${esc(e.title)}</b><small>${esc(e.sub)}</small>
    <span class="meta"><span class="st">${starStr(st)}</span><span>${esc(index.islands[e.isl])}</span><span>${diffDots(e.diff)}</span>${(e.mod || []).map(x => `<span class="pill">${esc(x)}</span>`).join('')}</span></button>`;
}
function showStart() {
  S.playing = false; document.exitPointerLock?.();
  $('start').classList.add('on');
  const pts = () => ({ x: S.p.x, y: S.p.y });
  // category chips with counts for the current island filter
  const inIsl = (e) => expIsl < 0 || e.isl === expIsl;
  const cnt = {}; for (const e of catalog) if (inIsl(e)) cnt[e.cat] = (cnt[e.cat] || 0) + 1;
  const total = Object.values(cnt).reduce((a, b) => a + b, 0);
  $('cats').innerHTML = `<button data-c="all" class="${expCat === 'all' ? 'on' : ''}">All <small>${total.toLocaleString()}</small></button>` +
    CATS.filter(c => cnt[c.id]).map(c => `<button data-c="${c.id}" class="${expCat === c.id ? 'on' : ''}" title="${esc(c.blurb)}">${c.icon} ${esc(c.name)} <small>${cnt[c.id].toLocaleString()}</small></button>`).join('');
  $('cats').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; expCat = b.dataset.c; expLimit = 36; showStart(); };
  const icount = index.islands.map((_, i) => catalog.filter(e => e.isl === i).length);
  $('islandTabs').innerHTML = `<button data-i="-1" class="${expIsl < 0 ? 'on' : ''}">All islands</button>` + index.islands.map((n, i) => icount[i] ? `<button data-i="${i}" class="${i === expIsl ? 'on' : ''}">${esc(n)}</button>` : '').join('');
  $('islandTabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; expIsl = +b.dataset.i; expLimit = 36; showStart(); };
  // daily expeditions
  const dk = new Date().toISOString().slice(0, 10), daily = dailyPicks(catalog, dk);
  $('dailyRow').innerHTML = (expCat === 'all' && !expQ && expIsl < 0 && daily.length) ? `<h3>Today's expeditions · ${dk}</h3><div class="trails">${daily.map(expCard).join('')}</div>` : '';
  // list
  let list = catalog.filter(e => inIsl(e) && (expCat === 'all' || e.cat === expCat) && (!expQ || e.search.includes(expQ)));
  const here = pts(), dd = (e) => Math.hypot(e.sx - here.x, e.sy - here.y);
  const score = (e) => (S.stars[e.id] ? 0 : 5) + (e.cat === 'trail' ? 1 : 0) + e.diff * 0.4 + (e.cat === 'summit' ? 0.5 : 0) + (e.ele > 1500 ? 0.5 : 0) + (e.xp || 0) / 200;
  const sorters = { rec: (a, b) => score(b) - score(a) || a.n - b.n, short: (a, b) => (a.par || 0) - (b.par || 0), hard: (a, b) => b.diff - a.diff || (b.par || 0) - (a.par || 0), near: (a, b) => dd(a) - dd(b), stars: (a, b) => (S.stars[a.id] || 0) - (S.stars[b.id] || 0) || a.n - b.n };
  list.sort(sorters[expSort] || sorters.rec);
  $('expCount').textContent = `${list.length.toLocaleString()} expedition${list.length === 1 ? '' : 's'} · ${Object.keys(S.stars).length.toLocaleString()} completed · ${Object.values(S.stars).reduce((a, b) => a + b, 0)} ★`;
  $('trailList').innerHTML = list.slice(0, expLimit).map(expCard).join('') || '<p class="muted">Nothing matches. Try another category or island.</p>';
  $('moreBtn').style.display = list.length > expLimit ? '' : 'none';
  $('moreBtn').onclick = () => { expLimit += 48; showStart(); };
  const click = (e) => { const b = e.target.closest('.exp'); if (b) startExpedition(catById.get(b.dataset.e)); };
  $('trailList').onclick = click; $('dailyRow').onclick = click;
  $('expSearch').oninput = (e) => { expQ = e.target.value.trim().toLowerCase(); expLimit = 36; clearTimeout(showStart.t); showStart.t = setTimeout(() => { const v = $('expSearch').selectionStart; showStart(); const el = $('expSearch'); el.focus(); el.setSelectionRange(v, v); }, 180); };
  $('expSearch').value = expQ; $('expSort').value = expSort; $('expSort').onchange = (e) => { expSort = e.target.value; showStart(); };
  if (hasSave) {
    $('contRow').style.display = '';
    $('contInfo').textContent = `Day ${S.day}, ${index.islands[islandOf(S.p.x, S.p.y)]} · ${S.found.size} places found${S.mission ? ' · ' + S.mission.title : ''}`;
    $('contBtn').onclick = () => beginPlay();
  }
}
// ---------------------------------------------------------------- expeditions (missions)
async function startExpedition(e) {
  if (!e) return;
  if (!hasSave) resetState();
  const P = S.p;
  P.x = e.sx; P.y = e.sy; P.vx = P.vy = 0; S.trailStartId = e.trail ?? null; S.auto = false; $('autoTag').classList.remove('on');
  S.clock = e.hour * 60; S.lamp = false;
  S.force = e.storm ? { rain: e.storm, until: S.day * 1440 + S.clock + 14 * 60 } : null;
  if (e.supplies === 'dry') { S.water = 0; S.hyd = 42; S.tablets = 0; }
  if (e.lamp && S.battery > 5) S.lamp = true;
  if (e.cat === 'camp' || e.cat === 'night') S.hyd = Math.max(S.hyd, 70);
  S.mission = { id: e.id, title: e.title, cat: e.cat, t0: S.day * 1440 + S.clock, par: e.par, limit: e.limit || 0, goal: e.gx != null ? { x: e.gx, y: e.gy, r: e.gr, name: e.goalName } : null, trail: e.trail ?? null, trailBase: e.trail != null ? (S.trails[e.trail] || 0) : 0,
    trailNeed: e.trail != null ? Math.min(e.len * 0.6, e.len - 150) : 0, xp: e.xp, hydMin: S.hyd, foodMin: S.food, hpMin: S.hp, rescues0: S.rescues, diff: e.diff, mods: e.mod || [] };
  S.waypoint = S.mission.goal ? { x: e.gx, y: e.gy, name: e.goalName } : null;
  S.unlocked.add(e.trail != null ? 't' + e.trail : 'x');
  S.unlocked.delete('x');
  hasSave = true;
  await beginPlay(e.trail != null);
  if (S.mission.goal) S.p.yaw = Math.atan2(e.gx - P.x, e.gy - P.y);
  toast('Expedition: ' + e.title, e.sub);
}
const fmtHM = (min) => { const h = Math.floor(min / 60), m = Math.floor(min % 60); return h ? `${h}:${String(m).padStart(2, '0')}` : `${m} min`; };
function missionStatus() {
  const M = S.mission; if (!M) return null;
  const el = S.day * 1440 + S.clock - M.t0;
  let prog = 0, dist = null;
  if (M.goal) { dist = Math.hypot(M.goal.x - S.p.x, M.goal.y - S.p.y); }
  if (M.trail != null) prog = clamp(((S.trails[M.trail] || 0) - M.trailBase) / (M.trailNeed || 1), 0, 1);
  return { el, prog, dist };
}
let missionT = 0;
function missionTick(dt) {
  const M = S.mission; if (!M) return;
  M.hydMin = Math.min(M.hydMin, S.hyd); M.foodMin = Math.min(M.foodMin, S.food); M.hpMin = Math.min(M.hpMin, S.hp);
  missionT += dt; if (missionT < 0.25) return; missionT = 0;
  const st = missionStatus();
  if (M.limit && st.el > M.limit * 60) { toast('Out of time', `${M.title} failed. You can keep exploring.`, true); S.mission = null; S.waypoint = null; return; }
  if ((M.goal && st.dist <= M.goal.r) || (M.trail != null && st.prog >= 1)) completeMission(st);
}
function completeMission(st) {
  const M = S.mission, bonus = [st.el <= M.par * 60, M.hydMin >= 25 && M.foodMin >= 20 && S.rescues === M.rescues0 && M.hpMin >= 35];
  const stars = 1 + (bonus[0] ? 1 : 0) + (bonus[1] ? 1 : 0), prev = S.stars[M.id] || 0;
  S.stars[M.id] = Math.max(prev, stars);
  const xp = Math.round(M.xp * (0.6 + 0.4 * stars) * (prev ? 0.35 : 1)); S.xp += xp;
  S.mission = null; S.waypoint = null; setAuto(false, true);
  // suggestions: nearest unfinished expeditions on this island
  const isl = islandOf(S.p.x, S.p.y);
  const next = catalog.filter(e => e.isl === isl && !S.stars[e.id] && e.id !== M.id).sort((a, b) => Math.hypot(a.sx - S.p.x, a.sy - S.p.y) - Math.hypot(b.sx - S.p.x, b.sy - S.p.y)).slice(0, 4);
  $('doneBody').innerHTML = `<p class="muted">Expedition complete</p><h2>${esc(M.title)}</h2><div class="stars">${starStr(stars)}</div>
    <p>${fmtHM(st.el)} on the clock · par ${fmtHM(M.par * 60)} ${bonus[0] ? '✓' : '✗'}<br>Stayed healthy and hydrated ${bonus[1] ? '✓' : '✗'}<br><b>+${xp} XP</b>${prev ? ' (replay bonus reduced)' : ''}</p>
    <div class="row"><button id="dKeep">Keep exploring</button><button class="alt" id="dMenu">All expeditions</button></div>
    ${next.length ? `<p class="muted" style="margin-top:10px">Nearby next:</p><div class="trails" id="dNext" style="text-align:left">${next.map(expCard).join('')}</div>` : ''}`;
  $('done').classList.add('on'); document.exitPointerLock?.();
  $('dKeep').onclick = () => $('done').classList.remove('on');
  $('dMenu').onclick = () => { $('done').classList.remove('on'); save(); showStart(); };
  if ($('dNext')) $('dNext').onclick = (ev) => { const b = ev.target.closest('.exp'); if (b) { $('done').classList.remove('on'); startExpedition(catById.get(b.dataset.e)); } };
  checkAch(); save();
}
function failMission(why) { if (!S.mission) return; toast('Expedition failed', `${S.mission.title}: ${why}`, true); S.mission = null; S.waypoint = null; }
function drawObjective() {
  const el = $('obj'), M = S.mission;
  if (!M || !S.playing) { el.classList.remove('on'); return; }
  const st = missionStatus(), bonus1 = st.el <= M.par * 60, bonus2 = M.hydMin >= 25 && M.foodMin >= 20 && S.rescues === M.rescues0 && M.hpMin >= 35;
  let line;
  if (M.goal) { const a = Math.atan2(M.goal.x - S.p.x, M.goal.y - S.p.y) * 180 / Math.PI; line = `Reach <b style="font:inherit;color:#fff">${esc(M.goal.name)}</b> · ${fmtKm(st.dist)} ${compass16(a)}`; }
  else line = `Follow the trail · ${Math.round(st.prog * 100)}% done`;
  el.innerHTML = `<b>${esc(M.title)}</b><div class="go">${line}</div><div class="bn"><span>⏱ ${fmtHM(st.el)}${M.limit ? ' / ' + fmtHM(M.limit * 60) : ''}</span><span class="${bonus1 ? 'ok' : ''}">${bonus1 ? '★' : '☆'} par ${fmtHM(M.par * 60)}</span><span class="${bonus2 ? 'ok' : ''}">${bonus2 ? '★' : '☆'} stay healthy</span></div>`;
  el.classList.add('on');
}
async function startAtTrail(i) {
  const t = index.trails[i];
  if (!hasSave) resetState();
  S.p.x = t.x; S.p.y = t.y; S.trailStartId = i;
  S.unlocked.add('t' + i);
  hasSave = true;
  await beginPlay(true);
}
function resetState() {
  Object.assign(S, { clock: 7 * 60, day: 1, hyd: 90, food: 85, stam: 100, warm: 100, hp: 100, water: 2, waterCap: 3, rations: 4, tablets: 4, battery: 100, lamp: false, sick: 0,
    xp: 0, found: new Set(), trails: {}, done: new Set(), unlocked: new Set(), islands: new Set(), dist: 0, lavaDist: 0, rescues: 0, highest: 0, nightsHigh: 0, daysSurvived: 0, foraged: new Set(), waypoint: null, log: [], stars: {}, mission: null, auto: false, force: null });
}
async function beginPlay(faceTrail = false) {
  $('start').classList.remove('on');
  $('loading').style.display = 'flex'; $('loadtxt').textContent = 'Walking to the trailhead…';
  $('loadbar').firstElementChild.style.width = '30%';
  await world.ensureAround(S.p.x, S.p.y, 1);
  $('loadbar').firstElementChild.style.width = '80%';
  // nudge out of water / onto land if needed
  let h = world.heightAt(S.p.x, S.p.y);
  if (h < 0.5) {
    for (let r = 10; r < 600 && h < 0.5; r += 10) for (let a = 0; a < 6.28; a += 0.5) {
      const hh = world.heightAt(S.p.x + Math.cos(a) * r, S.p.y + Math.sin(a) * r);
      if (hh > 0.8) { S.p.x += Math.cos(a) * r; S.p.y += Math.sin(a) * r; h = hh; break; }
    }
  }
  S.p.h = h; S.p.vz = 0;
  if (faceTrail) {
    const n = world.nearestLine(S.p.x, S.p.y, 1, 80);
    if (n) {
      // face along the trail, toward its longer side
      const T = world.getTile(...world.tileOf(S.p.x, S.p.y)), p = n.line.pts;
      let best = null, bd = 0;
      for (let k = 0; k < p.length; k += 2) {
        const d = Math.hypot(T.ox + p[k] - S.p.x, T.oy + p[k + 1] - S.p.y);
        if (d > 25 && d < 120 && d > bd) { bd = d; best = [T.ox + p[k], T.oy + p[k + 1]]; }
      }
      S.p.yaw = best ? Math.atan2(best[0] - S.p.x, best[1] - S.p.y) : n.dir;
    }
  }
  // warm up the near terrain
  for (let k = 0; k < 6; k++) terrain.update(S.p.x, S.p.y, Q[settings.q].ring, 6);
  lines.update(terrain, 6);
  flora.setProps(propsAround(S.p.x, S.p.y));
  flora.NEAR = Q[settings.q].near; flora.FAR = Q[settings.q].far;
  for (let k = 0; k < 40 && flora.update(S.p.x, S.p.y, 30) > 0; k++);
  $('loading').style.display = 'none';
  S.playing = true; S.paused = false;
  propsAt = [S.p.x, S.p.y];
  if (!S.log.length) toast('Aloha!', `You're at the trailhead${S.trailStartId != null ? ' for ' + index.trails[S.trailStartId].name : ''}. Click to look around. Keep an eye on your water.`);
  resize();
  save();
}

// ---------------------------------------------------------------- input
const keys = new Set();
let mouseLocked = false, touchMove = [0, 0], touchRun = false;
function initInput() {
  addEventListener('keydown', (e) => {
    if (!S.playing) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if ($('map').classList.contains('on')) closeMap(); else if ($('journal').classList.contains('on')) $('journal').classList.remove('on'); else togglePause(); return; }
    if (S.paused || anyOverlay()) { if (k === 'm' && $('map').classList.contains('on')) closeMap(); if (k === 'j' && $('journal').classList.contains('on')) $('journal').classList.remove('on'); return; }
    if (S.auto && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) setAuto(false);
    keys.add(k);
    if (k === ' ') e.preventDefault();
    action(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('click', () => {
    if (!S.playing || matchMedia('(pointer:coarse)').matches) return;
    try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { }
  });
  document.addEventListener('pointerlockchange', () => { mouseLocked = document.pointerLockElement === canvas; });
  addEventListener('mousemove', (e) => {
    if (!S.playing || S.paused || anyOverlay()) return;
    if (mouseLocked || dragLook) {
      lastLook = gameTime;
      S.p.yaw += e.movementX * 0.0022 * settings.sens;
      S.p.pitch = clamp(S.p.pitch - e.movementY * 0.0022 * settings.sens * (settings.invY ? -1 : 1), -1.45, 1.35);
    }
  });
  let dragLook = false;
  canvas.addEventListener('mousedown', (e) => { if (e.button === 2 || !document.pointerLockElement) dragLook = !mouseLocked && e.button === 2; });
  addEventListener('mouseup', () => dragLook = false);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // touch
  const touchUI = matchMedia('(pointer:coarse)').matches;
  if (touchUI) $('touch').classList.add('on');
  const stick = $('stick'), knob = stick.firstElementChild;
  let stickId = null, lookId = null, lastLook = null;
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
  const endStick = (e) => { if (e.pointerId === stickId) { stickId = null; touchMove = [0, 0]; knob.style.transform = ''; } };
  stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);
  function moveStick(e) {
    const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const L = Math.min(55, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(a) * L}px,${Math.sin(a) * L}px)`;
    touchMove = [Math.cos(a) * L / 55, -Math.sin(a) * L / 55];
  }
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && lookId === null) { lookId = e.pointerId; lastLook = [e.clientX, e.clientY]; } });
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId || !S.playing) return;
    S.p.yaw += (e.clientX - lastLook[0]) * 0.006 * settings.sens;
    S.p.pitch = clamp(S.p.pitch - (e.clientY - lastLook[1]) * 0.006 * settings.sens * (settings.invY ? -1 : 1), -1.45, 1.35);
    lastLook = [e.clientX, e.clientY];
  });
  addEventListener('pointerup', (e) => { if (e.pointerId === lookId) lookId = null; });
  addEventListener('pointercancel', (e) => { if (e.pointerId === lookId) lookId = null; });
  $('tbtns').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || !S.playing) return;
    const k = b.dataset.k;
    if (k === 'run') { touchRun = !touchRun; b.classList.toggle('on', touchRun); return; }
    if (k === 'jump') { jump(); return; }
    action(k);
  });
}
function anyOverlay() { return ['map', 'journal', 'pause', 'start', 'done'].some(id => $(id).classList.contains('on')); }
function togglePause(force) {
  S.paused = force !== undefined ? force : !S.paused;
  $('pause').classList.toggle('on', S.paused);
  if (S.paused) { document.exitPointerLock?.(); $('perf').textContent = perfText(); }
}
function action(k) {
  if (k === 'e') interact();
  else if (k === 'q') drink();
  else if (k === 'g') eat();
  else if (k === 'f') { S.lamp = !S.lamp && S.battery > 0; toast(S.lamp ? 'Headlamp on' : 'Headlamp off'); }
  else if (k === 'r') rest(false);
  else if (k === 'm') openMap();
  else if (k === 'j') openJournal();
  else if (k === 't') { $('cal').classList.toggle('on'); calKey = ''; drawCalendar(); }
  else if (k === 'c') toggleCamera();
  else if (k === ' ') jump();
  else if (k === 'v') toggleAuto();
  else if (k === 'n') toast(snd.toggle() ? 'Sound on' : 'Sound off');
}
const snd = new Sound();
addEventListener('pointerdown', () => snd.start(), { once: true }); addEventListener('keydown', () => snd.start(), { once: true });
function toggleCamera() { settings.third = !settings.third; toast(settings.third ? 'Third-person camera' : 'First-person camera', 'Press C to switch.'); }
function jump() { S.p.jbuf = 0.14; }   // buffered: fires on the next frame we are (or just were) on the ground
function toggleAuto() { setAuto(!S.auto); }
function setAuto(on, quiet) {
  if (on && !autoHeading(true)) { toast('Auto-hike needs a path', 'Stand near a trail, or set a waypoint on the map (M), then press V.', true); return; }
  S.auto = on; S.p.autoT = 0; $('autoTag').classList.toggle('on', on);
  if (!quiet) toast(on ? 'Auto-hike on' : 'Auto-hike off', on ? 'Your hiker follows the trail, eats, drinks and lights the lamp on its own. Press V or any move key to take over.' : '');
}

// ---------------------------------------------------------------- UI helpers
function toast(title, body = '', warn = false) {
  const d = document.createElement('div'); d.className = 'toast' + (warn ? ' warn' : '');
  d.innerHTML = `<b>${esc(title)}</b>${esc(body)}`;
  $('toasts').prepend(d);
  while ($('toasts').children.length > 4) $('toasts').lastChild.remove();
  setTimeout(() => d.remove(), 6500);
  if (!warn) { S.log.push([S.day, Math.floor(S.clock), title]); if (S.log.length > 60) S.log.shift(); }
}
function initUI() {
  $('resume').onclick = () => togglePause(false);
  $('toMenu').onclick = () => { togglePause(false); save(); showStart(); };
  $('photo').onclick = () => { togglePause(false); S.photo = true; document.querySelectorAll('.hud').forEach(h => h.style.visibility = 'hidden'); toast('Photo mode', 'Press any key to bring the HUD back.'); setTimeout(() => addEventListener('keydown', function f() { S.photo = false; document.querySelectorAll('.hud').forEach(h => h.style.visibility = ''); removeEventListener('keydown', f); }), 300); };
  $('reset').onclick = () => {
    const b = $('reset');
    if (b.dataset.arm) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } hasSave = false; resetState(); togglePause(false); showStart(); b.dataset.arm = ''; b.textContent = 'Reset all progress'; return; }
    b.dataset.arm = '1'; b.textContent = 'Tap again to erase everything';
  };
  $('qSel').value = settings.q; $('sens').value = settings.sens; $('invY').checked = settings.invY;
  $('qSel').onchange = () => { settings.q = +$('qSel').value; flora.NEAR = Q[settings.q].near; flora.FAR = Q[settings.q].far; flora.chunks.clear(); resize(); };
  $('sens').oninput = () => settings.sens = +$('sens').value;
  $('invY').onchange = () => settings.invY = $('invY').checked;
  $('mapClose').onclick = closeMap;
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.overlay').classList.remove('on'));
  addEventListener('resize', resize);
}
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, Q[settings.q].dpr);
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
}

// ---------------------------------------------------------------- environment
function sunState() {
  // simple solar model for latitude 20.6°N, declination ~ +8° (spring)
  const lat = 20.6 * Math.PI / 180, dec = declAt(S.day);
  const H = (S.clock / 60 - 12.4) * 15 * Math.PI / 180;
  const sinE = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  const e = Math.asin(sinE);
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI; // from north, clockwise
  const ce = Math.cos(e);
  return { dir: [ce * Math.sin(az), sinE, -ce * Math.cos(az)], elev: e };
}
function computeEnv(dt) {
  const sun = sunState(); const sd = sun.dir; const L = Math.hypot(...sd); const dir = sd.map(v => v / L);
  const se = Math.sin(sun.elev);
  const day = smooth(-0.08, 0.22, se), golden = 1 - smooth(0.0, 0.35, Math.abs(se)), night = 1 - smooth(-0.18, 0.02, se);
  // weather: wetter on windward rainforest, changes slowly over game time
  const tHours = S.day * 24 + S.clock / 60;
  const lc = world.lcAt(S.p.x, S.p.y);
  const wetZone = lc === LC.WETF || lc === LC.WETLAND ? 0.32 : lc === LC.DRYG || lc === LC.CINDER || lc === LC.LAVA ? -0.25 : 0;
  const base = vnoise(tHours / 5.5, S.p.x / 40000 + S.p.y / 70000) + wetZone + (S.p.h > 2600 ? -0.35 : 0);
  let targetRain = smooth(0.62, 0.85, base);
  if (S.force && S.day * 1440 + S.clock < S.force.until) targetRain = Math.max(targetRain, S.force.rain); else if (S.force) S.force = null;
  env.rain = lerp(env.rain, targetRain, clamp(dt * 0.15, 0, 1));
  env.cloud = clamp(0.05 + base * 0.5 + env.rain * 0.45, 0.05, 0.92);
  const cl = env.cloud, rn = env.rain;
  let sunCol = mix3([1.5, 1.4, 1.24], [1.7, 0.9, 0.48], golden);
  sunCol = sunCol.map(v => v * day * (1 - 0.55 * cl * cl - 0.3 * rn));
  const moon = [0.05, 0.065, 0.1].map(v => v * night);
  let skyAmb = mix3([0.025, 0.035, 0.07], mix3([0.27, 0.38, 0.58], [0.4, 0.33, 0.38], golden), day);
  skyAmb = mix3(skyAmb, skyAmb.map(v => (v + 0.1 * day) * 0.85), rn);
  const gndAmb = mix3([0.01, 0.012, 0.02], [0.2, 0.17, 0.12], day);
  let fog = mix3([0.03, 0.04, 0.075], mix3([0.55, 0.7, 0.88], [0.95, 0.62, 0.45], golden), day);
  fog = mix3(fog, mix3([0.05, 0.055, 0.065], [0.55, 0.58, 0.62], day), rn * 0.85);
  const haze = mix3([0.1, 0.1, 0.14], mix3([1.0, 0.92, 0.78], [1.3, 0.62, 0.32], golden), day);
  const zenith = mix3([0.004, 0.007, 0.02], mix3([0.16, 0.34, 0.72], [0.2, 0.22, 0.4], golden), day);
  // wind: NE trades (from ~60°), stronger on exposed ridges and in storms, calmer under wet forest
  const wN = vnoise(tHours / 2.6 + 11.3, 3.7), wN2 = vnoise(tHours / 0.9 + 5.1, 8.2);
  const ws = Math.max(0.4, 2.2 + wN * 6.8 + clamp(S.p.h / 2300, 0, 1) * 6.5 + env.rain * 4.5 + (lc === LC.WETF ? -1.6 : 0));
  const gust = ws * (1 + 0.5 * Math.max(0, vnoise(gameTime * 0.33, 2.2) - 0.3));
  env.wind = lerp(env.wind, ws, clamp(dt * 0.8, 0, 1)); env.gust = lerp(env.gust, gust, clamp(dt * 1.5, 0, 1));
  env.windFrom = 62 + (wN2 - 0.5) * 70 + env.rain * 18;
  const wf = env.windFrom * Math.PI / 180;
  env.windV = [-Math.sin(wf), Math.cos(wf), env.gust];      // shader space: x east, z = -north
  env.cloudOff[0] -= env.windV[0] * (0.0012 + env.wind * 0.00075) * dt; env.cloudOff[1] -= env.windV[1] * (0.0012 + env.wind * 0.00075) * dt;
  env.humidity = Math.round(clamp(52 + env.cloud * 28 + env.rain * 18 + (lc === LC.WETF ? 8 : lc === LC.LAVA || lc === LC.CINDER ? -14 : 0) - (S.p.h > 2600 ? 12 : 0), 18, 99));
  const fogDen = 0.000011 + rn * 0.00042 + (S.p.h > 600 && S.p.h < 1900 && lc === LC.WETF ? 0.00008 : 0);
  // temperature (°C): lapse rate, day cycle, rain
  const diurnal = Math.sin((S.clock / 60 - 8) / 24 * Math.PI * 2) * 4.2;
  env.temp = 27 - S.p.h * 0.0062 + diurnal - rn * 2.5 - cl * 1.2 - env.wind * 0.12;
  env.wx = rn > 0.55 ? 'Heavy rain' : rn > 0.2 ? 'Light rain' : cl > 0.72 ? 'Overcast' : cl > 0.4 ? 'Partly cloudy' : night > 0.5 ? 'Clear night' : 'Sunny';
  const K = 1.45; // sky radiance compensates for the shared exposure
  Object.assign(env, { dir, sunCol: sunCol.map((v, i) => v + moon[i]), skyAmb, gndAmb, fog: fog.map(v => v * K), haze: haze.map(v => v * K), zenith: zenith.map(v => v * K), fogDen, night, day, golden });
}

// ---------------------------------------------------------------- simulation
let lastLook = -99, catalog = [], catById = new Map(), post = null, sunVisT = 0, avYaw = null, gameTime = 0, lastPoiCheck = 0, lastSave = 0, propsAt = [0, 0], lastHint = {};
const prompt = $('prompt');
let curTrail = null, curLC = 0, slipCooldown = 0;

// ---------------------------------------------------------------- gamepad
let padPrev = {};
function pollPad(dt) {
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null);
  if (!gp) return null;
  const dz = (v) => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
  const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
  const P = S.p, b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
  P.yaw += rx * Math.abs(rx) * 2.6 * settings.sens * dt;
  P.pitch = clamp(P.pitch - ry * Math.abs(ry) * 1.9 * settings.sens * dt * (settings.invY ? -1 : 1), -1.45, 1.35);
  const edge = (i, fn) => { const now = b(i); if (now && !padPrev[i]) fn(); padPrev[i] = now; };
  edge(0, jump); edge(3, toggleCamera); edge(1, () => action('e')); edge(2, () => action('q')); edge(4, () => action('f')); edge(5, () => action('g')); edge(8, () => action('m')); edge(9, () => togglePause());
  return { mx: lx, my: -ly, sprint: b(10) || (gp.buttons[6] && gp.buttons[6].value > 0.4), crouch: b(11), jump: b(0) };
}

// ---------------------------------------------------------------- auto-hike
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function autoHeading(probe) {
  const P = S.p, goal = (S.mission && S.mission.goal) || S.waypoint;
  const cur = P.moving && P.moveAng !== undefined ? P.moveAng : P.yaw;
  const [tx, ty] = world.tileOf(P.x, P.y);
  const gd0 = goal ? Math.hypot(goal.x - P.x, goal.y - P.y) : 0;
  if (goal && gd0 < Math.max(25, (S.mission?.goal?.r || 30) * 0.8)) { if (!probe) { toast('Arrived', goal.name || 'Waypoint reached.'); S.waypoint = S.mission ? S.waypoint : null; } return null; }
  let best = null, bs = -1e9, nd = 1e9, nv = null;
  for (let iy = -1; iy <= 1; iy++) for (let ix = -1; ix <= 1; ix++) {
    const T = world.getTile(tx + ix, ty + iy); if (!T) continue;
    for (const ln of T.lines) {
      if (ln.kind > 1) continue;
      const pts = ln.pts, kb = ln.kind === 0 ? 0 : -6, mb = S.mission && S.mission.trail != null && ln.trail === S.mission.trail ? 10 : 0;
      for (let k = 0; k < pts.length; k += 2) {
        const X = T.ox + pts[k], Y = T.oy + pts[k + 1], dx = X - P.x, dy = Y - P.y, d = Math.hypot(dx, dy);
        if (d < nd) { nd = d; nv = [dx, dy]; }
        if (d < 14 || d > 55) continue;
        const da = Math.abs(angDiff(Math.atan2(dx, dy), cur));
        if (da > (goal ? 1.55 : 1.0)) continue;
        let sc = d * 0.3 - da * 14 + kb + mb;
        if (goal) sc += (gd0 - Math.hypot(goal.x - X, goal.y - Y)) * 0.35;
        if (sc > bs) { bs = sc; best = Math.atan2(dx, dy); }
      }
    }
  }
  // only follow a path that actually leads somewhere useful
  if (best != null && nd < 60) return best;
  if (goal) {
    // cross-country toward the goal, steering around steep ground and water
    const base = Math.atan2(goal.x - P.x, goal.y - P.y), h0 = world.heightAt(P.x, P.y);
    let bb = null, bc = 1e9;
    for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3]) {
      const a = base + off, x = P.x + Math.sin(a) * 7, y = P.y + Math.cos(a) * 7; if (!world.hasTile(x, y)) continue;
      const h = world.heightAt(x, y); if (h < 0.6) continue;
      const gr = Math.abs(h - h0) / 7, c = Math.abs(off) * 0.9 + Math.max(0, gr - 0.45) * 7;
      if (c < bc) { bc = c; bb = a; }
    }
    if (bb != null && bc < 6) return bb;
  }
  if (nv && nd > 3 && nd < 60) return Math.atan2(nv[0], nv[1]);
  return null;
}
let upkeepT = 0;
function autoUpkeep() {
  upkeepT += 0.12; if (upkeepT < 1.2) return; upkeepT = 0;
  if (S.hyd < 40 && S.water > 0.05) drink();
  if (S.food < 32 && S.rations > 0) eat();
  if (env.night > 0.5 && !S.lamp && S.battery > 0) { S.lamp = true; toast('Headlamp on'); }
  if (ctxAction && (ctxAction.k === 'water' || (ctxAction.k === 'stream' && S.tablets > 0)) && S.water < S.waterCap * 0.7) interact();
  if (S.hp < 28 || (S.hyd < 12 && S.water < 0.05)) { setAuto(false, true); toast('Auto-hike stopped', S.hp < 28 ? 'You are hurt. Take over.' : 'Out of water. Take over and find a spring.', true); }
}
function step(dt) {
  const P = S.p;
  const fwd = [Math.sin(P.yaw), Math.cos(P.yaw)], right = [Math.cos(P.yaw), -Math.sin(P.yaw)];
  let mx = 0, my = 0;
  if (keys.has('w') || keys.has('arrowup')) my += 1; if (keys.has('s') || keys.has('arrowdown')) my -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1; if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  mx += touchMove[0]; my += touchMove[1];
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  // ---- gamepad (left stick move, right stick look, A jump, LT/L3 sprint, Y camera, X crouch)
  const pad = pollPad(dt);
  if (pad) { mx += pad.mx; my += pad.my; const l2 = Math.hypot(mx, my); if (l2 > 1) { mx /= l2; my /= l2; } }
  // ---- auto-hike: the hiker picks its own heading along the trail / toward the goal and looks after itself
  let autoDir = null;
  if (S.auto) {
    P.autoT = (P.autoT || 0) - dt;
    if (P.autoT <= 0) { P.autoT = 0.12; P.autoH = autoHeading(); autoUpkeep(); }
    if (P.autoH == null) { setAuto(false, true); toast('Auto-hike stopped', 'End of the path. Take over, or set a new waypoint (M).'); }
    else {
      P.autoYaw = P.autoYaw ?? P.autoH;
      P.autoYaw += Math.atan2(Math.sin(P.autoH - P.autoYaw), Math.cos(P.autoH - P.autoYaw)) * Math.min(1, dt * 7);
      autoDir = [Math.sin(P.autoYaw), Math.cos(P.autoYaw)];
      // the camera drifts to look ahead unless the player is looking around
      if (gameTime - lastLook > 2.5) { P.yaw += Math.atan2(Math.sin(P.autoYaw - P.yaw), Math.cos(P.autoYaw - P.yaw)) * Math.min(1, dt * 2.2); P.pitch += (-0.06 - P.pitch) * Math.min(1, dt * 1.5); }
    }
  }
  let wantsMove = Math.hypot(mx, my) > 0.05 || !!autoDir;
  if (P.winded && S.stam > 25) P.winded = false;
  if (S.stam <= 1) P.winded = true;
  P.crouch = (keys.has('x') || keys.has('control') || (pad && pad.crouch)) && !P.swim;
  if (S.auto) { if (P.autoRun && S.stam < 35) P.autoRun = false; else if (!P.autoRun && S.stam > 75) P.autoRun = S.mission && S.mission.limit > 0 ? true : false; }
  else P.autoRun = false;
  const running = wantsMove && (keys.has('shift') || touchRun || (pad && pad.sprint) || (S.auto && P.autoRun)) && !P.winded && S.stam > 4 && !P.swim && !P.crouch;
  // terrain + trail speed factors
  curLC = world.lcAt(P.x, P.y);
  const nl = world.nearestLine(P.x, P.y, 3, 7);
  const onTrail = nl && nl.line.kind === 0 && nl.d < 3.2, onRoad = nl && nl.line.kind === 1 && nl.d < 6;
  curTrail = onTrail ? nl.line : (nl && nl.line.kind === 0 && nl.d < 7 ? nl.line : null);
  const LCF = { [LC.WETF]: 0.58, [LC.DRYF]: 0.78, [LC.SCRUB]: 0.74, [LC.LAVA]: 0.62, [LC.CINDER]: 0.8, [LC.SAND]: 0.72, [LC.WETLAND]: 0.5, [LC.ALPINE]: 0.85, [LC.ROCK]: 0.75, [LC.ORCHARD]: 0.85 };
  let terrainF = onTrail ? 1.15 : onRoad ? 1.1 : (LCF[curLC] || 0.95);
  if (!onTrail && !onRoad && env.rain > 0.3) terrainF *= 0.9;
  let speed = (running ? 8.2 : P.crouch ? 2.4 : 4.6) * terrainF * (S.hp < 25 ? 0.7 : 1) * (S.food < 5 ? 0.75 : 1) * (P.winded ? 0.8 : 1);
  if (P.swim) speed = 1.7;
  // teleports (fast travel, trail start) reset momentum and the smoothed camera
  if (Math.hypot(P.x - P.lastX, P.y - P.lastY) > 15) { P.vx = P.vy = 0; P.ch = P.h; P.sx = P.x; P.sy = P.y; P.sh = P.h; }
  // desired velocity: input direction scaled by speed and by the grade ahead (uphill slows, steep downhill brakes)
  let dirx = fwd[0] * my + right[0] * mx, diry = fwd[1] * my + right[1] * mx;
  if (autoDir) { dirx = autoDir[0]; diry = autoDir[1]; }
  let tvx = 0, tvy = 0, grade = 0;
  if (wantsMove) {
    const dl = Math.hypot(dirx, diry) || 1, ux = dirx / dl, uy = diry / dl, mag = Math.min(1, dl);
    const h0 = world.heightAt(P.x, P.y), h1 = world.heightAt(P.x + ux * 3, P.y + uy * 3);
    grade = (h1 - h0) / 3;
    let f = grade > 0 ? 1 / (1 + grade * 2.0) : 1 / (1 + Math.max(0, -grade - 0.35) * 1.2);
    if (P.swim) f = 1;
    tvx = ux * speed * f * mag; tvy = uy * speed * f * mag;
  }
  // acceleration: snappy on the ground, floaty in the air, slippery when wet or on loose ground
  const slick = (env.rain > 0.4 ? 0.8 : 1) * (curLC === LC.CINDER || curLC === LC.SAND ? 0.85 : 1);
  const accel = (P.ground || P.swim ? (wantsMove ? 30 : 38) * slick : 7), ddx = tvx - P.vx, ddy = tvy - P.vy, dl2 = Math.hypot(ddx, ddy), mxd = accel * dt;
  if (dl2 > mxd) { P.vx += ddx / dl2 * mxd; P.vy += ddy / dl2 * mxd; } else { P.vx = tvx; P.vy = tvy; }
  let spd = Math.hypot(P.vx, P.vy);
  if (spd > 0.03) {
    const dx = P.vx * dt, dy = P.vy * dt, d = Math.hypot(dx, dy);
    const h0 = world.heightAt(P.x, P.y), hh = world.heightAt(P.x + dx * 4, P.y + dy * 4), gr = (hh - h0) / (d * 4 || 1);
    if (gr > 1.15 && !P.swim && P.ground) {
      // too steep: slide along the contour instead of walking into the wall
      const tryDir = (sx, sy) => (world.heightAt(P.x + sx * 4, P.y + sy * 4) - h0) / (Math.hypot(sx, sy) * 4 || 1);
      const n = [-dy, dx], g1 = tryDir(n[0], n[1]), g2 = tryDir(-n[0], -n[1]);
      if (g1 < 0.9 || g2 < 0.9) { const sg = g1 < g2 ? 1 : -1; P.x += n[0] * sg * 0.6; P.y += n[1] * sg * 0.6; }
      P.vx *= 0.5; P.vy *= 0.5;
      hint('steep', 'Too steep to climb here. Find the trail or a gentler line.');
    } else if (world.hasTile(P.x + dx, P.y + dy)) {
      P.x += dx; P.y += dy;
      P.moveAng = Math.atan2(P.vx, P.vy);
      const moved = d;
      S.dist += moved;
      if (curLC === LC.LAVA) S.lavaDist += moved;
      if (curTrail && curTrail.trail >= 0 && onTrail) {
        const id = curTrail.trail; S.trails[id] = (S.trails[id] || 0) + moved;
        const t = index.trails[id];
        if (!S.done.has(id) && t && S.trails[id] >= Math.min(t.len * 0.6, t.len - 150)) {
          S.done.add(id); const xp = Math.round(40 + t.len / 60); S.xp += xp;
          toast('Trail completed', `${t.name} · +${xp} XP`); checkAch();
        }
      }
      // risky steep descents off-trail
      slipCooldown -= dt;
      if (!onTrail && gr < -0.9 && slipCooldown <= 0 && Math.random() < dt * (env.rain > 0.3 ? 0.9 : 0.4)) {
        slipCooldown = 4; S.hp -= 6 + Math.random() * 6; toast('You slipped', 'Steep, loose ground. Slow down or stay on the trail.', true);
      }
    } else { P.vx = P.vy = 0; spd = 0; }
  }
  P.lastX = P.x; P.lastY = P.y;
  const moving = wantsMove;
  // vertical: coyote time + jump buffering + variable jump height
  const g = world.heightAt(P.x, P.y);
  P.swim = g < -1.1;
  const floorH = P.swim ? -1.25 : g;
  P.coyote = P.ground ? 0.12 : P.coyote - dt; P.jbuf -= dt;
  if (P.jbuf > 0 && (P.ground || P.coyote > 0) && !P.swim && S.stam > 8) {
    P.vz = P.crouch ? 3.6 : 5.0; P.ground = false; P.coyote = 0; P.jbuf = 0; S.stam -= 6; P.jumping = true;
  }
  if (!P.ground) {
    if (P.jumping && P.vz > 1.5 && !keys.has(' ') && !(pad && pad.jump)) P.vz *= Math.max(0, 1 - 9 * dt);   // release early = short hop
    P.vz -= 9.8 * dt; P.h += P.vz * dt;
    if (P.h <= floorH) {
      const fall = -P.vz;
      if (fall > 11 && !P.swim) { S.hp -= (fall - 11) * 4; toast('Hard landing', 'That hurt.', true); }
      if (fall > 2.5) P.dip = Math.min(0.4, fall * 0.045);
      P.h = floorH; P.vz = 0; P.ground = true; P.jumping = false;
    }
  } else {
    if (floorH < P.h - 2.5 && !P.swim) { P.ground = false; P.vz = 0; P.jumping = false; }
    else P.h = floorH;
  }
  // footfall phase follows actual ground speed (stride is longer when running)
  P.bob += P.ground ? dt * spd * (running ? 1.35 : 1.8) : 0;
  P.run = running; P.moving = spd > 0.5; P.spd = spd;
  P.runK += ((running ? 1 : 0) - P.runK) * Math.min(1, dt * 5);
  P.dip *= Math.max(0, 1 - dt * 7);
  // ---- time & survival (rates per game hour)
  const gm = dt * TIMESCALE / 60;              // game minutes elapsed
  advanceClock(gm);
  const gh = gm / 60;
  const exert = (moving ? 1 : 0) + (running ? 1.6 : 0) + Math.max(0, grade) * 3 + (P.swim ? 1.5 : 0);
  const heat = Math.max(0, env.temp - 24) * 0.9 * (env.day > 0.5 && env.cloud < 0.6 ? 1 : 0.4);
  const sickF = S.sick > 0 ? 1.7 : 1;
  S.hyd -= (3.2 + exert * 3.6 + heat) * sickF * gh;
  S.food -= (2.4 + exert * 2.6 + (env.temp < 8 ? 2 : 0)) * gh;
  if (running) S.stam -= 13 * dt; else S.stam += (moving ? 6 : 14) * (S.food > 15 ? 1 : 0.4) * (S.sick > 0 ? 0.5 : 1) * dt;
  if (moving && grade > 0.25) S.stam -= grade * 4 * dt;
  const cold = env.temp < 13 ? (13 - env.temp) * (1 + env.rain * 0.8) * (moving ? 0.75 : 1) * (P.swim ? 2.5 : 1) : -12;
  S.warm -= cold * 1.25 * gh;
  if (P.swim) S.warm -= 6 * gh;
  let dmg = 0;
  if (S.hyd <= 0) dmg += 14; if (S.food <= 0) dmg += 7; if (S.warm <= 0) dmg += 18;
  if (P.swim && g < -30) { dmg += 25; hint('current', 'Strong current out here. Swim back toward shore!', true); }
  if (dmg) S.hp -= dmg * gh; else if (S.hyd > 30 && S.food > 25 && S.warm > 35) S.hp += 4 * gh;
  if (S.sick > 0) S.sick -= gm;
  if (S.lamp) { S.battery -= gm * 0.1; if (S.battery <= 0) { S.battery = 0; S.lamp = false; toast('Headlamp died', 'Rest at a shelter or trailhead to recharge.', true); } }
  for (const k of ['hyd', 'food', 'stam', 'warm', 'hp']) S[k] = clamp(S[k], 0, 100);
  // warnings
  if (S.hyd < 20) hint('thirst', 'You are getting dehydrated. Drink (Q) or find water.', true);
  if (S.food < 15) hint('hunger', 'Low energy. Eat a ration (G) or forage in forests (E).', true);
  if (S.warm < 30) hint('cold', `It's ${Math.round(env.temp)}°C. Get lower, or rest at a camp to warm up.`, true);
  if (env.night > 0.6 && !S.lamp && S.battery > 0) hint('dark', 'It\'s getting dark. Press F for your headlamp.');
  if (S.hp <= 0) rescue();
  missionTick(dt);
  snd.update(dt, { wind: (env.wind || 0) * 3.6, gust: (env.gust || 0) * 3.6, rain: env.rain || 0, night: env.night || 0, moving: P.moving, ground: P.ground, run: P.run, swim: P.swim > 0.3, wet: env.rain > 0.4, high: P.y > 0 && world.heightAt(P.x, P.y) > 2200 });
  // discoveries
  lastPoiCheck += dt;
  if (lastPoiCheck > 0.25) { lastPoiCheck = 0; checkPois(); }
  S.highest = Math.max(S.highest, P.h);
  S.islands.add(islandOf(P.x, P.y));
  lastSave += dt; if (lastSave > 30) { lastSave = 0; save(); }
  if (Math.hypot(P.x - propsAt[0], P.y - propsAt[1]) > 600) { propsAt = [P.x, P.y]; flora.setProps(propsAround(P.x, P.y)); }
}
function advanceClock(gm) {
  S.clock += gm;
  while (S.clock >= 1440) { S.clock -= 1440; S.day++; S.daysSurvived++; checkAch(); }
}
const hintAt = {};
function hint(k, msg, warn = false) {
  const now = performance.now();
  if (hintAt[k] && now - hintAt[k] < 45000) return;
  hintAt[k] = now; toast(warn ? 'Careful' : 'Tip', msg, warn);
}
let ctxAction = null;
function checkPois() {
  const P = S.p;
  ctxAction = null;
  const near = poisNear(P.x, P.y, 260);
  for (const [i, d] of near) {
    const p = index.pois[i], t = POI[p[0]]; if (!t) continue;
    if (d < t.r && !S.found.has(i)) {
      S.found.add(i);
      const xp = Math.round(t.xp + (p[0] === 'peak' ? p[4] / 50 : 0)); S.xp += xp;
      if (['camp', 'shelter', 'trailhead'].includes(p[0])) S.unlocked.add('p' + i);
      toast('Discovered: ' + poiName(i), `${t.name}${p[0] === 'peak' ? '' : ''} · +${xp} XP${['camp', 'shelter', 'trailhead'].includes(p[0]) ? ' · fast travel unlocked' : ''}`);
      checkAch();
    }
  }
  // context action: water source > rest spot > stream > forage
  const water = near.find(([i, d]) => ['spring', 'water'].includes(index.pois[i][0]) && d < 18);
  const restSpot = near.find(([i, d]) => ['camp', 'shelter'].includes(index.pois[i][0]) && d < 30);
  const stream = world.nearestLine(P.x, P.y, 4, 6);
  if (water) ctxAction = { k: 'water', i: water[0], label: `Refill and drink at ${poiName(water[0])}` };
  else if (restSpot) ctxAction = { k: 'rest', i: restSpot[0], label: `Rest at ${poiName(restSpot[0])}` };
  else if (stream && stream.d < 5) ctxAction = { k: 'stream', label: S.tablets > 0 ? `Fill bottles from ${stream.line.name || 'the stream'} (uses a purification tablet)` : `Fill from ${stream.line.name || 'the stream'} untreated (risky)` };
  else if ([LC.WETF, LC.DRYF, LC.ORCHARD, LC.ALPINE].includes(curLC)) {
    const cell = Math.floor(P.x / 250) + ',' + Math.floor(P.y / 250);
    if (!S.foraged.has(cell)) ctxAction = { k: 'forage', cell, label: 'Forage for fruit' };
  }
  if (ctxAction) { prompt.style.display = 'block'; prompt.innerHTML = `<kbd>E</kbd>${esc(ctxAction.label)}`; }
  else prompt.style.display = 'none';
}
function interact() {
  checkPois();
  const a = ctxAction; if (!a) { toast('Nothing to use here', 'Look for springs, streams, camps or fruit trees.'); return; }
  if (a.k === 'water') {
    const need = 100 - S.hyd; S.hyd = 100; S.water = S.waterCap;
    toast('Fresh water', `Bottles full (${S.waterCap.toFixed(1)} L).${need > 30 ? ' That felt good.' : ''}`);
  } else if (a.k === 'stream') {
    if (S.tablets > 0) { S.tablets--; S.water = S.waterCap; toast('Bottles filled', `Treated with a tablet. ${S.tablets} left.`); }
    else {
      S.water = S.waterCap;
      if (Math.random() < 0.35) { S.sick = 360; toast('Stomach trouble', 'Untreated stream water made you ill. Hawaiian streams can carry leptospirosis. Rest and drink clean water.', true); }
      else toast('Bottles filled', 'Untreated. You got lucky this time.');
    }
  } else if (a.k === 'rest') rest(true, a.i);
  else if (a.k === 'forage') {
    S.foraged.add(a.cell); S.clock += 10;
    const h = S.p.h, r = Math.random();
    let fruit = null;
    if (curLC === LC.ALPINE && h > 1200 && r < 0.6) fruit = ['ʻōhelo berries', 12];
    else if (curLC === LC.WETF && r < 0.65) fruit = ['strawberry guava', 14];
    else if (curLC === LC.DRYF && r < 0.45) fruit = ['common guava', 12];
    else if (curLC === LC.ORCHARD && r < 0.85) fruit = ['mango', 20];
    if (fruit) { S.food = Math.min(100, S.food + fruit[1]); S.hyd = Math.min(100, S.hyd + 3); toast('Found ' + fruit[0], `+${fruit[1]} energy`); }
    else toast('Nothing ripe here', 'Try another patch of forest.');
  }
}
function drink() {
  if (S.water < 0.05) { toast('Bottles are empty', 'Find a spring, a tap or a stream.', true); return; }
  if (S.hyd > 97) { toast('Not thirsty right now'); return; }
  const amt = Math.min(0.25, S.water); S.water -= amt; S.hyd = Math.min(100, S.hyd + amt * 60);
  toast('Drank ' + Math.round(amt * 1000) + ' ml', `${S.water.toFixed(2)} L left`);
}
function eat() {
  if (S.rations <= 0) { toast('No rations left', 'Forage in forests (E) or reach a trailhead to resupply.', true); return; }
  if (S.food > 92) { toast('Not hungry right now'); return; }
  S.rations--; S.food = Math.min(100, S.food + 32); toast('Ate a trail ration', `${S.rations} left`);
}
function rest(atSpot, poiI) {
  const P = S.p;
  const spot = atSpot ? index.pois[poiI] : null;
  const night = S.clock > 18.5 * 60 || S.clock < 6 * 60;
  let hours = night ? ((30.5 * 60 - S.clock) % 1440) / 60 : 2;
  if (!atSpot && night && env.temp < 10) { toast('Too cold to sleep out here', 'Find a camp or shelter, or descend.', true); hours = 1; }
  const before = S.day;
  advanceClock(hours * 60);
  S.hyd -= hours * (atSpot ? 1.6 : 2.4); S.food -= hours * 1.6;
  S.stam = 100;
  if (atSpot) { S.warm = 100; S.hp = Math.min(100, S.hp + hours * 5); }
  else { S.hp = Math.min(100, S.hp + hours * 2.5); if (env.temp > 12) S.warm = Math.min(100, S.warm + 30); else S.warm -= hours * 4; }
  if (atSpot && (spot[0] === 'shelter')) { S.battery = 100; }
  if (S.sick > 0) S.sick = Math.max(0, S.sick - hours * 60);
  if (atSpot && night && P.h > 1500) { S.nightsHigh++; }
  for (const k of ['hyd', 'food', 'warm', 'hp']) S[k] = clamp(S[k], 0, 100);
  toast(atSpot ? 'Rested at ' + poiName(poiI) : 'Rested', `${hours.toFixed(1)} hours passed${S.day > before ? ' · Day ' + S.day : ''}.`);
  checkAch(); save();
}
function rescue() {
  S.rescues++;
  if (S.mission) failMission('you needed a rescue');
  setAuto(false, true);
  // nearest unlocked point
  let best = null, bd = 1e18;
  for (const u of S.unlocked) { const pt = unlockPos(u); if (!pt) continue; const d = Math.hypot(pt.x - S.p.x, pt.y - S.p.y); if (d < bd) { bd = d; best = pt; } }
  if (best) { S.p.x = best.x; S.p.y = best.y; S.p.ground = false; S.p.vz = 0; S.p.h = world.heightAt(best.x, best.y) + 1; }
  advanceClock(8 * 60);
  Object.assign(S, { hp: 55, hyd: 70, food: 60, warm: 80, stam: 100, sick: 0 });
  S.rations = Math.floor(S.rations / 2);
  toast('Rescued', `A ranger found you and brought you to ${best ? best.name : 'safety'}. Half your rations are gone.`, true);
  world.ensureAround(S.p.x, S.p.y, 1);
  save();
}
function unlockPos(u) {
  if (u[0] === 't') { const t = index.trails[+u.slice(1)]; return t ? { x: t.x, y: t.y, name: t.name + ' trailhead', isl: t.isl } : null; }
  const p = index.pois[+u.slice(1)]; return p ? { x: p[1], y: p[2], name: poiName(+u.slice(1)), isl: p[5] } : null;
}

// ---------------------------------------------------------------- achievements & journal
const ACH = [
  ['first', 'First steps', 'Complete any named trail', () => S.done.size >= 1],
  ['falls', 'Waterfall chaser', 'Find 5 waterfalls', () => countFound('waterfall') >= 5],
  ['summit', 'Summit seeker', 'Stand above 1,000 m', () => S.highest >= 1000],
  ['cloud', 'Cloud sleeper', 'Spend a night at a camp above 1,500 m', () => S.nightsHigh >= 1],
  ['lava', 'Lava walker', 'Walk 2 km across lava fields', () => S.lavaDist >= 2000],
  ['mk', 'Above the clouds', 'Climb above 3,500 m on Hawaiʻi Island', () => S.highest >= 3500],
  ['hop', 'Island hopper', 'Hike on 3 different islands', () => S.islands.size >= 3],
  ['five', 'Trail collector', 'Complete 5 named trails', () => S.done.size >= 5],
  ['fifty', 'Explorer', 'Discover 50 places', () => S.found.size >= 50],
  ['days', 'Survivor', 'Survive 3 days', () => S.daysSurvived >= 3],
  ['far', 'Long haul', 'Hike 50 km in total', () => S.dist >= 50000],
];
const achDone = new Set();
function countFound(type) { let n = 0; for (const i of S.found) if (index.pois[i] && index.pois[i][0] === type) n++; return n; }
function checkAch() {
  for (const [id, name, , test] of ACH) if (!achDone.has(id) && test()) { achDone.add(id); if (S.playing) { S.xp += 60; toast('Achievement: ' + name, '+60 XP'); } }
}
function rankOf(xp) { let r = RANKS[0], next = null; for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } return { r, next }; }
function openJournal() {
  document.exitPointerLock?.();
  checkAch();
  const { r, next } = rankOf(S.xp);
  const pct = next ? (S.xp - r[0]) / (next[0] - r[0]) * 100 : 100;
  const types = ['peak', 'waterfall', 'spring', 'camp', 'view', 'cave', 'volcano', 'beach', 'heritage'];
  const totals = {}; index.pois.forEach(p => totals[p[0]] = (totals[p[0]] || 0) + 1);
  const done = [...S.done].map(i => index.trails[i]).filter(Boolean);
  const inProg = Object.entries(S.trails).filter(([i]) => !S.done.has(+i)).map(([i, m]) => [index.trails[+i], m]).filter(x => x[0]).sort((a, b) => b[1] / b[0].len - a[1] / a[0].len).slice(0, 5);
  $('jBody').innerHTML = `
    <h2>Field journal</h2>
    <div class="grid2">
      <div>
        <div class="muted" style="font-size:13px">Rank</div>
        <div class="rank">${esc(r[1])}</div>
        <div class="xpbar"><i style="width:${pct.toFixed(0)}%"></i></div>
        <div class="muted" style="font-size:13px">${S.xp.toLocaleString()} XP${next ? ' · ' + (next[0] - S.xp).toLocaleString() + ' to ' + esc(next[1]) : ''}</div>
        <h2 style="margin-top:18px;font-size:18px">Trail log</h2>
        <div class="kv"><span>Distance hiked</span><span>${fmtKm(S.dist)}</span></div>
        <div class="kv"><span>Highest point</span><span>${Math.round(S.highest).toLocaleString()} m</span></div>
        <div class="kv"><span>Days on the trail</span><span>${S.day}</span></div>
        <div class="kv"><span>Islands hiked</span><span>${[...S.islands].map(i => esc(index.islands[i])).join(', ') || '—'}</span></div>
        <div class="kv"><span>Rescues</span><span>${S.rescues}</span></div>
        ${types.map(t => `<div class="kv"><span>${esc(POI[t].name)}s found</span><span>${countFound(t)} / ${totals[t] || 0}</span></div>`).join('')}
      </div>
      <div>
        <h2 style="font-size:18px">Achievements</h2>
        ${ACH.map(([id, name, desc]) => `<div class="ach ${achDone.has(id) ? 'done' : ''}"><i></i><div><b>${esc(name)}</b><br><span class="muted">${esc(desc)}</span></div></div>`).join('')}
        <h2 style="font-size:18px;margin-top:16px">Trails completed (${done.length})</h2>
        ${done.length ? done.map(t => `<div class="kv"><span>${esc(t.name)}</span><span>${fmtKm(t.len)}</span></div>`).join('') : '<p class="muted">None yet. Walk most of a named trail to complete it.</p>'}
        ${inProg.length ? '<h2 style="font-size:16px;margin-top:12px">In progress</h2>' + inProg.map(([t, m]) => `<div class="kv"><span>${esc(t.name)}</span><span>${Math.min(99, Math.round(m / (t.len * 0.6) * 100))}%</span></div>`).join('') : ''}
      </div>
    </div>`;
  $('journal').classList.add('on');
}

// ---------------------------------------------------------------- map
let mapBase = null, mapPaths = null, mapView = { cx: 0, cy: 0, z: 0.02 }, mapSel = null;
function buildMapBase() {
  const W = world.ovLW, H = world.ovLH;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(W, H);
  const hs = world.ovHeights, OW = world.ovW;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const h = hs[j * OW + i], k = ((H - 1 - j) * W + i) * 4;
    if (h <= 0) {
      const d = Math.min(1, -h / 60);
      img.data[k] = 14 + 30 * (1 - d); img.data[k + 1] = 40 + 70 * (1 - d); img.data[k + 2] = 58 + 60 * (1 - d); img.data[k + 3] = 255; continue;
    }
    const dzx = hs[j * OW + Math.min(OW - 1, i + 1)] - hs[j * OW + Math.max(0, i - 1)];
    const dzy = hs[Math.min(world.ovH - 1, j + 1) * OW + i] - hs[Math.max(0, j - 1) * OW + i];
    const shade = clamp(0.78 + (-dzx * 0.6 + dzy * 0.6) / 500 * 2.2, 0.35, 1.3);
    const lc = world.ovLC[j * W + i]; const pc = PALETTE[lc] || PALETTE[4];
    const lift = 1.9;
    img.data[k] = clamp(pc[0] * 255 * lift * shade, 0, 255); img.data[k + 1] = clamp(pc[1] * 255 * lift * shade, 0, 255); img.data[k + 2] = clamp(pc[2] * 255 * lift * shade, 0, 255); img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // trails & roads as vector paths in 10 m units (x east, y north from X0,Y0)
  const dv = new DataView(mapLines); const n = dv.getUint32(4, true); let o = 8;
  const paths = [new Path2D(), new Path2D()];
  for (let i = 0; i < n; i++) {
    const kind = dv.getUint8(o), np = dv.getUint16(o + 2, true); o += 4;
    const p = paths[kind];
    for (let j = 0; j < np; j++) {
      const x = dv.getUint16(o, true), y = dv.getUint16(o + 2, true); o += 4;
      j ? p.lineTo(x, y) : p.moveTo(x, y);
    }
  }
  mapPaths = paths;
  const big = c;
  mapBase = big;
  $('legend').innerHTML = ['trailhead', 'camp', 'shelter', 'spring', 'peak', 'waterfall', 'view', 'volcano'].map(t => `<span><i style="background:${POI[t].col};box-shadow:0 0 0 1px #8a7d66"></i>${esc(POI[t].name)}</span>`).join('') + '<span><i style="background:#c8432b"></i>Trail</span><span><i style="background:#fffaf0"></i>Road</span>';
  const mc = $('mapCanvas');
  let drag = null, pinch = null; const pts = new Map();
  mc.addEventListener('pointerdown', (e) => { mc.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
  mc.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b2] = [...pts.values()]; const d = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
      if (pinch) mapView.z = clamp(mapView.z * d / pinch, 0.0012, 0.6); pinch = d; drawMap(); return;
    }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    if (drag) drag.moved += Math.abs(dx) + Math.abs(dy);
    mapView.cx -= dx / mapView.z; mapView.cy += dy / mapView.z; drawMap();
  });
  const up = (e) => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (drag && drag.moved < 6 && e.type === 'pointerup') mapClick(e.clientX, e.clientY);
    drag = null;
  };
  mc.addEventListener('pointerup', up); mc.addEventListener('pointercancel', up);
  mc.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = mc.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
    const wx = mapView.cx + mx / mapView.z, wy = mapView.cy - my / mapView.z;
    mapView.z = clamp(mapView.z * Math.exp(-e.deltaY * 0.0015), 0.0012, 0.6);
    mapView.cx = wx - mx / mapView.z; mapView.cy = wy + my / mapView.z; drawMap();
  }, { passive: false });
}
function openMap() {
  document.exitPointerLock?.();
  $('map').classList.add('on');
  mapView.cx = S.p.x; mapView.cy = S.p.y; mapView.z = 0.014;
  mapSel = null; $('mapSel').innerHTML = '';
  drawMap();
}
function closeMap() { $('map').classList.remove('on'); }
function mapPoints() {
  // visible markers: unlocked travel points, discovered POIs, and undiscovered non-secret POIs
  const out = [];
  index.pois.forEach((p, i) => {
    const found = S.found.has(i);
    if (!found && HIDDEN_UNTIL_FOUND.has(p[0])) return;
    if (!found && !['peak', 'camp', 'shelter', 'trailhead', 'spring', 'volcano', 'water'].includes(p[0])) return;
    if (!found && p[0] === 'peak' && !p[3]) return;
    out.push({ x: p[1], y: p[2], col: POI[p[0]]?.col || '#fff', found, i, unlock: S.unlocked.has('p' + i), type: p[0] });
  });
  for (const u of S.unlocked) if (u[0] === 't') { const pt = unlockPos(u); if (pt) out.push({ x: pt.x, y: pt.y, col: '#9fe870', found: true, t: +u.slice(1), unlock: true, type: 'trailhead' }); }
  return out;
}
function drawMap() {
  const mc = $('mapCanvas'), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = mc.clientWidth, H = mc.clientHeight;
  if (mc.width !== Math.round(W * dpr)) { mc.width = Math.round(W * dpr); mc.height = Math.round(H * dpr); }
  const ctx = mc.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0f2a36'; ctx.fillRect(0, 0, W, H);
  const z = mapView.z, toS = (x, y) => [W / 2 + (x - mapView.cx) * z, H / 2 - (y - mapView.cy) * z];
  const [ax, ay] = toS(world.X0, world.Y0 + world.ovLH * 250);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mapBase, ax, ay, world.ovLW * 250 * z, world.ovLH * 250 * z);
  ctx.save();
  ctx.setTransform(dpr * z * 10, 0, 0, -dpr * z * 10, dpr * (W / 2 - (mapView.cx - world.X0) * z), dpr * (H / 2 + (mapView.cy - world.Y0) * z));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const px1 = 1 / (z * 10);
  ctx.strokeStyle = 'rgba(255,250,240,.6)'; ctx.lineWidth = px1 * (z > 0.02 ? 1.6 : 0.8); ctx.stroke(mapPaths[1]);
  ctx.strokeStyle = 'rgba(214,72,44,.95)'; ctx.lineWidth = px1 * (z > 0.02 ? 2.2 : 1.1); ctx.stroke(mapPaths[0]);
  ctx.restore();
  const pts = mapPoints();
  for (const m of pts) {
    const [x, y] = toS(m.x, m.y); if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
    const r = m.unlock ? 5.5 : m.found ? 3.6 : 2.4;
    if (z < 0.006 && !m.unlock && !m.found) continue;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283);
    ctx.fillStyle = m.found ? m.col : 'rgba(240,232,214,.35)'; ctx.fill();
    if (m.unlock) { ctx.lineWidth = 2; ctx.strokeStyle = '#141210'; ctx.stroke(); }
  }
  if (S.waypoint) { const [x, y] = toS(S.waypoint.x, S.waypoint.y); ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke(); }
  // player arrow
  const [px, py] = toS(S.p.x, S.p.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(S.p.yaw);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#c8432b'; ctx.stroke(); ctx.restore();
  // scale bar
  const m = 1000 * Math.pow(10, Math.floor(Math.log10(120 / z / 1000)));
  ctx.fillStyle = '#f1e8d6'; ctx.fillRect(W - 30 - m * z, H - 30, m * z, 3);
  ctx.font = '600 12px Work Sans'; ctx.textAlign = 'right'; ctx.fillText(fmtKm(m), W - 30, H - 38);
  if (mapSel) {
    const [x, y] = toS(mapSel.x, mapSel.y); ctx.beginPath(); ctx.arc(x, y, 10, 0, 6.283); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (mapSel.name) { ctx.font = '700 15px Fraunces, serif'; ctx.textAlign = 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(mapSel.name, x + 14, y + 5); ctx.fillStyle = '#fff'; ctx.fillText(mapSel.name, x + 14, y + 5); }
  }
}
function mapClick(cx, cy) {
  const mc = $('mapCanvas'), r = mc.getBoundingClientRect(), z = mapView.z;
  const wx = mapView.cx + (cx - r.left - r.width / 2) / z, wy = mapView.cy - (cy - r.top - r.height / 2) / z;
  let best = null, bd = 14 / z;
  for (const m of mapPoints()) { const d = Math.hypot(m.x - wx, m.y - wy); if (d < bd) { bd = d; best = m; } }
  const sel = $('mapSel');
  if (!best) {
    mapSel = { x: wx, y: wy, name: '' };
    sel.innerHTML = `<div class="row"><button id="wpBtn">Set waypoint here</button>${S.waypoint ? '<button class="alt" id="wpClr">Clear waypoint</button>' : ''}</div>`;
  } else {
    const name = best.t != null ? index.trails[best.t].name + ' trailhead' : poiName(best.i);
    mapSel = { x: best.x, y: best.y, name };
    const dist = Math.hypot(best.x - S.p.x, best.y - S.p.y);
    const isl = islandOf(best.x, best.y), sameIsland = isl === islandOf(S.p.x, S.p.y);
    const hours = travelHours(dist, sameIsland);
    const typ = best.type ? (POI[best.type]?.name || best.type) : 'Trailhead';
    sel.innerHTML = `<h2 style="margin-top:14px;font-size:18px">${esc(name)}</h2><p class="muted" style="font-size:13px">${esc(typ)} · ${esc(index.islands[isl])} · ${fmtKm(dist)} away${best.found ? '' : ' · not yet visited'}</p>
      <div class="row">${best.unlock ? `<button id="travelBtn">${sameIsland ? 'Travel here' : 'Fly here'} (${hours.toFixed(1)} h)</button>` : ''}<button class="${best.unlock ? 'alt' : ''}" id="wpBtn">Set waypoint</button></div>
      ${best.unlock ? '' : '<p class="muted" style="font-size:12px;margin-top:8px">Visit camps, shelters and trailheads in person to unlock travel to them.</p>'}`;
    const tb = $('travelBtn'); if (tb) tb.onclick = () => travelTo(best, hours, name);
  }
  const wb = $('wpBtn'); if (wb) wb.onclick = () => { S.waypoint = { x: mapSel.x, y: mapSel.y, name: mapSel.name || 'Waypoint' }; toast('Waypoint set', mapSel.name || 'Follow it on your compass.'); drawMap(); };
  const wc = $('wpClr'); if (wc) wc.onclick = () => { S.waypoint = null; drawMap(); };
  drawMap();
}
function travelHours(dist, sameIsland) { return sameIsland ? 0.5 + dist / 4500 : 3 + dist / 120000; }
async function travelTo(pt, hours, name) {
  closeMap();
  advanceClock(hours * 60);
  S.hyd = clamp(S.hyd - hours * 2.5, 5, 100); S.food = clamp(S.food - hours * 2, 5, 100);
  S.p.x = pt.x + 4; S.p.y = pt.y + 4; S.p.ground = false; S.p.vz = 0;
  if (!S.found.has(pt.i) && pt.i != null) S.found.add(pt.i);
  S.rations = Math.max(S.rations, pt.type === 'trailhead' ? 3 : S.rations);
  if (pt.type === 'trailhead') { S.tablets = Math.max(S.tablets, 3); S.battery = 100; }
  await beginPlay(pt.type === 'trailhead');
  toast('Arrived at ' + name, `${hours.toFixed(1)} hours of travel.${pt.type === 'trailhead' ? ' Restocked rations, tablets and batteries.' : ''}`);
}

// ---------------------------------------------------------------- HUD
const compass = $('compass'), cctx = compass.getContext('2d');
const mini = $('mini'), mctx = mini.getContext('2d');
let hudT = 0, miniT = 0;
function drawHUD(dt) {
  drawObjective();
  hudT += dt; miniT += dt;
  if (hudT < 0.1) return; hudT = 0;
  const gd = gameDate();
  $('clock').textContent = fmt12(S.clock);
  $('date').innerHTML = `${DOW[gd.getUTCDay()]}, ${MON[gd.getUTCMonth()].slice(0, 3)} ${gd.getUTCDate()} <i>· Day ${S.day}</i>`;
  $('wx').textContent = `${env.wx} · ${Math.round(env.temp)}°C · ${Math.round(Math.max(0, S.p.h)).toLocaleString()} m${S.sick > 0 ? ' · feeling ill' : ''}`;
  const kmh = env.wind * 3.6, gk = env.gust * 3.6, toBearing = (env.windFrom + 180) * Math.PI / 180;
  $('wArrow').style.transform = `rotate(${((toBearing - S.p.yaw) * 180 / Math.PI).toFixed(0)}deg)`;
  $('wtxt').innerHTML = `<b>${compass16(env.windFrom)}</b> wind ${Math.round(kmh)} km/h${gk - kmh > 4 ? ` <i>gusts ${Math.round(gk)}</i>` : ''}`;
  $('hum').textContent = `Humidity ${env.humidity}%`;
  drawCalendar();
  const bars = [['b-hyd', S.hyd], ['b-food', S.food], ['b-stam', S.stam], ['b-warm', S.warm], ['b-hp', S.hp]];
  for (const [id, v] of bars) { const el = $(id); el.children[1].firstElementChild.style.width = v.toFixed(0) + '%'; el.children[2].textContent = Math.round(v); el.classList.toggle('low', v < 25); }
  $('inv').innerHTML = `<span>Water <b>${S.water.toFixed(1)} L</b></span><span>Rations <b>${S.rations}</b></span><span>Tablets <b>${S.tablets}</b></span><span>Lamp <b>${Math.round(S.battery)}%</b></span>`;
  const lcName = LC_NAMES[curLC] || '';
  const tn = curTrail ? (curTrail.name || (curTrail.cls === 2 ? 'Dirt track' : 'Unnamed trail')) : '';
  const prog = curTrail && curTrail.trail >= 0 ? (S.done.has(curTrail.trail) ? ' · completed' : ' · ' + Math.min(99, Math.round((S.trails[curTrail.trail] || 0) / (index.trails[curTrail.trail].len * 0.6) * 100)) + '%') : '';
  $('where').innerHTML = (tn ? `<b>${esc(tn)}</b>${esc(prog)} · ` : S.p.swim ? '<b>Swimming</b> · ' : '<span style="color:#ffcf9e">Off trail</span> · ') + esc(lcName) + ' · ' + esc(index.islands[islandOf(S.p.x, S.p.y)]);
  drawCompass();
  if (miniT > 0.25) { miniT = 0; drawMini(); }
  const danger = Math.min(S.hp, S.hyd * 1.5, S.warm * 1.5);
  $('vignette') && ($('vignette').style.background = '');
  document.body.style.boxShadow = '';
  canvas.style.filter = danger < 20 ? `saturate(${0.4 + danger / 40})` : '';
}
function drawCompass() {
  const W = compass.width, H = compass.height, ctx = cctx;
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, 'rgba(20,18,16,0)'); g.addColorStop(0.15, 'rgba(20,18,16,.72)'); g.addColorStop(0.85, 'rgba(20,18,16,.72)'); g.addColorStop(1, 'rgba(20,18,16,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 8, W, H - 16);
  const fov = Math.PI * 0.75, yaw = S.p.yaw;
  const xOf = (a) => { let d = a - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) > fov / 2 ? null : W / 2 + d / fov * W; };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lab = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2, x = xOf(a); if (x == null) continue;
    if (i % 9 === 0) { ctx.fillStyle = i === 0 ? '#ff7b5c' : '#f4efe4'; ctx.font = '600 26px Work Sans'; ctx.fillText(lab[i / 9], x, H / 2); }
    else { ctx.fillStyle = 'rgba(244,239,228,.55)'; ctx.fillRect(x - 1, H / 2 - (i % 3 ? 4 : 8), 2, i % 3 ? 8 : 16); }
  }
  const marks = [];
  for (const [i, d] of poisNear(S.p.x, S.p.y, 1500)) {
    const p = index.pois[i]; if (!S.found.has(i) && HIDDEN_UNTIL_FOUND.has(p[0]) && d > 400) continue;
    marks.push([Math.atan2(p[1] - S.p.x, p[2] - S.p.y), POI[p[0]]?.col || '#fff', d, S.found.has(i)]);
  }
  if (S.waypoint) marks.push([Math.atan2(S.waypoint.x - S.p.x, S.waypoint.y - S.p.y), '#ffd36a', Math.hypot(S.waypoint.x - S.p.x, S.waypoint.y - S.p.y), true, 'wp']);
  for (const [a, col, d, found, wp] of marks) {
    const x = xOf(a); if (x == null) continue;
    const s = wp ? 11 : found ? 6 : 7;
    ctx.save(); ctx.translate(x, 12); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = found ? col : 'rgba(0,0,0,0)'; ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.fillRect(-s / 2, -s / 2, s, s); if (!found) ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    if (wp || d < 300) { ctx.font = '500 17px Work Sans'; ctx.fillStyle = col; ctx.fillText(fmtKm(d), x, H - 10); }
  }
}
function drawMini() {
  const W = mini.width, R = 260, ctx = mctx, s = W / (2 * R);
  ctx.save(); ctx.clearRect(0, 0, W, W);
  ctx.beginPath(); ctx.rect(0, 0, W, W); ctx.clip();
  ctx.translate(W / 2, W / 2); ctx.rotate(-S.p.yaw);
  const px = S.p.x, py = S.p.y, step = 12;
  for (let y = -R; y < R; y += step) for (let x = -R; x < R; x += step) {
    if (x * x + y * y > (R + 20) ** 2) continue;
    const lc = world.lcAt(px + x, py + y), h = world.heightAt(px + x, py + y);
    const c = h < 0 ? [0.06, 0.2, 0.28] : PALETTE[lc] || PALETTE[4];
    const hx = world.heightAt(px + x + 12, py + y) - h;
    const sh = clamp(1 - hx / 25, 0.6, 1.4);
    ctx.fillStyle = `rgb(${c[0] * 330 * sh | 0},${c[1] * 330 * sh | 0},${c[2] * 330 * sh | 0})`;
    ctx.fillRect(x * s, -y * s - step * s, step * s + 0.8, step * s + 0.8);
  }
  const [tx, ty] = world.tileOf(px, py);
  const styles = { 0: ['#d04a2c', 2.2], 1: ['#f2ede2', 3], 2: ['#47b7e0', 2] };
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const T = world.getTile(tx + dx, ty + dy); if (!T) continue;
    if (T.ox > px + R || T.ox + world.T < px - R || T.oy > py + R || T.oy + world.T < py - R) continue;
    for (const ln of T.lines) {
      const p = ln.pts; let inside = false;
      for (let k = 0; k < p.length; k += 2) { if (Math.abs(T.ox + p[k] - px) < R && Math.abs(T.oy + p[k + 1] - py) < R) { inside = true; break; } }
      if (!inside) continue;
      ctx.beginPath();
      for (let k = 0; k < p.length; k += 2) { const x = (T.ox + p[k] - px) * s, y = -(T.oy + p[k + 1] - py) * s; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      const [c, w] = styles[ln.kind]; ctx.strokeStyle = c; ctx.lineWidth = ln.kind === 1 && ln.cls <= 2 ? 4.5 : w; ctx.setLineDash(ln.kind === 0 ? [5, 3] : []); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const [i] of poisNear(px, py, R)) {
    const p = index.pois[i]; if (!S.found.has(i) && HIDDEN_UNTIL_FOUND.has(p[0])) continue;
    ctx.beginPath(); ctx.arc((p[1] - px) * s, -(p[2] - py) * s, 5, 0, 6.283); ctx.fillStyle = POI[p[0]]?.col || '#fff'; ctx.fill(); ctx.strokeStyle = '#141210'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(W / 2, W / 2 - 12); ctx.lineTo(W / 2 + 8, W / 2 + 9); ctx.lineTo(W / 2, W / 2 + 4); ctx.lineTo(W / 2 - 8, W / 2 + 9); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#c8432b'; ctx.lineWidth = 2; ctx.stroke();
  // north marker
  ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(-S.p.yaw); ctx.font = '700 20px Work Sans'; ctx.fillStyle = '#ff7b5c'; ctx.textAlign = 'center'; ctx.fillText('N', 0, -W / 2 + 22); ctx.restore();
}


// ---------------------------------------------------------------- calendar
let calKey = '';
function drawCalendar() {
  const el = $('cal'); if (!el.classList.contains('on')) return;
  const key = S.day + '|' + Math.floor(S.clock / 10); if (key === calKey) return; calKey = key;
  const gd = gameDate(), y = gd.getUTCFullYear(), m = gd.getUTCMonth(), first = new Date(Date.UTC(y, m, 1)), nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let cells = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<b class="dw">${d}</b>`).join('');
  for (let i = 0; i < first.getUTCDay(); i++) cells += '<span></span>';
  for (let d = 1; d <= nd; d++) {
    const dayNo = Math.round((Date.UTC(y, m, d) - DAY1) / 86400000) + 1;
    const cls = dayNo === S.day ? 'today' : dayNo >= 1 && dayNo < S.day ? 'past' : '';
    cells += `<span class="${cls}">${d}</span>`;
  }
  const ph = moonPhase(gd), lit = (1 - Math.cos(ph * 2 * Math.PI)) / 2;
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  const pn = names[Math.round(ph * 8) % 8];
  const [sr, ss] = sunTimes(S.day);
  // moon disc: dark circle with lit part drawn as an ellipse
  const rx = Math.abs(1 - 2 * lit) * 7, waxing = ph < 0.5;
  const moon = `<svg width="18" height="18" viewBox="-9 -9 18 18"><circle r="7.5" fill="#2a2620" stroke="#8d8576" stroke-width=".8"/><path d="M0 -7.5 A7.5 7.5 0 0 ${waxing ? 1 : 0} 0 7.5 A${rx.toFixed(2)} 7.5 0 0 ${(lit > 0.5) === waxing ? 1 : 0} 0 -7.5Z" fill="#efe6cf"/></svg>`;
  el.innerHTML = `<div class="ch"><span>${MON[m]} ${y}</span><span class="mn">${moon} ${pn}</span></div><div class="cg">${cells}</div><div class="cs">Sunrise <b>${fmt12(sr)}</b> · Sunset <b>${fmt12(ss)}</b></div>`;
}

// ---------------------------------------------------------------- render loop
let last = performance.now(), fps = 60, frameN = 0, loadT = 0;
function perfText() {
  return `${fps.toFixed(0)} fps · ${terrain.meshes.size} terrain tiles · ${flora.count().toLocaleString()} plants/props · ${(world.bytesLoaded / 1e6).toFixed(1)} MB of packs loaded`;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  fps = lerp(fps, 1 / Math.max(dt, 1e-3), 0.05);
  gameTime += dt;
  if (!world) return;
  const playing = S.playing && !S.paused && !anyOverlay();
  if (playing) step(dt);
  computeEnv(playing ? dt : 0.016);
  // streaming
  loadT += dt;
  const q = Q[settings.q];
  if (loadT > 0.5) { loadT = 0; world.ensureAround(S.p.x, S.p.y, q.ring); }
  terrain.update(S.p.x, S.p.y, q.ring, 2);
  lines.update(terrain, 1);
  flora.update(S.p.x, S.p.y, 4);
  render(dt);
  if (S.playing) drawHUD(dt);
  frameN++;
}
function render(dt) {
  const W = canvas.width, H = canvas.height;
  gl.viewport(0, 0, W, H);
  const P = S.p;
  // smoothed eye height (crouch / swim), ground-follow smoothing so steps don't snap the camera, landing dip
  const eyeT = P.swim ? 0.35 : P.crouch ? 1.15 : 1.68;
  P.eye += (eyeT - P.eye) * Math.min(1, dt * 10);
  if (P.ground && Math.abs(P.h - P.ch) < 1.5) P.ch += (P.h - P.ch) * Math.min(1, dt * 16); else P.ch = P.h;
  if (!P.sx && !P.sy) { P.sx = P.x; P.sy = P.y; P.sh = P.h; }
  const ratio = Math.min(1.6, (P.spd || 0) / 4.6) * (P.ground ? 1 : 0);
  const bobY = Math.sin(P.bob * 2) * 0.032 * ratio * (P.crouch ? 0.5 : 1), bobX = Math.cos(P.bob) * 0.018 * ratio;
  const cam = { x: P.x + Math.cos(P.yaw) * bobX, y: P.y - Math.sin(P.yaw) * bobX, h: P.ch + P.eye + bobY - P.dip };
  if (settings.third) {
    // spring-damped follow target so the camera trails slightly when sprinting
    const k = Math.min(1, dt * 11);
    P.sx += (P.x - P.sx) * k; P.sy += (P.y - P.sy) * k; P.sh += (P.ch - P.sh) * Math.min(1, dt * 9);
    const cp = Math.cos(P.pitch), fx = Math.sin(P.yaw) * cp, fy = Math.cos(P.yaw) * cp, fz = Math.sin(P.pitch);
    const rx = Math.cos(P.yaw), ry = -Math.sin(P.yaw), D0 = 4.6 + P.runK * 0.7, hy = P.sh + (P.crouch ? 1.15 : 1.55) + 0.3;
    // pull the camera in until it clears the terrain
    let D = D0;
    for (let i = 0; i < 12; i++) {
      const tx = P.sx - fx * D + rx * 0.55, ty = P.sy - fy * D + ry * 0.55, th = hy - fz * D;
      if (!world.hasTile(tx, ty) || th > world.heightAt(tx, ty) + 0.55) break;
      D -= D0 / 12;
    }
    D = Math.max(0.8, D);
    const tx = P.sx - fx * D + rx * 0.55 * Math.min(1, D / 2), ty = P.sy - fy * D + ry * 0.55 * Math.min(1, D / 2);
    cam.x = tx; cam.y = ty; cam.h = Math.max(hy - fz * D, (world.hasTile(tx, ty) ? world.heightAt(tx, ty) : -1e9) + 0.5) - P.dip * 0.5;
    // face the model along the direction of travel (or the camera heading when standing)
    const tgt = P.moving && P.moveAng !== undefined ? P.moveAng : (avYaw === null ? P.yaw : avYaw);
    if (avYaw === null) avYaw = P.yaw;
    let dA = Math.atan2(Math.sin(tgt - avYaw), Math.cos(tgt - avYaw)); avYaw += dA * Math.min(1, dt * 10);
  }
  const far = 260000;
  const fovDeg = (settings.fov || 72) + P.runK * 7 + (settings.third ? -4 : 0) + Math.min(4, (P.spd || 0) * 0.2) * (P.ground ? 0 : 0);
  const proj = perspective(fovDeg * Math.PI / 180, W / H, 0.15, far);
  const V = viewRot(P.yaw, P.pitch);
  const VP = mul(proj, V.m);
  const invVP = invert(VP);
  const logC = 2 / Math.log2(far + 1);
  const setCommon = (p) => {
    const u = p.u;
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uLogC, logC);
    gl.uniform3fv(u.uSunDir, env.dir); gl.uniform3fv(u.uSunCol, env.sunCol); gl.uniform3fv(u.uSkyAmb, env.skyAmb); gl.uniform3fv(u.uGndAmb, env.gndAmb);
    gl.uniform3fv(u.uFogCol, env.fog); gl.uniform3fv(u.uHazeCol, env.haze); gl.uniform1f(u.uFogDen, env.fogDen); gl.uniform1f(u.uCamH, cam.h);
    gl.uniform1f(u.uTime, gameTime); gl.uniform3fv(u.uLampDir, V.f); gl.uniform1f(u.uLamp, S.lamp ? 1 : 0); gl.uniform1f(u.uWet, env.rain); gl.uniform3fv(u.uWindV, env.windV);
  };
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
  sky.drawSky(env, invVP, setCommon);
  terrain.draw(cam, setCommon);
  lines.draw(cam, setCommon);
  flora.drawShadows(cam, setCommon);
  flora.draw(cam, setCommon);
  if (settings.third) flora.drawAvatar(cam, setCommon, { x: P.x, y: P.y, h: P.h, crouch: P.crouch, yaw: avYaw ?? P.yaw, swing: Math.sin(P.bob * 1.05), amp: P.moving && P.ground ? (P.run ? 1 : 0.7) : 0, air: !P.ground && !P.swim, lamp: S.lamp });
  sky.drawSea(cam, setCommon);
  // rain slants with the crosswind relative to where the player is looking
  const cross = env.windV[0] * Math.cos(P.yaw) + env.windV[1] * Math.sin(P.yaw);   // + = blowing toward the player's right
  sky.drawRain(gameTime, env.rain, P.yaw, W, H, clamp(cross * env.gust * 0.045, -0.9, 0.9));
  // ---- finishing pass: sun glow / flare (only when the sun is on screen and not hidden by terrain or cloud), vignette, grade
  {
    const d = env.dir, VPm = VP;
    const cx_ = VPm[0] * d[0] + VPm[4] * d[1] + VPm[8] * d[2], cy_ = VPm[1] * d[0] + VPm[5] * d[1] + VPm[9] * d[2], cw_ = VPm[3] * d[0] + VPm[7] * d[1] + VPm[11] * d[2];
    let scr = null, vis = 0;
    if (cw_ > 0.01 && d[1] > -0.05) {
      const sx = cx_ / cw_ * 0.5 + 0.5, sy = cy_ / cw_ * 0.5 + 0.5;
      if (sx > -0.4 && sx < 1.4 && sy > -0.4 && sy < 1.4) {
        scr = [sx, sy];
        // march the terrain toward the sun (world: x east, y north, z up = shader y; shader z = -north)
        const wx = d[0], wy = -d[2], wz = d[1]; let blocked = false;
        for (let i = 1; i <= 28 && !blocked; i++) { const t = 30 * Math.pow(1.22, i); const x = cam.x + wx * t, y = cam.y + wy * t; if (!world.hasTile(x, y)) break; if (world.heightAt(x, y) > cam.h + wz * t) blocked = true; }
        const edge = clamp(1.3 - Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) * 1.6, 0, 1);
        vis = blocked ? 0 : clamp(1 - env.cloud * 0.9 - env.rain * 0.6, 0, 1) * edge * clamp(d[1] * 6 + 0.4, 0, 1);
      }
    }
    const hurt = clamp((45 - S.hp) / 45, 0, 1) * (0.7 + 0.3 * Math.sin(gameTime * 4)), cold = clamp((35 - S.warm) / 35, 0, 1);
    const warm = clamp(env.golden || 0, 0, 1), nt = env.night || 0;
    const grade = [1.0 + warm * 0.05 - nt * 0.04, 1.0 + warm * 0.01 - nt * 0.02, 1.0 - warm * 0.07 + nt * 0.05];
    post.draw({ sunScr: scr, vis, aspect: W / H, vig: 0.38 + nt * 0.1, hurt, cold, night: nt, grade, sunCol: env.sunCol.map(v => Math.min(1.2, v * 0.5)), time: gameTime, dt });
  }
}

// expose a tiny debug hook for automated screenshots
window.__trails = { S, env, settings, startExpedition: (id) => startExpedition(catById.get(id)), catalog: () => catalog, setAuto, get terrain() { return terrain; }, get sky() { return sky; }, get lines() { return lines; }, get flora() { return flora; }, get world() { return world; }, startAtTrail, setTime: (h) => { S.clock = h * 60; }, perfText, openMap, openJournal, index: () => index };
boot();
