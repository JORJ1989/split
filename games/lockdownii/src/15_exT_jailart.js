/* ==========================================================================
   SECTION 44: RELEASE 2.1 - FIVE JAILS, AND THE JAIL REDRAWN
   - Five facilities, one picked at random each time you are booked:
     County Pod C (concrete and orange), Riverside Gaol (Victorian brick and
     gaslight), Northgate Correctional (bright, clean, cameras everywhere),
     the Old Armoury (stone, lanterns, Grey Coat guards, cold) and Harbour
     Holding (a converted warehouse: corrugated steel, crates, sodium
     light). Each has its own palette, floor, walls, uniforms, light, props
     and a rule or two of its own.
   - A new renderer: static layers drawn once per tier and reused, with
     far more detail: textured floors (tiles, planks, flagstones, hazard
     lines, drains, stains), patterned walls (brick, panels, stone, ridged
     steel) with lit tops and soft shadows, furnished cells (striped
     mattresses, folded blankets, pillows, photos and posters on the wall,
     books, cups, a mirror over the sink), stairs with steps and rails,
     posters, clocks, cameras, lanterns, crates and banners by facility.
   - Light by the hour: daylight through high windows in shafts with dust,
     warm evenings, a facility's own lamp colour, and real night.
   - New sprites: shoulders and hands, feet that step, shaded uniforms in
     the facility's colours, a dozen hair styles, beards, glasses, bald
     heads; officers with caps, radios and belts; sleepers under blankets.
   ========================================================================== */
