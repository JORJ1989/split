/* ==========================================================================
   SECTION 36: RELEASE 2.0 - TOUCH CONTROLS (phones and tablets)
   One touch layer for every play scene, drawn in the game itself:
   - Side view (home, sorties, nights at home): a floating stick on the left,
     and on the right ACTION (labelled with what it will do), JUMP, DUCK and
     USE, plus LAMP, RUN, SWAP and BOOK.
   - The Pod (top-down): a full 360-degree analog stick, ACTION, POCKETS, RUN.
   - The Long Walk: the stick and a big JUMP (hold it for a higher jump).
   - Buttons are square and sized in real screen units (about a fingertip on
     a phone, the same physical size on a tablet). Several fingers at once,
     slide between buttons without lifting, a short buzz on Android.
   - Controls hide while a menu or dialog is open, so taps reach the menu.
   - Android: fullscreen and a landscape lock on the first tap in a game.
     iPhone and iPad: runs full-screen when added to the home screen.
   - Settings > Touch controls: on/off, size, opacity, left-handed, fixed or
     floating stick, auto fullscreen.
   ========================================================================== */
const Touch = {
  btns: [], own: {}, held: {}, anim: {}, stick: { id: -1, on: false, ox: 0, oy: 0, x: 0, y: 0, hx: 0, hy: 0 }, verbT: 0, verb: 'ACT', fsTried: false, R: 50, zone: null,
  mode() { const n = Game.name; return n === 'Pod' ? 'pod' : n === 'Walk' ? 'walk' : 'side'; },
  playScene() { const n = Game.name; return n === 'Pod' || n === 'Walk' || (Game.scene instanceof PlayScene); },
  on() { return !!Save.data && Save.s.touchUI !== false; },
  /* the pad shows and takes touches only in play, with no menu over it */
  ok() {
    if (!this.on() || !Input.touch || Input.last !== 'touch' || (window.MobileMode && window.MobileMode.on)) return false;
    if (!this.playScene() || Game.ov.length || (Game.trans && Game.trans.phase === 'out')) return false;
    const sc = Game.scene; if (sc && sc.over) return false; if (Game.name !== 'Walk' && !Input.wantControls) return false;
    return true;
  },
  /* logical pixels per CSS pixel, so buttons keep their physical size on every screen */
  unit() { const c = Input.canvas; if (!c) return 1; const r = c.getBoundingClientRect(); return W / Math.max(200, r.width); },
  layout() {
    const u = this.unit(), k = clamp(num(Save.s.btnSize, 1), 0.7, 1.5), big = clamp(68 * u * k, 46, 110), med = big * 0.78, sm = Math.max(big * 0.66, 46 * u * k), m = Math.max(10, 12 * u), lefty = !!Save.s.lefty, md = this.mode();
    const X = x => (lefty ? W - x : x), B = [];
    const add = (id, act, label, cx, cy, s, o) => B.push(Object.assign({ id, act, label, x: X(cx) - s / 2, y: cy - s / 2, s, cx: X(cx), cy }, o || {}));
    const rx = W - m - big / 2, ry = H - m - big / 2;
    if (md === 'walk') {
      add('jump', 'jump', 'JUMP', rx, ry, big * 1.15, { big: true });
    } else if (md === 'pod') {
      add('act', 'interact', this.verb, rx, ry, big, { big: true });
      add('inv', 'inv', 'POCKETS', rx - big / 2 - m - med / 2, H - m - med / 2, med, { small: true });
      add('run', 'sprint', 'RUN', rx, ry - big / 2 - m - med / 2, med, { small: true });
    } else {
      add('act', 'interact', this.verb, rx, ry, big, { big: true });
      add('jump', 'jump', 'JUMP', rx - big / 2 - m - med / 2, H - m - med / 2, med);
      add('duck', 'crouch', 'DUCK', rx, ry - big / 2 - m - med / 2, med);
      add('use', 'use', 'USE', rx - big / 2 - m - med / 2, H - m - med - m - med / 2, med);
      const row = ry - big / 2 - m - med - m - sm / 2;
      add('lamp', 'light', 'LAMP', rx + (big - sm) / 2, row, sm, { small: true });
      add('run', 'sprint', 'RUN', rx + (big - sm) / 2 - sm - m * 0.7, row, sm, { small: true });
      const sc = Game.scene, many = sc && sc.w && sc.w.surv && sc.w.surv.filter(s => !s.down && !s.gone).length > 1;
      if (many) add('sw', 'sw', 'SWAP', rx + (big - sm) / 2 - (sm + m * 0.7) * 2, row, sm, { small: true });
      add('inv', 'inv', 'BOOK', rx + (big - sm) / 2 - (sm + m * 0.7) * (many ? 3 : 2), row, sm, { small: true });
    }
    add('pause', 'pause', 'II', m + sm / 2, H / 2 - 30, sm, { small: true, sys: true });
    this.btns = B; this.R = clamp(56 * u * k, 40, 90);
    const hx = lefty ? W - m - this.R * 1.3 : m + this.R * 1.3, hy = H - m - this.R * 1.3;
    this.stick.hx = hx; this.stick.hy = hy;
    this.zone = lefty ? { x0: W * 0.55, x1: W, y0: 60, y1: H } : { x0: 0, x1: W * 0.45, y0: 60, y1: H };
  },
  hit(p) { const pad = 8; for (const b of this.btns) if (p.x >= b.x - pad && p.x <= b.x + b.s + pad && p.y >= b.y - pad && p.y <= b.y + b.s + pad) return b; return null; },
  press(b, id) {
    this.own[id] = b.id; this.held[b.id] = true; this.anim[b.id] = 1; Input.dev.main.buf[b.act] = true; Input.tHeld[b.act] = true; Input.tAnim[b.act] = 1;
    if (b.act === 'pause') Input.menuBuf.back = false;
    if (Save.s.haptics) { try { if (navigator.vibrate) navigator.vibrate(b.big ? 12 : 8); } catch (e) { /* optional */ } }
  },
  release(id) {
    const bid = this.own[id]; if (!bid) return; delete this.own[id];
    for (const k in this.own) if (this.own[k] === bid) return;
    this.held[bid] = false; const b = this.btns.find(z => z.id === bid); if (b) Input.tHeld[b.act] = false;
  },
  releaseAll() { for (const id in this.own) this.release(id); this.own = {}; for (const b of this.btns) Input.tHeld[b.act] = false; this.held = {}; this.endStick(); },
  startStick(id, p) {
    const s = this.stick, fixed = !!Save.s.fixedStick; s.id = id; s.on = true;
    this.used = true; if (fixed) { s.ox = s.hx; s.oy = s.hy; } else { s.ox = p.x; s.oy = p.y; }
    this.moveStick(p);
  },
  moveStick(p) {
    const s = this.stick, R = this.R; let dx = p.x - s.ox, dy = p.y - s.oy; const m = Math.hypot(dx, dy);
    if (m > R && !Save.s.fixedStick) { s.ox += dx * (1 - R / m); s.oy += dy * (1 - R / m); dx = p.x - s.ox; dy = p.y - s.oy; }
    const mm = Math.hypot(dx, dy), k = mm > R ? R / mm : 1; s.x = clamp(dx * k / R, -1, 1); s.y = clamp(dy * k / R, -1, 1);
    const J = Input.joy; J.on = true; J.id = -2; J.ox = s.ox; J.oy = s.oy; J.x = s.x; J.y = s.y;
  },
  endStick() { const s = this.stick; s.id = -1; s.on = false; s.x = s.y = 0; const J = Input.joy; J.on = false; J.id = -1; J.x = J.y = 0; },
  /* what ACTION will do, from the scene's own prompt */
  updateVerb(dt) {
    this.verbT -= dt; if (this.verbT > 0) return; this.verbT = 0.12;
    const sc = Game.scene; let v = 'ACT';
    try {
      if (Game.name === 'Pod') { if (sc.act) v = sc.act.label; else if (sc.cook) v = 'COOK'; }
      else if (sc instanceof PlayScene && sc.w) { const s = sc.activeS(0); if (s) { if (s.hidden) v = 'OUT'; else if (s.sleeping) v = 'WAKE'; else { const a = sc.w.bestAct(s); if (a) v = a.label; } } }
    } catch (e) { v = 'ACT'; }
    v = String(v).replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/)[0] || 'ACT'; this.verb = v.toUpperCase().slice(0, 7);
  },
  draw(ctx) {
    if (!this.ok()) return;
    const a = clamp(num(Save.s.btnOpacity, 0.7), 0.2, 1), E = typeof Look !== 'undefined' ? Look.EMBER : '#e39a45', sc = Game.scene, s = sc && sc.activeS ? sc.activeS(0) : null;
    ctx.save();
    // the stick
    const st = this.stick, R = this.R, sx = st.on ? st.ox : st.hx, sy = st.on ? st.oy : st.hy;
    if (!st.on && this.used && !Save.s.fixedStick) { ctx.globalAlpha = 0; } else ctx.globalAlpha = a * (st.on ? 0.9 : 0.3);
    ctx.fillStyle = 'rgba(12,12,14,0.5)'; ctx.fillRect(sx - R, sy - R, R * 2, R * 2); ctx.strokeStyle = st.on ? E : 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(sx - R + 1, sy - R + 1, R * 2 - 2, R * 2 - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(sx - 1, sy - R + 6, 2, R * 2 - 12); ctx.fillRect(sx - R + 6, sy - 1, R * 2 - 12, 2);
    const kx = sx + st.x * R * 0.8, ky = sy + st.y * R * 0.8, kr = R * 0.42; ctx.fillStyle = st.on ? G.bone : 'rgba(230,230,230,0.7)'; ctx.fillRect(kx - kr, ky - kr, kr * 2, kr * 2); ctx.strokeStyle = G.ink; ctx.lineWidth = 1.5; ctx.strokeRect(kx - kr + 0.75, ky - kr + 0.75, kr * 2 - 1.5, kr * 2 - 1.5);
    if (!st.on && !this.used) txt(ctx, 'DRAG HERE TO MOVE', sx, sy - R - 8, 8.5, G.chalk, 'center', { fixed: true });
    ctx.globalAlpha = a;
    // buttons
    for (const b of this.btns) {
      const on = !!this.held[b.id], an = Math.max(on ? 1 : 0, this.anim[b.id] || 0), sh = an * 2;
      ctx.globalAlpha = a * (b.sys ? 0.75 : 1);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(b.x + 2, b.y + 4, b.s, b.s);
      ctx.fillStyle = on ? G.bone : b.big ? 'rgba(24,24,28,0.82)' : 'rgba(18,18,20,0.7)'; ctx.fillRect(b.x, b.y + sh, b.s, b.s);
      ctx.strokeStyle = on ? E : b.big ? E : 'rgba(255,255,255,0.55)'; ctx.lineWidth = b.big ? 2.5 : 1.5; ctx.strokeRect(b.x + 1, b.y + 1 + sh, b.s - 2, b.s - 2);
      if (b.big && !on) { ctx.fillStyle = E; ctx.fillRect(b.x, b.y + sh, b.s, 3); }
      const lab = b.id === 'act' ? this.verb : b.label, fs = clamp(b.s * (b.big ? 0.2 : 0.22) * (lab.length > 5 ? 0.85 : 1), 7, 17);
      txt(ctx, lab, b.cx, b.cy + fs * 0.35 + sh, fs, on ? G.ink : G.white, 'center', { outline: false, fixed: true });
      // progress: a cooldown on USE, the timer of a held action
      if (s && b.act === 'use' && s.cool > 0) { ctx.fillStyle = E; ctx.fillRect(b.x, b.y + b.s - 4 + sh, b.s * (1 - clamp(s.cool / 0.85, 0, 1)), 4); }
      if (s && b.act === 'interact' && s.busy) { ctx.fillStyle = on ? G.ink : E; ctx.fillRect(b.x, b.y + b.s - 5 + sh, b.s * clamp(s.busy.t / s.busy.dur, 0, 1), 5); }
      if (Game.name === 'Pod' && b.act === 'interact' && sc.act && sc.act.hold && sc.hold > 0) { ctx.fillStyle = on ? G.ink : E; ctx.fillRect(b.x, b.y + b.s - 5 + sh, b.s * clamp(sc.hold / sc.act.hold, 0, 1), 5); }
      if (Game.name === 'Pod' && b.act === 'interact' && sc.cook) { ctx.fillStyle = on ? G.ink : E; ctx.fillRect(b.x, b.y + b.s - 5 + sh, b.s * clamp(sc.cook.p / sc.cook.need, 0, 1), 5); }
      if (b.act === 'sprint' && Save.s.holdToggle && Input.dev.main.held.sprint) { ctx.fillStyle = E; ctx.fillRect(b.x + 3, b.y + 3, 6, 6); }
    }
    ctx.restore();
  },
  tick(dt) {
    for (const k in this.anim) this.anim[k] = Math.max(0, this.anim[k] - dt * 6);
    const ok = this.ok(); if (!ok) { if (Object.keys(this.own).length || this.stick.on) this.releaseAll(); return; }
    this.updateVerb(dt); this.layout();
  }
};

