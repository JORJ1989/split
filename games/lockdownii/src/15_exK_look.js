/* ==========================================================================
   SECTION 35: RELEASE 2.0 - THE EMBER LOOK (a visual overhaul)
   - UI: every panel, menu, toggle, slider, keycap, bubble, bar and banner
     redrawn square-edged and crisp, with one warm accent (ember) for focus.
   - Light: lamps, candles, fires and lanterns now throw warm light over a
     cool, moonlit world; daylight at home is warm. Survivors keep their
     own colours on top. Soft bloom on high quality.
   - Readability: dark sites are less murky, and a soft light follows the
     people you control.
   - Settings > Visual style: Ember (new) or Classic (torn paper, grey).
   ========================================================================== */
const Look = {
  EMBER: '#e39a45', EMBER_D: 'rgba(227,154,69,0.35)',
  on() { return !!Save.data && Save.s.look !== 'classic'; },
  /* the one panel: square, crisp, a short ember bar on top */
  panel(ctx, x, y, w, h, o) {
    o = o || {}; const hc = Save.s.contrast, dark = !!o.dark;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w <= 0 || h <= 0) return;
    ctx.save();
    if (!o.flat) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 3, y + 5, w, h); }
    if (hc) ctx.fillStyle = dark ? G.black : G.white;
    else { const g = ctx.createLinearGradient(0, y, 0, y + h); if (dark) { g.addColorStop(0, '#1e1e20'); g.addColorStop(1, '#121214'); } else { g.addColorStop(0, '#f1eee8'); g.addColorStop(1, '#dbd7ce'); } ctx.fillStyle = g; }
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 1; ctx.strokeStyle = dark ? (hc ? G.white : 'rgba(255,255,255,0.17)') : (hc ? G.black : 'rgba(0,0,0,0.5)'); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (dark && !hc) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 1, y + 1, w - 2, 1); }
    if (!o.plain && w > 60 && h > 26) {
      const bw = Math.min(w, 56); ctx.fillStyle = this.EMBER; ctx.fillRect(x, y, bw, 3);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)'; ctx.fillRect(x + w - 8, y + h - 3, 6, 1); ctx.fillRect(x + w - 3, y + h - 8, 1, 6);
    }
    ctx.restore();
  },
  /* one cheap bloom: shrink the frame, keep the brights, lay it back on softly */
  bloom(ctx) {
    if (!Render.filterOK) return;
    const cv = ctx.canvas; if (!this.bc) { this.bc = document.createElement('canvas'); this.bc.width = 192; this.bc.height = 108; this.bx = this.bc.getContext('2d'); }
    const b = this.bx; this.bf = (this.bf || 0) + 1;
    if (this.bf % 2 === 1) { b.globalCompositeOperation = 'copy'; b.filter = 'brightness(0.85) contrast(3.2)'; b.drawImage(cv, 0, 0, 192, 108); b.filter = 'none'; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.2; ctx.imageSmoothingEnabled = true; ctx.drawImage(this.bc, 0, 0, cv.width, cv.height); ctx.restore();
  },
  /* coloured light: a cool or warm grade, then warm pools from every light source */
  light(ctx, w, X, Y) {
    const L = w.L, run = w.run, t = Game.time, z = w.cam.zoom, night = w.night || !L.home, bulbs = !(run.mods.blackout || w.o.blackout), calm = Save.s.reduce;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const pool = (x, y, r, a, col) => { if (r <= 0 || x < -r || x > W + r || y < -r || y > H + r) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.42, 'rgba(' + col + ',' + (a * 0.42) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    const BULB = '255,205,140', WARM = '255,165,80', FIRE = '255,112,44', COOL = '205,222,255', fl = k => (calm ? 1 : 1 + Math.sin(t * 13 + k) * 0.06 + Math.sin(t * 29 + k * 3) * 0.04);
    for (const li of L.lights) { if (li.on === false || (li.bulb && !bulbs && w.night)) continue; const f = li.flick ? (Math.sin(t * 19 + li.x) > 0.9 ? 0.4 : 1) : 1; pool(X(li.x), Y(w.floorY(li.f) - 64), li.r * z * (night ? 1.05 : 1.3), (night ? 0.24 : 0.14) * f, BULB); }
    for (const o of L.objs) {
      const oy = w.floorY(o.f), x = X(o.x);
      if (x < -260 || x > W + 260) continue;
      if (o.type === 'candle' && (run.candleLit || (w.candle && w.candle.lit))) pool(x, Y(oy - 36), 120 * z * (w.candle ? 0.5 + w.candle.str / 200 : 1) * fl(1), 0.36, WARM);
      else if (o.type === 'heater' && run.heaterOn) pool(x, Y(oy - 20), 90 * z, 0.26, FIRE);
      else if (o.type === 'firebarrel' && (run.barrelLit || o.lit)) pool(x, Y(oy - 34), 150 * z * fl(2), 0.36, FIRE);
      else if (o.type === 'fire') pool(x, Y(oy - 30), 180 * z * fl(3), 0.42, FIRE);
      else if (o.type === 'stove' && L.home) pool(x, Y(oy - 18), 56 * z, 0.18, FIRE);
      else if (o.type === 'lantern' && (L.home || o.lit)) pool(x, Y(oy - 10), 100 * z * fl(4), 0.3, WARM);
      else if (o.type === 'signal' && o.done === 'signal') pool(x, Y(oy - 50), 160 * z * fl(5), 0.4, WARM);
    }
    for (const s of w.surv) {
      const sy = w.entY(s) - 26;
      if (s.lantern) pool(X(s.x + s.face * 11), Y(sy), (s.lantern.dim ? 90 : 170) * z * fl(s.x), 0.34, WARM);
      if (s.light && !s.hidden) {
        const dir = s.face, len = CFG.light.cone, x0 = X(s.x + dir * 8), y0 = Y(sy - 6), x1 = X(s.x + dir * len), sp = Math.tan(CFG.light.half) * len * z, g = ctx.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, 'rgba(' + COOL + ',0.16)'); g.addColorStop(1, 'rgba(' + COOL + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, y0 - 3); ctx.lineTo(x1, y0 - sp); ctx.lineTo(x1, y0 + sp); ctx.lineTo(x0, y0 + 3); ctx.fill();
      }
    }
    ctx.restore();
  }
};

