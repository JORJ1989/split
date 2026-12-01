/* ==========================================================================
   SECTION 29: RELEASE 1.5 - the Cellar Workshop and more to do
   - A room between nights: a storage locker that outlives a run, a bench,
     and a generator the player builds, fuels and wires up.
   - Side jobs in every mode, salvage heaps, a strongbox and a fuse box on
     scavenging sites, repair chores at home, parts crates on The Long Walk.
   ========================================================================== */
ITEMS.scrap = ITEMS.scrap || { n: 'Scrap metal', v: 2, cat: 'mat' };
ITEMS.wire = ITEMS.wire || { n: 'Wire', v: 3, cat: 'mat' };

const SHOP_STORE = ['scrap', 'wire', 'parts', 'wood', 'cloth', 'fuel', 'water', 'raw', 'can', 'bandage', 'battery', 'bottle', 'clatter'];
const SHOP_BUILD = {
  gen: { n: 'Generator', cost: { scrap: 6, wire: 3, parts: 4 }, d: 'The heart of the cellar. Feed it fuel, then wire things to it.' },
  charger: { n: 'Battery charger', cost: { scrap: 2, wire: 2, parts: 2 }, req: 'gen', d: 'Powered: every night out starts with a full spare charge.' },
  heater: { n: 'Heating coil', cost: { scrap: 4, wire: 2 }, req: 'gen', d: 'Powered: the whole flat is warmer.' },
  still: { n: 'Water still', cost: { scrap: 3, cloth: 2, parts: 1 }, req: 'gen', d: 'Powered: +2 clean water every dawn.' },
  grow: { n: 'Grow lamp', cost: { scrap: 2, wire: 2, wood: 2 }, req: 'gen', d: 'Powered: +1 raw vegetables every dawn.' }
};
const SHOP_CRAFT = [
  { n: 'Break up wood for scrap and nails', cost: { wood: 2 }, out: { scrap: 1 } },
  { n: 'Strip parts into wire', cost: { parts: 1 }, out: { wire: 2 } },
  { n: 'Assemble parts', cost: { scrap: 3, wire: 1 }, out: { parts: 1 } },
  { n: 'Render wood into fuel', cost: { wood: 3 }, out: { fuel: 1 } },
  { n: 'Rebuild a battery', cost: { scrap: 1, wire: 1 }, out: { battery: 1 } },
  { n: 'Make a clatter jar', cost: { scrap: 2 }, out: { clatter: 1 } },
  { n: 'Cut bandages', cost: { cloth: 1 }, out: { bandage: 1 } }
];
const TANK_PER_FUEL = 3, TANK_MAX = 30;

const Shop = {
  get d() { return Save.data.shop || (Save.data.shop = { stock: { scrap: 3, wire: 1, parts: 1 }, built: {}, tank: 0, jobs: 0 }); },
  n(id) { return num(this.d.stock[id]); },
  add(id, n) { this.d.stock[id] = Math.max(0, this.n(id) + n); },
  bank(items) { for (const k in items) this.add(k, items[k]); Save.write(); },
  has(cost) { for (const k in cost) if (this.n(k) < cost[k]) return false; return true; },
  pay(cost) { if (!this.has(cost)) return false; for (const k in cost) this.add(k, -cost[k]); return true; },
  text(items) { return Object.keys(items).map(k => items[k] + ' ' + ITEMS[k].n.toLowerCase()).join(', '); },
  build(id) { const b = SHOP_BUILD[id]; if (this.d.built[id] || (b.req && !this.d.built[b.req]) || !this.pay(b.cost)) return false; this.d.built[id] = 1; Save.write(); return true; },
  refuel() { if (!this.d.built.gen || this.d.tank > TANK_MAX - TANK_PER_FUEL || !this.pay({ fuel: 1 })) return false; this.d.tank += TANK_PER_FUEL; Save.write(); return true; },
  powered(id) { return !!(this.d.built.gen && this.d.built[id] && this.d.tank > 0); },
  /* Rewards and bonuses never touch real saves from sandboxes, and the daily challenge stays equal for everyone. */
  real(run) { return !(run && (run.free || run.mode === 'workshop')); },
  fair(run) { return !!run && this.real(run) && run.mode !== 'daily'; },
  /* The shelf that goods can be moved to and from: a saved campaign, between days only. */
  target() {
    const run = Game.run;
    if (Game.name === 'DawnReport') return run && !run.ended && SAVEABLE[run.mode] && this.fair(run) ? { name: 'the shelter', stock: run.stock, commit() { Save.data.story = Run.serialize(run); Save.write(); } } : null;
    const s = Save.data.story;
    return (Game.name === 'Title' || Game.name === 'Results') && s && s.mode !== 'daily' ? { name: 'your saved winter', stock: s.stock, commit() { Save.write(); } } : null;
  },
  move(t, id, n) {                                  // n > 0 stores, n < 0 takes back
    const have = n > 0 ? num(t.stock[id]) : this.n(id), k = Math.min(Math.abs(n), have); if (!k) return false;
    t.stock[id] = num(t.stock[id]) + (n > 0 ? -k : k); this.add(id, n > 0 ? k : -k); t.commit(); Save.write(); return true;
  }
};