/* ---------- input: touches go to the pad first ---------- */
(function () {
  const op0 = Input.onPtr;
  const passThrough = (self, e, phase) => { const wc = self.wantControls; self.wantControls = false; try { return op0.call(self, e, phase); } finally { self.wantControls = wc; } };
  Input.onPtr = function (e, phase) {
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (!isTouch || !Touch.on()) return Touch.on() ? passThrough(this, e, phase) : op0.call(this, e, phase);
    if (phase === 0) { const first = !this.touch; this.touch = true; this.last = 'touch'; this.lastDev = 'main'; if (first && Touch.refit) Touch.refit(); }
    const id = e.pointerId, mine = Touch.own[id] || id === Touch.stick.id;
    if (!Touch.ok()) { if (mine) { if (id === Touch.stick.id) Touch.endStick(); else Touch.release(id); return; } return passThrough(this, e, phase); }
    if (e.cancelable) e.preventDefault();
    const p = this.toLogical(e);
    if (phase === 0) {
      Bus.emit('firstInput'); this.menuBuf.any = true;
      try { this.canvas.setPointerCapture(id); } catch (err) { /* optional */ }
      Touch.layout(); const b = Touch.hit(p);
      if (b) { Touch.press(b, id); Bus.emit('uiTap', { x: b.cx, y: b.cy }); return; }
      const z = Touch.zone; if (Touch.stick.id < 0 && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1) { Touch.startStick(id, p); return; }
      return passThrough(this, e, phase);
    }
    if (phase === 1) {
      if (id === Touch.stick.id) { Touch.moveStick(p); return; }
      if (Touch.own[id]) { const b = Touch.hit(p); if (b && b.id !== Touch.own[id] && !b.sys) { Touch.release(id); Touch.press(b, id); } return; }
      return passThrough(this, e, phase);
    }
    if (id === Touch.stick.id) { Touch.endStick(); return; }
    if (Touch.own[id]) { Touch.release(id); Touch.fullscreen(); return; }
    Touch.fullscreen();
    return passThrough(this, e, phase);
  };
  // the old circle buttons are retired; the pad above replaces them
  Input.layoutTouch = function () { this.tbtn = []; };
  Input.tbtn = [];
  PlayScene.prototype.renderTouch = function () {};
  // analog movement: full 360 degrees in the Pod, and a soft dead zone everywhere
  const bs0 = Input.beginStep;
  Input.beginStep = function () {
    bs0.call(this);
    const st = Touch.stick; if (!st.on) return; const m = this.dev.main, mag = Math.hypot(st.x, st.y), md = Touch.mode();
    if (md === 'pod') { if (mag < 0.16) { m.mx = 0; m.my = 0; } else { const k = (mag - 0.16) / 0.84 / mag; m.mx = st.x * k; m.my = st.y * k; } m.held.sprint = m.held.sprint || mag > 0.97; }
    else if (md === 'walk') { m.mx = Math.abs(st.x) > 0.25 ? st.x : 0; m.my = st.y; }
  };
})();