/* ---------- square edges everywhere ---------- */
(function () {
  const rr0 = rrect;
  rrect = function (ctx, x, y, w, h, r) { if (!Look.on()) return rr0(ctx, x, y, w, h, r); ctx.beginPath(); ctx.rect(x, y, w, h); };
  const paper0 = UI.paper;
  UI.paper = function (ctx, x, y, w, h, o) { if (!Look.on()) return paper0.call(this, ctx, x, y, w, h, o); Look.panel(ctx, x, y, w, h, o); };
  const bar0 = UI.bar;
  UI.bar = function (ctx, x, y, w, h, v, o) {
    if (!Look.on()) return bar0.call(this, ctx, x, y, w, h, v, o);
    o = o || {}; v = clamp(num(v) / 100, 0, 1);
    ctx.fillStyle = o.col ? G.pewter : 'rgba(0,0,0,0.65)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; if (!o.col) ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    if (v > 0.01) { ctx.fillStyle = o.col ? o.col : (v < 0.2 ? Look.EMBER : G.chalk); ctx.fillRect(x, y, Math.max(2, w * v), h); if (h >= 4 && !o.col) { ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x, y, Math.max(0, w * v), 1); } }
    if (v < 0.2 && Math.sin(Game.time * TAU * 1.5) > 0) { ctx.strokeStyle = o.col ? G.ink : Look.EMBER; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
    if (Save.s.colorblind || o.ticks) { ctx.fillStyle = grey(20, 0.9); for (let i = 1; i < 4; i++) ctx.fillRect(x + w * i / 4, y, 1, h); }
  };
})();

/* ---------- the menu, redrawn ---------- */
(function () {
  const render0 = Menu.prototype.render;
  Menu.prototype.render = function (ctx) {
    if (!Look.on()) return render0.call(this, ctx);
    const v = this.vis(), rh = this.rowH * textScale(), h = this.height(), x = Math.round(this.x), y = Math.round(this.y), w = this.w, E = Look.EMBER, dt = Game.rdt || 0.016, red = Save.s.reduce;
    if (!this.o.bare) Look.panel(ctx, x, y, w, h, { dark: true });
    if (this.title) { txt(ctx, String(this.title).toUpperCase(), x + 18, y + 26, 13, G.white, 'left', { outline: false }); setFont(ctx, 13); const tw = Math.min(w - 40, ctx.measureText(String(this.title).toUpperCase()).width); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 18, y + 33, w - 36, 1); ctx.fillStyle = E; ctx.fillRect(x + 18, y + 32, Math.min(tw, 28), 2); }
    const y0 = y + (this.title ? 40 : 14), cw = (w - 20) / this.cols; this.rects = [];
    for (let i = 0; i < v.length; i++) {
      const row = Math.floor(i / this.cols) - this.scroll, col = i % this.cols; if (row < 0 || row >= this.maxRows) { this.rects[i] = null; continue; }
      const it = v[i], k = red ? 1 : Ease.outCubic(clamp((this.t - row * 0.03) / 0.22, 0, 1)), rx = x + 10 + col * cw - (1 - k) * 18, ry = y0 + row * rh, selected = i === this.sel;
      this.rects[i] = { x: x + 10 + col * cw, y: ry, w: cw - 4, h: rh - 2 };
      ctx.globalAlpha = k;
      const label = typeof it.label === 'function' ? it.label() : it.label, dis = it.dis && it.dis();
      if (it.type === 'head') { const L2 = String(label).toUpperCase(); ctx.fillStyle = E; ctx.fillRect(rx + 6, ry + rh * 0.6 - 4, 4, 4); txt(ctx, L2, rx + 16, ry + rh * 0.7, 9.5, G.dust, 'left', { outline: false }); setFont(ctx, 9.5); const lw = ctx.measureText(L2).width; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(rx + 24 + lw, ry + rh * 0.58, Math.max(0, cw - lw - 44), 1); ctx.globalAlpha = 1; continue; }
      if (it.type === 'text') { txt(ctx, label, rx + 6, ry + rh * 0.7, 11, G.pewter, 'left', { normal: true, outline: false }); ctx.globalAlpha = 1; continue; }
      if (selected) {
        if (this.hy == null || red || this.cols > 1) this.hy = ry; else this.hy += (ry - this.hy) * Math.min(1, dt * 20);
        const hy = Math.abs(this.hy - ry) < 0.5 ? ry : this.hy;
        ctx.fillStyle = G.bone; ctx.fillRect(rx, hy + 1, cw - 4, rh - 4); ctx.fillStyle = E; ctx.fillRect(rx, hy + 1, 4, rh - 4);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(rx + 4, hy + rh - 5, cw - 8, 2);
      }
      const fg = selected ? G.ink : dis ? G.stone : G.paper, ic = it.icon || MENU_ICONS[label];
      if (ic) UI.icon(ctx, ic, rx + 20, ry + rh * 0.5 - 1, 10, selected ? G.ink : dis ? G.stone : G.chalk);
      txt(ctx, label, rx + (ic ? 32 : 14), ry + rh * 0.7, 12.5, fg, 'left', { outline: false });
      const vx = rx + cw - 14;
      if (it.type === 'toggle') {
        const on = it.get(), key = '_k' + i; this[key] = this[key] == null || red ? (on ? 1 : 0) : this[key] + ((on ? 1 : 0) - this[key]) * Math.min(1, dt * 16); const kk = this[key], sx = vx - 28, sy = ry + rh / 2 - 7;
        ctx.fillStyle = on ? E : (selected ? G.dust : 'rgba(0,0,0,0.55)'); ctx.fillRect(sx, sy, 28, 14); ctx.strokeStyle = selected ? G.ink : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, 27, 13);
        ctx.fillStyle = on ? G.ink : (selected ? G.bone : G.chalk); ctx.fillRect(sx + 2 + kk * 14, sy + 2, 10, 10);
        txt(ctx, on ? 'ON' : 'OFF', sx - 6, ry + rh * 0.68, 8.5, selected ? G.iron : G.dust, 'right', { outline: false });
      } else if (it.type === 'slider') {
        const mn = it.min == null ? 0 : it.min, mx = it.max == null ? 1 : it.max, kk = clamp((it.get() - mn) / (mx - mn), 0, 1), bx = rx + cw * 0.55, bw = cw * 0.4, cy = ry + rh / 2;
        ctx.fillStyle = selected ? G.dust : 'rgba(0,0,0,0.6)'; ctx.fillRect(bx, cy - 2, bw, 4); ctx.fillStyle = selected ? G.ink : E; ctx.fillRect(bx, cy - 2, bw * kk, 4);
        for (let q = 1; q < 4; q++) { ctx.fillStyle = selected ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.2)'; ctx.fillRect(bx + bw * q / 4, cy + 4, 1, 3); }
        ctx.fillStyle = selected ? G.ink : G.bone; ctx.fillRect(bx + bw * kk - 4, cy - 7, 8, 14); ctx.strokeStyle = selected ? G.bone : G.ink; ctx.strokeRect(bx + bw * kk - 3.5, cy - 6.5, 7, 13);
        txt(ctx, Math.round(kk * 100) + '%', bx - 8, ry + rh * 0.68, 9, selected ? G.iron : G.dust, 'right', { outline: false, normal: true });
      } else if (it.type === 'choice') {
        const val = it.fmt ? it.fmt(it.get()) : String(it.get()); setFont(ctx, 12); const vw = ctx.measureText(val).width, nud = selected && !red ? Math.sin(Game.time * 5) * 1.5 : 0;
        txt(ctx, val, vx - 12, ry + rh * 0.7, 12, fg, 'right', { outline: false }); ctx.fillStyle = selected ? E : fg; const cy = ry + rh / 2 - 1;
        ctx.beginPath(); ctx.moveTo(vx - 2 + nud, cy); ctx.lineTo(vx - 7 + nud, cy - 4); ctx.lineTo(vx - 7 + nud, cy + 4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(vx - vw - 22 - nud, cy); ctx.lineTo(vx - vw - 17 - nud, cy - 4); ctx.lineTo(vx - vw - 17 - nud, cy + 4); ctx.fill();
      } else if (it.right) { const rv = typeof it.right === 'function' ? it.right() : it.right; txt(ctx, rv, vx, ry + rh * 0.7, 11, selected ? G.iron : G.dust, 'right', { outline: false }); }
      ctx.globalAlpha = 1;
    }
    const rows = Math.ceil(v.length / this.cols);
    if (rows > this.maxRows) {
      const sh = h - 60, k0 = this.scroll / rows, k1 = this.maxRows / rows; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x + w - 7, y + 44, 3, sh); ctx.fillStyle = E; ctx.fillRect(x + w - 7, y + 44 + sh * k0, 3, Math.max(8, sh * k1));
      if (this.scroll > 0) txt(ctx, '▲ MORE', x + w - 16, y + (this.title ? 22 : 11), 8.5, G.dust, 'right', { fixed: true, outline: false });
      if (this.scroll + this.maxRows < rows) txt(ctx, '▼ MORE', x + w - 16, y + h - 4, 8.5, G.dust, 'right', { fixed: true, outline: false });
    }
    const it = v[this.sel], sub = it && (typeof it.sub === 'function' ? it.sub() : it.sub);
    if (sub && !this.o.noSub) {
      if (this.subFor !== sub) { this.subFor = sub; this.subT = 0; } this.subT = Math.min(1, num(this.subT) + dt * 6); const kk = red ? 1 : Ease.outCubic(this.subT), sy = y + h + 6 - (1 - kk) * 6, sh = 34 * textScale() + 6;
      ctx.globalAlpha = 0.4 + 0.6 * kk; Look.panel(ctx, x, sy, w, sh, { plain: true }); ctx.fillStyle = E; ctx.fillRect(x, sy, 3, sh);
      UI.icon(ctx, 'book', x + 16, sy + 13, 8, G.iron); txtWrap(ctx, sub, x + 28, sy + 16, w - 40, 11, G.ink, { outline: false, normal: true }); ctx.globalAlpha = 1;
    }
  };
})();