const FAC = {
  county: { id: 'county', n: 'County, Pod C', short: 'COUNTY POD C', floor: 'tile', base: [138, 134, 126], up: [118, 122, 126], wall: '#2a2c30', top: '#4d525a', style: 'concrete', cellF: '#6e7073', sheet: '#6f8197', suit: [22, 66, 46], suitMe: 'hsl(24,80%,52%)', co: '#27344c', coCap: '#1a2333', lamp: '255,240,214', night: 'rgba(8,14,34,0.55)', props: ['poster', 'clock', 'board'], d: 'Concrete, orange, and a clock that is always slow.' },
  riverside: { id: 'riverside', n: 'Riverside Gaol', short: 'RIVERSIDE GAOL', floor: 'planks', base: [128, 100, 72], up: [112, 88, 64], wall: '#5a2e24', top: '#83493a', style: 'brick', cellF: '#6b5644', sheet: '#7a6a58', suit: [40, 26, 54], suitMe: 'hsl(40,30%,58%)', co: '#1c1c1e', coCap: '#101012', lamp: '255,196,130', night: 'rgba(20,12,6,0.6)', props: ['arch', 'gas', 'clock'], d: 'Victorian brick by the river. Gaslight, creaking boards, and more searches than anywhere.', searches: 1 },
  northgate: { id: 'northgate', n: 'Northgate Correctional', short: 'NORTHGATE CORRECTIONAL', floor: 'poly', base: [176, 182, 190], up: [156, 164, 174], wall: '#3d4a5c', top: '#7a8ca6', style: 'panel', cellF: '#8d97a3', sheet: '#5c7a9a', suit: [182, 34, 42], suitMe: 'hsl(182,40%,46%)', co: '#1d2a44', coCap: '#121b2e', lamp: '230,242,255', night: 'rgba(6,12,30,0.6)', props: ['camera', 'lines', 'screen'], d: 'Bright, clean and watched. Cameras on every corner: officers notice more.', heatK: 1.4, cos: 4 },
  armoury: { id: 'armoury', n: 'the Old Armoury', short: 'THE OLD ARMOURY', floor: 'flag', base: [102, 100, 94], up: [92, 90, 86], wall: '#34322e', top: '#5a564c', style: 'stone', cellF: '#5c5a54', sheet: '#6a6458', suit: [28, 26, 34], suitMe: 'hsl(28,30%,40%)', co: '#4a4d52', coCap: '#2e3034', lamp: '255,170,90', night: 'rgba(6,8,16,0.68)', props: ['lantern', 'banner', 'straw'], d: 'A stone armoury the Grey Coats use for holding. Cold, dark, lantern-lit. Fewer guards.', cold: 1.3, cos: 2 },
  harbour: { id: 'harbour', n: 'Harbour Holding', short: 'HARBOUR HOLDING', floor: 'concrete', base: [128, 130, 122], up: [114, 118, 112], wall: '#2f3c37', top: '#5b6d65', style: 'steel', cellF: '#66706a', sheet: '#5b7066', suit: [140, 24, 36], suitMe: 'hsl(140,28%,42%)', co: '#22302a', coCap: '#151e19', lamp: '255,188,110', night: 'rgba(14,10,6,0.6)', props: ['crate', 'hazard', 'chain'], d: 'A dockside warehouse turned holding unit. Crates, chain-link, sodium light. Trades are cheap and contraband is everywhere.', cheap: 0.8, contra: 0.25 }
};
const FAC_KEYS = Object.keys(FAC);
const hsla = (h, a) => 'hsla(' + h[0] + ',' + h[1] + '%,' + h[2] + '%,' + (a == null ? 1 : a) + ')';
const shade = (h, d) => [h[0], h[1], clamp(h[2] + d, 4, 96)];
const Art = {
  cache: {}, order: [],
  key: (t, F, mine) => t + '|' + F.id + '|' + mine,
  layer(t, F, mine) {
    const k = this.key(t, F, mine); if (this.cache[k]) return this.cache[k];
    const S = 1.25, c = document.createElement('canvas'); c.width = Math.ceil(POD.MW * S); c.height = Math.ceil(POD.MH * S); const x = c.getContext('2d'); x.scale(S, S);
    this.paint(x, t, F, mine); this.cache[k] = c; this.order.push(k); while (this.order.length > 6) delete this.cache[this.order.shift()]; return c;
  },
  rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; },
  paint(c, t, F, mine) {
    const T = PodMap.tiers[t], R = this.rng(hashStr(F.id + t)), base = t === 1 ? F.base : F.up, MW = POD.MW, MH = POD.MH;
    // ---- floor
    const rgb = (b, d) => 'rgb(' + clamp(b[0] + d | 0, 0, 255) + ',' + clamp(b[1] + d | 0, 0, 255) + ',' + clamp(b[2] + d | 0, 0, 255) + ')';
    if (t >= 6) { c.fillStyle = rgb(base, -20); c.fillRect(0, 0, MW, MH); }
    else if (F.floor === 'tile' || F.floor === 'poly') { const s = F.floor === 'poly' ? 60 : 40; for (let y = 0; y < MH; y += s) for (let xx = 0; xx < MW; xx += s) { c.fillStyle = rgb(base, ((xx / s + y / s) % 2 ? 4 : -3) + R() * 4 - 2); c.fillRect(xx, y, s, s); } c.fillStyle = 'rgba(0,0,0,0.08)'; for (let xx = 0; xx <= MW; xx += s) c.fillRect(xx, 0, 1, MH); for (let y = 0; y <= MH; y += s) c.fillRect(0, y, MW, 1); if (F.floor === 'poly') { const g = c.createLinearGradient(0, 0, MW, MH); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.08)'); c.fillStyle = g; c.fillRect(0, 0, MW, MH); } }
    else if (F.floor === 'planks') { for (let y = 0; y < MH; y += 16) { let xx = -R() * 120; while (xx < MW) { const w = 90 + R() * 120; c.fillStyle = rgb(base, R() * 16 - 8); c.fillRect(xx, y, w, 15); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(xx + w - 1, y, 1, 15); if (R() < 0.3) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(xx + R() * w, y + 6, 6, 2); } xx += w; } c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, y + 15, MW, 1); } }
    else if (F.floor === 'flag') { c.fillStyle = rgb(base, -14); c.fillRect(0, 0, MW, MH); for (let y = 0; y < MH; y += 46) { let xx = -R() * 40; while (xx < MW) { const w = 50 + R() * 50, h = 40 + R() * 6; c.fillStyle = rgb(base, R() * 18 - 9); c.fillRect(xx + 2, y + 2, w - 4, h - 2); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(xx + 2, y + 2, w - 4, 2); xx += w; } } }
    else { c.fillStyle = rgb(base, 0); c.fillRect(0, 0, MW, MH); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + (R() * 0.06) + ')'; c.fillRect(R() * MW, R() * MH, 2 + R() * 30, 2 + R() * 30); } c.fillStyle = 'rgba(0,0,0,0.12)'; for (let xx = 0; xx < MW; xx += 140) c.fillRect(xx, 0, 1, MH); }
    if (t < 6) { // stains, scuffs, drains, painted lines
      for (let i = 0; i < 26; i++) { const xx = R() * MW, y = R() * MH, r = 6 + R() * 26, g = c.createRadialGradient(xx, y, 0, xx, y, r); g.addColorStop(0, 'rgba(40,30,20,' + (0.06 + R() * 0.06) + ')'); g.addColorStop(1, 'rgba(40,30,20,0)'); c.fillStyle = g; c.fillRect(xx - r, y - r, r * 2, r * 2); }
      for (const [dx, dy] of [[220, 380], [1180, 380], [700, 600]]) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(dx - 9, dy - 9, 18, 18); c.fillStyle = 'rgba(160,160,160,0.35)'; for (let k = -6; k <= 6; k += 4) c.fillRect(dx - 7, dy + k, 14, 1.5); }
      if (F.props.indexOf('lines') >= 0 || F.props.indexOf('hazard') >= 0) { const haz = F.props.indexOf('hazard') >= 0; c.fillStyle = haz ? 'rgba(220,180,40,0.5)' : 'rgba(240,240,250,0.5)'; c.fillRect(20, 140, MW - 40, 4); c.fillRect(20, 616, MW - 40, 4); if (haz) { c.fillStyle = 'rgba(20,20,20,0.5)'; for (let xx = 20; xx < MW - 40; xx += 24) c.fillRect(xx, 140, 10, 4); } }
    }
    // ---- the drop on upper tiers is drawn live; the dayroom gets its fixtures
    if (t === 1) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(330, 268, 776, 3); c.fillRect(330, 512, 776, 3); c.fillStyle = 'rgba(227,154,69,0.18)'; c.fillRect(300, 300, 4, 180); c.fillRect(1134, 300, 4, 180); }
    // ---- cast shadows, then cells
    c.fillStyle = 'rgba(0,0,0,0.28)'; for (const q of T.solid) if (q.x >= 0 && q.y >= 0 && q.x < MW && q.y < MH) c.fillRect(q.x + 5, q.y + 7, q.w, q.h);
    for (const ce of T.cells) {
      const own = ce.i === mine, top = ce.top, y0 = ce.y0, h = ce.y1 - ce.y0, x0 = ce.x0, wd = ce.x1 - ce.x0;
      c.fillStyle = own ? shadeHex(F.cellF, 12) : F.cellF; c.fillRect(x0, y0, wd, h); c.fillStyle = 'rgba(0,0,0,0.07)'; for (let yy = y0; yy < y0 + h; yy += 20) c.fillRect(x0, yy, wd, 1);
      const ao = c.createLinearGradient(0, top ? y0 : y0 + h, 0, top ? y0 + 22 : y0 + h - 22); ao.addColorStop(0, 'rgba(0,0,0,0.3)'); ao.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ao; c.fillRect(x0, top ? y0 : y0 + h - 22, wd, 22);
      for (let b = 0; b < 2; b++) { const by = top ? 8 + b * 52 : 666 + b * 52, bx = x0 + 6;
        c.fillStyle = '#80868c'; c.fillRect(bx - 3, by - 3, 42, 46); c.fillStyle = '#a8aeb4'; c.fillRect(bx - 3, by - 3, 42, 2);
        c.fillStyle = '#4f5b69'; c.fillRect(bx, by, 36, 40); c.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 2; k < 36; k += 6) c.fillRect(bx + k, by, 2, 40);
        c.fillStyle = own && b === 1 ? '#8a6a4a' : shadeHex(F.sheet, (ce.i * 7 + b * 13) % 20 - 10); c.fillRect(bx, by + 14, 36, 26); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(bx, by + 14, 36, 2); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(bx, by + 24, 36, 1); c.fillRect(bx, by + 32, 36, 1);
        c.fillStyle = '#e4e0d6'; c.fillRect(bx + 4, by + 2, 28, 10); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(bx + 4, by + 10, 28, 2); }
      const tx = ce.x1, ty = top ? 6 : 738;
      c.fillStyle = '#b9bfc5'; c.fillRect(tx - 28, ty, 22, 16); c.fillStyle = '#7e858c'; c.fillRect(tx - 24, ty + 3, 14, 10); c.fillStyle = '#d6dadd'; c.fillRect(tx - 28, ty, 22, 2);
      c.fillStyle = '#a7adb3'; c.fillRect(tx - 52, ty, 18, 14); c.fillStyle = '#6e757c'; c.fillRect(tx - 48, ty + 3, 10, 8); c.fillStyle = 'rgba(200,230,255,0.5)'; c.fillRect(tx - 50, top ? 1 : 755, 14, 3);
      c.fillStyle = '#5a4a3a'; c.fillRect(tx - 12, top ? 40 : 690, 8, 30); c.fillStyle = ['#a8423c', '#3c6ea8', '#e8e2d0', '#5a8a4a'][ce.i % 4]; c.fillRect(tx - 11, top ? 44 : 694, 6, 5); c.fillRect(tx - 11, top ? 52 : 702, 6, 4);
      // photos and a poster on the back wall, a cup on the floor
      const wy = top ? 2 : 756; c.fillStyle = '#f1ede2'; c.fillRect(x0 + 50, wy - (top ? 0 : 4), 9, 7); c.fillStyle = hsla([(ce.i * 47) % 360, 40, 50]); c.fillRect(x0 + 51, wy + 1 - (top ? 0 : 4), 7, 4);
      if (ce.i % 3 === 0) { c.fillStyle = 'rgba(240,230,200,0.8)'; c.fillRect(x0 + 62, wy - (top ? 0 : 6), 12, 9); }
      c.fillStyle = '#d0d4d8'; c.beginPath(); c.arc(x0 + 46 + (ce.i % 3) * 8, top ? 100 : 660, 3, 0, TAU); c.fill();
      c.fillStyle = own ? 'rgba(227,154,69,0.9)' : 'rgba(230,230,230,0.55)'; c.font = 'bold 8.5px ' + CFG.fonts.type; c.textAlign = 'right'; c.fillText(ce.no, ce.x1 - 8, top ? 110 : 656);
    }
    // ---- walls by facility
    for (const q of T.solid) {
      if (q.x < 0 || q.y < 0 || q.x >= MW || q.y >= MH) continue; this.wall(c, q, F, R);
    }
    c.fillStyle = F.wall; c.fillRect(0, 0, MW, 4); c.fillRect(0, MH - 4, MW, 4); c.fillRect(0, 0, 4, MH); c.fillRect(MW - 4, 0, 4, MH);
    // ---- stairs and props
    for (const o of T.objs) if (o.type === 'up' || o.type === 'down') { c.fillStyle = shadeHex(F.wall, 14); c.fillRect(o.x - 36, o.y - 32, 72, 64); for (let k = 0; k < 8; k++) { const yy = o.y - 30 + k * 7.5; c.fillStyle = 'rgba(255,255,255,' + (o.type === 'up' ? 0.05 + k * 0.03 : 0.26 - k * 0.03) + ')'; c.fillRect(o.x - 33, yy, 66, 5.5); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(o.x - 33, yy + 5.5, 66, 1.5); } c.fillStyle = '#9aa0a6'; c.fillRect(o.x - 37, o.y - 32, 3, 64); c.fillRect(o.x + 34, o.y - 32, 3, 64); }
    if (t <= 5) this.props(c, t, F, R);
  },
  wall(c, q, F, R) {
    c.fillStyle = F.wall; c.fillRect(q.x, q.y, q.w, q.h);
    if (F.style === 'brick') { c.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = q.y; y < q.y + q.h; y += 8) { c.fillRect(q.x, y, q.w, 1); const off = ((y - q.y) / 8) % 2 ? 9 : 0; for (let xx = q.x + off; xx < q.x + q.w; xx += 18) c.fillRect(xx, y, 1, 8); } c.fillStyle = 'rgba(255,200,170,0.05)'; for (let i = 0; i < q.w * q.h / 900; i++) c.fillRect(q.x + R() * q.w, q.y + R() * q.h, 8, 3); }
    else if (F.style === 'stone') { c.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = q.y; y < q.y + q.h; y += 14) { c.fillRect(q.x, y, q.w, 1.5); for (let xx = q.x + (((y - q.y) / 14) % 2 ? 12 : 0); xx < q.x + q.w; xx += 24 + R() * 10) c.fillRect(xx, y, 1.5, 14); } }
    else if (F.style === 'panel') { c.fillStyle = 'rgba(255,255,255,0.08)'; for (let xx = q.x + 30; xx < q.x + q.w; xx += 60) c.fillRect(xx, q.y, 1, q.h); c.fillStyle = 'rgba(0,0,0,0.25)'; for (let xx = q.x + 31; xx < q.x + q.w; xx += 60) c.fillRect(xx, q.y, 1, q.h); }
    else if (F.style === 'steel') { for (let xx = q.x; xx < q.x + q.w; xx += 6) { c.fillStyle = (xx / 6) % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)'; c.fillRect(xx, q.y, 3, q.h); } c.fillStyle = 'rgba(150,80,40,0.12)'; for (let i = 0; i < q.w * q.h / 1600; i++) c.fillRect(q.x + R() * q.w, q.y + R() * q.h, 4 + R() * 10, 2 + R() * 6); }
    else { c.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < q.w * q.h / 1200; i++) c.fillRect(q.x + R() * q.w, q.y + R() * q.h, 3, 3); }
    c.fillStyle = F.top; c.fillRect(q.x, q.y, q.w, 3); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(q.x, q.y, q.w, 1); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(q.x, q.y + q.h - 2, q.w, 2);
  },
  props(c, t, F, R) {
    const P = F.props, put = (x, y, f) => { c.save(); c.translate(x, y); f(); c.restore(); };
    const poster = (x, y, col, lines) => put(x, y, () => { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(2, 3, 34, 24); c.fillStyle = col; c.fillRect(0, 0, 34, 24); c.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i < lines; i++) c.fillRect(4, 5 + i * 5, 26 - (i % 2) * 8, 2); });
    if (t === 1) {
      if (P.indexOf('poster') >= 0) { poster(212, 236, '#e8e2d0', 3); poster(1150, 236, '#d8c070', 3); poster(212, 504, '#c0d0e0', 4); }
      if (P.indexOf('board') >= 0) put(560, 236, () => { c.fillStyle = '#8a6a44'; c.fillRect(0, 0, 70, 26); for (let i = 0; i < 6; i++) { c.fillStyle = ['#f1ede2', '#f0e070', '#e8c0c0'][i % 3]; c.fillRect(4 + i * 11, 4 + (i % 2) * 6, 9, 11); } });
      if (P.indexOf('arch') >= 0) for (const x of [420, 700, 980]) put(x, 236, () => { c.fillStyle = 'rgba(200,220,255,0.25)'; c.fillRect(-20, -4, 40, 30); c.fillStyle = '#4a2a20'; c.fillRect(-1, -4, 2, 30); c.fillRect(-20, 10, 40, 2); });
      if (P.indexOf('gas') >= 0 || P.indexOf('lantern') >= 0) for (const x of [300, 1138]) for (const y of [300, 470]) put(x, y, () => { c.fillStyle = '#2a2016'; c.fillRect(-4, -8, 8, 14); c.fillStyle = 'rgba(255,200,120,0.9)'; c.fillRect(-2.5, -6, 5, 8); });
      if (P.indexOf('banner') >= 0) for (const x of [480, 900]) put(x, 236, () => { c.fillStyle = '#3e4146'; c.fillRect(-16, 0, 32, 40); c.fillStyle = '#7a7d82'; c.fillRect(-10, 8, 20, 3); c.fillRect(-2, 8, 4, 22); });
      if (P.indexOf('straw') >= 0) for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(200,170,90,0.35)'; c.fillRect(140 + R() * 160, 420 + R() * 80, 10, 1.5); }
      if (P.indexOf('crate') >= 0) for (const [x, y] of [[1180, 470], [1214, 470], [1196, 500], [210, 560]]) put(x, y, () => { c.fillStyle = '#7a5c36'; c.fillRect(0, 0, 30, 26); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 12, 30, 2); c.fillRect(14, 0, 2, 26); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(0, 0, 30, 2); });
      if (P.indexOf('chain') >= 0) { c.strokeStyle = 'rgba(180,190,190,0.35)'; c.lineWidth = 1; for (let x = 1150; x < 1390; x += 10) { c.beginPath(); c.moveTo(x, 150); c.lineTo(x + 10, 160); c.stroke(); c.beginPath(); c.moveTo(x + 10, 150); c.lineTo(x, 160); c.stroke(); } }
      if (P.indexOf('screen') >= 0) put(560, 236, () => { c.fillStyle = '#111'; c.fillRect(0, 0, 60, 22); c.fillStyle = 'rgba(120,200,255,0.6)'; c.fillRect(3, 3, 54, 16); });
    }
    if (P.indexOf('camera') >= 0) for (const [x, y] of [[290, 140], [1150, 140], [290, 620], [1150, 620]]) put(x, y, () => { c.fillStyle = '#1a1c20'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.fillStyle = '#d0463c'; c.fillRect(-1, -1, 2, 2); });
    if (t > 1 && P.indexOf('banner') >= 0) for (const x of [180, 1240]) put(x, 240, () => { c.fillStyle = '#3e4146'; c.fillRect(-12, 0, 24, 30); c.fillStyle = '#7a7d82'; c.fillRect(-1.5, 6, 3, 18); });
  }
};
function shadeHex(h, d) { const n = parseInt(h.slice(1), 16), f = v => clamp(v + d, 0, 255) | 0; return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; }

