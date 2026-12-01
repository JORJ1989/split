/* ==========================================================================
   SECTION 32: RELEASE 1.7 - EVERY MODE, LEVEL BY LEVEL
   A pass over each mode and every Long Walk level, aimed at decisions and
   skill rather than waiting:
   - The Long Walk: paper stars now hang where you have to earn them (over
     gaps, on ledges, above spikes, on moving boards), two new pieces
     (rooftops and springy awnings), and every chapter's tenth level ends in
     a chase: the street comes down behind you.
   - Chain modes (Scavenger Run, Silent Run, Signal Run, Night Watch,
     Courier Night): before every night after the first, draft one of three
     perks. They stack for the rest of the chain.
   - Every sortie: a neighbour wants one particular thing from this site.
   - Ladders: hold down to slide.
   - Hold the Door: a choice in every breather between waves.
   - Hot Meal: variety is rewarded, the same meal twice is grumbled at.
   - Ledger Winter: three days in the black earns interest.
   - Endless Winter: a care package every fifth dawn.
   ========================================================================== */
Object.assign(FUN_FEATS, {
  errand: { n: 'Errand Runner', d: 'Bring home what a neighbour asked for.' },
  errand10: { n: 'Everyone Asks You', d: 'Fill 10 requests.' },
  perk5: { n: 'Kitted Out', d: 'Carry five perks in one chain.' },
  outrun: { n: 'Outran the Street', d: 'Survive a chapter-end chase on The Long Walk.' },
  spring: { n: 'Up and Over', d: 'Bounce off an awning.' },
  held: { n: 'Breathing Room', d: 'Take a breather choice in Hold the Door.' }
});

/* ---------- a shared three-card chooser (square corners) ---------- */
function pickOverlay(title, sub, opts, done) {
  let pick = Math.min(1, opts.length - 1), t = 0, chosen = -1, outT = 0; const N = opts.length, CW = 170, GAP = 20, X0 = W / 2 - (N * CW + (N - 1) * GAP) / 2;
  return {
    update(dt) {
      t += dt; const M = Input.menu, p = Input.ptr;
      if (chosen >= 0) { outT += dt; if (outT > 0.7) { Game.pop(); done(opts[chosen]); } return; }
      if (t < 0.3) return;
      if (M.left) { pick = (pick + N - 1) % N; Snd.sfx('tick'); } if (M.right) { pick = (pick + 1) % N; Snd.sfx('tick'); }
      for (let i = 0; i < N; i++) { const x = X0 + i * (CW + GAP); if (p.x > x && p.x < x + CW && p.y > 160 && p.y < 400) { if (!Input.touch) pick = i; if (p.click) { p.click = false; pick = i; this.take(); return; } } }
      if (M.ok) this.take();
    },
    take() { chosen = pick; Snd.sfx('unlock'); try { opts[pick].fn(); } catch (e) { console.warn('pick failed', e); } },
    render(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.86)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, title, W / 2, 112, 20, G.bone, 'center', { serif: true }); txt(ctx, sub, W / 2, 138, 10, G.pewter, 'center', { normal: true });
      for (let i = 0; i < N; i++) {
        const o = opts[i], x = X0 + i * (CW + GAP), on = i === pick, y = 165 + (on && chosen < 0 ? -8 - Math.sin(t * 4) * 2 : 0) + (chosen >= 0 && i !== chosen ? 30 * Math.min(1, outT * 3) : 0);
        ctx.globalAlpha = chosen >= 0 && i !== chosen ? Math.max(0.2, 1 - outT * 2) : 1;
        ctx.fillStyle = on ? grey(232) : grey(196); ctx.fillRect(x, y, CW, 230); ctx.strokeStyle = on ? G.white : grey(90); ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(x, y, CW, 230);
        ctx.strokeStyle = G.ink; ctx.lineWidth = 1; ctx.strokeRect(x + 8, y + 8, CW - 16, 214);
        if (o.tag) { ctx.fillStyle = G.ink; ctx.fillRect(x + 8, y + 8, CW - 16, 20); txt(ctx, o.tag, x + CW / 2, y + 22, 9, G.bone, 'center', { fixed: true, outline: false }); }
        wrapText(ctx, o.n, CW - 30, 15, { serif: true }).forEach((l, j) => txt(ctx, l, x + CW / 2, y + 66 + j * 19, 15, G.ink, 'center', { outline: false, serif: true }));
        wrapText(ctx, o.d, CW - 30, 10, { normal: true }).forEach((l, j) => txt(ctx, l, x + CW / 2, y + 120 + j * 14, 10, G.iron, 'center', { outline: false, normal: true }));
        ctx.globalAlpha = 1;
      }
      txt(ctx, 'Left / right to choose, ' + Input.glyph('interact') + ' or tap to take it.', W / 2, 432, 10, G.fog, 'center', { normal: true });
    }
  };
}