/* ---------- the room itself ---------- */
function drawCellar(ctx) {
  const d = Shop.d, t = Game.time, on = d.built.gen && d.tank > 0;
  ctx.fillStyle = grey(24); ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < 400; y += 26) for (let x = (y / 26) % 2 ? -30 : 0; x < W; x += 62) { ctx.fillStyle = grey(30 + ((x + y) % 5)); ctx.fillRect(x + 1, y + 1, 59, 23); }
  ctx.fillStyle = grey(16); ctx.fillRect(0, 400, W, 140); ctx.fillStyle = grey(52); ctx.fillRect(0, 400, W, 4);
  const box = (x, y, w, h, g) => { ctx.fillStyle = grey(g); ctx.fillRect(x, y, w, h); };
  // storage shelves fill up with what is really stored
  box(480, 150, 6, 250, 70); box(634, 150, 6, 250, 70);
  let total = 0; for (const k in d.stock) total += d.stock[k];
  for (let r = 0; r < 4; r++) { box(480, 200 + r * 62, 160, 6, 88); for (let i = 0; i < 6; i++) if (r * 6 + i < Math.min(24, Math.ceil(total / 2))) box(490 + i * 25, 174 + r * 62 + (i % 2) * 5, 20, 26 - (i % 2) * 5, 96 + ((i + r) % 3) * 22); }
  txt(ctx, 'STORAGE', 560, 138, 10, G.pewter, 'center', { fixed: true });
  // bench
  box(660, 330, 120, 10, 110); box(668, 340, 8, 60, 72); box(764, 340, 8, 60, 72); box(676, 312, 30, 18, 90); box(722, 322, 44, 8, 150); box(734, 300, 6, 22, 130); box(728, 296, 20, 8, 170);
  txt(ctx, 'BENCH', 720, 280, 10, G.pewter, 'center', { fixed: true });
  // generator
  const gx = 800 + (on && !calm() ? Math.sin(t * 60) * 0.8 : 0);
  txt(ctx, 'GENERATOR', 865, 262, 10, G.pewter, 'center', { fixed: true });
  if (d.built.gen) {
    box(gx, 310, 130, 80, 80); box(gx + 10, 322, 56, 46, 48); for (let k = 0; k < 5; k++) box(gx + 14, 328 + k * 8, 48, 3, 120);
    box(gx + 80, 288, 14, 22, 96); box(gx + 8, 390, 20, 10, 40); box(gx + 100, 390, 20, 10, 40);
    ctx.fillStyle = on ? grey(240, 0.7 + 0.3 * Math.sin(t * 5)) : grey(60); ctx.beginPath(); ctx.arc(gx + 100, 338, 8, 0, TAU); ctx.fill();
    box(gx + 78, 356, 42, 8, 30); box(gx + 78, 356, 42 * clamp(d.tank / TANK_MAX, 0, 1), 8, 200);
    if (on && !calm() && Math.random() < 0.15) Parts.emit('smoke', gx + 87, 284, 1, { screen: true, v: 150 });
  } else { ctx.setLineDash([6, 5]); ctx.strokeStyle = grey(110); ctx.lineWidth = 2; ctx.strokeRect(800, 310, 130, 80); ctx.setLineDash([]); txt(ctx, 'not built yet', 865, 354, 10, G.fog, 'center', { normal: true }); }
  // wired devices and the bulb
  ['charger', 'heater', 'still', 'grow'].forEach((id, i) => { const x = 500 + i * 108, live = Shop.powered(id); if (!d.built[id]) return; box(x, 430, 70, 36, live ? 120 : 70); box(x + 8, 438, 54, 6, live ? 230 : 100); txt(ctx, SHOP_BUILD[id].n, x + 35, 480, 8, G.pewter, 'center', { fixed: true }); ctx.strokeStyle = grey(live ? 150 : 70); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(865, 390); ctx.quadraticCurveTo(700, 530, x + 35, 466); ctx.stroke(); });
  ctx.strokeStyle = grey(90); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(720, 0); ctx.lineTo(720, 90); ctx.stroke();
  const g = ctx.createRadialGradient(720, 96, 4, 720, 96, on ? 300 : 130); g.addColorStop(0, grey(255, on ? 0.3 : 0.14)); g.addColorStop(1, grey(255, 0)); ctx.fillStyle = g; ctx.fillRect(400, 0, 560, 420);
  ctx.fillStyle = grey(on ? 250 : 190); ctx.beginPath(); ctx.arc(720, 96, 6, 0, TAU); ctx.fill();
  // what is in the locker
  UI.paper(ctx, 480, 16, 464, 104, { seed: 61, rot: 0.003 });
  txt(ctx, 'In the locker', 498, 40, 13, G.ink, 'left', { outline: false, serif: true });
  txt(ctx, d.built.gen ? 'Power left: ' + d.tank + ' night' + (d.tank === 1 ? '' : 's') : 'No power yet', 926, 40, 10, G.iron, 'right', { outline: false });
  SHOP_STORE.filter(k => Shop.n(k) > 0).slice(0, 12).forEach((k, i) => txt(ctx, Shop.n(k) + '  ' + ITEMS[k].n, 498 + (i % 3) * 150, 60 + Math.floor(i / 3) * 15, 10, G.coal, 'left', { outline: false, normal: true }));
}
function cellarMenu(title, key, items) {
  const m = new Menu({ x: 20, y: 20, w: 440, key: '', maxRows: 14, title, items, onBack: () => { Snd.sfx('back'); Game.pop(); }, backLabel: key === 'main' ? 'Back upstairs' : 'Back' });
  return { menu: m, cellar: key, update(dt) { m.update(dt); }, render(ctx) { drawCellar(ctx); m.render(ctx); } };
}
function openCellar() {
  Shop.d; Snd.sfx('door', {});
  Game.push(cellarMenu('The Cellar Workshop', 'main', [
    { label: 'Storage locker', sub: 'Kept between nights, runs and modes. Move goods to and from a campaign between days.', act: () => openStorage() },
    { label: 'Workbench', sub: 'Turn salvage into parts, fuel, batteries and noise-makers.', act: () => openBench() },
    { label: 'Generator and wiring', sub: 'Build it, fuel it, and power the devices around it.', act: () => openGen() },
    { label: 'Where do materials come from?', sub: 'Side jobs, salvage heaps and strongboxes on night sites, repairs at home, parts crates on The Long Walk.', act: () => Game.toast('Finish side jobs and search for salvage', 'Rewards go straight to the locker.', 'pack') }
  ]));
}
function openStorage() {
  const t = Shop.target(), items = [];
  if (!t) items.push({ type: 'text', label: 'Move goods at a dawn report, or from the' }, { type: 'text', label: 'title screen when a winter is saved.' });
  for (const id of SHOP_STORE) {
    items.push({ label: 'Store ' + ITEMS[id].n, hidden: () => !t || num(t.stock[id]) <= 0, right: () => 'have ' + num(t.stock[id]), sub: t ? 'Move one from ' + t.name + ' into the locker.' : '', act: () => Shop.move(t, id, 1) });
    items.push({ label: 'Take ' + ITEMS[id].n, hidden: () => !t || Shop.n(id) <= 0, right: () => 'locker ' + Shop.n(id), sub: t ? 'Move one from the locker to ' + t.name + '.' : '', act: () => Shop.move(t, id, -1) });
  }
  Game.push(cellarMenu('Storage locker', 'store', items));
}
function openBench() {
  Game.push(cellarMenu('Workbench', 'bench', SHOP_CRAFT.map(r => ({ label: r.n, right: () => Shop.text(r.cost), sub: 'Makes ' + Shop.text(r.out) + '. Uses goods in the locker.', dis: () => (Shop.has(r.cost) ? false : 'Need ' + Shop.text(r.cost)),
    act: () => { if (Shop.pay(r.cost)) { Shop.bank(r.out); Snd.sfx('thud'); Game.toast('Made ' + Shop.text(r.out), 'It is in the locker.', 'pack'); } } }))));
}
function openGen() {
  const items = [{ label: () => 'Pour in fuel (' + Shop.d.tank + '/' + TANK_MAX + ')', hidden: () => !Shop.d.built.gen, right: '1 fuel', sub: 'Each fuel runs the wiring for ' + TANK_PER_FUEL + ' nights.', dis: () => (Shop.n('fuel') < 1 ? 'No fuel in the locker.' : Shop.d.tank > TANK_MAX - TANK_PER_FUEL ? 'The tank is full.' : false), act: () => { if (Shop.refuel()) Snd.sfx('sizzle'); } }];
  for (const id in SHOP_BUILD) { const b = SHOP_BUILD[id];
    items.push({ label: () => (Shop.d.built[id] ? b.n + ' (built)' : 'Build: ' + b.n), right: () => (Shop.d.built[id] ? (id === 'gen' ? '' : Shop.powered(id) ? 'powered' : 'no power') : Shop.text(b.cost)), sub: b.d,
      dis: () => (Shop.d.built[id] ? false : b.req && !Shop.d.built[b.req] ? 'Build the generator first.' : Shop.has(b.cost) ? false : 'Need ' + Shop.text(b.cost)),
      act: () => { if (Shop.build(id)) { Snd.sfx('crank'); Snd.sfx('unlock'); Game.toast(b.n + ' built', id === 'gen' ? 'Now give it fuel.' : b.d, 'star'); } } });
  }
  Game.push(cellarMenu('Generator and wiring', 'gen', items));
}

