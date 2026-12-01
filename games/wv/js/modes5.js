// v5 modes: a mode menu (Tab) with police, fire, ambulance and taxi work, a flyable plane and helicopter, a free camera,
// map waypoints, live and historical weather from Open-Meteo, a real calendar you can set, and a seasons time-lapse.
import * as THREE from './three.module.min.js';
import { season } from './life.js';

const $ = id => document.getElementById(id);
const WMO = c => c === 0 ? 'clear' : c === 1 ? 'fair' : c === 2 ? 'cloudy' : c === 3 ? 'overcast' : c === 45 || c === 48 ? 'fog'
  : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : 'cloudy';
const WNAMES = { clear: 'Clear', fair: 'Fair', cloudy: 'Cloudy', overcast: 'Overcast', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog', snow: 'Snow' };
export const MODES = [
  { id: 'delivery', name: 'Delivery truck', icon: '📦', paint: null },
  { id: 'police', name: 'State police', icon: '🚓', paint: 0xf2f2ee, emerg: true, lights: [0xff2020, 0x2050ff] },
  { id: 'fire', name: 'Fire engine', icon: '🚒', paint: 0xc81e16, emerg: true, lights: [0xff2020, 0xffffff] },
  { id: 'ambulance', name: 'Ambulance', icon: '🚑', paint: 0xf4f4f0, emerg: true, lights: [0xff2020, 0xffffff] },
  { id: 'taxi', name: 'Taxi', icon: '🚕', paint: 0xf2c418 },
  { id: 'plane', name: 'Plane', icon: '🛩️', fly: 'plane' },
  { id: 'heli', name: 'Helicopter', icon: '🚁', fly: 'heli' },
  // v6 work modes: multi-stop route jobs
  { id: 'bus', name: 'City bus', icon: '🚌', paint: 0xf2b705 },
  { id: 'shuttle', name: 'Airport shuttle', icon: '🚐', paint: 0x2f6fd0 },
  { id: 'limo', name: 'Limo driver', icon: '🚘', paint: 0x15161a },
  { id: 'trucker', name: 'Truck driver', icon: '🚛', paint: 0xb3261e },
];

export function initModes(G) {
  const S = G.S, scene = G.scene, world = G.world;
  let aircamT = 0;
  const M = { mode: 'delivery', free: null, air: null, wps: [], live: true, lapse: 0, mjob: null, sirenOn: false };
  const down = new Set(); addEventListener('keydown', e => down.add(e.code)); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  const k = c => down.has(c);
  const notify = (t, ms) => G.toast(t, ms);
  const coarse = matchMedia('(pointer:coarse)').matches;
  // ---------- UI ----------
  const css = document.createElement('style');
  css.textContent = `#mmenu{position:fixed;inset:0;display:none;place-items:center;background:rgba(10,12,14,.7);z-index:55;color:#f4ecdc;font:14px system-ui}#mmenu.on{display:grid}
  #mmenu .box{background:#1b1f22;border-radius:14px;padding:18px 22px;width:min(640px,94vw);max-height:88vh;overflow:auto;box-shadow:0 10px 40px #000}
  #mmenu h2{margin:0 0 8px;font:800 20px system-ui}#mmenu h3{margin:12px 0 6px;font:700 13px system-ui;color:#ffc23d;text-transform:uppercase;letter-spacing:.06em}
  #mmenu .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}#mmenu button{padding:9px 10px;border:0;border-radius:10px;background:#2a2f33;color:#f4ecdc;font:600 13px system-ui;cursor:pointer;text-align:left}
  #mmenu button.on{background:#ffc23d;color:#1b1405}#mmenu input,#mmenu select{background:#2a2f33;color:#f4ecdc;border:0;border-radius:8px;padding:7px 8px;font:13px system-ui}#mmenu .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0}
  #mmenu .note{opacity:.7;font-size:12px}
  #mcard{position:absolute;left:12px;top:212px;display:none;padding:8px 12px;font:600 12px system-ui;color:#f4ecdc;max-width:300px}#mcard.on{display:block}#mcard b{font-size:14px;display:block;margin:2px 0}
  #wcard{position:absolute;left:50%;top:48px;transform:translateX(-50%);display:none;padding:5px 12px;font:600 12px system-ui;color:#cfe6ff;white-space:nowrap}#wcard.on{display:block}
  #fly{position:absolute;right:12px;bottom:118px;display:none;padding:8px 12px;font:600 12px system-ui;color:#f4ecdc;min-width:150px}#fly.on{display:block}#fly .r{display:flex;justify-content:space-between;gap:10px}
  #fcam{position:fixed;right:12px;bottom:120px;display:none;flex-direction:column;gap:8px;z-index:20}#fcam.on{display:flex}#fcam button{width:54px;height:54px;border-radius:14px;border:0;background:rgba(14,26,30,.6);color:#fff;font:700 20px system-ui}
  #lapse{position:absolute;left:50%;top:80px;transform:translateX(-50%);display:none;padding:8px 16px;font:800 18px system-ui;color:#fffaf0;text-align:center}#lapse.on{display:block}#lapse small{display:block;font:600 12px system-ui;opacity:.8}
  body.photo #mcard,body.photo #wcard,body.photo #fly,body.nohud #mcard,body.nohud #wcard,body.nohud #fly,body.nohud #lapse{display:none!important}
  @media (max-width:700px){#mcard{top:auto;bottom:200px;max-width:60vw}#wcard{display:none!important}}`;
  document.head.appendChild(css);
  const mk = (id, cls, html) => { const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; d.innerHTML = html || ''; document.body.appendChild(d); return d; };
  mk('mmenu', '', '<div class="box" id="mbox"></div>'); mk('mcard', 'hud card'); mk('wcard', 'hud card'); mk('fly', 'hud card'); mk('lapse', 'hud card');
  mk('fcam', '', '<button data-a="up">▲</button><button data-a="dn">▼</button><button data-a="x">✕</button>');
  const fcBtn = {}; for (const b of $('fcam').querySelectorAll('button')) { const a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); if (a === 'x') toggleFree(false); else fcBtn[a] = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => fcBtn[a] = false); }
  $('mmenu').addEventListener('pointerdown', e => { if (e.target.id === 'mmenu') closeMenu(); });

  // ---------- calendar ----------
  const fmtDate = d => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  M.date = new Date(); M.date.setHours(12, 0, 0, 0);
  const sBucket = () => { const s = season(); return s.bare ? 'w' : s.fall ? 'f' : s.spring ? 's' : 'u'; };
  let lastBucket = sBucket();
  function applyDate(d, quiet) {
    M.date = new Date(d); const E = G.ENV;
    E.month = M.date.getMonth(); E.day = M.date.getDate(); E.weekday = M.date.getDay(); E.year = M.date.getFullYear();
    G.sky.doy = Math.floor((M.date - new Date(M.date.getFullYear(), 0, 0)) / 864e5);
    const b = sBucket();
    if (b !== lastBucket) { lastBucket = b; reseason(); if (!quiet) notify({ w: '❄️ Winter', s: '🌱 Spring', u: '☀️ Summer', f: '🍂 Autumn' }[b], 1400); }
  }
  function reseason() { for (const t of world.tiles.values()) if (t.status === 'built' && t.level > 0) t.level = -1; G.grass && G.grass.clear(); }
  // ---------- live and historical weather ----------
  let wxT = 0, wxBusy = false, hist = null;
  async function fetchJSON(u) { const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { signal: c.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(t); } }
  async function liveWeather(force) {
    if (wxBusy) return; wxBusy = true;
    try {
      const [lon, lat] = G.here(); const today = new Date().toISOString().slice(0, 10), ds = M.date.toISOString().slice(0, 10), past = ds < today;
      let code = null, temp = null, wind = null, snowD = null, src = '';
      if (!past) {
        const j = await fetchJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,snow_depth&timezone=auto`);
        if (j && j.current) { code = j.current.weather_code; temp = j.current.temperature_2m; wind = j.current.wind_speed_10m; snowD = j.current.snow_depth; src = 'Live'; }
      } else {
        const j = await fetchJSON(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${ds}&end_date=${ds}&hourly=temperature_2m,weather_code,wind_speed_10m,snow_depth&timezone=auto`);
        if (j && j.hourly) { const h = Math.min(23, Math.floor(G.ENV.hour)); code = j.hourly.weather_code[h]; temp = j.hourly.temperature_2m[h]; wind = j.hourly.wind_speed_10m[h]; snowD = j.hourly.snow_depth ? j.hourly.snow_depth[h] : null; src = 'Recorded'; }
      }
      if (code === null || code === undefined) { M.wxOk = false; M.wxLabel = 'Weather service unreachable right now, so the weather follows the season'; return; }
      M.wxOk = true;
      setWeather(WMO(code), true); G.ENV.temp = temp; if (wind !== null) G.ENV.wind = 0.5 + Math.min(2.5, wind / 15);
      if (snowD !== null && snowD !== undefined) G.ENV.snowCover.value = Math.min(1, snowD * 6);
      M.wxLabel = `${src} weather · ${WNAMES[WMO(code)]} · ${Math.round(temp * 9 / 5 + 32)}°F / ${Math.round(temp)}°C${wind !== null ? ` · wind ${Math.round(wind * 0.621)} mph` : ''}`;
    } finally { wxBusy = false; }
  }
  function setWeather(w, keep) { G.sky.weather = w; G.sky.wT = keep ? 1e9 : 600; }
  // daily history for the seasons time-lapse: three years of recorded weather at the chosen place
  async function loadHistory() {
    const [lon, lat] = G.here(), end = new Date(Date.now() - 6 * 864e5), st = new Date(end.getFullYear() - 3, 0, 1);
    const j = await fetchJSON(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&start_date=${st.toISOString().slice(0, 10)}&end_date=${end.toISOString().slice(0, 10)}&daily=weather_code,temperature_2m_mean,snowfall_sum&timezone=auto`);
    if (j && j.daily) { hist = new Map(); j.daily.time.forEach((t, i) => hist.set(t, [j.daily.weather_code[i], j.daily.temperature_2m_mean[i], j.daily.snowfall_sum[i]])); return st; }
    hist = null; return null;
  }
  // ---------- seasons time-lapse ----------
  const LAPSES = [[0, 'Off'], [0.5, '1 day every 2 s · day and night'], [3, '3 days a second'], [14, '2 weeks a second · midday']];
  let lapseOrbit = 0, lapseDay = '';
  async function startLapse(rate, here) {
    M.lapse = rate; $('lapse').classList.toggle('on', rate > 0);
    if (!rate) { G.sky.rate = 1; G.setCam && G.setCam(0); notify('Time-lapse off', 900); return; }
    if (here !== false) { M.lapseAt = { x: G.pos().x, z: G.pos().z }; }
    notify('Loading three years of recorded weather for this spot…', 1600);
    const st = hist ? null : await loadHistory();
    if (st && M.lapse) applyDate(st);
    G.setCam && G.setCam(4);
  }
  function stepLapse(dt) {
    if (!M.lapse) return;
    const days = M.lapse * dt;
    if (M.lapse <= 1) { G.ENV.hour = (G.ENV.hour + days * 24) % 24; G.sky.rate = 0; } else { G.ENV.hour = M.lapseHour ?? 12.5; G.sky.rate = 0; }
    const d = new Date(M.date.getTime() + days * 864e5); applyDate(d);
    const key = d.toISOString().slice(0, 10);
    if (key !== lapseDay) {
      lapseDay = key; const h = hist && hist.get(key);
      if (h) { setWeather(WMO(h[0]), true); G.ENV.temp = h[1]; if (h[2] > 0.5) G.ENV.snowCover.value = Math.min(1, G.ENV.snowCover.value + h[2] / 15); else if (h[1] > 2) G.ENV.snowCover.value = Math.max(0, G.ENV.snowCover.value - 0.08 * (h[1] / 5)); M.lapseWx = WNAMES[WMO(h[0])] + ` · ${Math.round(h[1] * 9 / 5 + 32)}°F`; }
      else { setWeather(G.sky.pickWeather(G.ENV.month), true); M.lapseWx = WNAMES[G.sky.weather] + ' · typical for the season';
        const doy = G.sky.doy, wint = Math.max(0, Math.cos((doy - 25) / 365 * 6.283)), gy = world.heightAt(G.pos().x, G.pos().z) || 300; // snow lies from December into March, longer up high
        G.ENV.snowCover.value = Math.max(0, Math.min(0.9, (wint - 0.55) * 2.2 * (0.6 + Math.min(1, gy / 1100))) + (G.sky.weather === 'snow' ? 0.15 : 0)); }
      if (d > new Date()) { hist = hist; }
    }
    $('lapse').innerHTML = `${fmtDate(d)}<small>${M.lapseWx || ''} · ${G.sky.label().split('·')[0]}</small>`;
  }
  // ---------- free camera ----------
  function toggleFree(on = !M.free) {
    if (on) { const c = G.camera; const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); M.free = { x: c.position.x, y: c.position.y, z: c.position.z, yaw: e.y, pitch: e.x, sp: 25 }; notify(coarse ? 'Free camera · stick to fly, drag to look, ▲▼ for height' : 'Free camera · WASD move, drag the mouse to look, Space/Shift up and down, wheel sets speed, Z to exit', 2600); }
    else { M.free = null; notify('Free camera off', 800); }
    $('fcam').classList.toggle('on', !!M.free && coarse);
  }
  { // mouse and touch look for the free camera
    const cv = G.renderer.domElement; let last = null;
    cv.addEventListener('pointerdown', e => { if (M.free && (e.pointerType === 'mouse' || e.clientX > innerWidth * 0.35)) last = [e.clientX, e.clientY, e.pointerId]; });
    addEventListener('pointermove', e => { if (!M.free || !last || e.pointerId !== last[2]) return; M.free.yaw -= (e.clientX - last[0]) * 0.004; M.free.pitch = Math.max(-1.5, Math.min(1.5, M.free.pitch - (e.clientY - last[1]) * 0.004)); last = [e.clientX, e.clientY, e.pointerId]; });
    addEventListener('pointerup', () => last = null);
    cv.addEventListener('wheel', e => { if (M.free) { M.free.sp = Math.max(3, Math.min(600, M.free.sp * (e.deltaY < 0 ? 1.25 : 0.8))); notify('Camera speed ' + Math.round(M.free.sp * 2.237) + ' mph', 600); } }, { passive: true });
  }
  function stepFree(dt) {
    const F = M.free, TU = G.TU(), cy = Math.cos(F.yaw), sy = Math.sin(F.yaw), cp = Math.cos(F.pitch);
    let f = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), s = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), u = (k('Space') || fcBtn.up ? 1 : 0) - (k('ShiftLeft') || k('ShiftRight') || fcBtn.dn ? 1 : 0);
    if (TU) { f += TU.fwd; s -= TU.steer; u += (G.keys.up && coarse ? 1 : 0) - (G.keys.down && coarse ? 1 : 0); }
    const sp = F.sp * dt * (k('ControlLeft') ? 4 : 1);
    F.x += (-sy * cp * f + cy * s) * sp * -1 * -1; F.z += (-cy * cp * f - sy * s) * sp; F.y += (Math.sin(F.pitch) * f + u) * sp;
    F.x += 0; // (x uses -sin(yaw) forward, +cos(yaw) right in three.js camera space)
    const gh = world.heightAt(F.x, F.z); if (gh === gh) F.y = Math.max(F.y, gh + 1.2);
  }
  // ---------- aircraft ----------
  function buildPlane() {
    const g = new THREE.Group(), w = new THREE.MeshLambertMaterial({ color: 0xf2f2ee }), r = new THREE.MeshLambertMaterial({ color: 0xc8281e }), d = new THREE.MeshLambertMaterial({ color: 0x223a44 }), k2 = new THREE.MeshLambertMaterial({ color: 0x222628 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(0.75, 0.45, 7.5, 12).rotateX(Math.PI / 2), w, 0, 1.4, 0);
    add(new THREE.BoxGeometry(11, 0.18, 1.6), w, 0, 2.15, 0.6); add(new THREE.BoxGeometry(11.04, 0.2, 0.3), r, 0, 2.16, 1.3);
    add(new THREE.BoxGeometry(1.2, 0.6, 1.5), d, 0, 2.0, 1.3); add(new THREE.BoxGeometry(3.6, 0.12, 0.9), w, 0, 1.5, -3.4); add(new THREE.BoxGeometry(0.12, 1.4, 1.0), r, 0, 2.1, -3.5);
    add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), k2, -0.9, 0.7, 1.2); add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), k2, 0.9, 0.7, 1.2);
    const wg = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12).rotateZ(Math.PI / 2); add(wg, k2, -0.9, 0.28, 1.2); add(wg, k2, 0.9, 0.28, 1.2); add(wg, k2, 0, 0.5, -3.0);
    const prop = add(new THREE.BoxGeometry(2.0, 0.14, 0.05), k2, 0, 1.4, 3.8); g.userData.spin = prop;
    return g;
  }
  function buildHeli() {
    const g = new THREE.Group(), b = new THREE.MeshLambertMaterial({ color: 0x1f3f8a }), d = new THREE.MeshPhongMaterial({ color: 0x223a44, shininess: 80 }), k2 = new THREE.MeshLambertMaterial({ color: 0x222628 }), wh = new THREE.MeshLambertMaterial({ color: 0xf2f2ee });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    add(new THREE.SphereGeometry(1.3, 16, 12).scale(1, 0.9, 1.5), b, 0, 1.8, 0.4); add(new THREE.SphereGeometry(1.0, 14, 10).scale(1, 0.8, 1).translate(0, 0, 0), d, 0, 1.9, 1.3);
    add(new THREE.CylinderGeometry(0.28, 0.14, 5, 8).rotateX(Math.PI / 2), b, 0, 2.1, -3.2); add(new THREE.BoxGeometry(0.1, 1.1, 0.7), wh, 0, 2.6, -5.5);
    add(new THREE.BoxGeometry(0.1, 0.1, 3.4), k2, -0.9, 0.3, 0.3); add(new THREE.BoxGeometry(0.1, 0.1, 3.4), k2, 0.9, 0.3, 0.3);
    add(new THREE.BoxGeometry(0.08, 0.6, 0.08), k2, -0.9, 0.6, 1.1); add(new THREE.BoxGeometry(0.08, 0.6, 0.08), k2, 0.9, 0.6, 1.1); add(new THREE.BoxGeometry(0.08, 0.6, 0.08), k2, -0.9, 0.6, -0.5); add(new THREE.BoxGeometry(0.08, 0.6, 0.08), k2, 0.9, 0.6, -0.5);
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), k2, 0, 3.1, 0.3);
    const rotor = new THREE.Group(); rotor.position.set(0, 3.35, 0.3); g.add(rotor); for (let i = 0; i < 2; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 0.32), k2); bl.rotation.y = i * Math.PI / 2; rotor.add(bl); }
    const tr = new THREE.Group(); tr.position.set(0.18, 2.6, -5.5); g.add(tr); { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.16), k2); tr.add(bl); }
    g.userData.rotor = rotor; g.userData.tail = tr; return g;
  }
  const planeObj = buildPlane(), heliObj = buildHeli(); planeObj.visible = heliObj.visible = false; scene.add(planeObj, heliObj);
  world.listeners.push((dx, dz) => { if (M.air) { M.air.x += dx; M.air.z += dz; } if (M.free) { M.free.x += dx; M.free.z += dz; } if (M.lapseAt) { M.lapseAt.x += dx; M.lapseAt.z += dz; } if (M.mjob) for (const p of [M.mjob.a, M.mjob.b, M.mjob.sus]) if (p) { p.x += dx; p.z += dz; } });
  function startFlying(kind) {
    const gh = world.heightAt(S.x, S.z) || 0, plane = kind === 'plane';
    M.air = { kind, x: S.x, z: S.z, y: plane ? gh + 280 : gh + 0.05, h: S.h, pitch: 0, roll: 0, v: plane ? 55 : 0, vx: 0, vy: 0, vz: 0, thr: plane ? 0.6 : 0, col: 0, rpm: plane ? 1 : 0.2, ground: !plane };
    G.truck.visible = false; (plane ? planeObj : heliObj).visible = true;
    notify(plane ? (coarse ? 'Plane · stick to bank and pitch, gas and brake for throttle · F to land and get out' : 'Plane · W/S throttle, ↑/↓ pitch, A/D or ←/→ bank · F to bail out') : (coarse ? 'Helicopter · gas to climb, brake to descend, stick to fly' : 'Helicopter · W/S climb and descend, ↑/↓ forward and back, ←/→ turn, A/D slide · F to land and get out'), 3200);
  }
  function stopFlying(crash) {
    if (!M.air) return; planeObj.visible = heliObj.visible = false; G.truck.visible = true;
    const a = M.air; M.air = null; S.x = a.x; S.z = a.z; S.vx = S.vz = S.vy = 0; S.mode = 'drive';
    G.rescue(crash ? 'Crashed! You walk away and the truck is waiting on the nearest road' : 'Landed · back in the truck');
    if (M.mode === 'plane' || M.mode === 'heli') setMode('delivery', true);
  }
  function stepAir(dt) {
    const A = M.air, TU = G.TU(), gh = world.heightAt(A.x, A.z), ground = gh === gh ? gh : A.y - 100, wl = world.waterLevelAt(A.x, A.z);
    const stickX = TU ? TU.steer : 0, stickY = TU ? TU.fwd : 0;
    if (A.kind === 'plane') {
      const thrIn = (k('KeyW') || (coarse && G.keys.up) ? 1 : 0) - (k('KeyS') || (coarse && G.keys.down) ? 1 : 0);
      A.thr = Math.max(0, Math.min(1, A.thr + thrIn * dt * 0.5));
      const pitchIn = (k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0) - stickY, rollIn = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0) - stickX;
      A.roll += (rollIn * 0.9 - A.roll) * Math.min(1, dt * 2.2);
      A.pitch = Math.max(-0.7, Math.min(0.6, A.pitch + pitchIn * dt * 0.7 * Math.min(1, A.v / 30)));
      if (!pitchIn && !A.ground) A.pitch *= 1 - dt * 0.25;
      const stall = A.v < 28, drag = 0.0045 * A.v * A.v;
      A.v += (A.thr * 26 - drag - Math.sin(A.pitch) * 9.8) * dt; A.v = Math.max(0, A.v);
      A.h -= Math.sin(A.roll) * dt * Math.min(1, A.v / 40) * 0.9;
      const fx = Math.sin(A.h) * Math.cos(A.pitch), fz = Math.cos(A.h) * Math.cos(A.pitch), fy = Math.sin(A.pitch);
      let vy = fy * A.v; if (stall && !A.ground) { vy -= (28 - A.v) * 0.6; if (!M.stallW) { M.stallW = 1; notify('Stall! Nose down and add power', 1200); } } else M.stallW = 0;
      if (A.ground && A.v < 26) vy = Math.min(vy, 0);
      A.x += fx * A.v * dt; A.z += fz * A.v * dt; A.y += vy * dt;
      const floor = Math.max(ground, wl === wl ? wl : -1e9) + 0.02;
      if (A.y <= floor) {
        const hard = vy < -6 || Math.abs(A.roll) > 0.5 || A.pitch < -0.25 || (wl === wl && wl > ground);
        if (hard && A.v > 8) { stopFlying(true); return 0; }
        A.y = floor; A.ground = true; A.pitch = Math.max(A.pitch, -0.02); A.roll *= 0.8; if (!thrIn && A.thr < 0.2) A.v = Math.max(0, A.v - 8 * dt);
      } else if (A.y > floor + 1.5) A.ground = false;
      planeObj.position.set(A.x, A.y, A.z); planeObj.rotation.set(-A.pitch, A.h, A.roll, 'YXZ'); planeObj.userData.spin.rotation.z += dt * (10 + A.thr * 60);
    } else {
      const colIn = (k('KeyW') || (coarse && G.keys.up) ? 1 : 0) - (k('KeyS') || (coarse && G.keys.down) ? 1 : 0);
      const fIn = (k('ArrowUp') ? 1 : 0) - (k('ArrowDown') ? 1 : 0) + stickY * (coarse ? 1 : 0), sIn = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), yIn = (k('ArrowLeft') ? 1 : 0) - (k('ArrowRight') ? 1 : 0) + stickX;
      A.rpm = Math.min(1, A.rpm + dt * 0.4);
      A.h += yIn * dt * 1.1;
      A.pitch += (fIn * 0.3 - A.pitch) * Math.min(1, dt * 2); A.roll += (sIn * 0.25 - A.roll) * Math.min(1, dt * 2);
      const fx = Math.sin(A.h), fz = Math.cos(A.h);
      A.vx += (fx * A.pitch - fz * A.roll) * 40 * dt; A.vz += (fz * A.pitch + fx * A.roll) * 40 * dt;
      A.vx *= 1 - dt * 0.35; A.vz *= 1 - dt * 0.35;
      A.vy += (colIn * 9 - A.vy * 1.2) * dt * A.rpm; if (!colIn && A.ground) A.vy = Math.min(A.vy, 0);
      A.x += A.vx * dt; A.z += A.vz * dt; A.y += A.vy * dt;
      const floor = Math.max(ground, wl === wl ? wl : -1e9) + 0.02, hs = Math.hypot(A.vx, A.vz);
      if (A.y <= floor) { if (A.vy < -7 || hs > 25) { stopFlying(true); return 0; } A.y = floor; A.vy = Math.max(0, A.vy); A.ground = true; A.vx *= 1 - dt * 3; A.vz *= 1 - dt * 3; } else A.ground = A.y < floor + 0.3;
      A.v = hs;
      heliObj.position.set(A.x, A.y, A.z); heliObj.rotation.set(A.pitch * 0.6, A.h, A.roll * 0.6, 'YXZ'); heliObj.userData.rotor.rotation.y += dt * 30 * A.rpm; heliObj.userData.tail.rotation.x += dt * 50 * A.rpm;
    }
    // the truck rides along invisibly so the world streams, the minimap turns and the HUD reads out
    S.x = A.x; S.z = A.z; S.h = A.h; S.y = gh === gh ? gh : S.y; S.vx = S.vz = 0;
    $('fly').innerHTML = `<div class="r"><span>${A.kind === 'plane' ? '🛩️ Airspeed' : '🚁 Speed'}</span><b>${Math.round(A.v * 1.944)} kt</b></div><div class="r"><span>Altitude</span><b>${Math.round(A.y * 3.281).toLocaleString()} ft</b></div><div class="r"><span>Above ground</span><b>${Math.round(Math.max(0, A.y - ground) * 3.281).toLocaleString()} ft</b></div>` + (A.kind === 'plane' ? `<div class="r"><span>Throttle</span><b>${Math.round(A.thr * 100)}%</b></div>` : `<div class="r"><span>Climb</span><b>${Math.round(A.vy * 196.85)} fpm</b></div>`);
    return A.v;
  }
  // ---------- service vehicles ----------
  const kit = {}; const tk = G.truck;
  { const add = (grp, geo, col, x, y, z, basic) => { const o = new THREE.Mesh(geo, basic ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshLambertMaterial({ color: col })); o.position.set(x, y, z); grp.add(o); return o; };
    for (const m of MODES) { if (!m.paint) continue; const g = new THREE.Group(); g.visible = false; tk.add(g); kit[m.id] = g; }
    // light bars
    for (const id of ['police', 'fire', 'ambulance']) { const g = kit[id], L = MODES.find(m => m.id === id).lights; add(g, new THREE.BoxGeometry(1.6, 0.18, 0.4), 0x222222, 0, 3.15, 0.3); g.userData.l = [add(g, new THREE.BoxGeometry(0.7, 0.2, 0.38), L[0], -0.42, 3.27, 0.3, true), add(g, new THREE.BoxGeometry(0.7, 0.2, 0.38), L[1], 0.42, 3.27, 0.3, true)]; g.userData.c = L.map(c => new THREE.Color(c)); }
    add(kit.police, new THREE.BoxGeometry(2.24, 0.35, 4.2), 0x15171a, 0, 1.2, 0.3); add(kit.police, new THREE.BoxGeometry(2.24, 0.12, 1.6), 0xd8a830, 0, 1.75, -0.8);
    add(kit.fire, new THREE.BoxGeometry(2.24, 0.16, 5.06), 0xf2f2ee, 0, 1.05, 0); add(kit.fire, new THREE.BoxGeometry(0.5, 0.16, 4.6), 0xb8bcc0, 0, 3.15, -1.2); add(kit.fire, new THREE.BoxGeometry(0.06, 0.06, 4.6), 0xb8bcc0, -0.25, 3.3, -1.2); add(kit.fire, new THREE.BoxGeometry(0.06, 0.06, 4.6), 0xb8bcc0, 0.25, 3.3, -1.2);
    add(kit.ambulance, new THREE.BoxGeometry(2.24, 0.25, 5.06), 0xe8742a, 0, 1.3, 0); add(kit.ambulance, new THREE.BoxGeometry(0.15, 0.7, 0.2), 0xc8281e, 1.13, 2.4, -1.2); add(kit.ambulance, new THREE.BoxGeometry(0.15, 0.2, 0.7), 0xc8281e, 1.13, 2.4, -1.2);
    add(kit.taxi, new THREE.BoxGeometry(0.9, 0.32, 0.4), 0xfffbe0, 0, 3.25, 0.2, true); add(kit.taxi, new THREE.BoxGeometry(2.24, 0.2, 5.06), 0x15171a, 0, 1.25, 0);
  }
  let paint0 = null;
  function setMode(id, quiet) {
    const m = MODES.find(x => x.id === id); if (!m) return;
    if (M.air && !m.fly) stopFlying(false);
    if (M.mjob) endJob(null);
    M.mode = id; M.sirenOn = false; stopSiren();
    for (const [k2, g] of Object.entries(kit)) g.visible = k2 === id;
    const body = G.truck.userData.body; if (paint0 === null) paint0 = body.color.getHex();
    if (m.paint) { if (!G.paintLocked) paint0 = body.color.getHex(); body.color.setHex(m.paint); G.paintLocked = true; } else if (G.paintLocked) { body.color.setHex(paint0); G.paintLocked = false; }
    if (m.fly) { if (S.mode === 'walk') G.toggleFoot(); startFlying(m.fly); }
    $('fly').classList.toggle('on', !!m.fly);
    if (!quiet) notify(`${m.icon} ${m.name}${m.emerg ? ' · J for a call, X for lights and siren' : m.id === 'taxi' ? ' · J to find a fare' : ROUTE_MODES.includes(m.id) ? ' · J to start your route' : ''}`, 2200);
    if (G.onMode) G.onMode(id);
  }
  // sirens: a wail for police and fire, a hi-lo for the ambulance
  let siren = null;
  function startSiren() { const a = G.audio(); if (!a || !G.soundOn() || siren) return; const c = a.ac, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; g.gain.value = 0.035; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2000; o.connect(f); f.connect(g); g.connect(c.destination); o.start(); siren = { o, g, c }; }
  function stopSiren() { if (siren) { try { siren.o.stop(); } catch (e) { } siren = null; } }
  // ---------- service jobs ----------
  const fireFx = (() => { const N = 160, pos = new Float32Array(N * 3), v = new Float32Array(N * 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const col = new Float32Array(N * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; p.visible = false; scene.add(p);
    const wN = 90, wpos = new Float32Array(wN * 3), wv = new Float32Array(wN * 4), wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
    const wp = new THREE.Points(wg, new THREE.PointsMaterial({ size: 0.5, map: tex, color: 0xcfe8ff, transparent: true, opacity: 0.7, depthWrite: false })); wp.frustumCulled = false; scene.add(wp); let wi = 0;
    return { p, step(dt, at, strength, spray) {
      p.visible = !!at && strength > 0;
      if (p.visible) for (let i = 0; i < N; i++) { if (v[i * 4 + 3] <= 0) { const smoke = i % 3 === 0; pos.set([at.x + (Math.random() - 0.5) * 8 * strength, at.y + Math.random() * 2, at.z + (Math.random() - 0.5) * 8 * strength], i * 3); v.set([(Math.random() - 0.5) * 1.5, smoke ? 4 + Math.random() * 3 : 3 + Math.random() * 4, (Math.random() - 0.5) * 1.5, smoke ? 2.5 : 0.6 + Math.random() * 0.6], i * 4); }
        v[i * 4 + 3] -= dt; pos[i * 3] += v[i * 4] * dt; pos[i * 3 + 1] += v[i * 4 + 1] * dt; pos[i * 3 + 2] += v[i * 4 + 2] * dt;
        const smoke = i % 3 === 0, l = Math.max(0, v[i * 4 + 3]); if (smoke) col.set([0.12 * l, 0.11 * l, 0.1 * l], i * 3); else col.set([1.6 * l * strength, 0.55 * l * strength, 0.12 * l * strength], i * 3); }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      if (spray) { const fx = Math.sin(S.h), fz = Math.cos(S.h), aim = at ? Math.atan2(at.x - S.x, at.z - S.z) : S.h; for (let n = 0; n < 3; n++) { const i = wi++ % wN; wpos.set([S.x + fx * 1.5, S.y + 3.3, S.z + fz * 1.5], i * 3); wv.set([Math.sin(aim) * 18 + (Math.random() - 0.5) * 2, 7 + Math.random() * 2, Math.cos(aim) * 18 + (Math.random() - 0.5) * 2, 1.6], i * 4); } }
      for (let i = 0; i < wN; i++) { if (wv[i * 4 + 3] <= 0) { wpos[i * 3 + 1] = -1e5; continue; } wv[i * 4 + 3] -= dt; wv[i * 4 + 1] -= 9.8 * dt; wpos[i * 3] += wv[i * 4] * dt; wpos[i * 3 + 1] += wv[i * 4 + 1] * dt; wpos[i * 3 + 2] += wv[i * 4 + 2] * dt; }
      wg.attributes.position.needsUpdate = true;
    } };
  })();
  const susCar = (() => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x3a3f46 }), d = new THREE.MeshLambertMaterial({ color: 0x15181b }); const a = (geo, mm, y) => { const o = new THREE.Mesh(geo, mm); o.position.y = y; o.castShadow = true; g.add(o); }; a(new THREE.BoxGeometry(1.9, 0.7, 4.6), m, 0.75); a(new THREE.BoxGeometry(1.7, 0.6, 2.4), d, 1.4); g.visible = false; scene.add(g); return g; })();
  const person = G.makePerson ? G.makePerson(11, 0xd85a3a) : null; if (person) { person.visible = false; scene.add(person); }
  function poi(from, a, b, filt) { const all = G.life.allPois().filter(o => { const d = Math.hypot(o.x - from.x, o.z - from.z); return d > a && d < b && (!filt || filt(o.p)); }); if (!all.length) return null; const o = all[Math.floor(Math.random() * all.length)]; const r = world.nearestRoad(o.x, o.z, p => G.DRIVE.has(p.type)); return { x: r && r.d < 80 ? r.x : o.x, z: r && r.d < 80 ? r.z : o.z, p: o.p }; }
  function newServiceJob() {
    const me = G.pos(), id = M.mode;
    if (id === 'police') { const a = poi(me, 300, 1500); if (!a) return notify('No calls nearby. Head into a town.', 1400); M.mjob = { kind: 'police', stage: 'respond', a, t0: performance.now(), par: 40 + Math.hypot(a.x - me.x, a.z - me.z) / 14, text: ['Reported reckless driver', 'Shoplifting suspect fleeing', 'Stolen pickup spotted', 'Speeding sedan reported'][Math.floor(Math.random() * 4)] }; }
    else if (id === 'fire') { const a = poi(me, 300, 1800, p => p.c !== 'Landmark'); if (!a) return notify('No calls nearby. Head into a town.', 1400); M.mjob = { kind: 'fire', stage: 'respond', a, t0: performance.now(), par: 40 + Math.hypot(a.x - me.x, a.z - me.z) / 14, fire: 1, text: ['Structure fire', 'Kitchen fire', 'Brush fire', 'Barn fire'][Math.floor(Math.random() * 4)] }; }
    else if (id === 'ambulance') { const a = poi(me, 300, 1600); if (!a) return notify('No calls nearby. Head into a town.', 1400); M.mjob = { kind: 'ambulance', stage: 'respond', a, t0: performance.now(), par: 40 + Math.hypot(a.x - me.x, a.z - me.z) / 14, cond: 1, text: ['Chest pains', 'Fall injury', 'Breathing difficulty', 'Car accident'][Math.floor(Math.random() * 4)] }; }
    else if (id === 'taxi') { const a = poi(me, 150, 1000); if (!a) return notify('No fares around here. Head into a town.', 1400); M.mjob = { kind: 'taxi', stage: 'respond', a, t0: performance.now(), par: 30 + Math.hypot(a.x - me.x, a.z - me.z) / 12, text: 'Fare waiting', smooth: 1 }; }
    else if (ROUTE_MODES.includes(id)) return startRoute(id);
    else return false;
    G.setBeacon(M.mjob.a, id === 'police' ? 0x3a6aff : id === 'fire' ? 0xff4a2a : id === 'ambulance' ? 0xff3a5a : 0xffd23a);
    notify(`${MODES.find(m => m.id === id).icon} ${M.mjob.text} · ${M.mjob.a.p.n}`, 2200); G.chime(520);
    return true;
  }
  function endJob(pay, msg) {
    const J = M.mjob; if (!J) return; M.mjob = null; G.hideBeacon(); susCar.visible = false; if (person) person.visible = false; fireFx.p.visible = false; $('mcard').classList.remove('on');
    if (pay) { G.addCash(pay); G.g5 && G.g5.data && (G.g5.data.earned += pay); notify(`${msg} · +$${pay}`, 2600); G.chime(880); }
    else if (msg) notify(msg, 1800);
  }
  let lastV = 0;
  function stepJob(dt) {
    const J = M.mjob; if (!J) return;
    const me = G.pos(), now = performance.now(), el = (now - J.t0) / 1000, v = Math.hypot(S.vx, S.vz), lights = M.sirenOn;
    const dA = J.a ? Math.hypot(J.a.x - me.x, J.a.z - me.z) : 0; let line = '', sub = '';
    const dv = lastV - v; lastV = v;
    if (J.kind === 'police') {
      if (J.stage === 'respond') { line = 'Respond: ' + J.text; sub = `${J.a.p.n} · ${G.fmtDist(dA)}${lights ? '' : ' · turn on lights (X)'}`;
        if (dA < 40) { J.stage = 'pursuit'; const r = world.nearestRoad(J.a.x, J.a.z, p => G.DRIVE.has(p.type)); J.sus = { x: r ? r.x : J.a.x, z: r ? r.z : J.a.z, h: Math.random() * 6.28, v: 0, close: 0 }; susCar.visible = true; J.t1 = now; notify('Suspect fleeing! Catch up and stay close', 1800); } }
      else { const P = J.sus, d = Math.hypot(P.x - me.x, P.z - me.z);
        // the suspect follows roads ahead of it, faster when you are near
        const tgt = Math.min(30, 16 + (d < 60 ? 8 : 0)); P.v += (tgt - P.v) * dt * 0.8;
        const ax = P.x + Math.sin(P.h) * 14, az = P.z + Math.cos(P.h) * 14, r = world.nearestRoad(ax, az, p => G.DRIVE.has(p.type));
        if (r) { let want = Math.atan2(r.x - P.x, r.z - P.z); const away = Math.atan2(P.x - me.x, P.z - me.z); if (r.d < 3) { const sd = Math.atan2(r.seg.bx - r.seg.ax, r.seg.bz - r.seg.az), opt = [sd, sd + Math.PI]; want = opt.sort((a, b) => Math.abs(Math.atan2(Math.sin(a - P.h), Math.cos(a - P.h))) - Math.abs(Math.atan2(Math.sin(b - P.h), Math.cos(b - P.h))))[0]; if (d < 30) want = want + Math.atan2(Math.sin(away - want), Math.cos(away - want)) * 0.15; } P.h += Math.atan2(Math.sin(want - P.h), Math.cos(want - P.h)) * Math.min(1, dt * 3); }
        P.x += Math.sin(P.h) * P.v * dt; P.z += Math.cos(P.h) * P.v * dt; const gy = world.heightAt(P.x, P.z); susCar.position.set(P.x, gy === gy ? gy : S.y, P.z); susCar.rotation.y = P.h;
        if (d < 12) P.close += dt; else P.close = Math.max(0, P.close - dt * 0.5);
        line = 'Pursuit: ' + J.text; sub = `${G.fmtDist(d)} away · ${P.close > 0 ? `boxing in ${Math.round(P.close / 3 * 100)}%` : 'stay within 40 ft for 3 s'}`;
        G.setBeacon({ x: P.x, z: P.z }, 0x3a6aff);
        if (P.close >= 3) endJob(Math.round(80 + Math.max(0, 120 - (now - J.t1) / 1000) * 0.8), '🚓 Suspect stopped');
        else if (d > 900) endJob(null, 'Suspect got away');
      } }
    else if (J.kind === 'fire') {
      if (J.stage === 'respond') { line = J.text; sub = `${J.a.p.n} · ${G.fmtDist(dA)}${lights ? '' : ' · lights and siren on (X)'}`; if (dA < 60) { J.stage = 'fight'; notify('On scene · stop within 100 ft and hold Space to spray', 2200); } }
      if (J.stage === 'fight' || J.stage === 'respond') { const gy = world.heightAt(J.a.x, J.a.z); J.at = { x: J.a.x, y: (gy === gy ? gy : S.y) + 1, z: J.a.z };
        if (J.stage === 'fight') { const spray = G.keys.hb && v < 2 && dA < 34; if (spray) J.fire = Math.max(0, J.fire - dt / 14); else J.fire = Math.min(1, J.fire + dt / 120); line = J.text + ' · ' + J.a.p.n; sub = `Fire ${Math.round(J.fire * 100)}% · ${dA < 34 ? (v < 2 ? 'hold Space to spray' : 'stop the engine') : 'move closer'}`;
          if (J.fire <= 0) endJob(Math.round(120 + Math.max(0, J.par * 2 - el)), '🚒 Fire out'); }
        fireFx.step(dt, J.at, J.fire, G.keys.hb && J.stage === 'fight' && v < 2 && dA < 34); } }
    else if (J.kind === 'ambulance') {
      if (dv > 5 && J.stage === 'transport') { J.cond -= dv / 50; notify(`Easy! Patient ${Math.max(0, Math.round(J.cond * 100))}%`, 900); }
      if (J.stage === 'respond') { line = J.text; sub = `${J.a.p.n} · ${G.fmtDist(dA)}`; if (dA < 18) { if (person) { person.visible = true; const gy = world.heightAt(J.a.x, J.a.z); person.position.set(J.a.x + 2, gy === gy ? gy : S.y, J.a.z); } if (v < 1) { J.load = (J.load || 0) + dt; sub = `Loading the patient ${Math.round(J.load / 4 * 100)}%`; if (J.load > 4) { if (person) person.visible = false; const h = poi(me, 200, 9000, p => ['hospital', 'clinic', 'doctors'].includes(p.v)) || poi(me, 800, 3000); J.b = h; J.stage = 'transport'; J.t1 = now; J.par2 = 40 + Math.hypot(h.x - me.x, h.z - me.z) / 13; G.setBeacon(h, 0xff3a5a); notify('Patient aboard · to ' + h.p.n, 1800); } } else sub = 'Stop to load the patient'; } }
      else { const dB = Math.hypot(J.b.x - me.x, J.b.z - me.z), left = J.par2 - (now - J.t1) / 1000; J.cond -= dt / 600; line = 'Transport to ' + J.b.p.n; sub = `${G.fmtDist(dB)} · ${left > 0 ? Math.round(left) + ' s par' : Math.round(-left) + ' s over'} · patient ${Math.max(0, Math.round(J.cond * 100))}%`;
        if (dB < 18 && v < 2) endJob(Math.round((110 + Math.max(0, left)) * Math.max(0.2, J.cond)), '🚑 Patient delivered'); if (J.cond <= 0) endJob(null, 'Patient lost · drive smoother next time'); } }
    else if (J.kind === 'taxi') {
      if (dv > 5 && J.stage === 'ride') J.smooth -= dv / 60;
      if (J.stage === 'respond') { line = 'Fare waiting'; sub = `${J.a.p.n} · ${G.fmtDist(dA)}`; if (person) { person.visible = dA < 200; const gy = world.heightAt(J.a.x, J.a.z); person.position.set(J.a.x + 3, gy === gy ? gy : S.y, J.a.z); person.rotation.y = Math.atan2(me.x - J.a.x, me.z - J.a.z); }
        if (dA < 14 && v < 1) { if (person) person.visible = false; const b = poi(me, 500, 3500); if (!b) return endJob(null, 'Fare cancelled'); J.b = b; J.stage = 'ride'; J.t1 = now; J.dist = 0; G.setBeacon(b, 0xffd23a); notify(`"${b.p.n}, please"`, 1800); } }
      else { J.dist += v * dt; const dB = Math.hypot(J.b.x - me.x, J.b.z - me.z), fare = 3 + J.dist / 1609.34 * 2.4 + (now - J.t1) / 60000 * 0.4; line = 'Fare to ' + J.b.p.n; sub = `${G.fmtDist(dB)} · meter $${fare.toFixed(2)} · ride ${J.smooth > 0.85 ? '★★★★★' : J.smooth > 0.6 ? '★★★★' : J.smooth > 0.4 ? '★★★' : '★★'}`;
        if (dB < 14 && v < 1.5) { const tip = J.smooth > 0.8 ? Math.round(fare * 0.2) : 0; endJob(Math.round(fare + tip), `🚕 Fare paid $${fare.toFixed(2)}${tip ? ` + $${tip} tip` : ''}`); } } }
    else if (J.kind === 'route') { const rr = stepRoute(dt, J, me, v, dv, el); if (rr) { line = rr[0]; sub = rr[1]; } }
    if (J.par && el > J.par * 4 + 120 && M.mjob === J) endJob(null, 'Job expired · too slow');
    if (M.mjob) { $('mcard').classList.add('on'); $('mcard').innerHTML = `<span style="opacity:.75">${MODES.find(m => m.id === M.mode).icon} ${MODES.find(m => m.id === M.mode).name}</span><b>${line}</b>${sub}`; }
  }

  // ---------- v6 route jobs: bus, airport shuttle, limo, truck driver, and missions taken from any business you click ----------
  const ROUTE_MODES = ['bus', 'shuttle', 'limo', 'trucker'];
  const ptxt = p => `${p.c || ''} ${p.v || ''} ${p.n || ''}`;
  const RX = { food: /restaurant|fast_food|cafe|ice_cream|bar|pub|bakery|food/i, shop: /shop|supermarket|convenience|pharmacy|mall|market|store|hardware|variety/i, hotel: /hotel|motel|inn\b|lodge|resort|guest_house|hostel/i, school: /school|college|kindergarten|university/i, office: /office|bank|post_office|townhall|government|courthouse|library/i, indus: /industrial|warehouse|factory|quarry|mine|depot|logistics|storage|plant|works|yard/i, med: /hospital|clinic|doctor|dentist|pharmacy|veterinary/i, fuel: /fuel|gas/i, airport: /airport|aerodrome|terminal|airfield/i, sight: /view|park|monument|memorial|museum|fall|peak|attraction|garden|castle|fort|theatre|gallery/i };
  const fm = n => G.fmtDist(n);
  function chain(from, n, a, b, filts) { const out = []; let cur = from; for (let i = 0; i < n; i++) { let o = poi(cur, a, b, filts && filts[i] ? p => filts[i].test(ptxt(p)) : null); if (!o && filts && filts[i]) o = poi(cur, a, b * 1.5); if (!o) break; out.push(o); cur = o; } return out; }
  const stat = (k, pay) => { try { const d = JSON.parse(localStorage.getItem('rr.shift') || '{}'), e = d[k] || { jobs: 0, earned: 0 }; e.jobs++; e.earned += pay; d[k] = e; localStorage.setItem('rr.shift', JSON.stringify(d)); return e; } catch (e) { return { jobs: 1, earned: pay }; } };
  function mkRoute(o) { // o: {sub, title, stops:[{o, act, label, dwell, pax}], pay0, per, par, comfortK, cargo, rate}
    if (!o.stops.length) return false;
    let dist = 0, cur = G.pos(); for (const st of o.stops) { dist += Math.hypot(st.o.x - cur.x, st.o.z - cur.z); cur = st.o; }
    M.mjob = Object.assign({ kind: 'route', stage: 0, t0: performance.now(), comfort: 1, speedT: 0, dwell: 0, pax: 0, boarded: 0, bumps: 0, comfortK: 1, rate: 0, a: o.stops[0].o, text: o.title }, o, { par: o.par || (40 + dist / 10 + o.stops.length * 6) });
    G.setBeacon(o.stops[0].o, 0xffd23a); notify(`${o.icon || '🚌'} ${o.title} · ${o.stops.length} stops · ${o.stops[0].label}`, 2600); G.chime(520); return true;
  }
  function startRoute(id) {
    const me = G.pos();
    if (id === 'bus') { const st = chain(me, 6, 250, 1000); if (st.length < 3) return notify('No bus route here. Head into a town.', 1600); const stops = st.map((o, i) => ({ o, act: 'bus', label: `Bus stop: ${o.p.n || 'Main St'}`, dwell: 3, pax: 2 + Math.floor(Math.random() * 7) }));
      return mkRoute({ mode: 'bus', icon: '🚌', title: 'Route ' + (10 + Math.floor(Math.random() * 80)), stops, pay0: 35, per: 16, fare: 1.75, comfortK: 1 }); }
    if (id === 'shuttle') { const ap = poi(me, 0, 9000, p => RX.airport.test(ptxt(p))); if (!ap) return notify('No airport near enough. Use the atlas (M) to travel to Yeager, North Central WV, Pittsburgh or Charleston airport.', 3200);
      const h = chain(ap, 4, 300, 4500, [RX.hotel, RX.hotel, RX.hotel, RX.hotel]); if (!h.length) return notify('No hotels near this airport.', 1600);
      const stops = [{ o: ap, act: 'pick', label: 'Airport arrivals: load passengers', dwell: 5, pax: 6 }].concat(h.map(o => ({ o, act: 'drop', label: `Drop at ${o.p.n || 'hotel'}`, dwell: 3, pax: -2 })), [{ o: ap, act: 'stop', label: 'Back to the airport', dwell: 2, pax: 0 }]);
      return mkRoute({ mode: 'shuttle', icon: '🚐', title: 'Airport shuttle', stops, pay0: 60, per: 22, fare: 6 }); }
    if (id === 'limo') { const st = chain(me, 3, 200, 3200, [RX.hotel, RX.sight, RX.food]); if (st.length < 2) return notify('No VIP bookings nearby.', 1500);
      const labs = ['Pick up the VIP', 'Scenic stop: ' , 'Dinner reservation: ']; const stops = st.map((o, i) => ({ o, act: i ? 'stop' : 'pick', label: labs[i] + (i ? (o.p.n || 'stop') : (o.p.n || 'hotel')), dwell: i === 1 ? 6 : 4, pax: i ? 0 : 2 }));
      return mkRoute({ mode: 'limo', icon: '🚘', title: 'Limo booking', stops, pay0: 120, per: 60, comfortK: 2.2, tip: true }); }
    if (id === 'trucker') { const a = poi(me, 150, 2500, p => RX.indus.test(ptxt(p))) || poi(me, 150, 2500); if (!a) return notify('No freight nearby. Head into a town.', 1500);
      const b = poi(a, 2200, 7500, p => RX.shop.test(ptxt(p)) || RX.indus.test(ptxt(p))) || poi(a, 1500, 8000); if (!b) return notify('No delivery address found.', 1500);
      const cargo = ['Steel coils', 'Lumber', 'Auto parts', 'Coal', 'Groceries', 'Furniture', 'Chemicals (handle gently!)', 'Glass panes'][Math.floor(Math.random() * 8)], d = Math.hypot(b.x - a.x, b.z - a.z);
      return mkRoute({ mode: 'trucker', icon: '🚛', title: 'Haul: ' + cargo, stops: [{ o: a, act: 'pick', label: `Load ${cargo} at ${a.p.n || 'the yard'}`, dwell: 5 }, { o: b, act: 'drop', label: `Deliver to ${b.p.n || 'the customer'}`, dwell: 5 }], pay0: 90 + d * 0.06, per: 40, comfortK: 1.4, cargo: cargo, par: 50 + d / 13 + Math.hypot(a.x - me.x, a.z - me.z) / 11 }); }
    return false;
  }
  function bizMission(o) { // a mission for the business you clicked
    const t = ptxt(o.p), name = o.p.n || 'this business', me = G.pos(); let r = false;
    const far = (from, a, b, rx) => poi(from, a, b, rx ? p => rx.test(ptxt(p)) : null) || poi(from, a, b * 1.6);
    if (M.mjob) endJob(null, 'Previous job dropped');
    if (RX.food.test(t) || RX.shop.test(t)) { const d = far(o, 400, 2600); if (d) r = mkRoute({ mode: 'biz', icon: '🛵', title: `${name}: delivery order`, stops: [{ o, act: 'pick', label: `Collect the order at ${name}`, dwell: 3 }, { o: d, act: 'drop', label: `Deliver to ${d.p.n || 'the customer'}`, dwell: 3 }], pay0: 24, per: 12, comfortK: 1, tip: true, cargo: 'hot order', rate: 1 }); }
    else if (RX.hotel.test(t)) { const d = far(o, 800, 6000, RX.airport) ; if (d) r = mkRoute({ mode: 'biz', icon: '🚐', title: `${name}: guest transfer`, stops: [{ o, act: 'pick', label: `Pick up guests at ${name}`, dwell: 4, pax: 3 }, { o: d, act: 'drop', label: `Drop at ${d.p.n || 'the destination'}`, dwell: 3, pax: -3 }], pay0: 55, per: 28, comfortK: 1.6, tip: true }); }
    else if (RX.school.test(t)) { const st = chain(o, 3, 300, 1800); if (st.length) r = mkRoute({ mode: 'biz', icon: '🚌', title: `${name}: school run`, stops: [{ o, act: 'pick', label: `Load students at ${name}`, dwell: 5, pax: 12 }].concat(st.map(x => ({ o: x, act: 'drop', label: 'Drop students: ' + (x.p.n || 'stop'), dwell: 3, pax: -4 }))), pay0: 50, per: 20, comfortK: 1.8 }); }
    else if (RX.med.test(t)) { const d = far(o, 600, 4000, RX.med); if (d) r = mkRoute({ mode: 'biz', icon: '🧪', title: `${name}: lab samples`, stops: [{ o, act: 'pick', label: `Collect samples at ${name}`, dwell: 3 }, { o: d, act: 'drop', label: `Deliver to ${d.p.n || 'the lab'}`, dwell: 3 }], pay0: 60, per: 25, comfortK: 2, cargo: 'samples' }); }
    else if (RX.office.test(t)) { const d = far(o, 500, 3500, RX.office); if (d) r = mkRoute({ mode: 'biz', icon: '📨', title: `${name}: courier run`, stops: [{ o, act: 'pick', label: `Collect documents at ${name}`, dwell: 3 }, { o: d, act: 'drop', label: `Hand over at ${d.p.n || 'the recipient'}`, dwell: 3 }], pay0: 32, per: 14, comfortK: 0.8 }); }
    else if (RX.indus.test(t)) { const d = far(o, 2000, 7000, RX.shop); if (d) r = mkRoute({ mode: 'biz', icon: '🚛', title: `${name}: freight`, stops: [{ o, act: 'pick', label: `Load freight at ${name}`, dwell: 5 }, { o: d, act: 'drop', label: `Deliver to ${d.p.n || 'the customer'}`, dwell: 5 }], pay0: 110, per: 40, comfortK: 1.4, cargo: 'freight' }); }
    else { const d = far(o, 400, 3000); if (d) r = mkRoute({ mode: 'biz', icon: '📦', title: `${name}: parcel`, stops: [{ o, act: 'pick', label: `Collect the parcel at ${name}`, dwell: 3 }, { o: d, act: 'drop', label: `Deliver to ${d.p.n || 'the address'}`, dwell: 3 }], pay0: 28, per: 14, comfortK: 1 }); }
    if (!r) notify('No work available from there right now.', 1600);
    return r;
  }
  function stepRoute(dt, J, me, v, dv, el) {
    const st = J.stops[J.stage]; if (!st) return; J.a = st.o; const dA = Math.hypot(st.o.x - me.x, st.o.z - me.z);
    if (dv > 3 * (J.comfortK > 1.5 ? 1 : 1.6)) J.comfort -= dv / (80 / J.comfortK); if (dv > 9) J.bumps++;
    const lim = G.limit && G.limit(); if (lim && v * 2.237 > lim + 10 && S.onRoad) J.speedT += dt;
    const here = dA < 18 && v < 1.6; let tail = '';
    if (here) { J.dwell += dt; tail = ` · ${st.act === 'pick' || st.act === 'bus' ? 'boarding' : 'stopped'} ${Math.max(0, Math.ceil(st.dwell - J.dwell))}s`;
      if (J.dwell >= st.dwell) { J.dwell = 0;
        if (st.act === 'bus') { const out = Math.min(J.pax, Math.floor(J.pax * 0.5)), inn = st.pax; J.pax = J.pax - out + inn; J.boarded += inn; }
        else if (st.pax) { J.pax = Math.max(0, J.pax + st.pax); if (st.pax > 0) J.boarded += st.pax; }
        J.stage++; G.chime(660);
        if (J.stage >= J.stops.length) return finishRoute(J, el);
        const nx = J.stops[J.stage]; G.setBeacon(nx.o, nx.act === 'drop' ? 0x3fd3c6 : 0xffd23a); notify(`Next: ${nx.label}`, 1800); } }
    else J.dwell = Math.max(0, J.dwell - dt);
    J.line = `${J.title} · stop ${J.stage + 1}/${J.stops.length}`;
    J.sub = `${st.label} · ${fm(dA)}${tail}${J.sub0 || ''}`;
    const q = J.comfortK > 1.2 ? (J.cargo ? 'cargo' : 'comfort') : '', qv = Math.max(0, Math.round(J.comfort * 100));
    J.sub += `${J.pax ? ` · ${J.pax} on board` : ''} · ${q ? q + ' ' + qv + '%' : ''}${J.speedT > 0.5 ? ' · slow down!' : ''}`;
    return [J.line, J.sub];
    if (J.cargo && J.comfort <= 0) endJob(null, `${J.cargo} ruined · job failed`);
  }
  function finishRoute(J, el) {
    const base = J.pay0 + J.per * J.stops.length + (J.fare || 0) * J.boarded, early = Math.max(0, J.par - el) * 0.4, q = Math.max(0.3, Math.min(1, J.comfort));
    const fine = Math.min(base * 0.4, J.speedT * 2.5); let pay = Math.round((base + early) * (J.comfortK > 1.2 ? q : 0.6 + 0.4 * q) - fine);
    const tip = J.tip && J.comfort > 0.7 ? Math.round(pay * 0.15) : 0; pay = Math.max(10, pay + tip);
    const e = stat(J.mode || 'route', pay); const stars = q > 0.85 ? '★★★★★' : q > 0.65 ? '★★★★' : q > 0.45 ? '★★★' : '★★';
    endJob(pay, `${J.icon || '✅'} ${J.title} complete · ${stars}${tip ? ` · tip $${tip}` : ''}${fine > 1 ? ` · speeding fine $${Math.round(fine)}` : ''} (${e.jobs} jobs, $${Math.round(e.earned)} this career)`);
  }
  // click a business in the world: offers work from it
  { const card = mk('bizCard', 'hud card', ''); card.style.cssText = 'position:fixed;left:50%;top:56px;transform:translateX(-50%) scale(.55);transform-origin:top center;z-index:4;display:none;pointer-events:auto;text-align:center;max-width:min(92vw,420px)';
    const rc = new THREE.Raycaster(), ndc = new THREE.Vector2(); let dn = null;
    const hide = () => { card.style.display = 'none'; };
    const cvs = G.renderer.domElement;
    cvs.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, performance.now()]; });
    cvs.addEventListener('pointerup', e => {
      if (!window.__jobsOn) { dn = null; return; }
      if (!dn || !G.ready() || M.air || M.free || M.menu || $('g5pan').classList.contains('on')) { dn = null; return; }
      const moved = Math.hypot(e.clientX - dn[0], e.clientY - dn[1]), dt0 = performance.now() - dn[2]; dn = null; if (moved > 8 || dt0 > 450) return;
      const r = cvs.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ndc, G.camera);
      const o0 = rc.ray.origin, d0 = rc.ray.direction; let hit = null, prev = 0;
      for (let t = 4; t < 700; t += t < 120 ? 2 : 8) { const x = o0.x + d0.x * t, y = o0.y + d0.y * t, z = o0.z + d0.z * t, h = world.heightAt(x, z); if (h === h && y < h + 0.5) { hit = { x, z }; break; } prev = t; }
      if (!hit) return hide();
      let best = null; for (const o of G.life.allPois()) { if (!o.p.n) continue; const d = Math.hypot(o.x - hit.x, o.z - hit.z); if (d < 38 && (!best || d < best.d)) best = { d, o }; }
      if (!best) { card.style.display = 'none'; notify('Click a named business or building to get work from it', 1400); return; }
      const o = best.o, rd = world.nearestRoad(o.x, o.z, p => G.DRIVE.has(p.type)), spot = { x: rd ? rd.x : o.x, z: rd ? rd.z : o.z, p: o.p };
      card.innerHTML = `<b style="font:17px 'Archivo Black',sans-serif">${(o.p.n || '').replace(/</g, '&lt;')}</b><br><span style="opacity:.8">${(o.p.cat || o.p.v || '').toString().replace(/</g, '&lt;')} · ${fm(Math.hypot(o.x - G.pos().x, o.z - G.pos().z))} away</span><div style="display:flex;gap:8px;justify-content:center;margin-top:8px"><button class="btn" id="bzGo" style="padding:8px 14px">📋 Take a job here</button><button class="btn alt" id="bzX" style="padding:8px 14px">✕</button></div>`;
      card.style.display = 'block'; card.querySelector('#bzX').onclick = hide; card.querySelector('#bzGo').onclick = () => { hide(); bizMission(spot); };
    });
    addEventListener('keydown', e => { if (e.code === 'Escape') hide(); });
    setInterval(() => { if (!G.ready()) hide(); }, 1500); }
  // ---------- waypoints ----------
  M.setWaypoints = list => { M.wps = list.slice(); if (M.wps.length) notify(`🧭 Route set · ${M.wps.length} waypoint${M.wps.length > 1 ? 's' : ''} · first: ${M.wps[0].name}`, 2000); else notify('Route cleared', 900); };
  const wpBeacon = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 220, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ab0ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); wpBeacon.visible = false; scene.add(wpBeacon);
  function stepWaypoints() {
    if (!M.wps.length) { wpBeacon.visible = false; return; }
    const w = M.wps[0], [x, z] = G.ll2w(w.lon, w.lat), me = G.pos(), d = Math.hypot(x - me.x, z - me.z), gy = world.heightAt(x, z);
    wpBeacon.visible = true; wpBeacon.position.set(x, (gy === gy ? gy : me.y) + 110, z);
    if (d < (M.air ? 120 : 30)) { M.wps.shift(); G.chime(740); notify(M.wps.length ? `🧭 Waypoint reached · next: ${M.wps[0].name}` : '🏁 Route complete', 1800); if (G.atlasWps) G.atlasWps(M.wps); }
    M.wpInfo = { name: w.name, d, x, z };
  }
  M.drawMini = (mini, W, sc, me, hd) => {
    if (!M.wps.length || !M.wpInfo) return; const { x, z } = M.wpInfo, ang = Math.atan2(x - me.x, z - me.z) - hd, d = Math.min(Math.hypot(x - me.x, z - me.z) * sc, W / 2 - 14);
    const px = W / 2 - Math.sin(ang) * d, py = W / 2 - Math.cos(ang) * d; mini.fillStyle = '#5ab0ff'; mini.strokeStyle = '#0b1a2a'; mini.lineWidth = 3; mini.beginPath(); mini.moveTo(px, py - 14); mini.lineTo(px + 9, py); mini.lineTo(px, py + 14); mini.lineTo(px - 9, py); mini.closePath(); mini.fill(); mini.stroke();
  };
  // ---------- cinematic director: picks subjects nearby and films them from well-chosen angles ----------
  const ease = t => t * t * (3 - 2 * t);
  let shot = null, shotN = 0;
  function cineSubjects() {
    const me = G.pos(), out = [], seen = new Set();
    for (const o of G.life.allPois()) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d > 1400 || seen.has(o.p.n)) continue; seen.add(o.p.n);
      const big = /Landmark|Worship|Education|Sights|Recreation|Nature|Transport/.test(o.p.c || '') || ['peak', 'attraction', 'viewpoint', 'bridge', 'waterfall', 'townhall', 'stadium', 'museum'].includes(o.p.v);
      out.push({ x: o.x, z: o.z, w: (big ? 3 : 1) * (o.p.v === 'peak' ? 2 : 1) / (1 + d / 600), n: o.p.n }); }
    out.push({ x: S.x, z: S.z, w: 1.2, n: 'truck', truck: true });
    return out;
  }
  function pickShot() {
    const subs = cineSubjects(); let tot = subs.reduce((a, b) => a + b.w, 0), r = Math.random() * tot, sub = subs[0];
    for (const q of subs) { r -= q.w; if (r <= 0) { sub = q; break; } }
    const kinds = sub.truck ? ['track', 'low', 'crane', 'orbit'] : ['orbit', 'crane', 'dolly', 'reveal', 'high', 'sun'];
    const kind = kinds[(shotN++ + Math.floor(Math.random() * kinds.length)) % kinds.length];
    const a0 = Math.random() * 6.283, sun = G.sky.sunDir ? Math.atan2(G.sky.sunDir.x, G.sky.sunDir.z) : 0;
    const scale = sub.truck ? 1 : 1 + Math.random();
    shot = { sub, kind, a0, sun, t: 0, dur: 7 + Math.random() * 3, r: (sub.truck ? 16 : 120) * scale, h: (sub.truck ? 4 : 45) * scale, dir: Math.random() < 0.5 ? 1 : -1 };
  }
  function cineView(camPos, camLook, dt) {
    if (!shot || shot.t >= shot.dur) pickShot();
    const Sh = shot; Sh.t += dt; const u = ease(Math.min(1, Sh.t / Sh.dur)), sub = Sh.sub;
    const tx = sub.truck ? S.x : sub.x, tz = sub.truck ? S.z : sub.z, g0 = world.heightAt(tx, tz), ty = g0 === g0 ? g0 : S.y;
    let a = Sh.a0, r = Sh.r, h = Sh.h, lh = sub.truck ? 1.5 : 12;
    if (Sh.kind === 'orbit') a += Sh.dir * u * 1.2;
    else if (Sh.kind === 'crane') { h = Sh.h * (0.15 + 1.6 * u); r = Sh.r * (0.7 + 0.6 * u); a += Sh.dir * u * 0.4; }
    else if (Sh.kind === 'dolly') { a += Sh.dir * (u - 0.5) * 1.6; r = Sh.r * (1.3 - 0.4 * Math.sin(u * Math.PI)); h = Sh.h * 0.6; }
    else if (Sh.kind === 'reveal') { h = Sh.h * (2.2 - 1.5 * u); r = Sh.r * (2 - u); a += Sh.dir * u * 0.3; lh = 12 + (1 - u) * 60; }
    else if (Sh.kind === 'high') { h = Sh.h * 5; r = Sh.r * 2.6; a += Sh.dir * u * 0.5; }
    else if (Sh.kind === 'sun') { a = Sh.sun + Math.PI + Sh.dir * (0.3 - u * 0.6); r = Sh.r * (1.2 - 0.3 * u); h = Sh.h * 0.5; } // backlit: the sun sits behind the subject
    else if (Sh.kind === 'track') { a = S.h + Math.PI / 2 * Sh.dir + (u - 0.5) * 0.6; r = 10; h = 2.2; }
    else if (Sh.kind === 'low') { a = S.h + Math.PI * (0.85 + 0.3 * u) * Sh.dir; r = 9; h = 0.8; lh = 1.8; }
    let cx = tx + Math.sin(a) * r, cz = tz + Math.cos(a) * r; const gc = world.heightAt(cx, cz);
    let cy = Math.max(ty + h, (gc === gc ? gc : ty) + 2.5);
    // keep the line of sight above ridges between camera and subject
    for (let k = 1; k < 6; k++) { const fx = cx + (tx - cx) * k / 6, fz = cz + (tz - cz) * k / 6, gh = world.heightAt(fx, fz); if (gh === gh) cy = Math.max(cy, gh + 3 + (ty + lh - gh) * 0); }
    const want = new THREE.Vector3(cx, cy, cz);
    if (Sh.t < dt * 1.5) camPos.copy(want); else camPos.lerp(want, Math.min(1, dt * 3));
    camLook.set(tx, ty + lh, tz);
    return true;
  }
  M.toggleCine = (on = !M.cine) => { M.cine = on; shot = null; if (on && M.free) toggleFree(false); notify(on ? '🎬 Cinematic director · it picks the subjects and the angles · 9 or Esc to stop' : 'Cinematic director off', 1800); };
  // ---------- menu ----------
  function openMenu() {
    const today = new Date().toISOString().slice(0, 10), ds = M.date.toISOString().slice(0, 10);
    let h = `<h2>Modes, time and weather</h2><h3>Drive or fly</h3><div class="grid">${MODES.map(m => `<button data-m="${m.id}" class="${M.mode === m.id ? 'on' : ''}">${m.icon} ${m.name}</button>`).join('')}<button data-free="1" class="${M.free ? 'on' : ''}">🎥 Free camera</button><button data-cine="1" class="${M.cine ? 'on' : ''}">🎬 Cinematic director</button></div>
      <h3>Weather</h3><div class="row"><button data-w="live" class="${M.live ? 'on' : ''}">🛰️ Real weather</button>${Object.entries(WNAMES).map(([k2, n]) => `<button data-w="${k2}" class="${!M.live && G.sky.weather === k2 ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="note">${M.wxLabel || 'Real weather uses Open-Meteo: current conditions for today, recorded conditions for past dates.'}</div>
      <h3>Calendar</h3><div class="row"><input type="date" id="mdate" value="${ds}" max="${today}" min="1950-01-01"><button data-d="today">Today</button><button data-d="-30">−1 month</button><button data-d="30">+1 month</button><span class="note">${fmtDate(M.date)}</span></div>
      <div class="row"><span>Hour</span><input type="range" id="mhour" min="0" max="23.9" step="0.25" value="${G.ENV.hour.toFixed(2)}" style="flex:1"><span id="mhl">${G.sky.label().split('·')[0]}</span></div>
      <h3>Seasons time-lapse</h3><div class="row">${LAPSES.map(([r, n]) => `<button data-l="${r}" class="${M.lapse === r ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="note">The time-lapse circles this spot and plays the seasons year after year with the recorded weather of each day. Pick a place in the atlas (M) and choose "Time-lapse here" to watch anywhere.</div>
      <div class="row" style="margin-top:12px"><button data-close="1" style="background:#ffc23d;color:#1b1405">Done</button></div>`;
    $('mbox').innerHTML = h; $('mmenu').classList.add('on'); M.menu = true;
    for (const b of $('mbox').querySelectorAll('button')) b.onclick = () => {
      const d = b.dataset;
      if (d.m) { setMode(d.m); closeMenu(); }
      else if (d.free) { toggleFree(); closeMenu(); }
      else if (d.cine) { M.toggleCine(); closeMenu(); }
      else if (d.w) { if (d.w === 'live') { M.live = true; liveWeather(true); notify('Real weather on', 900); } else { M.live = false; setWeather(d.w, true); notify('Weather: ' + WNAMES[d.w], 900); } openMenu(); }
      else if (d.d) { if (d.d === 'today') applyDate(new Date()); else applyDate(new Date(M.date.getTime() + +d.d * 864e5)); if (M.live) liveWeather(true); openMenu(); }
      else if (d.l !== undefined) { startLapse(+d.l); closeMenu(); }
      else if (d.close) closeMenu();
    };
    $('mdate').onchange = e => { const v = e.target.value; if (v) { const [y, mo, da] = v.split('-').map(Number); applyDate(new Date(y, mo - 1, da, 12)); if (M.live) liveWeather(true); openMenu(); } };
    $('mhour').oninput = e => { G.ENV.hour = +e.target.value; $('mhl').textContent = G.sky.label().split('·')[0]; };
  }
  function closeMenu() { $('mmenu').classList.remove('on'); M.menu = false; }
  // ---------- keys ----------
  M.onKey = e => {
    const c = e.code;
    if (c === 'Tab') { M.menu ? closeMenu() : openMenu(); return true; }
    if (M.menu) { if (c === 'Escape') closeMenu(); return true; }
    if (c === 'KeyZ') { toggleFree(); return true; }
    if (c === 'Digit9' || (M.cine && c === 'Escape')) { M.toggleCine(); return true; }
    if (M.free) { if (c === 'Escape') { toggleFree(false); return true; } return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft'].includes(c); }
    if (M.lapse && c === 'Escape') { startLapse(0); return true; }
    if (M.air) { if (c === 'KeyF') { if (M.air.ground || M.air.y - (world.heightAt(M.air.x, M.air.z) || 0) < 3) stopFlying(false); else { notify('Bailing out · parachute open', 1200); stopFlying(false); } return true; } if (['KeyJ', 'KeyQ', 'KeyE', 'KeyK', 'KeyR'].includes(c)) return true; }
    const m = MODES.find(x => x.id === M.mode);
    if (c === 'KeyJ' && M.mode !== 'delivery' && !m.fly) { if (!window.__jobsOn && !M.mjob) { notify('Jobs are off. Turn them on in the pause menu (Esc)', 2200); return true; } if (M.mjob) endJob(null, 'Call cancelled'); else newServiceJob(); return true; }
    if (c === 'KeyX' && m.emerg) { M.sirenOn = !M.sirenOn; if (M.sirenOn) startSiren(); else stopSiren(); notify(M.sirenOn ? 'Lights and siren on' : 'Lights and siren off', 700); return true; }
    return false;
  };
  // ---------- per frame ----------
  let blink = 0;
  M.active = () => !!M.air;
  M.step = dt => stepAir(dt); M.newServiceJob = newServiceJob; M.endJob = endJob;
  M.focus = () => M.free ? { x: M.free.x, y: M.free.y, z: M.free.z } : null;
  M.update = (dt, now) => {
    if (M.lapseAfterSpawn && G.ready()) { M.lapseAfterSpawn = false; startLapse(0.5); }
    if (M.free) stepFree(dt);
    stepLapse(dt); stepWaypoints();
    if (!M.lapse && M.live) { wxT -= dt; if (wxT < 0) { wxT = 900; liveWeather(); } }
    stepJob(dt);
    // light bar flash and siren sweep
    blink += dt; const m = MODES.find(x => x.id === M.mode), g = kit[M.mode];
    if (g && g.userData.l) { const on = M.sirenOn, ph = Math.floor(blink * 6) % 2; g.userData.l.forEach((o, i) => { o.material.color.copy(g.userData.c[i]).multiplyScalar(on ? (ph === i ? 3 : 0.15) : 0.25); }); }
    if (siren) { const t = siren.c.currentTime; siren.o.frequency.value = M.mode === 'ambulance' ? (Math.floor(t * 1.6) % 2 ? 960 : 770) : 700 + 500 * (0.5 + 0.5 * Math.sin(t * 2.2)); siren.g.gain.value = G.soundOn() ? 0.035 : 0; }
    if (m && m.id === 'taxi' && kit.taxi) kit.taxi.children[0].material.color.setScalar(M.mjob && M.mjob.stage === 'ride' ? 0.4 : 2.2);
    $('wcard').classList.toggle('on', !!(M.live && M.wxOk && !M.lapse)); if (M.wxLabel) $('wcard').textContent = '🛰️ ' + M.wxLabel;
  };
  M.view = (camPos, camLook, dt) => {
    if (M.cine && !M.free && !M.lapse) return cineView(camPos, camLook, dt);
    if (M.free) { const F = M.free; camPos.set(F.x, F.y, F.z); camLook.set(F.x - Math.sin(F.yaw) * Math.cos(F.pitch), F.y + Math.sin(F.pitch), F.z - Math.cos(F.yaw) * Math.cos(F.pitch)); return true; }
    if (M.lapse && M.lapseAt && M.lapseCam !== false) { lapseOrbit += dt * 0.05; const p = M.lapseAt, gy = world.heightAt(p.x, p.z) || 0; camPos.set(p.x + Math.sin(lapseOrbit) * 160, gy + 70, p.z + Math.cos(lapseOrbit) * 160); camLook.set(p.x, gy + 10, p.z); return true; }
    if (M.air) { const A = M.air, TU = G.TU(), yo = TU ? TU.yaw : 0, zm = TU ? TU.zoom : 1, cm = (G.getCam ? G.getCam() : 0) % 10, plane = A.kind === 'plane', h = A.h + yo, cp = Math.cos(A.pitch), fx = Math.sin(h) * cp, fy = Math.sin(A.pitch), fz = Math.cos(h) * cp, rx = Math.cos(h), rz = -Math.sin(h);
      const V = (x, y, z) => new THREE.Vector3(x, y, z); let want, look, snap = false; aircamT += dt;
      const bk = (d, u) => V(A.x - Math.sin(h) * d * zm, A.y + u * zm - Math.sin(A.pitch) * d * 0.6, A.z - Math.cos(h) * d * zm);
      switch (cm) {
        case 1: want = V(A.x + fx * (plane ? 2.4 : 1.8), A.y + fy * 2 + (plane ? 1.15 : 1.3), A.z + fz * (plane ? 2.4 : 1.8)); look = V(want.x + fx * 60, want.y + fy * 60, want.z + fz * 60); snap = true; break;
        case 2: want = bk(plane ? 44 : 36, 18); look = V(A.x + fx * 12, A.y, A.z + fz * 12); break;
        case 3: want = V(A.x + rx * (plane ? 7 : 5), A.y + 0.8, A.z + rz * (plane ? 7 : 5)); look = V(A.x + fx * 14, A.y, A.z + fz * 14); snap = true; break;
        case 4: want = bk(8, 2.6); look = V(A.x + fx * 6, A.y + 1, A.z + fz * 6); break;
        case 5: want = V(A.x - Math.sin(h) * 6, A.y + 70 * zm, A.z - Math.cos(h) * 6); look = V(A.x, A.y, A.z); break;
        case 6: want = V(A.x + Math.sin(aircamT * 0.4) * 36 * zm, A.y + 9, A.z + Math.cos(aircamT * 0.4) * 36 * zm); look = V(A.x, A.y + 1, A.z); break;
        case 7: want = V(A.x + Math.sin(h) * 46 * zm + rx * 9, A.y + 4, A.z + Math.cos(h) * 46 * zm + rz * 9); look = V(A.x, A.y + 1, A.z); break;
        case 8: want = V(A.x + rx * 1.3, A.y + 0.85, A.z + rz * 1.3); look = V(want.x + rx * 50, want.y - 4, want.z + rz * 50); snap = true; break;
        case 9: want = V(A.x + fx * 3.2, A.y + fy * 3.2 - 0.6, A.z + fz * 3.2); look = V(want.x + fx * 50, want.y + fy * 50 - 3, want.z + fz * 50); snap = true; break;
        default: want = bk(plane ? 22 : 18, plane ? 6 : 7); look = V(A.x + fx * 10, A.y + 2, A.z + fz * 10);
      }
      if (snap) camPos.copy(want); else camPos.lerp(want, Math.min(1, 1 - Math.exp(-dt * 14))); camLook.copy(look); return true; }
    return false;
  };
  // start: today's date and real weather once the player has a position
  applyDate(new Date(), true);
  setTimeout(() => liveWeather(), 5000);
  M.travelled = () => { wxT = 3; hist = null; };
  M.startLapseAt = () => startLapse(0.5); M.stopLapse = () => { M.lapse = 0; $('lapse').classList.remove('on'); G.sky.rate = 1; };
  M.setMode = setMode; M.applyDate = applyDate; M.openMenu = openMenu; M.toggleFree = toggleFree;
  return M;
}