/* ---------- chain perks ---------- */
const PERKS2 = {
  deep: { n: 'Deep Pockets', d: '+3 pack space on every night out.', stack: true },
  owl: { n: 'Night Owl', d: '+30 seconds before dawn, every night.', stack: true },
  soft: { n: 'Soft Soles', d: 'Everything you do is a third quieter.' },
  cells: { n: 'Spare Cells', d: 'Start every night with a spare battery.', stack: true },
  kit: { n: 'Field Kit', d: 'Start every night with two bandages.', stack: true },
  charm: { n: 'Magpie Charm', d: 'Two more glinting jackpot cupboards on every site.', stack: true },
  adren: { n: 'Steady Nerves', d: 'Your streak waits half as long again before it fades.' },
  patch: { n: 'Patch Up', d: 'Everyone heals 40 right now.', now: true, stack: true }
};
const isChain = run => !!(run && MODE_BY_ID[run.mode] && MODE_BY_ID[run.mode].kind === 'chain');
function perkDraft(run, done) {
  const own = run.perks || (run.perks = {}), pool = Object.keys(PERKS2).filter(k => PERKS2[k].stack || !own[k]).sort(() => Math.random() - 0.5).slice(0, 3);
  Game.push(pickOverlay('Choose a perk for the nights ahead', 'Perks stack for the rest of this ' + (MODE_BY_ID[run.mode] || { n: 'run' }).n + '.', pool.map(k => ({ n: PERKS2[k].n, d: PERKS2[k].d, tag: own[k] ? 'OWNED x' + own[k] : PERKS2[k].now ? 'RIGHT NOW' : 'NEW', fn() {
    own[k] = num(own[k]) + 1; if (k === 'patch') for (const s of run.surv) s.health = clamp(s.health + 40, 0, 100);
    let tot = 0; for (const q in own) tot += own[q]; if (tot >= 5) Fun.feat('perk5'); Fun.xp(10);
  } })), done));
}
(function () {
  const fw = Fun.win;
  Fun.win = function () { const r = Game.run; return fw.call(this) * (r && r.perks && r.perks.adren ? 1.5 : 1); };
  const noise = World.prototype.noise;
  World.prototype.noise = function (x, f, r, src) { if (this.softSoles && src instanceof Survivor) r *= this.softSoles; return noise.call(this, x, f, r, src); };
})();