/* ---------- generator bonuses ---------- */
(function () {
  const warmth = Run.warmth;
  Run.warmth = function (run) { return warmth.call(this, run) + (Shop.fair(run) && Shop.powered('heater') ? 4 : 0); };
  const dawn = Run.dawn;
  Run.dawn = function (run, sortie) {
    const rep = dawn.call(this, run, sortie);
    if (Shop.fair(run) && Shop.d.built.gen && Shop.d.tank > 0 && ['heater', 'still', 'grow', 'charger'].some(id => Shop.d.built[id])) {
      const got = [];
      if (Shop.powered('still')) { this.add(run, 'water', 2); got.push('+2 water'); }
      if (Shop.powered('grow')) { this.add(run, 'raw', 1); got.push('+1 greens'); }
      Shop.d.tank--; rep.lines.unshift('The generator hummed all night' + (got.length ? ': ' + got.join(', ') : '') + '.' + (Shop.d.tank ? '' : ' The tank is now empty.'));
    }
    return rep;
  };
  const enter = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    enter.call(this, p); const run = Game.run;
    if (this.w && !p.tutorial && !p.noTools && Shop.fair(run) && Shop.powered('charger')) {
      this.w.battery += 100;
      if (MODE_BY_ID[run.mode] && MODE_BY_ID[run.mode].kind === 'chain') { Shop.d.tank--; Save.write(); }   // chains have no dawn to bill
    }
  };
})();