/* ---------- coloured light and readability in the world ---------- */
(function () {
  const glows0 = Polish.glows;
  Polish.glows = function (ctx, w, X, Y) { if (Look.on() && !Save.s.contrast) Look.light(ctx, w, X, Y); return glows0.call(this, ctx, w, X, Y); };
  const lights0 = Render.lights;
  Render.lights = function (w, shx, shy) {
    if (!Look.on()) return lights0.call(this, w, shx, shy);
    const L = w.L, d = L.dark; L.dark = Math.min(d, 0.5 + d * 0.36);
    try { lights0.call(this, w, shx, shy); } finally { L.dark = d; }
    const l = this.lctx, c = w.cam, z = c.zoom;
    if (!Save.s.contrast) { l.globalCompositeOperation = 'source-atop'; l.fillStyle = (w.night || !L.home) ? 'rgb(10,20,46)' : 'rgb(46,32,18)'; l.fillRect(0, 0, W, H); }   // tint the darkness itself: cool night, warm day
    l.globalCompositeOperation = 'destination-out';
    for (const s of w.surv) {
      if (!(s.active || s.pl >= 0) || s.hidden) continue;
      const x = (s.x - c.x + shx) * z + W / 2, y = (w.entY(s) - 30 - c.y + shy) * z + H / 2, r = 130 * z, g = l.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,0.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
    }
    l.globalCompositeOperation = 'source-over';
  };
  const post0 = Render.post;
  Render.post = function (ctx, o) {
    if (Look.on() && Save.s.quality === 'high' && !Save.s.lowfx && !this.cheap && !Save.s.contrast) Look.bloom(ctx);
    return post0.call(this, ctx, o);
  };
})();