/* ---------- every sortie: perks, a request from home ---------- */
(function () {
  const enter = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    enter.call(this, p);
    const run = this.run, w = this.w; if (this.tut || !Fun.on()) return;
    const P = run.perks || {};
    if (isChain(run)) {
      run.chainRuns = num(run.chainRuns) + 1;
      if (P.deep) w.pack.cap += 3 * P.deep;
      if (P.owl) { const add = 30 * P.owl * (CFG.timeScale || 1); this.timeLeft += add; this.total += add; }
      if (P.cells) w.battery = num(w.battery) + 100 * P.cells;
      if (P.kit) w.pack.items.bandage = num(w.pack.items.bandage) + 2 * P.kit;
      if (P.soft) w.softSoles = 0.66;
      if (P.charm) { const cs = (w.L.conts || []).filter(c => c.items && c.items.length && !c.jackpot).sort(() => Math.random() - 0.5); cs.slice(0, 2 * P.charm).forEach(c => { c.jackpot = true; }); }
    }
    const loc = LOCS[p.loc]; if (!loc || !loc.loot) return;
    const keys = Object.keys(loc.loot).filter(k => ITEMS[k] && !(w.pack.items[k] > 0)), home = run.surv.filter(s => p.scouts.indexOf(s.id) < 0), who = (home.length ? home : run.surv)[Math.floor(Math.random() * (home.length || run.surv.length))];
    if (keys.length && who) { const item = keys[Math.floor(Math.random() * keys.length)]; this.wanted = { item, who, done: false }; }
  };
  Bus.on('itemPickup', d => {
    const sc = Game.scene; if (!(sc instanceof SortieScene) || !sc.wanted || sc.wanted.done || !d || d.item !== sc.wanted.item || sc.over) return;
    const q = sc.wanted; q.done = true; q.who.addMorale(10); Run.humanity(sc.run, 2);
    Snd.sting('good'); Fun.pop('WANTED: ' + ITEMS[q.item].n + ' for ' + q.who.name + '!', true); if (Fun.st) Fun.st.score += 200;
    Fun.feat('errand'); if (Fun.count('errands') >= 10) Fun.feat('errand10'); Fun.xp(15);
  });
  const render = SortieScene.prototype.render;
  SortieScene.prototype.render = function (ctx) {
    render.call(this, ctx); const q = this.wanted; if (!q || !Fun.on() || Game.ov.length) return;
    const x = 135, y = 474, s = (q.done ? '✓ ' : 'WANTED  ') + ITEMS[q.item].n.toLowerCase() + '  for ' + q.who.name;
    ctx.fillStyle = q.done ? grey(0, 0.5) : grey(225); ctx.fillRect(x, y, 190, 20); ctx.strokeStyle = G.ink; ctx.lineWidth = 1; ctx.strokeRect(x + 2, y + 2, 186, 16);
    txt(ctx, s, x + 8, y + 14, 9, q.done ? G.fog : G.ink, 'left', { fixed: true, outline: false });
    const P = this.run.perks; if (P && isChain(this.run)) { const list = Object.keys(P).filter(k => P[k] && PERKS2[k] && !PERKS2[k].now).map(k => PERKS2[k].n + (P[k] > 1 ? ' x' + P[k] : '')); if (list.length) txt(ctx, 'Perks: ' + list.join(' · '), x, y - 6, 8, G.pewter, 'left', { fixed: true, normal: true }); }
  };
})();

/* ---------- ladders: hold down to slide ---------- */
(function () {
  const move = World.prototype.move;
  World.prototype.move = function (e, mx, my, dt, spd) {
    if (e.cl && e instanceof Survivor && !e.cl.lad.stairs && e.cl.auto == null && my > 0.3 && Fun.on()) {
      if (!e.slideT || e.slideT < Game.time - 0.4) Snd.sfx('creak', { v: 0.4 }); e.slideT = Game.time;
      return move.call(this, e, mx, my, dt, spd * 2.4);
    }
    return move.call(this, e, mx, my, dt, spd);
  };
})();

/* ---------- Hold the Door: a breather choice between waves ---------- */
(function () {
  const R = NIGHT_RULES.door, up = R.update;
  R.update = function (sc, dt) {
    const busy = !!(sc.st.pending || sc.raiders().length);
    up.call(this, sc, dt);
    if (sc.over || !Fun.on()) return;
    if (sc.st.wasBusy && !busy && !sc.st.pending && !sc.raiders().length && sc.st.wave >= 1 && sc.st.wave < 5 && sc.st.bundles > 0) {
      const st = sc.st;
      Game.push(pickOverlay('Wave ' + st.wave + ' held. A breather.', 'Take one thing before they come back.', [
        { n: 'Shore up the door', d: 'The front door back to full strength.', fn: () => { sc.door.open = false; sc.door.hp = sc.door.max; Snd.sfx('thud'); } },
        { n: 'Hide a bundle', d: 'Move one more supply bundle out of sight (+1, up to 6).', dis: st.bundles >= 6, fn: () => { st.bundles = Math.min(6, st.bundles + 1); } },
        { n: 'Catch your breath', d: 'Everyone heals 35 and feels a little braver.', fn: () => { for (const s of sc.w.surv) { s.down = false; s.health = clamp(s.health + 35, 0, 100); s.addMorale(4, true); } } }
      ].filter(o => !o.dis), () => { Fun.feat('held'); st.gap = Math.max(st.gap, 4); }));
    }
    sc.st.wasBusy = busy;
  };
})();