/* ---------- side jobs ---------- */
const JOBS_BY = {
  sortie: [
    { id: 'salvage', t: 'Strip 3 salvage heaps', n: 3, ev: 'salvaged', r: { parts: 1, wire: 1 } },
    { id: 'box', t: 'Force the strongbox', n: 1, ev: 'cracked', r: { fuel: 2 } },
    { id: 'fuse', t: 'Pull the fuses', n: 1, ev: 'fusePulled', r: { wire: 2 } },
    { id: 'loot', t: 'Take 6 things from cupboards', n: 6, poll: sc => num(sc.w.looted), r: { scrap: 3 } },
    { id: 'lure', t: 'Lure someone with a thrown thing', n: 1, ev: 'distraction', r: { scrap: 2 }, tools: true },
    { id: 'hide', t: 'Use a hiding place', n: 1, ev: 'hidden', r: { cloth: 2 } },
    { id: 'high', t: 'Reach the top floor', n: 1, poll: sc => (sc.w.surv.some(s => s.f === 0 && !s.cl) ? 1 : 0), r: { wood: 2, scrap: 1 } },
    { id: 'ghost', t: 'Get home without being seen', n: 1, end: res => !res.failed && !res.late && !res.spotted, r: { parts: 2 } }
  ],
  home: [
    { id: 'fix', t: 'Make 2 repairs around the flat', n: 2, ev: 'choreDone', r: { parts: 1, scrap: 2 } },
    { id: 'craft', t: 'Craft 2 things', n: 2, ev: 'craftComplete', r: { wire: 2 } },
    { id: 'tour', t: 'Visit all five floors', n: 5, poll: (sc, j) => { for (const s of sc.w.surv) if (s.active && !s.cl) (j.seen || (j.seen = {}))[s.f] = 1; return Object.keys(j.seen || {}).length; }, r: { wood: 2 } },
    { id: 'dry', t: 'Keep everyone fed above half at dusk', n: 1, poll: sc => (sc.dayT > 0.75 && sc.w.surv.every(s => s.hunger > 50) ? 1 : 0), r: { fuel: 1, cloth: 1 } }
  ],
  night: [
    { id: 'fix', t: 'Make 3 repairs in the dark', n: 3, ev: 'choreDone', r: { parts: 1, wire: 1 } },
    { id: 'floors', t: 'Visit 4 floors', n: 4, poll: (sc, j) => { for (const s of sc.w.surv) if (s.active && !s.cl) (j.seen || (j.seen = {}))[s.f] = 1; return Object.keys(j.seen || {}).length; }, r: { scrap: 2 } },
    { id: 'long', t: 'Last 90 seconds', n: 90, poll: sc => Math.floor(sc.t), r: { fuel: 1, scrap: 1 } }
  ],
  meal: [
    { id: 'm3', t: 'Serve through day 3', n: 3, poll: sc => sc.day - 1, r: { wood: 2, scrap: 1 } },
    { id: 'happy', t: 'Lift average morale to 65', n: 65, poll: sc => Math.floor(sc.avg()), r: { parts: 1 } },
    { id: 'pantry', t: 'Reach day 4 with water to spare', n: 1, poll: sc => (sc.day >= 4 && sc.pan.water >= 2 ? 1 : 0), r: { wire: 2 } }
  ],
  ledger: [
    { id: 'rich', t: 'Reach +12 in the book', n: 12, poll: sc => sc.led, r: { parts: 2 } },
    { id: 'deals', t: 'Make 5 deals', n: 5, poll: sc => sc.deals, r: { wire: 2 } },
    { id: 'week', t: 'Last a full week', n: 7, poll: sc => sc.day - 1, r: { scrap: 3, fuel: 1 } }
  ],
  market: [
    { id: 'deals', t: 'Make 8 trades', n: 8, poll: sc => sc.deals, r: { wire: 2 } },
    { id: 'profit', t: 'Raise your worth by a fifth', n: 1, poll: sc => (sc.value() >= sc.start * 1.2 ? 1 : 0), r: { parts: 2 } },
    { id: 'jar', t: 'Hold 20 buttons', n: 20, poll: sc => sc.buttons, r: { scrap: 3 } }
  ],
  walk: [
    { id: 'stars', t: 'Catch every paper star', n: 1, poll: sc => (sc.L.stars.length && sc.L.stars.every(s => s.got) ? 1 : 0), r: { scrap: 2 }, per: true },
    { id: 'crates', t: 'Find both parts crates', n: 2, poll: sc => Object.keys(sc.found || {}).length, r: { parts: 1, wire: 1 }, per: true },
    { id: 'clean', t: 'Finish without a fall', n: 1, poll: sc => (sc.done && !sc.deaths ? 1 : 0), r: { fuel: 1 }, per: true }
  ]
};
const Jobs2 = {
  list: [], kind: '', scene: null,
  start(scene, kind) {
    this.list = []; this.scene = scene; this.kind = kind; const run = Game.run;
    if (!kind || (kind !== 'walk' && !Shop.real(run)) || (kind === 'walk' && scene.p.free)) return;
    // a home day keeps its jobs if you leave and come back
    if (kind === 'home' && run.side && run.side.day === run.day) { this.list = run.side.list.map(s => Object.assign({}, JOBS_BY.home.find(j => j.id === s.id), s)); return; }
    let pool = JOBS_BY[kind].filter(j => !(j.tools && scene.p && scene.p.noTools));
    if (kind !== 'walk') pool = pool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    this.list = pool.map(j => Object.assign({ have: 0, done: false }, j));
    this.keep();
  },
  keep() { if (this.kind === 'home' && Game.run) Game.run.side = { day: Game.run.day, list: this.list.map(j => ({ id: j.id, have: j.have, done: j.done, seen: j.seen })) }; },
  set(j, v) {
    if (j.done || v <= j.have) return;
    j.have = Math.min(j.n, v);
    if (j.have >= j.n) {
      j.done = true; let paid = true;
      if (j.per) { const w = Save.data.walk || (Save.data.walk = { un: 0, deaths: 0 }), key = this.scene.i + ':' + j.id; w.jobs = w.jobs || {}; paid = !w.jobs[key]; w.jobs[key] = 1; }   // each level pays once
      if (paid) { Shop.d.jobs++; Shop.bank(j.r); }
      Snd.sfx('unlock'); Game.toast('Job done: ' + j.t, paid ? '+ ' + Shop.text(j.r) + ' to the locker' : 'Already rewarded on this level.', 'star');
    }
    this.keep();
  },
  on(ev) { for (const j of this.list) if (j.ev === ev) this.set(j, j.have + 1); },
  poll() { if (Game.scene !== this.scene) return; for (const j of this.list) if (j.poll && !j.done) this.set(j, j.poll(this.scene, j)); },
  end(res) { for (const j of this.list) if (j.end && j.end(res)) this.set(j, 1); },
  draw(ctx) {
    if (!this.list.length || Game.scene !== this.scene || Game.ov.length) return;
    const k = this.kind, panel = k === 'meal' || k === 'ledger' || k === 'market', x = panel ? 500 : W - 214, y = k === 'market' ? 418 : panel ? 440 : k === 'walk' ? 40 : 76;
    ctx.fillStyle = grey(0, 0.55); rrect(ctx, x, y, 206, 18 + this.list.length * 13, 6); ctx.fill();
    txt(ctx, 'Side jobs', x + 8, y + 12, 9, G.bone, 'left', { outline: false, fixed: true });
    this.list.forEach((j, i) => txt(ctx, (j.done ? '✓ ' : '· ') + j.t + (!j.done && j.n > 1 ? '  ' + j.have + '/' + j.n : ''), x + 8, y + 25 + i * 13, 8.5, j.done ? G.fog : G.paper, 'left', { outline: false, normal: true, fixed: true }));
  }
};
['salvaged', 'cracked', 'fusePulled', 'distraction', 'hidden', 'choreDone', 'craftComplete'].forEach(ev => Bus.on(ev, () => Jobs2.on(ev)));

