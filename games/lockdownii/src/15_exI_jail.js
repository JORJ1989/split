/* ==========================================================================
   SECTION 33: RELEASE 1.8 - THE LOCKUP, AND THE MODES LEFT OVER
   - Defeat is not the end. When enemies take everyone down on a sortie
     (any mode) or in a night at home, you wake in the Grey Coat lockup: a
     new level. Work the cell lock, take back your confiscated things from
     the evidence locker, and get out through the yard door before dawn.
     Escape from a sortie: you get home with whatever you carried out.
     Escape from a night at home: you are back home, and the night goes on.
     Caught in the lockup: the defeat stands.
   - The Long Night: spare matchboxes turn up around the flat.
   - Census Night: forged papers to find; each one turns a list-keeper away.
   - Keepsake Hunt: a warmer / colder chime toward the nearest keepsake.
   - Lantern Relay: quick handoffs top up the battery and feed the streak.
   - Snowbound: spark moments in the blizzard.
   - Night Market: a nightly rumour marks one good as hot (double price).
   ========================================================================== */
LOCS.lockup = { n: 'Grey Coat Lockup', d: 'Cells in a requisitioned post office. Your things are in the evidence locker.', w: 1800, floors: 3, danger: 3, dark: 0.9, cont: 3,
  loot: { bandage: 2, battery: 2, can: 2, matches: 1, cloth: 1, water: 1 }, npcs: ['patrol', 'patrol', 'dog'], guarantee: 'battery', bg: 'hall' };
Object.assign(FUN_FEATS, {
  jail: { n: 'Not Today', d: 'Break out of the Grey Coat lockup.' },
  jail5: { n: 'They Know Your Face', d: 'Break out of the lockup five times.' },
  matches: { n: 'Spare Light', d: 'Find a matchbox during The Long Night.' },
  papers: { n: 'Paper Trail', d: 'Turn a list-keeper away with forged papers.' },
  hot: { n: 'Heard It First', d: 'Sell the rumoured hot good at the Night Market.' }
});
const JAIL_TIME = 170;

/* ---------- the cell ---------- */
(function () {
  const bAct = blockerAct;
  blockerAct = function (w, s, b) {
    if (b.type !== 'cell') return bAct(w, s, b);
    const ines = s.id === 'ines';
    return { label: ines ? 'Pick the cell lock' : 'Work the cell lock loose (loud)', hold: ines ? 1.6 : s.st.str >= 4 ? 2.6 : 3.6, noise: ines ? 40 : 150, sfx: ines ? 'tick' : 'crank', pri: 10, fn() {
      b.open = true; Snd.sfx('unlock'); Snd.sfx('door'); w.impact(b.x, w.floorY(b.f) - 30, 0.3); Fun.pop('THE CELL IS OPEN', true); Fun.bump('lost');
      Game.banner('Out of the cell. Your things are in the evidence locker on the ground floor.', 'star', 4);
    } };
  };
  OBJDEF.matchbox = { r: 22, act(w, s, o) { return { label: 'Pick up the matchbox', hold: 0.3, fn() { o.type = 'gone'; if (w.candle) w.candle.matches++; Snd.sfx('match'); Fun.pop('+1 MATCH', true); Fun.bump('keep'); Fun.feat('matches'); } }; } };
  OBJDEF.papers = { r: 22, act(w, s, o, sc) { return { label: 'Take the blank forms', hold: 0.8, sfx: 'page', fn() { o.type = 'gone'; const g = Game.scene; if (g && g.st) g.st.papers = num(g.st.papers) + 1; Snd.sfx('page'); Fun.pop('FORGED PAPERS +1', true); Fun.bump('keep'); } }; } };
})();