/* ---------- Hot Meal and Ledger Winter ---------- */
(function () {
  const build = PanelScene.prototype.build;
  PanelScene.prototype.build = function () {
    const r = build.apply(this, arguments); if (!Fun.on() || !this.menu) return r;
    if (this.mode === 'meal') {
      for (const it of this.menu.items) {
        if (!it.act || it.wrapped) continue; const act = it.act, label = typeof it.label === 'function' ? it.label() : it.label; it.wrapped = true;
        it.act = () => {
          const day = this.day; act(); if (this.day === day || this.over) return;
          if (label === 'Skip the meal') { this.lastMeal = null; this.vari = 0; return; }
          if (label === this.lastMeal) { this.all(-3); this.vari = 0; this.msg += '  "This again?" (morale -3)'; Snd.sfx('deny'); }
          else if (this.lastMeal) { this.vari = num(this.vari) + 1; this.all(2 + Math.min(2, this.vari - 1)); this.msg += '  Something different! (morale +' + (2 + Math.min(2, this.vari - 1)) + ')'; }
          this.lastMeal = label;
        };
      }
    }
    if (this.mode === 'ledger' && this.ledDay !== this.day) {
      this.ledDay = this.day;
      if (this.day > 1) { if (this.led >= 10) { this.black = num(this.black) + 1; if (this.black % 3 === 0) { this.led += 2; this.msg = (this.msg || '') + 'Good credit: three days in the black earns +2 interest. '; Snd.sfx('chime'); } } else this.black = 0; }
    }
    return r;
  };
  const render = PanelScene.prototype.render;
  PanelScene.prototype.render = function (ctx) {
    render.call(this, ctx); if (!Fun.on() || Game.ov.length) return;
    const t = this.mode === 'meal' ? (this.lastMeal ? 'Last served: ' + this.lastMeal + (this.vari ? '   variety x' + this.vari : '') : '') : this.mode === 'ledger' ? 'Days in the black (10+): ' + num(this.black) + '   interest every third' : '';
    if (t) txt(ctx, t, 34, 110, 9, G.pewter, 'left', { fixed: true, normal: true });
  };
})();

/* ---------- Endless Winter: a care package every fifth dawn ---------- */
(function () {
  const dawn = Run.dawn;
  Run.dawn = function (run, sortie) {
    const rep = dawn.call(this, run, sortie);
    if (Fun.on() && run && run.mode === 'endless' && !run.ended && run.day > 1 && run.day % 5 === 0 && !(run.pkg && run.pkg[run.day])) {
      (run.pkg || (run.pkg = {}))[run.day] = 1; const got = { can: 2, water: 2, bandage: 1, fuel: 1 }; if (run.day % 10 === 0) got.meds = 1;
      for (const k in got) if (ITEMS[k]) this.add(run, k, got[k]);
      if (rep && rep.lines) rep.lines.unshift('Day ' + run.day + ': a care package on the step, from nobody who signed it. ' + Object.keys(got).map(k => got[k] + ' ' + ITEMS[k].n.toLowerCase()).join(', ') + '.');
    }
    return rep;
  };
})();

