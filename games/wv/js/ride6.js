// v6.3 ride along: pick a start and an end on the atlas (or ask from the pause menu), and the computer drives you there along the road route.
// Short rides inside the loaded area follow the exact local roads; long rides follow the atlas route across towns and states.
const $ = id => document.getElementById(id);
const MULS = [1, 2, 4, 8];
export function initRide(G) {
  const { world, S, toast } = G;
  let on = false, queued = null, path = null, cum = null, total = 0, s = 0, v = 0, mi = 0, name = '', ready = false, wait = 0;
  const css = document.createElement('style'); css.textContent = `#rideBar{position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:5;display:none;padding:8px 12px;border-radius:16px;background:rgba(20,26,28,.92);color:#fff;font:700 13px Archivo,sans-serif;gap:8px;align-items:center;pointer-events:auto;max-width:96vw;flex-wrap:wrap;justify-content:center}#rideBar button{padding:7px 11px;border:0;border-radius:10px;background:#3dc2ff;color:#04131a;font:800 12px Archivo,sans-serif;cursor:pointer}#rideBar button.stop{background:#e5484d;color:#fff}#rideBar .bar{width:150px;height:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden}#rideBar .bar i{display:block;height:100%;background:#3dc2ff}`;
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'rideBar'; document.body.appendChild(bar);
  const fmt = m => m > 1609 ? (m / 1609.34).toFixed(m > 16093 ? 0 : 1) + ' mi' : Math.round(m * 3.28) + ' ft';
  const hm = sec => sec > 3600 ? `${Math.floor(sec / 3600)} h ${Math.round(sec % 3600 / 60)} min` : `${Math.max(1, Math.round(sec / 60))} min`;
  function render() {
    const left = Math.max(0, total - s), sp = 24 * MULS[mi];
    bar.innerHTML = `<span>🚗 Ride along to <b>${name.replace(/[<>&]/g, '')}</b></span><span class="bar"><i style="width:${total ? Math.round(s / total * 100) : 0}%"></i></span><span>${fmt(left)} · ${ready ? hm(left / sp) : 'loading the road…'}</span><button id="rdSp">⏩ ×${MULS[mi]}</button><button id="rdCam">🎥 Camera</button><button class="stop" id="rdStop">■ Stop</button>`;
    $('rdSp').onclick = () => { mi = (mi + 1) % MULS.length; render(); }; $('rdCam').onclick = () => G.cycleCam(); $('rdStop').onclick = () => stop('Ride stopped. You have the wheel.');
  }
  const ll = p => G.ll2w(p[0], p[1]);
  function posAt(d) { d = Math.max(0, Math.min(total, d)); let i = Math.min(cum.length - 2, Math.max(0, bsearch(d))); const t = cum[i + 1] > cum[i] ? (d - cum[i]) / (cum[i + 1] - cum[i]) : 0, a = ll(path[i]), b = ll(path[i + 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function bsearch(d) { let lo = 0, hi = cum.length - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; } return lo; }
  function setPath(pts) {
    path = pts; cum = [0]; for (let i = 1; i < pts.length; i++) { const a = ll(pts[i - 1]), b = ll(pts[i]); cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } total = cum[cum.length - 1]; s = 0; v = 0; wait = 0;
  }
  function begin(r) {
    // short rides use the exact local roads when they are loaded; otherwise the atlas route
    let pts = r.pts.slice(); const e = G.ll2w(r.end[0], r.end[1]), me = G.pos();
    if (Math.hypot(e[0] - me.x, e[1] - me.z) < 2500) { const lp = G.localPath(e[0], e[1]); if (lp && lp.length > 1) pts = lp.map(q => G.w2ll(q[0], q[1])); }
    pts[0] = G.w2ll(me.x, me.z); setPath(pts); name = r.name || 'destination'; on = true; ready = true; mi = 0; G.setRideActive(true); bar.style.display = 'flex'; render();
    toast(`🚗 Ride along started · ${fmt(total)}`, 2600);
  }
  function start(r) {
    if (G.inAir()) { toast('Land first, then ride along', 1800); return; }
    if (G.mode() === 'walk') G.toggleFoot();
    stop(); const me = G.pos(), st = G.ll2w(r.start[0], r.start[1]);
    if (Math.hypot(st[0] - me.x, st[1] - me.z) > 300) { queued = r; G.travel(r.start[0], r.start[1], r.startName || 'Ride start'); toast('Going to the start point…', 2000); return; }
    begin(r);
  }
  function stop(msg) { if (!on && !queued) return; on = false; queued = null; bar.style.display = 'none'; G.setRideActive(false); S.vx *= 0.3; S.vz *= 0.3; if (msg) toast(msg, 2200); }
  function update() { if (queued && !G.pending() && G.state() === 'play') { const r = queued; queued = null; begin(r); } }
  // returns forward speed
  function step(dt) {
    if (!on) return 0; dt = Math.min(dt, 0.1);
    const here = s, ahead = Math.min(total, s + 35), p0 = posAt(here + 4), p1 = posAt(here + 14), p2 = posAt(Math.min(total, here + 38));
    const h1 = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), h2 = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]); let dh = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)));
    const mul = MULS[mi], left = total - s, base = 24 * mul;
    let target = base * Math.max(0.3, 1 - dh * 1.1) * (left < 70 ? Math.max(0.12, left / 70) : 1);
    v += (target - v) * Math.min(1, dt * 1.6);
    const ns = Math.min(total, s + v * dt), [x, z] = posAt(ns), g = world.surface(x, z, S.y + 3);
    if (!(g.y === g.y)) { wait += dt; v = 0; if (bar.firstChild && Math.floor(wait) % 2 === 0) { ready = false; } return 0; } // wait for the ground to stream in
    ready = true; s = ns; const hd = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); let d = Math.atan2(Math.sin(hd - S.h), Math.cos(hd - S.h)); S.h += d * Math.min(1, dt * 5);
    S.x = x; S.z = z; S.y = g.y; S.vx = Math.sin(S.h) * v; S.vz = Math.cos(S.h) * v; S.vy = 0; S.onRoad = true;
    G.noteSafe && G.noteSafe(x, z);
    if (((Math.floor(s) & 15) === 0) || left < 2) render();
    if (left < 2.5 && v < 3) { stop(`🏁 Arrived at ${name}`); S.vx = S.vz = 0; return 0; }
    return v;
  }
  return { start, stop, step, update, active: () => on };
}