/* the lockup level: a normal small site with a cell built onto the end of the top floor */
function jailFit(sc) {
  const w = sc.w, L = w.L, fl = L.floors[0], Gf = L.floors.length - 1, old = fl.x1;
  fl.x1 = old + 170; L.w = Math.max(L.w, fl.x1 + 10);
  const cell = { type: 'cell', x: old + 30, f: 0, open: false }; L.blockers.push(cell); sc.cell = cell;
  const g = L.floors[Gf], ex = clamp(Math.round((g.x0 + g.x1) / 2 + 120), g.x0 + 200, g.x1 - 200);
  const loot = [], J = sc.p.jail; for (const k in J.loot) for (let i = 0; i < J.loot[k]; i++) loot.push(k);
  if (!loot.length) loot.push('battery');
  const ev = { type: 'cont', kind: 'locker', x: ex, f: Gf, items: loot, evidence: true }; L.objs.push(ev); if (L.conts) L.conts.push(ev);
  w.surv.forEach((s, i) => { w.place(s, old + 90 + i * 24, 0); s.face = -1; s.health = Math.max(s.health, 40); s.down = false; });
  w.cam.x = clamp(old + 60, W / 2, Math.max(W / 2, L.w - W / 2));
  sc.wanted = null;
}
(function () {
  const enter = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    enter.call(this, p);
    if (p.jail) { jailFit(this); if (typeof Jobs2 !== 'undefined' && Jobs2.scene === this) Jobs2.list = []; note('The Grey Coat lockup. Cold bars, a guard who whistles, and somewhere downstairs, a locker with your name on it.', 5); }
  };
  const tick = SortieScene.prototype.update;
  SortieScene.prototype.update = function (dt) {
    tick.call(this, dt);
    if (this.cell && !this.cell.open) for (const s of this.w.surv) if (s.f === 0 && !s.cl && s.x < this.cell.x + 14) s.x = this.cell.x + 14;
  };
  const finish = SortieScene.prototype.finish;
  SortieScene.prototype.finish = function (o) {
    o = o || {};
    if (this.over || !o.failed || this.p.jail || this.tut || o.abort || !Fun.on() || Save.s.jailOff) return finish.call(this, o);
    goToJail(this, Object.assign({}, this.w.pack.items), res => this.p.onDone(res), esc => esc);
  };
})();
/* Grey Coats do not just hurt you out there: a patrol that lays hands on a scout takes the whole party in */
Bus.on('arrest', d => {
  const sc = Game.scene;
  if (!(sc instanceof SortieScene) || sc.over || sc.p.jail || sc.tut || sc.arrestT || !Fun.on() || Save.s.jailOff || !sc.w || !sc.w.surv.length) return;
  sc.arrestT = 1; Game.banner('Hands on you. The Grey Coats have you.', 'warn', 3); Snd.sting('bad');
  const keep = sc.update; sc.update = function (dt) { this.arrestT -= dt; if (this.arrestT <= 0) { this.update = keep; for (const s of this.w.surv) { s.health = 0; s.down = true; } this.finish({ failed: true }); return; } keep.call(this, dt * 0.25); };
});
/* defeat -> lockup. back(res) receives the original-shaped result when the breakout is over. */
function goToJail(sc, loot, back, kind) {
  sc.over = true; const w = sc.w, run = sc.run, P = sc.p || {};
  const down = w.surv.slice(0, 2);
  for (const s of w.surv) { s.light = false; if (s.hidden) s.hidden.occ = null; s.hidden = null; s.carry = null; s.carriedBy = null; s.crouch = false; s.busy = null; s.lantern = null; s.bundle = false; if (s.down) { s.down = false; s.health = Math.max(s.health, 10); } }
  Fun.st = null; Snd.sting('bad');
  const seed = (run.seed ^ hashStr('lockup' + run.day + num(run.jails))) >>> 0; run.jails = num(run.jails) + 1;
  Game.go('NightSortie', {
    loc: 'lockup', scouts: down.map(s => s.id), pack: {}, battery: 0, time: JAIL_TIME, track: 'danger', n: num(P.n) + 3, _drafted: true,
    lv: { w: 1700, floors: 3, cont: 3, npcs: ['patrol', 'patrol', 'dog'], extraNpc: Math.min(2, run.jails * 0.4) }, jail: { loot },
    objective: 'Caught. Break out of the cell, take your things from the evidence locker, and reach the yard door before dawn.',
    onDone: res => {
      const esc = !res.failed && !res.late && !res.abort;
      if (esc) { Fun.feat('jail'); if (Fun.count('jailbreaks') >= 5) Fun.feat('jail5'); Fun.xp(60); Run.log(run, 'Caught by the Grey Coats, and out again before dawn.'); }
      else Run.log(run, 'Caught, and kept until morning.');
      back(Object.assign({}, res, { loc: P.loc, scouts: P.scouts || res.scouts, jailed: true, escaped: esc, failed: !esc, late: false, crates: 0, goal: false, loot: esc ? res.loot : {} }), esc);
    }
  }, 'iris');
}