/* ---------- new things to find and fix ---------- */
const CHORES = [{ l: 'Nail down the loose board', sfx: 'thud' }, { l: 'Tape the sparking wire', sfx: 'crackle' }, { l: 'Tighten the leaking pipe', sfx: 'drip' }];
function sal(w, items) { for (const k in items) w.salvage[k] = num(w.salvage[k]) + items[k]; Floaters.add('+ ' + Shop.text(items), W / 2, 150, { screen: true, life: 1.8 }); }
Object.assign(OBJDEF, {
  salvage: { r: 24, act(w, s, o) { return { label: 'Strip the salvage heap', hold: 1.6, noise: 70, sfx: 'thud', fn() { o.type = 'gone'; w.salvage = w.salvage || {}; const it = { scrap: 1 + (w.rng.chance(0.5) ? 1 : 0) }; if (w.rng.chance(0.4)) it.wire = 1; if (w.rng.chance(0.25)) it.parts = 1; sal(w, it); Bus.emit('salvaged', { s }); } }; } },
  strongbox: { r: 24, act(w, s, o) { return { label: 'Force the strongbox (loud)', hold: 4, noise: 150, sfx: 'crank', fn() { o.type = 'gone'; w.salvage = w.salvage || {}; sal(w, { parts: 2, wire: 1, fuel: 1 }); Snd.sfx('unlock'); Bus.emit('cracked', { s }); } }; } },
  fusebox: { r: 24, act(w, s, o) { if (o.done) return null; return { label: 'Pull the fuses (darkens the site)', hold: 2, noise: 40, sfx: 'tick', fn() { o.done = true; w.L.lights.length = 0; w.L.dark = Math.min(0.93, w.L.dark + 0.05); Snd.sfx('thud'); note('Every lamp on the street side dies at once.', 3.5); Bus.emit('fusePulled', { s }); } }; } },
  chore: { r: 26, always: true, act(w, s, o) { const C = CHORES[o.k]; return { label: C.l, hold: s.id === 'dov' ? 1.1 : 1.8, sfx: C.sfx, fn() { o.type = 'gone'; const it = { scrap: 1 }; if (Math.random() < 0.3) it.wire = 1; if (Shop.real(w.run)) { Shop.bank(it); Floaters.add('+ ' + Shop.text(it), W / 2, 150, { screen: true, life: 1.8 }); } s.addMorale(2, true); Bus.emit('choreDone', { s }); } }; } },
  generator: { r: 30, always: true, act() { return { label: Shop.d.built.gen ? 'Tend the generator' : 'Open the cellar workshop', fn() { openCellar(); } }; } }
});
const marker = (c, x, y, t) => { c.fillStyle = grey(250, 0.55 + 0.35 * Math.sin(t * 4)); c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.lineTo(x - 4, y); c.fill(); };
Object.assign(OBJ_DRAW, {
  salvage(c, w, o, x, y, t, run, B) { B(-16, -8, 32, 8, 76); B(-10, -15, 14, 8, 110); B(2, -12, 12, 5, 140); B(-4, -20, 3, 8, 160); marker(c, x, y - 30, t + o.x); },
  strongbox(c, w, o, x, y, t, run, B) { B(-15, -26, 30, 26, 96); B(-15, -26, 30, 3, 160); B(-4, -17, 8, 8, 40); B(-1, -15, 2, 6, 210); marker(c, x, y - 38, t + o.x); },
  fusebox(c, w, o, x, y, t, run, B) { B(-9, -56, 18, 24, 104); B(-6, -52, 5, 8, o.done ? 40 : 220); B(1, -52, 5, 8, o.done ? 40 : 220); B(-1, -32, 2, 32, 70); if (!o.done) marker(c, x, y - 68, t + o.x); },
  chore(c, w, o, x, y, t, run, B) { if (o.k === 0) { B(-14, -3, 28, 3, 150); B(-12, -9, 22, 3, 120); } else if (o.k === 1) { B(-1, -52, 2, 18, 90); if (Math.sin(t * 18 + o.x) > 0.5) B(-4, -36, 8, 4, 250); } else { B(-14, -48, 28, 5, 110); B(-1, -43 + ((t * 40) % 40), 2, 5, 210); } marker(c, x, y - 64, t + o.x); },
  generator(c, w, o, x, y, t, run, B) { const d = Shop.d; if (!d.built.gen) { B(-18, -6, 36, 6, 60); B(-12, -14, 14, 8, 84); marker(c, x, y - 28, t); return; } B(-20, -30, 40, 30, 90); for (let k = 0; k < 4; k++) B(-16, -26 + k * 6, 20, 2, 150); B(10, -40, 5, 10, 110); B(8, -22, 7, 7, d.tank > 0 ? 250 : 50); }
});