/* ---------- The Long Walk: stars you earn, rooftops, awnings, chapter chases ---------- */
WALK_TIPS.rooftops = 'Rooftops: hop from roof to roof. The street is a long way down.';
WALK_TIPS.awning = 'Awnings are springy. Land on one to bounce high.';
WALK_TIPS.chase = 'Run! The street is coming down behind you.';
WSEG.rooftops = function (L, x) {
  this.ground(L, x, 80); const ps = [[125, 60, 30], [225, 60, 68], [330, 50, 36]];
  for (const [dx, w, h] of ps) L.solids.push({ x: x + dx, y: WALK_GY - h, w, h: 14 });
  for (let px = x + 80; px < x + 400; px += 80) L.pits.push({ x: px, w: Math.min(80, x + 400 - px) });
  return this.ground(L, x + 400, 110);
};
WSEG.awning = function (L, x) {
  this.ground(L, x, 380); const sp = { x: x + 90, y: WALK_GY - 10, w: 54, h: 10, spring: true }; L.solids.push(sp); (L.springs || (L.springs = [])).push(sp);
  L.solids.push({ x: x + 200, y: WALK_GY - 200, w: 130, h: 14 }); return x + 380;
};
WALK_POOL[1].push('rooftops'); WALK_POOL[2].push('awning');
const STAR_AT = {          // where each piece hangs its star, relative to the piece's start; y is height above the ground
  gap: (x, d) => [x + 90 + (44 + d * 26) / 2, 100], doubleGap: (x, d) => [x + 120 + (40 + d * 20) * 1.5, 92], step: (x, d) => [x + 135, 40 + d * 16 + 52],
  spikes: (x, d) => [x + 120 + (34 + d * 20) / 2, 84], crateWall: x => [x + 313, 150], lever: x => [x + 262, 70], plate: x => [x + 410, 70],
  mover: x => [x + 195, 62], water: x => [x + 195, 62], collapse: x => [x + 172, 58], elevator: x => [x + 300, 200], debris: (x, d) => [x + 270 - d * 20, 86],
  searchlight: x => [x + 175, 128], tunnel: x => [x + 120, 58], dog: x => [x + 490, 100], rooftops: x => [x + 255, 118], awning: x => [x + 265, 232]
};
walkLevel = function (i, only) {
  const ch = Math.floor(i / 10), k = i % 10, r = new RNG(9173 + i * 7919), d = clamp(k / 10 + ch * 0.06, 0, 1);
  const L = { i, ch, solids: [], pits: [], spikes: [], crates: [], gates: [], levers: [], plates: [], movers: [], falls: [], debris: [], lights: [], dogs: [], water: [], checks: [], stars: [], tips: [], springs: [] };
  let pool = []; for (let c = 0; c <= ch; c++) pool = pool.concat(WALK_POOL[c]);
  const fresh = WALK_POOL[ch], n = 3 + Math.floor(i / 9), seq = [];
  if (only) seq.push(...only);
  else if (i === 0) seq.push('step', 'gap', 'spikes');
  else { seq.push(fresh[k % fresh.length]); for (let j = 1; j < n; j++) { const recent = r.chance(0.55) ? fresh : pool; let s = recent[Math.floor(r.r(0, recent.length))]; if (s === seq[seq.length - 1]) s = pool[Math.floor(r.r(0, pool.length))]; seq.push(s); } }
  const chaseFrom = !only && k === 9 ? seq.length : -1;
  if (chaseFrom >= 0) { const run = ['gap', 'spikes', 'doubleGap', 'step', 'gap']; for (let j = 0; j < 3 + Math.min(2, ch); j++) seq.push(run[(j + ch) % run.length]); }
  L.solids.push({ x: -260, y: WALK_GY - 400, w: 60, h: 800 }); let x = WSEG.flat(L, -200);
  seq.forEach((s, j) => {
    if (j && j % 2 === 0) { x = WSEG.ground(L, x, 120); L.checks.push({ x: x - 60 }); }
    if (j === chaseFrom) { x = WSEG.ground(L, x, 160); L.checks.push({ x: x - 120 }); L.chase = { x0: x - 40, spd: 96 + ch * 3 }; if (!L.tips.some(t => t.k === 'chase')) L.tips.push({ k: 'chase', x: x - 100 }); }
    if (!L.tips.some(t => t.k === s)) L.tips.push({ k: s, x });
    const at = STAR_AT[s] ? STAR_AT[s](x, d) : [x + 30, 150];
    L.stars.push({ x: at[0], y: WALK_GY - at[1] });
    x = WSEG[s](L, x, d);
  });
  x = WSEG.ground(L, x, 340); L.exit = x - 120; L.w = x;
  L.seq = seq; return L;
};
(function () {
  const load = WalkScene.prototype.load;
  WalkScene.prototype.load = function () {
    load.call(this); const C = this.L.chase; if (C) { C.on = false; C.x = 0; C.rumT = 0; }
  };
  const update = WalkScene.prototype.update;
  WalkScene.prototype.update = function (dt) {
    const L = this.L, P = this.P;
    // stars must be touched now, not just walked past: move them out of reach of the old check, test them ourselves
    const live = L ? L.stars.filter(s => !s.got) : []; for (const s of live) s.x += 1e6;
    update.call(this, dt);
    for (const s of live) s.x -= 1e6;
    if (Game.scene !== this || !this.L || this.L !== L) return;
    const P2 = this.P;
    if (!P2.dead && !this.done) for (const s of L.stars) if (!s.got && Math.hypot(P2.x + 7 - s.x, P2.y + 15 - s.y) < 30) { s.got = true; Snd.sfx('pickup'); Parts.emit('glint', s.x, s.y, 6, { sx: 10, sy: 10 }); if (this.funStar) this.funStar(); }
    if (Game.ov.length) return;
    // awnings
    if (L.springs) for (const sp of L.springs) if (!P2.dead && P2.on && Math.abs(P2.y + P2.h - sp.y) < 2 && P2.x + P2.w > sp.x && P2.x < sp.x + sp.w) { P2.vy = -840; P2.on = false; sp.boing = 0.3; Snd.tn(220, 0.25, 'triangle', 0.12, { slide: 660 }); Parts.emit('dust', P2.x + 7, sp.y, 4, { sx: 12 }); Fun.feat('spring'); }
    if (L.springs) for (const sp of L.springs) sp.boing = Math.max(0, num(sp.boing) - dt);
    // the chase
    const C = L.chase;
    if (C && !this.done && !P2.dead) {
      if (!C.on && P2.x > C.x0) { C.on = true; C.x = Math.max(-200, P2.x - 330); Game.banner('Run! The street is coming down behind you.', 'warn', 3); Snd.sfx('rumble', { d: 1.6 }); Snd.sting('warn'); }
      if (C.on) {
        const near = P2.x - C.x; C.x += C.spd * dt * (near > 520 ? 1.8 : 1);
        C.rumT -= dt; if (C.rumT <= 0) { C.rumT = 1.4; Snd.sfx('rumble', { d: 1.5, v: clamp(1 - near / 500, 0.2, 0.9) }); }
        if (Math.random() < dt * 30) Parts.emit('dust', C.x + Math.random() * 30, WALK_GY - Math.random() * 200, 1, { sx: 10 });
        Snd.tension = clamp(1 - near / 400, 0.2, 1);
        if (P2.x < C.x) this.kill('dark');
      }
    }
    if (C && this.done && C.on && !C.won) { C.won = true; C.on = false; Fun.feat('outrun'); Fun.pop('OUTRAN THE STREET', true); }
  };
  const render = WalkScene.prototype.render;
  WalkScene.prototype.render = function (ctx) {
    render.call(this, ctx); const L = this.L; if (!L) return;
    const cx = this.cam.x, cy = this.cam.y, X = x => x - cx + W / 2, Y = y => y - cy + H / 2 - 40, t = this.t;
    ctx.save(); walkZoom(ctx, this);
    if (L.springs) for (const sp of L.springs) { const sx = X(sp.x), sy = Y(sp.y) + num(sp.boing) * 10; for (let k = 0; k < 6; k++) { ctx.fillStyle = grey(k % 2 ? 70 : 170); ctx.fillRect(sx + k * 9, sy - 6, 9, 8); } ctx.fillStyle = grey(40); ctx.fillRect(sx + 4, sy + 2, 3, 10); ctx.fillRect(sx + sp.w - 7, sy + 2, 3, 10); }
    const C = L.chase;
    if (C && C.on) {
      const ex = X(C.x); ctx.fillStyle = G.black; ctx.fillRect(-200, 0, ex + 200, H);
      for (let k = 0; k < 18; k++) { const yy = (k / 18) * H, wob = Math.sin(t * 7 + k * 1.7) * 14 + Math.sin(t * 3 + k) * 8; ctx.fillStyle = grey(10 + (k % 3) * 8, 0.9); ctx.fillRect(ex - 6 + wob, yy, 26, H / 18 + 1); }
      ctx.fillStyle = grey(120, 0.5); for (let k = 0; k < 10; k++) { const yy = ((t * 260 + k * 61) % H); ctx.fillRect(ex + 10 + Math.sin(k * 9.1) * 16, yy, 6, 6); }
    }
    ctx.restore();
  };
})();

/* ---------- Game hooks ---------- */
function hookModes() {
  const go = Game.go;
  Game.go = function (name, p, type) {
    const run = this.run;
    if (name === 'NightSortie' && p && !p.tutorial && !p._drafted && isChain(run) && num(run.chainRuns) >= 1 && Fun.on() && !run.free) {
      p._drafted = true; perkDraft(run, () => go.call(Game, name, p, type)); return;
    }
    return go.call(this, name, p, type);
  };
}
if (DEBUG) window.__modes = { PERKS2, perkDraft, pickOverlay, STAR_AT, isChain };