/* nights at home: the raiders drag you off; escape and the night picks up where it left */
(function () {
  const finish = NightHome.prototype.finish;
  NightHome.prototype.finish = function (res) {
    res = res || {}; const w = this.w;
    if (this.over || this.jailUsed || res.win !== false || res.quit || !w || !w.surv.length || !w.surv.every(s => s.down) || !Fun.on() || Save.s.jailOff) return finish.call(this, res);
    this.jailUsed = true; const sc = this, keep = w.surv.map(s => ({ s, x: s.x, f: s.f }));
    goToJail(sc, {}, (r, esc) => {
      if (!esc) { sc.over = false; return finish.call(sc, Object.assign({}, res, { lines: (res.lines || []).concat(['Then the lockup, until morning.']) })); }
      const C = SCENES.NightHome, R = function () { return sc; };
      sc.enter = function () {
        SCENES.NightHome = C; delete sc.enter; sc.over = false;
        for (const k of keep) { k.s.resetRuntime(); k.s.down = false; k.s.health = Math.max(k.s.health, 45); sc.w.place(k.s, k.x, k.f); }
        Input.wantControls = true; Snd.setTrack('homeNight'); Fun.begin('night', sc); Game.banner('Home again. The night is not over.', 'star', 5);
      };
      SCENES.NightHome = R; Game.go('NightHome', {}, 'iris');
    });
  };
})();

/* adds one line to a mode's HUD box and returns where the box ends */
function withHudLine(line, draw) {
  const hb = hudBox; let end = 0;
  hudBox = function (ctx, lines) { const l = lines.concat([line]); end = 92 + 14 + l.length * 15; return hb(ctx, l); };
  try { draw(); } finally { hudBox = hb; }
  return end;
}
/* ---------- The Long Night: matchboxes ---------- */
function homeSpot(w, avoid) {
  const fl = w.L.floors, f = 1 + Math.floor(Math.random() * Math.max(1, fl.length - 2)), q = fl[f];
  for (let k = 0; k < 20; k++) { const x = Math.round(q.x0 + 70 + Math.random() * Math.max(10, q.x1 - q.x0 - 140)); if (!w.L.objs.some(o => o.f === f && Math.abs(o.x - x) < 36) && !(avoid && avoid.f === f && Math.abs(avoid.x - x) < 120)) return { x, f }; }
  return { x: Math.round((q.x0 + q.x1) / 2), f };
}
(function () {
  const R = NIGHT_RULES.candle, up = R.update;
  R.update = function (sc, dt) {
    up.call(this, sc, dt); if (sc.over || !Fun.on()) return;
    sc.st.mbT = (sc.st.mbT == null ? 25 : num(sc.st.mbT)) - dt;
    if (sc.st.mbT <= 0) { sc.st.mbT = 38 + Math.random() * 20; if (sc.w.L.objs.filter(o => o.type === 'matchbox').length < 2) { const p = homeSpot(sc.w); sc.w.L.objs.push({ type: 'matchbox', x: p.x, f: p.f }); Fun.pop('A matchbox is somewhere in the flat. Look for the glint.'); } }
  };
})();

/* ---------- Census Night: forged papers ---------- */
(function () {
  const R = NIGHT_RULES.census, init = R.init, on = R.on;
  R.init = function (sc) { init.call(this, sc); if (!Fun.on()) return; for (let i = 0; i < 2; i++) { const p = homeSpot(sc.w); sc.w.L.objs.push({ type: 'papers', x: p.x, f: p.f }); } sc.st.papers = 0; };
  R.on = function (sc, ev, d) {
    if (ev === 'censusFound' && Fun.on() && num(sc.st.papers) > 0) {
      sc.st.papers--; Game.banner(d.s.name + ' shows forged papers. The list-keeper writes something else down and moves on.', 'star', 4); Snd.sfx('page'); Fun.bump('help'); Fun.feat('papers'); return;
    }
    return on.call(this, sc, ev, d);
  };
  const hud = R.hud; if (hud) R.hud = function (ctx, sc) { if (!Fun.on()) return hud.call(this, ctx, sc); withHudLine('Forged papers: ' + num(sc.st.papers), () => hud.call(this, ctx, sc)); };
})();