(function () {
  const P = PodScene.prototype;
  // ---- the facility: picked at random when you are booked
  const fr = P.fresh;
  P.fresh = function (p) {
    const st = fr.call(this, p), pick = Save.s.podFac && FAC[Save.s.podFac] ? Save.s.podFac : FAC_KEYS[Math.floor(Math.random() * FAC_KEYS.length)]; st.fac = FAC[pick]; const F = st.fac;
    if (F.cos === 4) st.cos.push({ name: 'CO Okafor', t: 4, x: 1250, y: 560, path: [], wait: 3, roam: true }); else if (F.cos === 2) st.cos.splice(1, 1);
    const names = { riverside: ['Warder Gray', 'Warder Pell', 'Warder Moss'], armoury: ['Grey Coat Hale', 'Grey Coat Sorn'], northgate: ['CO Harlan', 'CO Vance', 'CO Ruiz', 'CO Okafor'], harbour: ['Guard Dorsey', 'Guard Kim', 'Guard Wexler'] }[pick];
    if (names) st.cos.forEach((c, i) => { if (names[i]) c.name = names[i]; });
    for (const n of st.people) { n.look = n.look || this.lookFor(n); if (F.contra) n.contra = Math.random() < F.contra; }
    return st;
  };
  const en = P.enter;
  P.enter = function (p) { en.call(this, p); const st = this.st; if (!st.fac) st.fac = FAC.county; if (!p.resume) setTimeout(() => { if (Game.scene === this) Game.note(st.fac.n.charAt(0).toUpperCase() + st.fac.n.slice(1) + '. ' + st.fac.d, 6); }, 2600); };
  // facility rules
  const up = P.update;
  P.update = function (dt) {
    const st = this.st, h0 = num(st.heat), hu0 = st.hunger; up.call(this, dt); const F = st.fac; if (!F || Game.scene !== this) return;
    if (F.heatK && num(st.heat) > h0) st.heat = clamp(h0 + (st.heat - h0) * F.heatK, 0, 100);
    if (F.cold && st.hunger < hu0) st.hunger = clamp(hu0 - (hu0 - st.hunger) * F.cold, 0, 100);
    if (F.searches && st.searchAt && !st._facS) { st._facS = 1; for (let d = 0; d < 3; d++) st.searchAt.push(st.t + 300 + d * 1440 + Math.random() * 600); st.searchAt.sort((a, b) => a - b); }
  };
  const dl = podDeals;
  podDeals = function (st, n) { const d = dl(st, n); if (st.fac && st.fac.cheap && !d._fac) { d._fac = true; for (const x of d) if (!x.buy) x.wn = Math.max(1, Math.round(x.wn * st.fac.cheap)); } return d; };

  // ---- looks for everybody
  P.lookFor = function (n) {
    const r = Art.rng(hashStr('look' + n.id + (this.st ? this.st.seed : 0)));
    const styles = ['short', 'short', 'bald', 'buzz', 'curly', 'locs', 'braids', 'cap', 'beanie', 'long', 'mohawk', 'grey'];
    return { style: styles[Math.floor(r() * styles.length)], beard: r() < 0.3, glasses: r() < 0.14, bw: 0.88 + r() * 0.3, tat: r() < 0.25, hairL: 6 + Math.floor(r() * 30) };
  };
  P.artPerson = function (ctx, x, y, a, o) {
    const st = this.st, F = (st && st.fac) || FAC.county, n = o.who, L = o.look || { style: 'short', bw: 1, hairL: o.hair || 20 }, skin = 'hsl(24,32%,' + (o.skin || 50) + '%)', skinD = 'hsl(22,30%,' + Math.max(10, (o.skin || 50) - 10) + '%)';
    const suit = o.co ? F.co : hsla(F.suit), suitD = o.co ? shadeHex(F.co, -12) : hsla(shade(F.suit, -14)), suitL = o.co ? shadeHex(F.co, 18) : hsla(shade(F.suit, 14)), bw = 8.6 * (L.bw || 1);
    ctx.save(); ctx.translate(x, y);
    if (o.act === 'sleep') {
      ctx.rotate(Math.PI / 2); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-12, -18, 26, 38); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -20, 6, 0, TAU); ctx.fill(); ctx.fillStyle = 'hsl(28,20%,' + (L.hairL || 18) + '%)'; ctx.beginPath(); ctx.arc(0, -22, 6, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = shadeHex(F.sheet, 4); ctx.fillRect(-12, -10, 24, 28); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-12, -10, 24, 3); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-12, -2, 24, 1); ctx.fillRect(-12, 6, 24, 1);
      const br = Math.sin(Game.time * 1.4 + x) * 0.6; ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(-12, -10 + br, 24, 2); ctx.restore(); return;
    }
    const sw = o.act === 'walk' ? Math.sin(num(o.walk)) : 0, sit = o.act === 'sit';
    // shadow
    const g = ctx.createRadialGradient(3, 5, 2, 3, 5, 16); g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-14, -12, 34, 34);
    ctx.rotate(a);
    // feet
    if (!sit) { ctx.fillStyle = o.co ? '#111' : '#2a2a2a'; ctx.fillRect(1 + sw * 6, -6, 6, 4); ctx.fillRect(1 - sw * 6, 2, 6, 4); }
    // arms and hands
    const ax = sit ? 8 : -2, armY = 11.5 * (L.bw || 1);
    ctx.fillStyle = suitD; ctx.fillRect(ax + sw * 4, -armY - 1, 10, 5); ctx.fillRect(ax - sw * 4, armY - 4, 10, 5);
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(ax + 10 + sw * 4, -armY + 1.5, 2.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ax + 10 - sw * 4, armY - 1.5, 2.6, 0, TAU); ctx.fill();
    if (L.tat && !o.co) { ctx.fillStyle = 'rgba(40,60,90,0.6)'; ctx.fillRect(ax + 6 + sw * 4, -armY, 3, 2); }
    // torso: shoulders, shading, outline
    ctx.fillStyle = suit; ctx.beginPath(); ctx.ellipse(0, 0, bw, 13 * (L.bw || 1), 0, 0, TAU); ctx.fill();
    const sh = ctx.createLinearGradient(-bw, -13, bw, 13); sh.addColorStop(0, 'rgba(255,255,255,0.18)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)'); ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(0, 0, bw, 13 * (L.bw || 1), 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = suitD; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, 0, bw, 13 * (L.bw || 1), 0, 0, TAU); ctx.stroke();
    if (!o.co) { ctx.fillStyle = suitL; ctx.fillRect(-3, -1, 2, 2); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-6, 3, 4, 3); }
    else { ctx.fillStyle = '#111'; ctx.fillRect(-7, -2, 14, 3); ctx.fillStyle = '#d9b44a'; ctx.fillRect(0, -9, 3, 3); ctx.fillStyle = '#0c0c0c'; ctx.fillRect(-5, 7, 5, 4); ctx.fillRect(-4, 10, 1, 4); }
    // head
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, 0, 6.4, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(3.5, -2, 2.6, 0, TAU); ctx.fill();
    const hair = L.style === 'grey' ? 'hsl(30,6%,76%)' : 'hsl(26,22%,' + (L.hairL || 18) + '%)';
    if (o.co) { ctx.fillStyle = F.coCap; ctx.beginPath(); ctx.arc(1, 0, 7.2, Math.PI * 0.4, Math.PI * 1.6); ctx.fill(); ctx.fillRect(5, -5, 5, 10); ctx.fillStyle = '#d9b44a'; ctx.fillRect(2, -1, 2, 2); }
    else {
      ctx.fillStyle = hair;
      const s = L.style;
      if (s === 'bald') { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(1, -1, 3, 0, TAU); ctx.fill(); }
      else if (s === 'buzz') { ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(1, 0, 6.6, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.globalAlpha = 1; }
      else if (s === 'curly') { for (let k = 0; k < 7; k++) { const an = Math.PI * 0.5 + k * Math.PI / 6; ctx.beginPath(); ctx.arc(1 + Math.cos(an) * 5, Math.sin(an) * 5, 2.8, 0, TAU); ctx.fill(); } }
      else if (s === 'locs' || s === 'braids') { ctx.beginPath(); ctx.arc(0.5, 0, 6.8, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); for (let k = -2; k <= 2; k++) ctx.fillRect(-11, k * 2.6 - 1, s === 'locs' ? 7 : 5, 1.6); }
      else if (s === 'cap' || s === 'beanie') { ctx.fillStyle = s === 'cap' ? hsla([(L.hairL * 37) % 360, 35, 35]) : hsla([(L.hairL * 53) % 360, 30, 30]); ctx.beginPath(); ctx.arc(1, 0, 7, Math.PI * 0.42, Math.PI * 1.58); ctx.fill(); if (s === 'cap') ctx.fillRect(5, -4, 4, 8); }
      else if (s === 'long') { ctx.beginPath(); ctx.arc(0.5, 0, 6.9, Math.PI * 0.45, Math.PI * 1.55); ctx.fill(); ctx.fillRect(-10, -4, 5, 8); }
      else if (s === 'mohawk') { ctx.fillRect(-5, -1.3, 10, 2.6); }
      else { ctx.beginPath(); ctx.arc(0.5, 0, 6.8, Math.PI * 0.55, Math.PI * 1.45); ctx.fill(); }
      if (L.beard) { ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(3.5, 0, 6, -0.9, 0.9); ctx.lineTo(3.5, 0); ctx.fill(); }
      if (L.glasses) { ctx.fillStyle = 'rgba(20,20,20,0.85)'; ctx.fillRect(6, -3.5, 2, 2.5); ctx.fillRect(6, 1, 2, 2.5); ctx.fillRect(6.5, -1, 1, 2); }
    }
    ctx.fillStyle = skinD; ctx.fillRect(7.6, -0.8, 1.6, 1.6);
    ctx.restore();
    if (o.focus) { ctx.strokeStyle = Look_E(); ctx.lineWidth = 1.5; ctx.strokeRect(x - 16.5, y - 16.5, 33, 33); }
    if (o.role && o.role !== 'cellie' && !o.co) { ctx.fillStyle = Look_E(); ctx.fillRect(x + 10, y - 15, 5, 5); }
  };
  // you: feet and hands under the look from the picker
  const dm = P.drawMe;
  P.drawMe = function (ctx, x, y, a, L, walk) {
    const sw = Math.sin(num(walk)), bl = 13 * (L.bh || 1), sk = 'hsl(' + L.skin[0] + ',' + L.skin[1] + '%,' + L.skin[2] + '%)';
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(1 + sw * 6, -6, 6, 4); ctx.fillRect(1 - sw * 6, 2, 6, 4);
    ctx.fillStyle = sk; ctx.beginPath(); ctx.arc(7 + sw * 4, -bl + 2.5, 2.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(7 - sw * 4, bl - 2.5, 2.6, 0, TAU); ctx.fill(); ctx.restore();
    dm.call(this, ctx, x, y, a, L, walk);
  };
  // ---- the new world renderer
  P.artRender = function (ctx) {
    const st = this.st, me = st.me, t = me.t, T = PodMap.tiers[t], ph = this.phase(), ck = podClock(st), night = ph.id === 'lock', F = st.fac || FAC.county, tm = this.blink;
    const Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
    ctx.fillStyle = '#0b0c0e'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.scale(Z, Z); ctx.translate(-cx, -cy);
    const mine = t === st.cell.t ? st.cell.c : -1;
    ctx.drawImage(Art.layer(t, F, mine), 0, 0, POD.MW, POD.MH);
    if (t > 1 && t < 6) { // the drop, live
      const g = ctx.createLinearGradient(0, 232, 0, 528); g.addColorStop(0, '#17181b'); g.addColorStop(0.5, '#222428'); g.addColorStop(1, '#17181b'); ctx.fillStyle = g; ctx.fillRect(300, 232, 838, 296);
      const k = 1 - (t - 1) * 0.06; ctx.save(); ctx.translate(719, 380); ctx.scale(k, k); ctx.translate(-719, -380); ctx.fillStyle = 'rgba(150,146,138,0.28)'; ctx.fillRect(330, 268, 776, 244); ctx.fillStyle = 'rgba(70,70,74,0.9)'; for (const [x, y] of [[470, 320], [670, 320], [870, 320], [470, 450], [670, 450], [870, 450]]) ctx.fillRect(x - 40, y - 25, 80, 50);
      for (const n of st.people) if (n.t === 1) { ctx.fillStyle = hsla(F.suit, 0.75); ctx.fillRect(n.x - 4, n.y - 4, 8, 8); } ctx.restore();
      ctx.fillStyle = 'rgba(8,9,12,' + (0.12 * t) + ')'; ctx.fillRect(300, 232, 838, 296);
      ctx.fillStyle = '#6d7278'; ctx.fillRect(296, 228, 846, 4); ctx.fillRect(296, 528, 846, 4); ctx.fillRect(296, 228, 4, 304); ctx.fillRect(1138, 228, 4, 304); ctx.fillStyle = '#9aa0a6'; for (let x = 300; x <= 1138; x += 38) { ctx.fillRect(x, 226, 3, 8); ctx.fillRect(x, 526, 3, 8); } ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(296, 232, 846, 3); ctx.fillRect(296, 532, 846, 3);
      txt(ctx, 'DAYROOM  ·  ' + (t - 1) + ' FLOOR' + (t > 2 ? 'S' : '') + ' DOWN', 719, 254, 8.5, 'rgba(200,200,200,0.45)', 'center', { outline: false });
    }
    if (this.drawArea) this.drawArea(ctx, t, ph);
    if (mine >= 0) { const c = T.cells[mine]; ctx.strokeStyle = Look_E(); ctx.lineWidth = 2; ctx.strokeRect(c.x0 + 1, c.y0 + 1, c.x1 - c.x0 - 2, c.y1 - c.y0 - 2); }
    // doors: bars that roll
    const shut = ph.locked; for (const d of T.doors) { const own = (st.released || st.late) && t === st.cell.t && d === this.myCell().door, closed = shut && !own, off = closed ? 0 : d.w - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(d.x + off, d.y + 3, d.w - off, d.h); for (let x = d.x + 3 + off * 0.9; x < d.x + d.w + off * 0.9; x += 6.5) { ctx.fillStyle = '#5f656b'; ctx.fillRect(x, d.y - 2, 2.4, d.h + 4); ctx.fillStyle = closed ? '#d5dadf' : '#8a9096'; ctx.fillRect(x, d.y - 2, 1.2, d.h + 4); } ctx.fillStyle = '#3a3e44'; ctx.fillRect(d.x + off, d.y + d.h / 2 - 1.5, d.w - off * 0.6, 3); }
    for (const o of T.objs) this.drawObj(ctx, o, st, ph);
    if (st.mop) for (const s2 of st.mop.spots) if (!s2.done && s2.t === t) { ctx.fillStyle = 'rgba(170,200,220,0.5)'; ctx.beginPath(); ctx.ellipse(s2.x, s2.y, 18, 11, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.3 * Math.sin(tm * 5)) + ')'; ctx.fillRect(s2.x - 6, s2.y - 3, 5, 2); }
    // daylight shafts through high windows (dayroom and tiers), with dust
    const hr = ck.m / 60, day = !night && hr > 6.5 && hr < 20.5, warm = hr > 17 ? clamp((hr - 17) / 3, 0, 1) : 0;
    if (day && t <= 5) { ctx.save(); ctx.globalCompositeOperation = 'screen'; const col = warm ? '255,' + (200 - warm * 40 | 0) + ',' + (150 - warm * 60 | 0) : '255,248,225', ang = (hr - 13) * 0.08; for (const wx of [380, 640, 900, 1160]) { const gx = wx + ang * 300, g = ctx.createLinearGradient(wx, 140, gx, 620); g.addColorStop(0, 'rgba(' + col + ',0.16)'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx - 26, 140); ctx.lineTo(wx + 26, 140); ctx.lineTo(gx + 70, 620); ctx.lineTo(gx - 20, 620); ctx.closePath(); ctx.fill(); if (!Save.s.reduce) for (let k = 0; k < 6; k++) { const p = (tm * 0.03 + k * 0.17 + wx * 0.001) % 1, px = lerp(wx, gx + 25, p) + Math.sin(tm + k * 2) * 12, py = lerp(150, 600, p); ctx.fillStyle = 'rgba(255,250,230,0.35)'; ctx.fillRect(px, py, 1.5, 1.5); } } ctx.restore(); }
    // people
    const ppl = st.people.filter(n => n.t === t).sort((a, b) => a.y - b.y);
    for (const n of ppl) { n.look = n.look || this.lookFor(n); this.drawPerson(ctx, n.x, n.y, n.ang, { skin: n.skin, hair: n.hair, act: n.act, walk: n.walk, met: n.met, role: n.role, look: n.look, focus: this.act && this.act.who === n }); }
    for (const c of st.cos) if (c.t === t) this.drawPerson(ctx, c.x, c.y, c.ang || 0, { co: true, walk: c.walk, act: c.path && c.path.length ? 'walk' : 'idle' });
    this.drawPerson(ctx, me.x, me.y, me.ang, { me: true, hue: me.hue, walk: me.walk, act: this.sleeping ? 'sleep' : (Math.abs(num(me.walk) - num(this._mw)) > 0.001 ? 'walk' : 'idle'), skin: 50, hair: 18 }); this._mw = me.walk;
    // light: the facility's lamps, then evening and night
    const lamps = []; if (t >= 6) { for (let x = 200; x < 1300; x += 260) lamps.push([x, 200], [x, 560]); } else for (let x = 360; x < 1140; x += 170) lamps.push([x, 176], [x, 584]); if (t === 1) for (const x of [470, 670, 870]) lamps.push([x, 385]); lamps.push([120, 280], [120, 500], [1290, 382]);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; const flick = F.id === 'riverside' || F.id === 'armoury';
    lamps.forEach(([x, y], i) => { const on = !night || i % 3 === 0; if (!on) return; const fl = flick && !Save.s.reduce ? 0.85 + 0.15 * Math.sin(tm * 7 + i * 2.3) : 1, a = (night ? 0.16 : 0.18) * fl, r = (night ? 110 : 150) * (F.id === 'armoury' ? 0.85 : 1); const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + F.lamp + ',' + a + ')'); g.addColorStop(1, 'rgba(' + F.lamp + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); });
    ctx.restore();
    lamps.forEach(([x, y], i) => { if (y === 385) return; const off = night && i % 3; if (F.id === 'armoury' || F.id === 'riverside') { ctx.fillStyle = '#2a2016'; ctx.fillRect(x - 4, y - 6, 8, 12); ctx.fillStyle = off ? '#4a3a26' : 'rgba(' + F.lamp + ',0.95)'; ctx.fillRect(x - 2.5, y - 4, 5, 7); } else { ctx.fillStyle = off ? '#555a60' : '#f4f1ea'; ctx.fillRect(x - 14, y - 2, 28, 4); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 14, y + 2, 28, 1); } });
    if (warm && !night) { ctx.fillStyle = 'rgba(255,140,60,' + (0.08 * warm) + ')'; ctx.fillRect(0, 0, POD.MW, POD.MH); }
    if (night) {
      ctx.fillStyle = F.night; ctx.fillRect(0, 0, POD.MW, POD.MH);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      lamps.forEach(([x, y], i) => { if (i % 3) return; const g = ctx.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, 'rgba(' + F.lamp + ',0.3)'); g.addColorStop(1, 'rgba(' + F.lamp + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180); });
      if (t <= 5) for (const c of T.cells) { const g = ctx.createRadialGradient(c.dx, c.top ? 60 : 700, 0, c.dx, c.top ? 60 : 700, 50); g.addColorStop(0, 'rgba(120,140,200,0.07)'); g.addColorStop(1, 'rgba(120,140,200,0)'); ctx.fillStyle = g; ctx.fillRect(c.dx - 50, (c.top ? 60 : 700) - 50, 100, 100); }
      if (t === 1) { const g = ctx.createRadialGradient(14, 340, 0, 14, 340, 70); g.addColorStop(0, 'rgba(255,70,50,0.5)'); g.addColorStop(1, 'rgba(255,70,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 270, 90, 140); }
      ctx.restore();
    }
    for (const n of ppl) if (n.met && Math.hypot(n.x - me.x, n.y - me.y) < 180) txt(ctx, n.name.replace(/ ".*"/, ''), n.x, n.y - 20, 8, 'rgba(240,240,240,0.85)', 'center', { normal: true });
    txt(ctx, me.name, me.x, me.y - 22, 9, G.white, 'center');
    if (this.sleeping) txt(ctx, 'z z z', me.x + 14, me.y - 18 - 4 * Math.sin(tm * 3), 11, G.white, 'left');
    for (const f of this.fl) if (f.t === t) { ctx.globalAlpha = clamp(1.6 - f.a, 0, 1); txt(ctx, f.text, f.x, f.y - f.a * 22, 10, G.white, 'center'); ctx.globalAlpha = 1; }
    ctx.restore();
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (night ? 0.6 : 0.38) + ')'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (this.fade > 0) { ctx.fillStyle = grey(0, this.fade); ctx.fillRect(0, 0, W, H); }
    this.hud(ctx, st, ph, ck);
  };
  // a wall clock in the dayroom with live hands
  const dob = P.drawObj;
  P.drawObj = function (ctx, o, st, ph) {
    dob.call(this, ctx, o, st, ph);
    if (o.type === 'desk' && st.fac && st.fac.props.indexOf('clock') >= 0) { const m = podClock(st).m, x = 140, y = 250; ctx.fillStyle = '#f2efe8'; ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 1.5; ctx.stroke(); const ha = (m / 720) * TAU - Math.PI / 2, ma = (m % 60) / 60 * TAU - Math.PI / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * 6, y + Math.sin(ha) * 6); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ma) * 9, y + Math.sin(ma) * 9); ctx.stroke(); }
  };
})();
function hookArt() {
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments), s = Save.s;
    a.push({ type: 'choice', label: 'Jail', choices: ['random'].concat(FAC_KEYS), get: () => s.podFac || 'random', set: v => { s.podFac = v === 'random' ? null : v; Save.write(); }, fmt: v => (v === 'random' ? 'Random each time' : FAC[v].n.replace(/^the /, 'The ')), sub: 'Which jail you are booked into. Random picks one of the five each time.' });
    return a;
  };
}
if (DEBUG) window.__art = { FAC, Art };