/* Put the new objects into levels without disturbing the original seeded layout. */
(function () {
  const site = buildSite;
  buildSite = function (id, seed, o) {
    const L = site.call(this, id, seed, o), r = new RNG((seed ^ 0x5a1f) >>> 0);
    const put = (type, extra) => {
      for (let k = 0; k < 60; k++) {
        const f = r.i(0, L.floors.length - 1), fl = L.floors[f], a = Math.max(fl.x0 + 50, 200), b = fl.x1 - 60; if (b <= a) continue;
        const x = Math.round(r.r(a, b));
        if (L.objs.some(q => q.f === f && Math.abs(q.x - x) < 46) || L.blockers.some(q => q.f === f && Math.abs(q.x - x) < 46) || L.ladders.some(l => (l.fa === f && Math.abs(l.xa - x) < 40) || (l.fb === f && Math.abs(l.xb - x) < 40))) continue;
        L.objs.push(Object.assign({ type, x, f }, extra)); return;
      }
    };
    for (let k = 0; k < 4; k++) put('salvage');
    put('strongbox'); if (L.lights.length) put('fusebox');
    return L;
  };
  const home = buildHome;
  buildHome = function (run, night) {
    const L = home.call(this, run, night);
    L.objs.push({ type: 'generator', x: 540, f: 4 });
    return L;
  };
  const addChore = w => {
    for (let k = 0; k < 20; k++) {
      const f = 1 + Math.floor(Math.random() * 4), x = 130 + Math.floor(Math.random() * 690);
      if (w.L.objs.some(q => q.f === f && q.type !== 'gone' && Math.abs(q.x - x) < 36)) continue;
      w.L.objs.push({ type: 'chore', x, f, k: Math.floor(Math.random() * 3) }); return true;
    }
    return false;
  };
  const day = HomeScene.prototype.enter;
  HomeScene.prototype.enter = function (p) {
    day.call(this, p); const run = this.run;
    if (run.choreDay !== run.day) { run.choreDay = run.day; run.choreLeft = 3; }
    for (let i = 0; i < num(run.choreLeft); i++) addChore(this.w);     // unfinished repairs are still there if the flat is rebuilt
  };
  Bus.on('choreDone', () => { if (Game.name === 'HomeDay' && Game.run && Game.run.choreLeft > 0) Game.run.choreLeft--; });
  const night = NightHome.prototype.update;
  NightHome.prototype.update = function (dt) {
    if (!this.over && this.w) {
      this.choreT = (this.choreT == null ? 8 : this.choreT) - dt;
      if (this.choreT <= 0) { this.choreT = 20; if (this.w.L.objs.filter(o => o.type === 'chore').length < 2 && addChore(this.w)) Floaters.add('something needs fixing', W / 2, 130, { screen: true, life: 2 }); }
    }
    return night.call(this, dt);
  };
  const finish = SortieScene.prototype.finish;
  SortieScene.prototype.finish = function (o) {
    if (!this.over && this.w) {
      const run = this.run, sv = this.w.salvage || {};
      if (Shop.real(run) && !o.failed && !o.abort) {
        const got = {}; for (const k in sv) { const n = o.late ? Math.floor(sv[k] / 2) : sv[k]; if (n) got[k] = n; }
        if (Object.keys(got).length) { Shop.bank(got); Game.toast('Salvage carried home', Shop.text(got), 'pack'); }
      }
      Jobs2.end({ failed: !!o.failed || !!o.abort, late: !!o.late, spotted: this.w.spotted });
    }
    return finish.call(this, o);
  };

  /* ---------- The Long Walk: two parts crates a level ---------- */
  const load = WalkScene.prototype.load;
  WalkScene.prototype.load = function () {
    load.call(this); const L = this.L; this.found = this.found || {};
    const pts = L.stars.length ? [L.stars[Math.floor(L.stars.length * 0.3)], L.stars[Math.floor(L.stars.length * 0.75)]] : [];
    if (pts.length === 2 && pts[0] === pts[1]) pts[1] = { x: L.exit - 80 };
    L.partsCrates = pts.map((s, i) => { const x = s.x + 26; return { i, x, y: this.groundAt(x) - 16, got: !!this.found[i] }; });
  };
  const walk = WalkScene.prototype.update;
  WalkScene.prototype.update = function (dt) {
    walk.call(this, dt); const P = this.P;
    if (!P || P.dead) return;
    for (const c of this.L.partsCrates || []) if (!c.got && Math.abs(P.x + 7 - c.x) < 18 && Math.abs(P.y + P.h - (c.y + 16)) < 40) {
      c.got = true; this.found[c.i] = 1; Snd.sfx('pickup'); Floaters.add('parts crate', W / 2, 140, { screen: true, life: 1.6 });
      if (!this.p.free) { const w = Save.data.walk || (Save.data.walk = { un: 0, deaths: 0 }), key = this.i + ':crate' + c.i; w.jobs = w.jobs || {}; if (!w.jobs[key]) { w.jobs[key] = 1; Shop.bank({ scrap: 1 }); } }
    }
  };
  const draw = WalkScene.prototype.render;
  WalkScene.prototype.render = function (ctx) {
    draw.call(this, ctx); const cx = this.cam.x, cy = this.cam.y;
    ctx.save(); walkZoom(ctx, this);
    for (const c of this.L.partsCrates || []) if (!c.got) { const x = c.x - cx + W / 2, y = c.y - cy + H / 2 - 40; if (x < -20 || x > W + 20) continue; ctx.fillStyle = grey(150); ctx.fillRect(x - 9, y, 18, 16); ctx.strokeStyle = grey(235); ctx.lineWidth = 1.5; ctx.strokeRect(x - 9, y, 18, 16); marker(ctx, x, y - 12, this.t + c.i); }
    ctx.restore();
    Jobs2.draw(ctx);
  };

  /* ---------- the way down, between everything ---------- */
  const entry = { label: 'Cellar Workshop', sub: 'Storage, workbench and generator.', act: () => openCellar() };
  const addEntry = (menu, at) => { menu.items.splice(at == null ? menu.items.length - 1 : at, 0, Object.assign({}, entry)); menu.fix(1); };
  for (const [C, at] of [[TitleScene, 2], [DawnReportScene, 1], [ResultsScene, 1], [InterludeScene, 1]]) {
    const enter = C.prototype.enter;
    C.prototype.enter = function (p) { const r = enter.call(this, p); if (this.menu) addEntry(this.menu, at); return r; };
  }
  const BTN = { x: 20, y: 500, w: 190, h: 30 };
  const wu = WalkInterludeScene.prototype.update;
  WalkInterludeScene.prototype.update = function (dt) {
    const p = Input.ptr, st = Input.state(['main', 'pad0', 'pad1', 'pad2', 'pad3']);
    if (!this.p.free && this.t > 0.6 && (st.press.inv || (p.click && p.x >= BTN.x && p.x <= BTN.x + BTN.w && p.y >= BTN.y && p.y <= BTN.y + BTN.h))) { p.click = false; openCellar(); return; }
    return wu.call(this, dt);
  };
  const wr = WalkInterludeScene.prototype.render;
  WalkInterludeScene.prototype.render = function (ctx) {
    wr.call(this, ctx); if (this.p.free) return;
    ctx.fillStyle = grey(0, 0.7); rrect(ctx, BTN.x, BTN.y, BTN.w, BTN.h, 6); ctx.fill(); ctx.strokeStyle = G.bone; ctx.lineWidth = 1.2; ctx.stroke();
    txt(ctx, 'Cellar Workshop (' + Input.glyph('inv') + ')', BTN.x + BTN.w / 2, BTN.y + 20, 11, G.bone, 'center', { fixed: true });
  };

  /* ---------- run the jobs alongside every scene ---------- */
})();
function hookWorkshop() {                            // called from boot(), once Game exists
  const kindOf = (name, sc) => name === 'NightSortie' ? (sc.tut ? '' : 'sortie') : name === 'HomeDay' ? 'home' : name === 'NightHome' ? 'night' : name === 'Panel' ? sc.mode : name === 'Market' ? 'market' : name === 'Walk' ? 'walk' : '';
  const sw = Game.switchTo;
  Game.switchTo = function (name, p) { sw.call(this, name, p); Jobs2.start(this.scene, kindOf(name, this.scene)); };
  const up = Game.update;
  Game.update = function (dt) { up.call(this, dt); if (!this.ov.length && !this.trans) Jobs2.poll(); };
  const common = Game.renderCommon;
  Game.renderCommon = function (ctx) { if (this.name !== 'Walk') Jobs2.draw(ctx); common.call(this, ctx); };
}
if (DEBUG) window.__cellar = { Shop, Jobs2, openCellar, SHOP_BUILD, buildSite: (a, b, c) => buildSite(a, b, c) };