/* ---------- title and menu backdrops: a cool night with warm windows; tips that never collide ---------- */
(function () {
  const b0 = Render.building;
  Render.building = function (ctx, t, o) {
    const r = b0.call(this, ctx, t, o); if (!Look.on() || Save.s.contrast) return r;
    o = o || {}; ctx.save();
    ctx.globalCompositeOperation = 'color'; ctx.fillStyle = o.dawn ? 'rgba(170,130,100,0.28)' : 'rgba(60,86,132,0.4)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = o.dawn ? 'rgb(255,236,214)' : 'rgb(255,226,186)'; ctx.fillRect(0, 0, W, H);
    ctx.restore(); return r;
  };
  const tip0 = drawTip;
  drawTip = function (ctx, tip, y) {
    if (!Look.on()) return tip0(ctx, tip, y);
    const s = 'TIP  ' + tip, lines = wrapText(ctx, s, 520, 9.5, { normal: true }), h = lines.length * 13 + 8, y0 = Math.min(y, H - 8) - h + 4;
    ctx.fillStyle = 'rgba(10,10,12,0.72)'; ctx.fillRect(14, y0 - 2, 540, h + 2); ctx.fillStyle = Look.EMBER; ctx.fillRect(14, y0 - 2, 3, h + 2);
    lines.forEach((l, i) => txt(ctx, l, 24, y0 + 11 + i * 13, 9.5, G.chalk, 'left', { normal: true, outline: false }));
  };
})();

/* ---------- settings ---------- */
function hookLook() {
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments);
    a.unshift({ type: 'head', label: 'Look' },
      { type: 'choice', label: 'Visual style', choices: ['ember', 'classic'], get: () => (Save.s.look === 'classic' ? 'classic' : 'ember'), set: v => { Save.s.look = v; Save.write(); }, fmt: v => (v === 'classic' ? 'Classic' : 'Ember (2.0)'), sub: 'Ember: square panels, warm lamplight over a cool night, softer darkness. Classic: torn paper and grey.' },
      { type: 'toggle', label: 'Fireflies', get: () => !!Save.s.fireflies, set: v => { Save.s.fireflies = v; Save.write(); }, sub: 'The drifting glow over the whole screen, menus included. Off by default.' }, { type: 'head', label: 'Sound' });
    return a;
  };
}
if (DEBUG) window.__look = Object.assign(Look, { rr: (...a) => rrect(...a) });