/* ---------- Keepsake Hunt: warmer / colder ---------- */
(function () {
  const R = NIGHT_RULES.hunt, up = R.update;
  R.update = function (sc, dt) {
    up.call(this, sc, dt); if (sc.over || !Fun.on()) return;
    const H = sc.run.hunt, s = sc.activeS(0); if (!s || !H) return;
    let best = null, bd = 1e9; for (const o of sc.w.L.objs) if (o.type === 'keepspot' && H.found.indexOf(o.idx) < 0) { const d = Math.abs(o.x - s.x) + Math.abs(o.f - s.f) * 260; if (d < bd) { bd = d; best = o; } }
    sc.st.dowse = best ? bd : null; sc.st.dT = num(sc.st.dT) - dt;
    if (best && sc.st.dT <= 0) { const k = clamp(1 - bd / 900, 0, 1); sc.st.dT = 2.2 - k * 1.7; Snd.tn(330 + k * 660, 0.12, 'sine', 0.035 + k * 0.04); }
  };
  const hud = R.hud; if (hud) R.hud = function (ctx, sc) {
    const d = sc.st.dowse; if (!Fun.on() || d == null) return hud.call(this, ctx, sc);
    const k = clamp(1 - d / 900, 0, 1), word = k > 0.85 ? 'BURNING HOT' : k > 0.6 ? 'WARMER' : k > 0.3 ? 'LUKEWARM' : 'COLD';
    const y = withHudLine('Nearest keepsake: ' + word, () => hud.call(this, ctx, sc));
    ctx.fillStyle = grey(0, 0.6); ctx.fillRect(8, y + 2, 230, 8); ctx.fillStyle = grey(70 + k * 185); ctx.fillRect(12, y + 4, 222 * k, 4);
  };
})();

/* ---------- Lantern Relay: quick handoffs ---------- */
(function () {
  const R = NIGHT_RULES.lantern, up = R.update;
  R.update = function (sc, dt) {
    const st = sc.st;
    if (st._ho == null) { st._ho = num(st.handoffs); st._left = st.legT; }
    if (num(st.handoffs) > st._ho && Fun.on()) {
      const left = st._left; st._ho = num(st.handoffs); Fun.bump('carry');
      if (left > st.window * 0.5) { st.battery = Math.min(100, st.battery + 15); Fun.pop('QUICK HANDOFF  +15% battery', true); Snd.sting('good'); }
    }
    up.call(this, sc, dt); st._left = st.legT;
  };
})();

/* ---------- Snowbound: sparks in the blizzard ---------- */
(function () {
  const R = NIGHT_RULES.snow, up = R.update;
  R.update = function (sc, dt) {
    up.call(this, sc, dt); const w = sc.w; if (sc.over || !Fun.on() || !w) return;
    const live = w.L.objs.find(o => o.type === 'spark');
    if (live) { const s = live.who; live.ttl -= dt; if (live.ttl <= 0 || !s || s.down) live.type = 'gone'; else { live.x = s.x; live.f = s.f; } return; }
    sc.st.spT = (sc.st.spT == null ? 20 : sc.st.spT) - dt; if (sc.st.spT > 0) return; sc.st.spT = 30 + Math.random() * 20;
    const me = [0, 1].map(i => sc.activeS(i)), pool = w.surv.filter(s => me.indexOf(s) < 0 && !s.down && !s.cl);
    if (!pool.length) return; const s = pool[Math.floor(Math.random() * pool.length)];
    const text = ['is telling a ghost story to keep warm', 'wants a snowball fight on the landing', 'is teaching a song with actions', 'is doing star jumps to stay warm'][Math.floor(Math.random() * 4)];
    w.L.objs.push({ type: 'spark', x: s.x, f: s.f, who: s, text, ttl: 24 }); s.say('Come here, it helps!', 2.4); Fun.pop(s.name + ' ' + text + '. Go join in!');
  };
  /* joining in warms you up too */
  const act = OBJDEF.spark.act;
  OBJDEF.spark.act = function (w, s, o) { const a = act.call(this, w, s, o); if (!a) return a; const fn = a.fn; a.fn = function () { fn.apply(this, arguments); if (s.cold != null) { s.cold = clamp(s.cold + 12, 0, 100); if (o.who.cold != null) o.who.cold = clamp(o.who.cold + 12, 0, 100); } }; return a; };
})();

