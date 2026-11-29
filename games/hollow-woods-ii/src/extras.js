// Extras: optional side-puzzles, interactive objects, pickups and hazards placed on flat ground.
// Shared by Hollow Woods and Hollow Woods II. Nothing here is needed to finish a level.
(function (G) {
  'use strict';
  // interactive / puzzle objects (20)
  const OBJ = ['bells', 'shroom', 'vent', 'stone', 'lanterns', 'crank', 'drums', 'door', 'runway', 'hourglass', 'timer', 'jar', 'scale', 'toad', 'balloon', 'magnet', 'twins', 'well', 'glass', 'pendulum'];
  // pickups (10) and hazards (10)
  const PICK = ['glim', 'shard', 'star', 'feather', 'boots', 'seed', 'charm', 'clock', 'heart', 'veil'];
  const HAZ = ['thorn', 'flame', 'icicle', 'bog', 'bolt', 'weed', 'bat', 'snap', 'web', 'geyser'];
  const SAFE = ['bog', 'weed', 'bat', 'web', 'geyser'];       // never lethal: allowed in chases and runners
  const EXTRA = ['spring', 'chain', 'hands', 'bigstar'];      // asked for in II (it already has them in I)
  const NAME = { bells: 'ring all three bells', shroom: 'bouncecap', vent: 'updraft', stone: 'stand still', lanterns: 'light all three', crank: 'hold GRAB to wind', drums: 'land on both drums', door: 'twin doors', runway: 'wind road', hourglass: 'slows dangers', timer: 'press, then grab fast', jar: 'stomp the jar', scale: 'wait on the scale', toad: 'greet the toad 3×', balloon: 'balloon', magnet: 'lodestone', twins: 'touch both quickly', well: 'wish: 5 ✦', glass: 'scrying glass', pendulum: 'catch the bell', glim: 'glimmer', shard: 'shield shard', star: 'star', feather: 'feather', boots: 'swift boots', seed: 'spring seed', charm: 'charm', clock: 'clock', heart: 'heart', veil: 'veil', thorn: 'thorns', flame: 'flame jet', icicle: 'icicle', bog: 'bog', bolt: 'storm mark', weed: 'tumbleweed', bat: 'bats', snap: 'snapper', web: 'web', geyser: 'geyser', spring: 'spring pad', chain: 'hold GRAB to pull', hands: 'duck!', bigstar: 'great star' };

  function create(A) {
    let list = [], fx = { glim: 0, shards: 0, fall: 0, boots: 0, seed: 0, magnet: 0, slow: 0, veil: 0, t: 0, ht: 0 }, was = { e: false, g: true }, note = null;
    const say = (s) => { note = { s, t: 2 }; };
    const reward = (o, n, text) => { if (o.done) return; o.done = true; fx.glim += n; say((text || 'Solved!') + '  +' + n + ' ✦'); A.sound(); };

    function init(spots, level, opts) {
      list = []; note = null; fx.fall = fx.boots = fx.seed = fx.magnet = fx.slow = fx.veil = 0;
      const haz = opts.gentle ? SAFE : HAZ, pick = PICK;
      const objs = opts.runner ? ['shroom', 'vent', 'runway', 'hourglass', 'balloon', 'magnet', 'jar', 'drums', 'bells', 'pendulum'] : OBJ;
      let io = level * 5, ip = level * 3, ih = level * 3, ie = level;
      const lethalSet = haz.filter((h) => !SAFE.includes(h));
      let il = level;
      spots.forEach((s, k) => {
        let type;
        if (opts.extra && !opts.runner && k % 5 === 3) { type = EXTRA[ie++ % EXTRA.length]; if ((type === 'hands' || type === 'spring') && s.clear === false) type = type === 'hands' ? 'bigstar' : 'chain'; }
        else if (s.clear && lethalSet.length && il++ % 2 === 0) type = lethalSet[ih++ % lethalSet.length];
        else { const cls = (il + k) % 3; type = cls === 0 ? objs[io++ % objs.length] : cls === 1 ? pick[ip++ % pick.length] : SAFE[ih++ % SAFE.length]; }
        list.push({ type, x: s.x, y: s.y, done: false, n: 0, t: k * 0.73, s: [0, 0, 0], on: false, was: false });
      });
    }

    // Make sure every type is on the level: add the missing ones wherever there is room.
    function fill(cands, types) {
      const NEED = ['thorn', 'flame', 'icicle', 'bolt', 'snap', 'door', 'runway'];   // need wide open ground
      const have = new Set(list.map((o) => o.type));
      const missing = types.filter((t) => !have.has(t)).sort((a, b) => NEED.includes(b) - NEED.includes(a));
      missing.forEach((type, i) => {
        const ok = cands.filter((c) => (c.clear || !NEED.includes(type)) && list.every((o) => Math.abs(o.x - c.x) >= 90 || Math.abs(o.y - c.y) > 60));
        if (!ok.length) return;
        const s = ok[Math.floor(((i * 0.618) % 1) * ok.length)];
        list.push({ type, x: s.x, y: s.y, done: false, n: 0, t: i * 0.73, s: [0, 0, 0], on: false, was: false });
      });
    }
    function add(type, x, y, extra) { list.push(Object.assign({ type, x, y, done: false, n: 0, t: list.length * 0.73, s: [0, 0, 0], on: false, was: false }, extra)); }

    function step(dt) {
      const p = A.player();
      if (!p) return;
      fx.t += dt; fx.ht += dt * (fx.slow > 0 ? 0.4 : 1);
      for (const k of ['fall', 'boots', 'seed', 'magnet', 'slow', 'veil']) if (fx[k] > 0) fx[k] -= dt;
      if (note && (note.t -= dt) <= 0) note = null;
      const press = p.use && !was.e; was.e = p.use;
      const jumped = was.g && !p.grounded && p.vy < -100; was.g = p.grounded;
      if (jumped && fx.seed > 0) A.bounce(p.vy * 1.18);
      if (fx.fall > 0 && p.vy > 90) A.bounce(90);
      if (fx.boots > 0 && p.grounded && Math.abs(p.vx) > 5) A.nudge(Math.sign(p.vx) * 60 * dt);
      for (const o of list) {
        const dx = p.cx - o.x, ad = Math.abs(dx);
        if (ad > 320) continue;
        const up = o.y - p.feet;                       // height of the feet above this spot's ground
        const touch = (ox, oy, rx, ry) => Math.abs(p.cx - (o.x + ox)) < (rx || 16) && p.top - 4 < o.y + oy && p.feet + 4 > o.y + oy - (ry || 0);
        const standing = p.grounded && Math.abs(up) < 6 && ad < 22;
        const entered = (c) => { const r = c && !o.was; o.was = c; return r; };
        const lethal = (c) => { if (c && fx.veil <= 0) A.hit(); };
        const m = (fx.ht + o.t) % 3.2;
        o.t2 = Math.max(0, (o.t2 || 0) - dt);
        switch (o.type) {
          // ---- objects ----
          case 'bells': for (let i = 0; i < 3; i++) if (!o.done && touch(-40 + i * 40, -78, 14, 16) && o.n === i) { o.n++; A.sound(); if (o.n === 3) reward(o, 5); } break;
          case 'shroom': if (ad < 20 && up >= -2 && up < 14 && p.vy > 60) { A.bounce(-640); o.t2 = 0.25; } break;
          case 'spring': if (ad < 20 && up >= -2 && up < 12 && p.vy >= 0 && !p.crouch && o.t2 <= 0) { A.bounce(-700); o.t2 = 0.8; } break;
          case 'vent': if (ad < 24 && up < 130 && up > -4 && !p.grounded) { if (o.n < 0.5 && p.vy > -160) A.bounce(p.vy - 2400 * dt); o.n += dt; } else if (ad > 40 || p.grounded) o.n = 0; break;
          case 'stone': if (standing && Math.abs(p.vx) < 5) { o.n += dt; if (o.n > 1.5 && !o.done) { A.shield(); reward(o, 2, 'The stone shields you'); } } else o.n = 0; break;
          case 'lanterns': for (let i = 0; i < 3; i++) if (touch(-50 + i * 50, -20, 12, 20) && !o.s[i]) { o.s[i] = 1; A.sound(); if (o.s.every(Boolean)) reward(o, 4, 'All lit'); } break;
          case 'crank': if (ad < 26 && p.use) { o.n = Math.min(1, o.n + dt * 0.8); if (o.n >= 1) reward(o, 4, 'Wound'); } break;
          case 'chain': if (ad < 26 && p.use) { o.n = Math.min(1, o.n + dt); if (o.n >= 1 && !o.done) { A.shield(); reward(o, 4, 'Something drops'); } } else if (!o.done) o.n = Math.max(0, o.n - dt * 2); break;
          case 'drums': for (let i = 0; i < 2; i++) if (!o.s[i] && p.grounded && Math.abs(up) < 6 && Math.abs(dx - (i ? 40 : -40)) < 14 && !o.was) { o.s[i] = 1; A.sound(); } if (o.s[0] && o.s[1]) reward(o, 3, 'Drum song'); o.was = false; break;
          case 'door': if (!o.done && ad < 12 && p.grounded && press) { o.done = true; fx.glim += 2; A.nudge(96); say('Through the little door'); A.sound(); } break;
          case 'runway': if (ad < 60 && p.grounded && Math.abs(up) < 6 && p.vx > 5) A.nudge(90 * dt); break;
          case 'hourglass': if (!o.done && touch(0, -18, 16, 16)) { o.done = true; fx.slow = 8; say('Time thickens'); A.sound(); } break;
          case 'timer': if (!o.on && !o.done && ad < 18 && press) { o.on = true; o.n = 2.5; A.sound(); } if (o.on) { o.n -= dt; if (touch(70, -60, 16, 18)) { o.on = false; reward(o, 5, 'In time'); } else if (o.n <= 0) o.on = false; } break;
          case 'jar': if (!o.done && ad < 18 && up > 6 && up < 30 && p.vy > 60) { A.bounce(-420); reward(o, 5, 'Fireflies!'); } break;
          case 'scale': if (standing) { o.n = Math.min(1, o.n + dt / 2); if (o.n >= 1) reward(o, 3, 'Balanced'); } else o.n = Math.max(0, o.n - dt); break;
          case 'toad': if (ad < 28 && press && !o.done) { o.n++; o.t2 = 0.3; A.sound(); if (o.n >= 3) reward(o, 3, 'The toad approves'); } break;
          case 'balloon': if (!o.done && touch(0, -56, 16, 20)) { o.done = true; fx.fall = 6; A.bounce(-420); say('Float'); } break;
          case 'magnet': if (!o.done && touch(0, -14, 16, 14)) { o.done = true; fx.magnet = 10; say('Lodestone: pickups come to you'); A.sound(); } break;
          case 'twins': for (let i = 0; i < 2; i++) if (touch(i ? 70 : -70, -16, 12, 16)) o.s[i] = 2.2; if (o.s[0] > 0 && o.s[1] > 0) reward(o, 4, 'In harmony'); o.s[0] -= dt; o.s[1] -= dt; break;
          case 'well': if (!o.done && ad < 22 && press) { if (fx.glim >= 5) { o.done = true; fx.glim -= 5; A.life(); say('Wish granted'); A.sound(); } else say('The well wants 5 ✦'); } break;
          case 'glass': if (!o.on && ad < 18 && press) { o.on = true; say('Something appears…'); A.sound(); } if (o.on && touch(80, -50, 16, 18)) reward(o, 5, 'Found it'); break;
          case 'pendulum': if (!o.done && touch(Math.sin(fx.t * 2 + o.t) * 50, -70, 15, 16)) reward(o, 3, 'Caught'); break;
          // ---- pickups ----
          case 'glim': case 'shard': case 'star': case 'feather': case 'boots': case 'seed': case 'charm': case 'clock': case 'heart': case 'veil': case 'bigstar': {
            if (o.done) break;
            if (fx.magnet > 0 && ad < 140) { o.x += Math.sign(dx) * 110 * dt; }
            if (!touch(0, -20, 16, 18)) break;
            o.done = true; A.sound(); say(NAME[o.type]);
            if (o.type === 'glim') fx.glim += 1; else if (o.type === 'shard') { if (++fx.shards % 3 === 0) A.shield(); say('shield shard ' + (((fx.shards - 1) % 3) + 1) + '/3'); }
            else if (o.type === 'star') A.star(6); else if (o.type === 'bigstar') A.star(12); else if (o.type === 'feather') fx.fall = 8; else if (o.type === 'boots') fx.boots = 8;
            else if (o.type === 'seed') fx.seed = 10; else if (o.type === 'charm') fx.magnet = 12; else if (o.type === 'clock') fx.slow = 8; else if (o.type === 'heart') A.life(); else fx.veil = 7;
            break;
          }
          // ---- hazards ----
          case 'thorn': lethal(ad < 14 && up < 12 && up > -8); break;
          case 'flame': o.on = m > 2.1; lethal(o.on && ad < 13 && up < 44 && up > -8); break;
          case 'snap': o.on = m > 2.3; lethal(o.on && ad < 15 && up < 30 && up > -8); break;
          case 'bolt': o.on = m > 2.9; lethal(o.on && ad < 14 && up < 140 && up > -8); break;
          case 'icicle': { if (!o.on && !o.done && ad < 70) { o.on = true; o.n = 0; } if (o.on) { o.n += dt * (fx.slow > 0 ? 0.4 : 1); const iy = -150 + Math.max(0, o.n - 0.7) ** 2 * 500; lethal(o.n > 0.7 && ad < 11 && p.top < o.y + iy + 18 && p.feet > o.y + iy); if (iy > -16) { o.on = false; o.done = true; } } break; }
          case 'hands': if (o.low) { o.on = m > 2.2; lethal(o.on && ad < 16 && p.feet > o.y - 30 && p.top < o.y); } else lethal(ad < 18 && p.top < o.y - 24 && p.feet > o.y - 52); break;
          case 'bog': if (ad < 34 && p.grounded && Math.abs(up) < 6 && fx.veil <= 0) A.nudge(-p.vx * 0.5 * dt); break;
          case 'web': if (ad < 16 && up < 40 && up > -8 && fx.veil <= 0) A.nudge(-p.vx * 0.65 * dt); break;
          case 'weed': case 'bat': { const wx = Math.sin(fx.ht * 1.4 + o.t) * 80, wy = o.type === 'bat' ? -46 : -12; if (o.t2 <= 0 && entered(touch(wx, wy, 13, 10)) && fx.veil <= 0) { o.t2 = 2.5; A.nudge(dx > wx ? 22 : -22); say(o.type === 'bat' ? 'bats!' : 'oof'); } break; }
          case 'geyser': o.on = m > 2.4; if (o.on && ad < 16 && up < 20 && up > -8 && p.vy > -100) A.bounce(-560); break;
        }
      }
    }

    function draw(g, left, right) {
      g.save(); g.lineWidth = 2; g.textAlign = 'center'; g.font = 'italic 11px Georgia';
      const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
      const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      const line = (a, b, c, d, col) => { g.strokeStyle = col || '#000'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
      const tri = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - h); g.lineTo(x + w, y); g.closePath(); g.fill(); };
      const glow = (c) => { g.shadowColor = c; g.shadowBlur = 10; };
      const t = fx.t, p = A.player();
      for (const o of list) {
        const x = o.x, y = o.y; if (x < left - 200 || x > right + 200) continue;
        g.save();
        const lit = o.done ? '#667' : '#fff', m = (fx.ht + o.t) % 3.2;
        switch (o.type) {
          case 'bells': for (let i = 0; i < 3; i++) { const bx = x - 40 + i * 40; line(bx, y - 130, bx, y - 90, '#888'); tri(bx, y - 74, 9, 18, i < o.n ? '#ffe9a8' : '#bbc'); g.fillStyle = '#fff'; g.fillText(i + 1, bx, y - 62); } break;
          case 'shroom': { const z = o.t2 > 0 ? 5 : 0; box(x - 4, y - 10, 8, 10, '#ddd'); g.fillStyle = '#d8607a'; g.beginPath(); g.ellipse(x, y - 10 + z, 18, 9 - z / 2, 0, 3.1416, 0); g.fill(); break; }
          case 'spring': { for (let i = 0; i < 4; i++) line(x - 12, y - 2 - i * 3, x + 12, y - 4 - i * 3, '#ccd'); box(x - 15, y - 15, 30, 3, '#fff'); break; }
          case 'vent': box(x - 16, y - 5, 32, 5, '#334'); for (let i = 0; i < 7; i++) dot(x + Math.sin(i * 2 + t * 3) * 12, y - ((t * 60 + i * 19) % 130), 1.5, 'rgba(210,240,255,.7)'); break;
          case 'stone': tri(x, y, 12, 30, lit); if (o.n > 0 && !o.done) box(x - 15, y - 40, 30 * Math.min(1, o.n / 1.5), 3, '#8f8'); break;
          case 'lanterns': for (let i = 0; i < 3; i++) { const lx = x - 50 + i * 50; line(lx, y, lx, y - 22, '#666'); if (o.s[i]) glow('#ffcf6a'); dot(lx, y - 27, 6, o.s[i] ? '#ffe39a' : '#444'); g.shadowBlur = 0; } break;
          case 'crank': g.strokeStyle = lit; g.beginPath(); g.arc(x, y - 22, 11, 0, 6.283); g.stroke(); line(x, y - 22, x + Math.cos(o.n * 12) * 11, y - 22 + Math.sin(o.n * 12) * 11, lit); line(x, y - 11, x, y, '#666'); box(x - 15, y - 42, 30 * o.n, 3, '#8f8'); break;
          case 'chain': { const d = o.n * 14; for (let i = 0; i < 6; i++) { g.strokeStyle = '#ccd'; g.beginPath(); g.arc(x, y - 96 + i * 11 + d, 4, 0, 6.283); g.stroke(); } glow('#fff'); g.strokeStyle = lit; g.beginPath(); g.arc(x, y - 24 + d, 8, 0, 6.283); g.stroke(); break; }
          case 'drums': for (let i = 0; i < 2; i++) { const dx = x + (i ? 40 : -40); box(dx - 12, y - 5, 24, 5, o.s[i] ? '#ffe39a' : '#a86'); } break;
          case 'door': for (const q of [x, x + 96]) { g.strokeStyle = lit; g.beginPath(); g.arc(q, y - 24, 11, 3.1416, 0); g.lineTo(q + 11, y); g.moveTo(q - 11, y - 24); g.lineTo(q - 11, y); g.stroke(); } break;
          case 'runway': for (let i = 0; i < 6; i++) { const q = x - 55 + ((i * 20 + t * 50) % 120); line(q, y - 8, q + 5, y - 4, '#bdf'); line(q + 5, y - 4, q, y, '#bdf'); } break;
          case 'hourglass': if (!o.done) { tri(x, y - 8, 8, 12, '#ffd'); tri(x, y - 32, 8, -12, '#ffd'); } break;
          case 'timer': box(x - 9, y - 6, 18, 6, o.on ? '#8f8' : lit); if (o.on) { glow('#ffe'); dot(x + 70, y - 60, 6, '#ffe39a'); g.shadowBlur = 0; box(x - 15, y - 20, 12 * o.n, 3, '#8f8'); } break;
          case 'jar': if (!o.done) { g.strokeStyle = '#cef'; g.strokeRect(x - 9, y - 20, 18, 20); for (let i = 0; i < 3; i++) dot(x + Math.sin(t * 3 + i * 2) * 5, y - 10 + Math.cos(t * 4 + i) * 5, 2, '#ff8'); } break;
          case 'scale': box(x - 18, y - 4, 36, 4, lit); box(x - 15, y - 14, 30 * o.n, 3, '#8f8'); break;
          case 'toad': { const j = o.t2 > 0 ? 5 : 0; dot(x, y - 7 - j, 9, '#5a8f5a'); dot(x - 5, y - 15 - j, 3, '#fff'); dot(x + 5, y - 15 - j, 3, '#fff'); break; }
          case 'balloon': if (!o.done) { line(x, y - 20, x, y - 48, '#999'); dot(x, y - 58 + Math.sin(t * 2) * 3, 11, '#e66a6a'); } break;
          case 'magnet': if (!o.done) { g.strokeStyle = '#f88'; g.lineWidth = 5; g.beginPath(); g.arc(x, y - 18, 8, 0, 3.1416); g.stroke(); } break;
          case 'twins': for (let i = 0; i < 2; i++) { glow('#acf'); dot(x + (i ? 70 : -70), y - 16, 6, o.s[i] > 0 || o.done ? '#fff' : '#668'); } break;
          case 'well': g.strokeStyle = lit; g.strokeRect(x - 14, y - 14, 28, 14); line(x - 14, y - 14, x - 14, y - 32, '#888'); line(x + 14, y - 14, x + 14, y - 32, '#888'); tri(x, y - 30, 18, 10, '#555'); break;
          case 'glass': g.strokeStyle = lit; g.beginPath(); g.arc(x, y - 24, 8, 0, 6.283); g.stroke(); line(x, y - 16, x, y, '#888'); if (o.on && !o.done) { glow('#cff'); dot(x + 80, y - 50, 5, '#dff'); } break;
          case 'pendulum': { const q = x + Math.sin(t * 2 + o.t) * 50; line(x, y - 160, q, y - 70, '#888'); tri(q, y - 62, 8, 15, o.done ? '#667' : '#ffe39a'); break; }
          case 'glim': case 'shard': case 'star': case 'feather': case 'boots': case 'seed': case 'charm': case 'clock': case 'heart': case 'veil': case 'bigstar': {
            if (o.done) break;
            const q = y - 22 + Math.sin(t * 3 + o.t) * 3, col = { glim: '#ffe39a', shard: '#9df', star: '#fff6a0', feather: '#eef', boots: '#fb7', seed: '#9e8', charm: '#f9b', clock: '#cbf', heart: '#f66', veil: '#bbb', bigstar: '#fff' }[o.type];
            glow(col); g.fillStyle = col; g.strokeStyle = col;
            if (o.type === 'star' || o.type === 'bigstar') { const R = o.type === 'star' ? 8 : 12; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, r = i % 2 ? R / 2 : R; g.lineTo(x + Math.cos(a) * r, q + Math.sin(a) * r); } g.fill(); }
            else if (o.type === 'heart') { dot(x - 3.5, q - 2, 4.5, col); dot(x + 3.5, q - 2, 4.5, col); tri(x, q, 8, -9, col); }
            else if (o.type === 'feather') { g.beginPath(); g.ellipse(x, q, 3.5, 11, 0.6, 0, 6.283); g.fill(); }
            else if (o.type === 'boots') { box(x - 6, q - 8, 6, 14, col); box(x - 6, q + 2, 13, 5, col); }
            else if (o.type === 'clock') { g.beginPath(); g.arc(x, q, 8, 0, 6.283); g.stroke(); line(x, q, x, q - 6, col); line(x, q, x + 5, q, col); }
            else if (o.type === 'shard') { tri(x, q, 5, 10, col); tri(x, q, 5, -10, col); }
            else if (o.type === 'seed') { g.beginPath(); g.ellipse(x, q + 2, 5, 7, 0, 0, 6.283); g.fill(); line(x, q - 5, x + 5, q - 11, col); }
            else if (o.type === 'charm') { g.beginPath(); g.arc(x, q, 7, 0, 6.283); g.stroke(); dot(x, q + 7, 3, col); }
            else if (o.type === 'veil') { g.beginPath(); g.arc(x, q - 2, 8, 3.1416, 0); g.lineTo(x + 8, q + 8); g.lineTo(x, q + 4); g.lineTo(x - 8, q + 8); g.closePath(); g.fill(); }
            else dot(x, q, 5, col);
            break;
          }
          case 'thorn': for (let i = -1; i <= 1; i++) tri(x + i * 9, y, 5, 13, '#000'); g.strokeStyle = '#fff'; g.beginPath(); for (let i = -14; i <= 14; i += 7) g.lineTo(x + i, y - (i % 2 ? 12 : 3)); g.stroke(); break;
          case 'flame': box(x - 11, y - 5, 22, 5, '#000'); if (m > 2.1) { glow('#f70'); tri(x, y - 4, 10, 40 + Math.sin(t * 30) * 4, '#ff8a2a'); tri(x, y - 4, 5, 24, '#ffe08a'); } else if (m > 1.5) tri(x, y - 4, 4, 9, '#a50'); break;
          case 'snap': { const h = m > 2.3 ? 28 : 8; line(x, y, x, y - h, '#264'); tri(x - 7, y - h, 7, 9, '#c33'); tri(x + 7, y - h, 7, 9, '#c33'); if (m > 1.7 && m <= 2.3) dot(x, y - 18, 2, '#f55'); break; }
          case 'bolt': dot(x, y - 2, 4, m > 2.1 ? '#ff6' : '#556'); if (m > 2.1 && m <= 2.9) line(x, y - 140, x, y, 'rgba(255,255,150,.3)'); if (m > 2.9) { glow('#fff'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 150); g.lineTo(x - 8, y - 90); g.lineTo(x + 7, y - 60); g.lineTo(x, y); g.stroke(); } break;
          case 'icicle': if (!o.done) { const iy = -150 + (o.on ? Math.max(0, o.n - 0.7) ** 2 * 500 : 0), j = o.on && o.n < 0.7 ? Math.sin(t * 60) * 2 : 0; glow('#cff'); tri(x + j, y + iy, 6, -22, '#dff'); } break;
          case 'hands': if (o.low) { const L = m > 2.2 ? 26 : m > 1.6 ? 11 : 5; g.shadowColor = '#fff'; g.shadowBlur = 8; for (let i = -10; i <= 10; i += 10) { line(x + i, y - 32, x + i, y - 32 + L, '#fff'); dot(x + i, y - 32 + L, 3, '#fff'); } break; } box(x - 24, y - 190, 48, 138, '#000'); g.strokeStyle = '#fff'; for (let i = -14; i <= 14; i += 14) { line(x + i, y - 52, x + i + Math.sin(t * 5 + i) * 3, y - 28, '#fff'); dot(x + i + Math.sin(t * 5 + i) * 3, y - 27, 3, '#fff'); } g.fillStyle = '#fff'; g.fillText('duck', x, y - 60); break;
          case 'bog': g.fillStyle = 'rgba(90,150,70,.75)'; g.beginPath(); g.ellipse(x, y, 34, 5, 0, 0, 6.283); g.fill(); dot(x + Math.sin(t) * 20, y - 3 - (t * 8 % 7), 2, '#ad8'); break;
          case 'web': for (let i = 0; i < 6; i++) line(x, y - 20, x + Math.cos(i * 1.047) * 18, y - 20 + Math.sin(i * 1.047) * 20, 'rgba(255,255,255,.55)'); break;
          case 'weed': case 'bat': { const q = x + Math.sin(fx.ht * 1.4 + o.t) * 80; if (o.type === 'weed') { g.strokeStyle = '#a98'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(q, y - 11, 10, t * 4 + i * 2, t * 4 + i * 2 + 4); g.stroke(); } } else { const f = Math.sin(t * 18) * 6; line(q, y - 46, q - 13, y - 50 - f, '#000'); line(q, y - 46, q + 13, y - 50 - f, '#000'); dot(q, y - 46, 5, '#000'); dot(q - 2, y - 47, 1.2, '#f55'); dot(q + 2, y - 47, 1.2, '#f55'); } break; }
          case 'geyser': box(x - 14, y - 4, 28, 4, '#456'); if (m > 2.4) for (let i = 0; i < 10; i++) dot(x + Math.sin(i * 5 + t * 9) * 8, y - ((t * 200 + i * 11) % 80), 3, 'rgba(220,245,255,.8)'); else if (m > 1.8) dot(x, y - 7, 3, '#cef'); break;
        }
        if (p && !o.done && Math.abs(p.cx - x) < 55) { g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(NAME[o.type], x, y + 15); }
        g.restore();
      }
      if (p) {
        g.fillStyle = '#ffe39a'; g.font = 'bold 12px Georgia';
        if (fx.glim) g.fillText('✦ ' + fx.glim, p.cx - 22, p.top - 8);
        if (note) { g.fillStyle = '#fff'; g.font = 'italic 12px Georgia'; g.fillText(note.s, p.cx, p.top - 24); }
      }
      g.restore();
    }
    return { init, fill, add, step, draw, get list() { return list; }, fx };
  }
  G.HollowExtras = { create, OBJ, PICK, HAZ, SAFE, EXTRA };
})(typeof globalThis !== 'undefined' ? globalThis : window);
// Wiring for Hollow Woods II: place the extras on flat ground along each map's route.
(function (H) {
  'use strict';
  const { TS, T } = H;
  const X = globalThis.HollowExtras;

  function spots(world) {
    const cps = world.checkpoints, out = [];
    const avoid = [];
    const add = (x, r) => avoid.push([x, r || 70]);
    for (const c of cps) add(c.x);
    for (const l of world.levers) add(l.x + 12);
    for (const q of world.plates) add(q.x + q.w / 2, q.w / 2 + 50);
    for (const b of world.bodies) add(b.x + 16, 90);
    for (const m of world.movers) add(m.x + m.w / 2, m.w / 2 + Math.abs(m.ox) + 50);
    for (const r of world.ropes) add(r.ax, r.len + 40);
    for (const s of world.saws || []) add(s.x0, Math.abs(s.dx) + 60);
    for (const t of world.traps || []) add(t.x + 13, 60);
    for (const m of world.monsters || []) add(m.x, 110);
    for (const k of ['motes', 'runes', 'sleepers', 'flies']) for (const q of world[k] || []) add(q.x, 80);
    const routeY = (x) => {
      let i = 0; while (i + 1 < cps.length && cps[i + 1].x <= x) i++;
      const a = cps[i], b = cps[i + 1] || a;
      return b === a ? a.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    };
    const open = (c, r) => { const t = world.tileAt(c, r); return t === T.EMPTY; };
    const floorAt = (c, want) => {
      let best = -1, bd = 1e9;
      for (let r = 4; r < world.rows; r++) {
        if (world.tileAt(c, r) !== T.SOLID || !open(c, r - 1) || !open(c, r - 2) || !open(c, r - 3) || !open(c, r - 4)) continue;
        const d = Math.abs(r * TS - want); if (d < bd) { bd = d; best = r; }
      }
      return bd <= 5 * TS ? best : -1;
    };
    const flat = (c, r, n) => { for (let i = -n; i <= n; i++) if (world.tileAt(c + i, r) !== T.SOLID || !open(c + i, r - 1) || !open(c + i, r - 2) || !open(c + i, r - 3)) return false; return true; };
    let last = -1e9;
    for (let c = 8; c < world.cols - 6; c++) {
      const x = c * TS + TS / 2;
      if (x - last < 190 || x > world.endX - 160 || (world.rift && Math.abs(x - world.rift) < 100)) continue;
      const r = floorAt(c, routeY(x));
      if (r < 0 || !flat(c, r, 1) || avoid.some(([q, d]) => Math.abs(q - x) < d)) continue;
      out.push({ x, y: r * TS, clear: flat(c, r, 3) && !avoid.some(([q, d]) => Math.abs(q - x) < d + 60) });
      last = x;
    }
    return out;
  }

  // Open flat columns anywhere on a map (n tiles of flat floor each side).
  function openCells(world, n, avoid) {
    const out = [];
    for (let c = 8; c < world.cols - 8; c++) {
      const x = c * TS + TS / 2;
      if (x > world.endX - 160 || (world.rift && Math.abs(x - world.rift) < 120)) continue;
      if (avoid.some(([q, d]) => Math.abs(q - x) < d)) continue;
      for (let r = 5; r < world.rows; r++) {
        let ok = true;
        for (let i = -n; i <= n && ok; i++) {
          if (world.tileAt(c + i, r) !== T.SOLID) ok = false;
          for (let k = 1; k <= (n >= 3 ? 5 : 3) && ok; k++) if (world.tileAt(c + i, r - k) !== T.EMPTY) ok = false;
        }
        if (ok) { out.push({ x, y: r * TS, c, r, clear: n >= 3 }); break; }
      }
    }
    return out;
  }
  function blockers(world) {
    const a = [];
    const add = (x, d) => a.push([x, d]);
    for (const c of world.checkpoints) add(c.x, 130);
    for (const l of world.levers) add(l.x + 12, 80);
    for (const q of world.plates) add(q.x + q.w / 2, q.w / 2 + 80);
    for (const b of world.bodies) add(b.x + 16, 200);
    for (const m of world.movers) add(m.x + m.w / 2, m.w / 2 + Math.abs(m.ox) + 70);
    for (const r of world.ropes) add(r.ax, r.len + 60);
    for (const s of world.saws || []) add(s.x0, Math.abs(s.dx) + 90);
    for (const t of world.traps || []) add(t.x + 13, 90);
    for (const m of world.monsters || []) add(m.x, 150);
    for (const k of ['motes', 'runes', 'sleepers', 'flies']) for (const q of world[k] || []) add(q.x, 110);
    return a;
  }
  // Real low tunnels: a solid roof one tile above the floor, too tall to jump over, so you must crawl.
  // The spots in H.TUNNELS were chosen by tools/find-tunnels.js: the route bot finishes every level with them in.
  function tunnels(world) {
    world.tunnels = [];
    for (const [c, r] of (H.TUNNELS || {})[world.level.id] || []) {
      for (let i = -2; i <= 2; i++) for (const k of [2, 3]) world.tiles[(r - k) * world.cols + c + i] = T.SOLID;
      world.tunnels.push({ x: c * TS + TS / 2, y: r * TS, x0: (c - 2) * TS, x1: (c + 3) * TS });
    }
  }
  H.tunnelCandidates = (world) => {
    const a = [];
    for (const c of world.checkpoints) a.push([c.x, 70]);
    for (const l of world.levers) a.push([l.x + 12, 50]);
    for (const q of world.plates) a.push([q.x + q.w / 2, q.w / 2 + 50]);
    for (const b of world.bodies) a.push([b.x + 16, 80]);
    for (const m of world.movers) a.push([m.x + m.w / 2, m.w / 2 + Math.abs(m.ox) + 20]);
    for (const p of world.planks) a.push([p.x + p.w / 2, p.w / 2 + 60]);
    for (const r of world.ropes) a.push([r.ax, r.len]);
    for (const s of world.saws || []) a.push([s.x0, Math.abs(s.dx) + 60]);
    for (const t of world.traps || []) a.push([t.x + 13, 60]);
    for (const k of ['motes', 'runes', 'sleepers']) for (const q of world[k] || []) a.push([q.x, 60]);
    const out = [];
    for (let c = 8; c < world.cols - 8; c++) {
      const x = c * TS + TS / 2;
      if (x > world.endX - 160 || a.some(([q, d]) => Math.abs(q - x) < d + 48)) continue;
      for (let r = 5; r < world.rows; r++) {
        let ok = true;
        for (let i = -3; i <= 3 && ok; i++) {
          if (world.tileAt(c + i, r) !== T.SOLID) ok = false;
          for (let k = 1; k <= 3 && ok; k++) if (world.tileAt(c + i, r - k) !== T.EMPTY) ok = false;
        }
        if (ok) out.push({ x, y: r * TS, c, r });
      }
    }
    return out;
  };

  H.extras = {
    spots,
    init(world, level) {
      let input = null;
      if (!level.runner) tunnels(world);
      const p = () => world.player;
      const api = X.create({
        player: () => { const q = p(); return q.dead || world.finished ? null : { cx: q.x + q.w / 2, top: q.y, feet: q.y + q.h, vx: q.vx, vy: q.vy, grounded: q.grounded, crouch: q.crouch, use: !!(input && input.held && input.held.grab) }; },
        bounce: (v) => { const q = p(); if (q.state === 'rope' || q.state === 'ladder') return; q.vy = v; if (v < -100) { q.grounded = false; q.state = 'air'; q.cutDone = true; } },
        nudge: (d) => { const q = p(); if (q.state === 'rope' || q.state === 'ladder') return; H.phys.groundMoveX(world, q, d, { grounded: q.grounded }); },
        hit: () => world.kill('spikes'),
        shield: () => { if (!world.noShields) p().shield = Math.min(2, (p().shield || 0) + 1); },
        star: (s) => { world.invuln = s; },
        life: () => { if (!world.noShields) p().shield = 2; },
        sound: () => world.emit('pickup', p().x, p().y, 1),
      });
      const index = Math.max(0, (H.LEVEL_ORDER || []).indexOf(level.id)) + (level.runner ? level.index || 0 : 0);
      const inTunnel = (x) => (world.tunnels || []).some((t) => x > t.x0 - 100 && x < t.x1 + 100);
      api.init(spots(world).filter((s) => !inTunnel(s.x)), index, { runner: !!level.runner, gentle: !!level.runner, extra: false });
      const free = blockers(world).filter(([, d]) => d !== 130).concat(world.checkpoints.map((c) => [c.x, 110]), (world.tunnels || []).map((t) => [t.x, 190]));
      for (const t of world.tunnels || []) api.add('hands', t.x, t.y, { low: true });
      const near = free.map(([x, d]) => [x, Math.min(d, 60)]);   // tighter spacing for filling in every type
      const wide = openCells(world, 3, free), any = openCells(world, 1, near).filter((q) => !wide.some((w) => w.c === q.c));
      const apart = (q) => api.list.every((o) => Math.abs(o.x - q.x) >= 90);
      // two spring pads on every map
      for (const frac of [0.3, 0.7]) {
        const q = (wide.some(apart) ? wide : any).filter(apart).sort((a, b) => Math.abs(a.x - world.endX * frac) - Math.abs(b.x - world.endX * frac))[0];
        if (q) api.add('spring', q.x, q.y);
      }
      const types = level.runner ? X.SAFE.concat(X.PICK) : X.OBJ.concat(X.PICK, X.HAZ, ['chain', 'bigstar']);
      api.fill(wide.concat(any), types);
      api.step_ = api.step;
      world.extras = { api, step(dt, inp) { input = inp; api.step_(dt); } };
    },
  };
})(globalThis.Hollow = globalThis.Hollow || {});
