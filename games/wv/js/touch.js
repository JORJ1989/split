// v4 touch controls for phones and tablets: an analogue stick (steer / walk), gas, brake and handbrake pedals,
// swipe to look around, pinch to zoom the camera, and a tool tray for every keyboard feature.
// Turned on automatically on touch screens; add ?touch=1 to the URL to force it on a desktop.
export function initTouch({ keys, onKey, toggleFoot, cam }) {
  const want = /[?&]touch=1/.test(location.search) || matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  if (!want) return null;
  document.body.classList.add('touchui');
  const old = document.getElementById('touch'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'tui';
  el.innerHTML = `
  <div id="stick"><div id="knob"></div></div>
  <div id="pedals">
    <div class="pd" id="pHb" data-k="hb" aria-label="Handbrake">HB</div>
    <div class="pd" id="pBrake" data-k="down" aria-label="Brake or reverse">◼</div>
    <div class="pd big" id="pGas" data-k="up" aria-label="Accelerate">▲</div>
  </div>
  <div id="walkBtns"><div class="pd" data-k="run" aria-label="Run">RUN</div><div class="pd" data-k="hb" aria-label="Jump">JUMP</div></div>
  <div id="tray">
    <button class="tt" data-c="KeyF" title="Get out / in">🚶</button>
    <button class="tt" data-c="KeyC" title="Camera">🎥</button>
    <button class="tt" data-c="KeyM" title="Atlas">🗺️</button>
    <button class="tt" data-c="Tab" title="Modes, weather and calendar">🧭</button>
    <button class="tt more" id="moreBtn" title="More">⋯</button>
    <div id="moreTray">
      <button class="tt" data-c="KeyJ" title="Delivery job">📦</button>
      <button class="tt" data-c="KeyH" title="Horn">📯</button>
      <button class="tt" data-c="KeyL" title="Headlights">💡</button>
      <button class="tt" data-c="KeyV" title="Weather">🌦️</button>
      <button class="tt" data-c="KeyT" title="Time-lapse">⏩</button>
      <button class="tt" data-c="BracketLeft" title="Hour back">◀🕒</button>
      <button class="tt" data-c="BracketRight" title="Hour on">🕒▶</button>
      <button class="tt" data-c="KeyR" title="Back on the road">🛟</button>
      <button class="tt" data-c="KeyN" title="Sound">🔈</button>
      <button class="tt" data-c="KeyG" title="Graphics">⚙️</button>
      <button class="tt" data-c="KeyZ" title="Free camera">🛸</button>
      <button class="tt" data-c="Digit9" title="Cinematic director">🎬</button>
      <button class="tt" data-c="KeyX" title="Hazards / siren">🚨</button>
      <button class="tt" data-c="KeyQ" title="Left signal">⬅️</button>
      <button class="tt" data-c="KeyE" title="Right signal">➡️</button>
      <button class="tt" data-c="KeyK" title="Cruise control">🎚️</button>
      <button class="tt" data-c="KeyI" title="Logbook">📒</button>
      <button class="tt" data-c="KeyP" title="Photo mode">📷</button>
      <button class="tt" data-c="KeyO" title="Save photo">💾</button>
      <button class="tt" data-c="KeyY" title="Truck paint">🎨</button>
      <button class="tt" data-c="Escape" title="Pause">⏸️</button>
      <button class="tt" id="fsBtn" title="Full screen">⛶</button>
    </div>
  </div>
  <div id="rotHint">Turn your phone sideways for the best view</div>`;
  document.body.appendChild(el);
  const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  // ---- analogue stick: x steers (or turns on foot), y walks forward/back
  const stick = el.querySelector('#stick'), knob = el.querySelector('#knob'); let sid = null, sc = [0, 0];
  const state = { steer: 0, fwd: 0, yaw: 0, zoom: 1, looking: 0 };
  const setStick = (dx, dy) => { const R = stick.clientWidth * 0.42, l = Math.hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k; knob.style.transform = `translate(${dx}px,${dy}px)`; state.steer = -dx / R; state.fwd = -dy / R; keys.left = keys.right = false; };
  stick.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (er) {} const r = stick.getBoundingClientRect(); sc = [r.left + r.width / 2, r.top + r.height / 2]; setStick(e.clientX - sc[0], e.clientY - sc[1]); stick.classList.add('on'); });
  stick.addEventListener('pointermove', e => { if (e.pointerId !== sid) return; setStick(e.clientX - sc[0], e.clientY - sc[1]); });
  const endStick = e => { if (e.pointerId !== sid) return; sid = null; setStick(0, 0); state.steer = 0; state.fwd = 0; stick.classList.remove('on'); };
  stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);
  // ---- pedals and hold buttons
  for (const b of el.querySelectorAll('.pd')) {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {} if (k === 'jump') { keys.jump = true; onKey('Space', true); } else keys[k] = true; b.classList.add('on'); vib(8); };
    const off = e => { e.preventDefault(); if (k === 'jump') { keys.jump = false; onKey('Space', false); } else keys[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
  const more = el.querySelector('#moreTray');
  // ---- tool tray: each button sends the same key the keyboard would
  for (const b of el.querySelectorAll('.tt[data-c]')) b.addEventListener('click', e => { e.preventDefault(); onKey(b.dataset.c); vib(10); if (!/Bracket|KeyH/.test(b.dataset.c)) more.classList.remove('on'); });
  el.querySelector('#moreBtn').addEventListener('click', e => { e.preventDefault(); more.classList.toggle('on'); });
  el.querySelector('#fsBtn').addEventListener('click', () => { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); else document.exitFullscreen && document.exitFullscreen(); try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} });
  // ---- swipe anywhere else on the 3D view to look around; pinch to zoom the camera in and out
  const gl = document.getElementById('gl'), pts = new Map(); let pinch0 = null;
  gl.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = [Math.hypot(a[0] - b[0], a[1] - b[1]), state.zoom]; } });
  gl.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { state.yaw -= (e.clientX - p[0]) * 0.008; state.looking = 2.5; }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); state.zoom = Math.max(0.45, Math.min(2.6, pinch0[1] * pinch0[0] / Math.max(20, d))); }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; };
  gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up);
  // double-tap the view to switch camera
  let lastTap = 0; gl.addEventListener('pointerup', e => { const n = performance.now(); if (n - lastTap < 300) onKey('KeyC'); lastTap = n; });
  // mode-dependent layout: pedals when driving, run and jump when on foot
  state.setMode = m => { el.classList.toggle('walk', m === 'walk'); };
  // the look-around offset eases back behind the vehicle a few seconds after you let go
  state.tick = dt => { if (state.looking > 0) state.looking -= dt; else state.yaw *= Math.max(0, 1 - dt * 1.5); };
  return state;
}
export const TOUCH_CSS = `
body.touchui .keys,body.touchui #mode kbd{display:none}
#tui{position:fixed;inset:0;z-index:3;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#tui *{pointer-events:auto;touch-action:none}
#stick{position:absolute;left:calc(18px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:min(34vmin,170px);height:min(34vmin,170px);border-radius:50%;background:radial-gradient(circle,rgba(255,250,240,.08),rgba(255,250,240,.18));border:2px solid rgba(255,250,240,.35);backdrop-filter:blur(2px)}
#stick.on{border-color:var(--gold)}
#knob{position:absolute;left:50%;top:50%;width:42%;height:42%;margin:-21% 0 0 -21%;border-radius:50%;background:rgba(255,250,240,.55);box-shadow:0 2px 10px rgba(0,0,0,.4)}
#pedals,#walkBtns{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));display:flex;gap:12px;align-items:flex-end}
#walkBtns{display:none}
#tui.walk #pedals{display:none}#tui.walk #walkBtns{display:flex}
.pd{width:min(17vmin,84px);height:min(17vmin,84px);border-radius:18px;background:rgba(255,250,240,.16);border:2px solid rgba(255,250,240,.4);color:var(--ink);font:16px 'Archivo Black',sans-serif;display:grid;place-items:center}
.pd.big{height:min(30vmin,150px);width:min(19vmin,96px);background:rgba(63,211,198,.22);border-color:rgba(63,211,198,.7)}
#pBrake{background:rgba(217,100,58,.22);border-color:rgba(217,100,58,.7)}
.pd.on{transform:scale(.94);background:rgba(255,194,61,.45)}
#tray{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));display:flex;gap:8px;align-items:flex-end}
.tt{width:48px;height:48px;min-height:48px;padding:0;border-radius:14px;background:rgba(14,26,30,.78);border:1px solid rgba(255,250,240,.25);color:var(--ink);font:20px sans-serif;flex:none}
.tt:active{background:rgba(255,194,61,.45)}
#moreTray{display:none;position:absolute;bottom:58px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(76vw,420px);flex-wrap:wrap;gap:8px;justify-content:center;padding:8px;border-radius:16px;background:rgba(14,26,30,.55);backdrop-filter:blur(4px)}
#moreTray.on{display:flex}
#rotHint{display:none;position:absolute;top:45%;left:10%;right:10%;text-align:center;background:var(--card);padding:12px;border-radius:12px;font:15px Archivo,sans-serif;pointer-events:none!important}
@keyframes fadeHint{0%,70%{opacity:1}100%{opacity:0}}
body.touchui #dash{left:50%;transform:translateX(-50%);bottom:calc(68px + env(safe-area-inset-bottom));text-align:center;padding:6px 14px}
body.touchui #street{max-width:40vw;margin:0 auto}
body.touchui #biz{top:calc(48px + env(safe-area-inset-top));bottom:auto;max-width:min(420px,44vw)}
body.touchui #mini{top:calc(112px + env(safe-area-inset-top));bottom:auto;right:calc(12px + env(safe-area-inset-right));width:150px;height:150px}
body.touchui #loc{left:calc(12px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top))}
body.touchui #stats{right:calc(12px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top))}
/* phones held sideways: everything a little tighter so the road stays visible */
@media (max-height:500px){
 body.touchui #mini{top:calc(84px + env(safe-area-inset-top));width:104px;height:104px}
 body.touchui #town{font-size:16px}body.touchui #region,body.touchui #envl,body.touchui #mode{font-size:11px}body.touchui #cash{font-size:17px}
 body.touchui #loc,body.touchui #stats{padding:6px 10px}
 body.touchui #spd{font-size:24px}body.touchui #street{font-size:11px}
 body.touchui #biz{max-width:34vw;padding:6px 10px}body.touchui #biz b{font-size:13px}body.touchui #biz span{font-size:11px}
 body.touchui #compass{width:26vw}
 #stick{width:min(36vmin,150px);height:min(36vmin,150px)}
 .pd{width:min(16vmin,64px);height:min(16vmin,64px);border-radius:14px;font-size:13px}.pd.big{height:min(34vmin,132px);width:min(18vmin,72px)}
 .tt{width:42px;height:42px;min-height:42px;font-size:18px;border-radius:12px}#moreTray{bottom:50px}
 body.touchui #dash{bottom:calc(58px + env(safe-area-inset-bottom))}
}
/* phones held upright: tray moves to the right edge, map to the left */
@media (orientation:portrait) and (max-width:600px){
 #rotHint{display:block;animation:fadeHint 6s forwards}
 #stick{width:30vmin;height:30vmin;left:calc(12px + env(safe-area-inset-left))}
 #pedals{gap:8px;right:calc(12px + env(safe-area-inset-right))}.pd{width:15vmin;height:15vmin;border-radius:14px;font-size:13px}.pd.big{width:17vmin;height:30vmin}
 body.touchui #loc{max-width:46vw}body.touchui #town{font-size:17px}body.touchui #stats{max-width:46vw}body.touchui #cash{font-size:16px}
 #moreTray{max-width:52vw}
 #tray{left:auto;transform:none;right:calc(10px + env(safe-area-inset-right));bottom:auto;top:calc(150px + env(safe-area-inset-top));flex-direction:column}
 #moreTray{bottom:auto;top:0;left:auto;right:56px;transform:none;max-width:60vw}
 body.touchui #mini{top:calc(120px + env(safe-area-inset-top));right:auto;left:12px;width:100px;height:100px}
 body.touchui #dash{bottom:calc(30vmin + 30px + env(safe-area-inset-bottom))}
 body.touchui #biz{top:auto;left:12px;right:12px;transform:none;max-width:none;bottom:calc(30vmin + 104px)}
 body.touchui #compass{display:none}
}
/* tablets: bigger, roomier controls */
@media (min-width:900px) and (min-height:600px){.pd{width:96px;height:96px}.pd.big{height:170px;width:110px}#stick{width:200px;height:200px}.tt{width:56px;height:56px;font-size:24px}#moreTray{bottom:66px;max-width:640px}body.touchui #dash{bottom:calc(80px + env(safe-area-inset-bottom))}body.touchui #mini{width:190px;height:190px}}
`;