/* ---------- Night Market: the nightly rumour ---------- */
(function () {
  const open = MarketScene.prototype.open;
  MarketScene.prototype.open = function () {
    open.call(this); if (!Fun.on()) { this.hot = null; return; }
    const goods = []; for (const st of this.stalls) for (const k of st.likes) if (goods.indexOf(k) < 0) goods.push(k);
    this.hot = goods.length ? goods[Math.floor(Math.random() * goods.length)] : null;
    if (this.hot) { this.mult[this.hot] *= 2; this.msg = (this.msg ? this.msg + ' ' : '') + 'Rumour tonight: everyone wants ' + ITEMS[this.hot].n.toLowerCase() + '. It sells for double.'; this.build(); }
  };
  const build = MarketScene.prototype.build;
  MarketScene.prototype.build = function () {
    build.call(this); if (!this.hot || !this.menu) return;
    for (const it of this.menu.items) {
      if (it.wrappedHot || typeof it.label !== 'string' || it.label !== 'Sell ' + ITEMS[this.hot].n) continue;
      it.wrappedHot = true; it.label = 'Sell ' + ITEMS[this.hot].n + '  (HOT)'; const a = it.act; it.act = () => { a(); Fun.feat('hot'); Snd.sting('good'); };
    }
  };
})();

/* ---------- drawing: cell bars, matchboxes, papers, the evidence tag ---------- */
(function () {
  const echoes = Render.echoes;
  Render.echoes = function (c, w) {
    echoes.call(this, c, w); if (!w || !w.L) return; const t = Game.time;
    for (const b of w.L.blockers) if (b.type === 'cell') {
      const fy = w.floorY(b.f), top = fy - 78;
      c.fillStyle = grey(30); c.fillRect(b.x - 4, top - 6, 8 + (b.open ? 0 : 0), 6);
      if (!b.open) { for (let k = 0; k < 6; k++) { c.fillStyle = grey(120); c.fillRect(b.x - 3 + (k % 2), top + k * 0, 3, 78); } for (let k = 0; k < 5; k++) { c.fillStyle = grey(150); c.fillRect(b.x - 10 + k * 5, top, 2, 78); } c.fillStyle = grey(170); c.fillRect(b.x - 12, top + 26, 24, 3); c.fillRect(b.x - 12, top + 52, 24, 3); c.fillStyle = grey(200); c.fillRect(b.x + 8, top + 36, 6, 8); }
      else { c.save(); c.translate(b.x - 10, top); c.rotate(-1.2); for (let k = 0; k < 5; k++) { c.fillStyle = grey(110); c.fillRect(k * 5, 0, 2, 78); } c.restore(); }
      for (let k = 0; k < 4; k++) { c.fillStyle = grey(60); c.fillRect(b.x + 40 + k * 30, fy - 96, 2, 14); }
    }
    for (const o of w.L.objs) {
      if (o.type === 'matchbox' || o.type === 'papers') {
        const y = w.floorY(o.f) - 8, k = 0.5 + 0.5 * Math.sin(t * 5 + o.x);
        c.fillStyle = grey(o.type === 'papers' ? 230 : 190); c.fillRect(o.x - 6, y - 5, 12, o.type === 'papers' ? 4 : 6); if (o.type === 'papers') { c.fillRect(o.x - 5, y - 8, 11, 3); }
        c.fillStyle = grey(255, 0.4 + 0.5 * k); c.fillRect(o.x - 1, y - 22 - k * 4, 2, 8); c.fillRect(o.x - 4, y - 19 - k * 4, 8, 2);
      }
      if (o.type === 'cont' && o.evidence && o.items && o.items.length) {
        const y = w.floorY(o.f) - 74; c.fillStyle = grey(235); c.fillRect(o.x - 34, y - 11, 68, 15); c.strokeStyle = G.ink; c.lineWidth = 1; c.strokeRect(o.x - 32, y - 9, 64, 11);
        txt(c, 'YOUR THINGS', o.x, y, 8, G.ink, 'center', { fixed: true, outline: false });
      }
    }
  };
})();
if (DEBUG) window.__jail = { goToJail, jailFit, JAIL_TIME };