/* Android: fullscreen and landscape on the first tap in a game (pointerup counts as a user gesture) */
Touch.fullscreen = function () {
  if (this.fsTried || Save.s.autoFull === false || !this.playScene()) return; this.fsTried = true;
  const e = document.documentElement, req = e.requestFullscreen || e.webkitRequestFullscreen;
  if (!req || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { const pr = req.call(e, { navigationUI: 'hide' }); const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (err) { /* optional */ } }; if (pr && pr.then) pr.then(lock).catch(() => {}); else lock(); } catch (err) { /* optional */ }
};

/* phones are wider than 16:9: widen the view to fill the screen instead of black bars */
function touchAspect() {
  if (!Input.touch || Save.s.wideTouch === false) return null;
  const el = document.getElementById('wrap'); if (!el) return null; const cs = getComputedStyle(el);
  const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const a = w / Math.max(1, h); return a > 16 / 9 + 0.03 ? a : null;
}
function hookTouch() {
  const lv = window.lockdownView; window.lockdownView = a => lv(a || touchAspect());
  const refit = () => { if (!(window.MobileMode && window.MobileMode.on)) setViewAspect(touchAspect()); };
  window.addEventListener('resize', () => setTimeout(refit, 60)); window.addEventListener('orientationchange', () => setTimeout(refit, 300)); setTimeout(refit, 0);
  Touch.refit = refit;
  TOUCH_GLYPH.interact = 'ACT'; TOUCH_GLYPH.jump = 'JUMP'; TOUCH_GLYPH.sprint = 'RUN'; TOUCH_GLYPH.inv = 'BOOK';
  if (PLAY_SCENES.indexOf('Pod') < 0) PLAY_SCENES.push('Pod');
  const upd = Game.update;
  Game.update = function (dt) { Touch.tick(dt); return upd.call(this, dt); };
  const common = Game.renderCommon;
  Game.renderCommon = function (ctx) { Touch.draw(ctx); common.call(this, ctx); };
  window.addEventListener('blur', () => Touch.releaseAll());
  document.addEventListener('visibilitychange', () => { if (document.hidden) Touch.releaseAll(); });
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments), s = Save.s, sv = () => Save.write();
    const at = a.findIndex(it => it.label === 'Touch button size');
    const items = [
      { type: 'toggle', label: 'Touch controls', get: () => s.touchUI !== false, set: v => { s.touchUI = v; sv(); }, sub: 'On-screen stick and buttons on phones and tablets. They hide while a menu is open.' },
      { type: 'toggle', label: 'Left-handed touch', get: () => !!s.lefty, set: v => { s.lefty = v; sv(); }, sub: 'Buttons on the left, the stick on the right.' },
      { type: 'toggle', label: 'Fixed stick', get: () => !!s.fixedStick, set: v => { s.fixedStick = v; sv(); }, sub: 'Off: the stick appears wherever your thumb lands. On: it stays in the corner.' },
      { type: 'toggle', label: 'Fill wide phone screens', get: () => s.wideTouch !== false, set: v => { s.wideTouch = v; sv(); if (Touch.refit) Touch.refit(); }, sub: 'Widen the view to the edges of a long phone screen instead of black bars at the sides.' },
      { type: 'toggle', label: 'Fullscreen on first tap', get: () => s.autoFull !== false, set: v => { s.autoFull = v; sv(); }, sub: 'Android: go fullscreen and lock to landscape when a game starts. On iPhone and iPad, add the game to your home screen instead.' }
    ];
    if (at >= 0) a.splice(at, 0, ...items); else a.push({ type: 'head', label: 'TOUCH' }, ...items);
    return a;
  };
}
if (DEBUG) window.__touch = Touch;
