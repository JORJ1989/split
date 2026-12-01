/* ==========================================================================
   SECTION 40: RELEASE 2.1 - POD POLITICS AND POD BOSSES
   Four crews run Pod C, each with a boss: Table One (Big Lou), the Store
   (Quill), the Collectors (Nails) and the Chapel (Deacon). Most people
   belong to one. The pod remembers what you do:
   - who you bumped, fought, backed down to, paid off, gave to, traded
     with, beat at War, paid rent to or refused, kited, banged with, and
     which side you took in a brawl;
   - every act moves your standing with that person's crew, and the
     opposite way with that crew's rivals;
   - bosses hand out favours (one at a time) and, once you stand well
     enough, let you side with them, for perks and enemies;
   - crews feud and make up; feuds boil over into dayroom brawls you can
     join or stay out of, and brawls shift who runs the pod.
   [Tab] > Pod politics shows the crews, your standing, who runs the pod,
   the feuds, and what the pod remembers. Pause > Skip jail leaves now.
   ========================================================================== */
const CREWS = {
  table: { n: 'Table One', boss: 'lou', col: '#d9b44a', d: 'Big Lou\'s card table: the money on the pod.', perk: 'Win a soup extra at War, and Lou plays you sooner.' },
  store: { n: 'The Store', boss: 'quill', col: '#7fc0a8', d: 'Quill\'s traders. If it exists, they can get it.', perk: 'Better prices on every trade.' },
  coll: { n: 'The Collectors', boss: 'nails', col: '#d0605a', d: 'Nails and his muscle. Rent, debts, respect.', perk: 'No rent, and people think twice before a scuffle with you.' },
  chapel: { n: 'The Chapel', boss: 'deacon', col: '#a9a4e0', d: 'Deacon\'s people. Work, peace, and stamps.', perk: 'Officer heat cools twice as fast, and anger with you cools faster.' }
};
const CREW_KEYS = Object.keys(CREWS);
const relKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const Pol = {
  init(st) {
    if (st.pol) return st.pol;
    const r = new RNG((st.seed ^ 0x9071) >>> 0);
    st.pol = { stand: { table: 0, store: 0, coll: 0, chapel: 0 }, side: null, job: null, jobsDone: 0, hist: [], power: { table: 30, store: 25, coll: 30, chapel: 15 }, rel: {}, brawl: null, brawlT: 0 };
    const R = st.pol.rel; R[relKey('table', 'coll')] = -35; R[relKey('coll', 'chapel')] = -25; R[relKey('store', 'chapel')] = -10; R[relKey('table', 'store')] = 10; R[relKey('store', 'coll')] = 0; R[relKey('table', 'chapel')] = 0;
    const lean = { gambler: ['table', 0.7], trader: ['store', 0.7], joker: [r.chance(0.5) ? 'coll' : 'table', 0.5], chatty: [r.pick(CREW_KEYS), 0.45], quiet: ['chapel', 0.5], homesick: ['chapel', 0.6] };
    for (const n of st.people) {
      n.mem = n.mem || [];
      if (n.role === 'lou') n.crew = 'table'; else if (n.role === 'quill') n.crew = 'store'; else if (n.role === 'nails') n.crew = 'coll'; else if (n.role === 'deacon') n.crew = 'chapel';
      else if (n.role === 'pike') n.crew = null; else { const l = lean[n.type]; n.crew = l && r.chance(l[1]) ? l[0] : null; }
    }
    return st.pol;
  },
  rivals(st, c) { return CREW_KEYS.filter(k => k !== c && num(st.pol.rel[relKey(c, k)]) <= -20); },
  /* one remembered act: changes standing with a crew (and the other way with its rivals) */
  rec(st, text, crew, d, n, theirs) {
    const P = this.init(st), ck = podClock(st);
    P.hist.push({ day: ck.day, m: ck.m, text, crew: crew || null }); if (P.hist.length > 80) P.hist.shift();
    if (n && theirs) { n.mem = n.mem || []; n.mem.push(theirs); if (n.mem.length > 4) n.mem.shift(); }
    if (crew && d) {
      const mult = P.side === crew ? 0.6 : 1; P.stand[crew] = clamp(P.stand[crew] + d * mult, -100, 100);
      for (const rv of this.rivals(st, crew)) P.stand[rv] = clamp(P.stand[rv] - d * 0.5, -100, 100);
      if (Math.abs(d) >= 4) Fun.pop(CREWS[crew].n + ' ' + (d > 0 ? '+' : '') + Math.round(d * mult));
    }
  },
  crewOf(st, n) { this.init(st); return n ? n.crew : null; },
  word(v) { return v >= 50 ? 'trusted' : v >= 20 ? 'friendly' : v > -20 ? 'neutral' : v > -50 ? 'wary' : 'hostile'; },
  runner(st) { const p = this.init(st).power; return CREW_KEYS.slice().sort((a, b) => p[b] - p[a])[0]; }
};
Object.assign(FUN_FEATS, {
  p_side: { n: 'Pick a Side', d: 'Side with a crew on the pod.' }, p_job: { n: 'Favour Owed', d: 'Do a favour for a pod boss.' }, p_brawl: { n: 'In the Thick of It', d: 'Jump into a brawl for your side.' }, p_allfour: { n: 'Everybody\'s Friend', d: 'Be friendly with all four crews at once.' }
});
const BOSS_JOBS = {
  lou: { n: 'Win a game of War at the tables.', check: (st, j) => st.stats.warW > j.base, reward: st => { podAdd(st.inv, 'ramen', 4); return '4 soups'; } },
  quill: { n: 'Bring Quill two instant coffees.', hand: 'coffee', count: 2, reward: st => { podAdd(st.inv, 'paper', 2); podAdd(st.inv, 'stamps', 2); return 'paper and stamps'; } },
  nails: { n: 'Collect a soup from someone who owes Nails.', collect: true, reward: st => { st.pol.noRent = true; return 'no rent for the rest of your stay'; } },
  deacon: { n: 'Calm someone angry, or finish the mop job.', check: (st, j) => num(st.flags.calmed) > j.calm || st.stats.mopped > j.mop, reward: st => { st.books += 3; st.heat = Math.max(0, num(st.heat) - 15); return '$3 and a word with the officers'; } }
};

(function () {
  const P = PodScene.prototype, short = n => n.name.split(' ')[0];
  const en = P.enter;
  P.enter = function (p) { en.call(this, p); Pol.init(this.st); };
  // ---- what you do, remembered
  const bump = P.bump;
  P.bump = function (n, k) { bump.call(this, n, k); Pol.rec(this.st, 'You bumped into ' + n.name + (k > 1 ? ' at a run' : '') + '.', n.crew, -2 * k, n, k > 1 ? 'you ran into him' : 'you bumped him'); };
  const sc = P.scuffle;
  P.scuffle = function (n) { const r0 = this.st.respect; sc.call(this, n); const won = this.st.respect > r0; Pol.rec(this.st, 'You fought ' + n.name + ' and ' + (won ? 'won' : 'lost') + '.', n.crew, won ? -12 : -6, n, won ? 'you beat him in a scuffle' : 'he put you on the floor'); };
  const cf = P.confront;
  P.confront = function (n) {
    cf.call(this, n); const m = Game.ov[Game.ov.length - 1], st = this.st; if (!m || !Array.isArray(m.rows)) return;
    const wrap = (i, f) => { const a = m.rows[i] && m.rows[i].act; if (a) m.rows[i].act = () => { a(); f(); }; };
    wrap(0, () => Pol.rec(st, 'You backed down to ' + n.name + '.', n.crew, 2, n, 'you backed down'));
    wrap(1, () => Pol.rec(st, 'You paid ' + n.name + ' off with a soup.', n.crew, 3, n, 'you paid him off'));
  };
  const post = (m, fn) => { if (!m || !m.update) return; const u = m.update; m.update = function (dt) { u.call(this, dt); for (const r of this.rows || []) if (!r._pol && r.act && !r.head && !r.dis) { r._pol = 1; const a = r.act; r.act = x => { const out = a(x); fn(r); return out; }; } }; };
  const gift = P.gift;
  P.gift = function (n) { gift.call(this, n); post(Game.ov[Game.ov.length - 1], r => Pol.rec(this.st, 'You gave ' + n.name + ' ' + String(r.label).toLowerCase() + '.', n.crew, 3, n, 'you gave him ' + String(r.label).toLowerCase())); };
  const tr = P.trade;
  P.trade = function (n) { tr.call(this, n); post(Game.ov[Game.ov.length - 1], () => Pol.rec(this.st, 'You traded with ' + n.name + '.', n.crew, n.crew === 'store' ? 3 : 1.5, n, 'you traded fair')); };
  const wo = warOverlay;
  warOverlay = function (scn, n, stake) {
    const o = wo(scn, n, stake), end = o.end;
    o.end = function (w) { end.call(this, w); const st = scn.st; if (w === 0 && st.pol && st.pol.side === 'table') podAdd(st.inv, 'ramen', 1); Pol.rec(st, (w === 0 ? 'You beat ' : 'You lost to ') + n.name + ' at War for ' + stake * 2 + ' soups.', n.crew, w === 0 ? (n.crew === 'table' ? -2 : 1) : 2, n, w === 0 ? 'you beat him at War' : 'he beat you at War'); };
    return o;
  };
  const talk = P.talk;
  P.talk = function (n) {
    const st = this.st, ck = podClock(st);
    if (n.role === 'nails' && st.pol && (st.pol.noRent || st.pol.side === 'coll')) st.day['rent' + ck.day] = 1;
    talk.call(this, n);
    const m = Game.ov[Game.ov.length - 1]; if (!m) return;
    if (n.role === 'nails' && Array.isArray(m.rows) && /Pay him a soup/.test(m.rows[0] && m.rows[0].label)) {
      const a = m.rows[0].act, b = m.rows[1].act;
      m.rows[0].act = () => { a(); Pol.rec(st, 'You paid Nails his rent.', 'coll', 4, n, 'you pay rent'); };
      m.rows[1].act = () => { b(); Pol.rec(st, 'You told Nails no.', 'coll', -8, n, 'you refused rent'); };
      return;
    }
    // bosses: favours, siding, and what they think of you
    const crew = CREWS[n.crew], boss = crew && crew.boss === n.role;
    if (!boss || typeof m.rows !== 'function') return;
    const rows0 = m.rows, self = this, P2 = st.pol, key = n.crew;
    const extra = () => {
      const out = [{ head: crew.n.toUpperCase() + '  ·  you are ' + Pol.word(P2.stand[key]) + ' (' + Math.round(P2.stand[key]) + ')' }];
      const job = P2.job;
      if (job && job.boss === n.role) {
        const J = BOSS_JOBS[n.role], done = J.hand ? podN(st.inv, J.hand) >= J.count : J.collect ? job.got : J.check(st, job);
        out.push({ label: done ? 'Hand in the favour' : 'The favour: ' + J.n, sub: done ? 'Done.' : J.collect && job.target != null ? 'Collect from ' + st.people[job.target].name + ', tier ' + st.people[job.target].t + '.' : 'Not done yet.', dis: done ? false : 'Not done yet.', act: () => { Game.pop(); if (J.hand) podAdd(st.inv, J.hand, -J.count); if (J.collect) podAdd(n.inv, 'ramen', 1); P2.job = null; P2.jobsDone++; const what = J.reward(st); Pol.rec(st, 'You did a favour for ' + n.name + '.', key, 15, n, 'you did him a favour'); Fun.feat('p_job'); Game.banner(n.name + ': "Good. I remember who helps." (' + what + ')', 'star', 5); } });
      } else if (!job) out.push({ label: 'Ask for a favour', sub: BOSS_JOBS[n.role].n, act: () => { Game.pop(); const j = { boss: n.role, base: st.stats.warW, calm: num(st.flags.calmed), mop: st.stats.mopped }; if (BOSS_JOBS[n.role].collect) { const owe = st.people.filter(z => !z.role && z.crew !== 'coll' && z.t > 1); const t = owe[Math.floor(Math.random() * owe.length)]; j.target = t.id; t.owes = true; } P2.job = j; Game.note(n.name + ': "' + BOSS_JOBS[n.role].n + '"' + (j.target != null ? ' (' + st.people[j.target].name + ', tier ' + st.people[j.target].t + '.)' : ''), 6); } });
      else out.push({ label: 'You owe someone else a favour first', dis: 'Finish your other favour.', act: () => {} });
      if (P2.side === key) out.push({ label: 'Step away from ' + crew.n, sub: 'They will not forget it.', act: () => { Game.pop(); P2.side = null; Pol.rec(st, 'You stepped away from ' + crew.n + '.', key, -25, n, 'you walked out on us'); } });
      else if (!P2.side) out.push({ label: 'Side with ' + crew.n, sub: P2.stand[key] >= 25 ? crew.perk + ' Their rivals will turn on you.' : 'You need to stand better with them first (25).', dis: P2.stand[key] >= 25 ? false : 'Standing ' + Math.round(P2.stand[key]) + ' of 25.', act: () => { Game.pop(); P2.side = key; for (const rv of Pol.rivals(st, key)) P2.stand[rv] = clamp(P2.stand[rv] - 25, -100, 100); Pol.rec(st, 'You sided with ' + crew.n + '.', key, 10, n, 'you stand with us'); Fun.feat('p_side'); Game.banner('You stand with ' + crew.n + ' now. ' + crew.perk, 'star', 6); } });
      return out;
    };
    m.rows = () => rows0().concat(extra()); void self;
  };
  // collecting for Nails: the debtor pays, or it gets ugly
  const fa = P.findAct;
  P.findAct = function () {
    const a = fa.call(this), st = this.st, j = st.pol && st.pol.job;
    if (j && j.target != null && !j.got && a && a.who && a.who.id === j.target) { const n = a.who; return { label: 'Collect for Nails from ' + short(n), who: n, fn: () => this.collect(n) }; }
    return a;
  };
  P.collect = function (n) {
    const st = this.st, j = st.pol.job;
    if (st.respect + st.pol.stand.coll / 2 > 18 + Math.random() * 20 && podN(n.inv, 'ramen')) { podAdd(n.inv, 'ramen', -1); j.got = true; n.anger = num(n.anger) + 1; n.owes = false; Pol.rec(st, 'You collected a soup from ' + n.name + ' for Nails.', n.crew, -4, n, 'you shook him down'); Game.note(short(n) + ' hands it over without a word. Take it to Nails.', 4); }
    else { n.anger = 3; this.confront(n); }
  };
  // ---- other acts
  const mp = P.mopped;
  P.mopped = function (s) { const st = this.st, b = st.stats.mopped; mp.call(this, s); if (st.stats.mopped > b) Pol.rec(st, 'You mopped the tiers for the officers.', 'chapel', 4, null); };
  const bang = P.bang;
  P.bang = function () { const before = num(this.st.mood); bang.call(this); if (this.st.mood > before) Pol.rec(this.st, 'You banged the bars with the tier.', 'coll', 2, null); };
  const hole = P.goHole;
  P.goHole = function (h, why) { hole.call(this, h, why); Pol.rec(this.st, 'The officers put you in the hole for ' + h + ' hours.', 'coll', 3, null); };
  const ka = P.kiteArrives;
  P.kiteArrives = function (e) { const st = this.st, n = st.people[e.to != null ? e.to : e.from]; if (n && !e.reply && e.kind && e.kind !== 'gossip') { const d = { ask: 0, peace: 3, thanks: 2, warn: -6 }[e.kind]; Pol.rec(st, 'Your kite to ' + n.name + ': ' + { ask: 'you asked a favour', peace: 'you made peace', thanks: 'you said thanks', warn: 'you warned him off' }[e.kind] + '.', n.crew, d, n, { ask: 'you asked him a favour', peace: 'you made peace', thanks: 'you thanked him', warn: 'you threatened him' }[e.kind]); } return ka.call(this, e); };
  // ---- side perks
  const dl = podDeals;
  podDeals = function (st, n) { const d = dl(st, n); if (st.pol && st.pol.side === 'store' && !d._store) { d._store = true; for (const x of d) if (!x.buy) x.wn = Math.max(1, Math.round(x.wn * 0.75)); } return d; };
  const up = P.update;
  P.update = function (dt) {
    const st = this.st, t0 = st.t, h0 = num(st.heat); up.call(this, dt); if (Game.scene !== this || !st.pol) return;
    const gm = st.t - t0, P2 = st.pol;
    if (P2.side === 'chapel') { st.heat = Math.max(0, num(st.heat) - Math.max(0, h0 - num(st.heat))); for (const n of st.people) if (n.anger > 0) n.anger = Math.max(0, n.anger - gm / 480); }
    if (P2.side === 'table' && st.respect < 25 && !st.flags.louEarly) { st.flags.louEarly = 1; }
    if (CREW_KEYS.every(k => P2.stand[k] >= 20)) Fun.feat('p_allfour');
    // feuds drift, and boil over into dayroom brawls
    if (gm > 0) for (const k in P2.rel) P2.rel[k] = clamp(P2.rel[k] + (Math.random() - 0.52) * gm * 0.05, -80, 60);
    this.brawlTick(dt, gm);
  };
  P.brawlTick = function (dt, gm) {
    const st = this.st, P2 = st.pol, ph = this.phase(), me = st.me, tables = PodMap.tiers[1].objs.filter(o => o.type === 'table');
    if (!P2.brawl) {
      if (ph.id !== 'open' || gm <= 0 || Math.random() > gm / 60 * 0.09) return;
      const feuds = Object.keys(P2.rel).filter(k => P2.rel[k] <= -25); if (!feuds.length) return;
      const [a, b] = feuds[Math.floor(Math.random() * feuds.length)].split('|'), tb = tables[1 + Math.floor(Math.random() * 5)];
      const pick = c => st.people.filter(n => n.crew === c && !n.role && n.act !== 'sleep').slice(0, 3);
      const A = pick(a), B = pick(b); if (A.length < 2 || B.length < 2) return;
      P2.brawl = { a, b, A: A.map(n => n.id), B: B.map(n => n.id), x: tb.x, y: tb.y, t: 14, asked: false };
      for (const n of A.concat(B)) { n.wait = 999; n.seat = null; this.route(n, 1, tb.x + (Math.random() - 0.5) * 90, tb.y + (Math.random() - 0.5) * 70); }
      Game.banner('A brawl is starting in the dayroom: ' + CREWS[a].n + ' against ' + CREWS[b].n + '!', 'warn', 5); Snd.sting('warn');
      return;
    }
    const B2 = P2.brawl; B2.t -= dt;
    const near = me.t === 1 && Math.hypot(me.x - B2.x, me.y - B2.y) < 260;
    if (near && !B2.asked && !Game.ov.length) { B2.asked = true; const pick = c => () => { Game.pop(); this.joinBrawl(c); };
      Game.push(podMenu('Brawl in the dayroom', [{ label: 'Jump in for ' + CREWS[B2.a].n, sub: 'You are ' + Pol.word(P2.stand[B2.a]) + ' with them.', act: pick(B2.a) }, { label: 'Jump in for ' + CREWS[B2.b].n, sub: 'You are ' + Pol.word(P2.stand[B2.b]) + ' with them.', act: pick(B2.b) }, { label: 'Stay out of it', sub: 'The Chapel will approve.', act: () => { Game.pop(); B2.out = true; Pol.rec(st, 'You stayed out of a brawl between ' + CREWS[B2.a].n + ' and ' + CREWS[B2.b].n + '.', 'chapel', 2, null); } }], { text: 'Fists, trays and shouting at the table. Officers will be here any second.' })); }
    if (B2.t <= 0) {
      const side = B2.joined, aw = Math.random() < (side === B2.a ? 0.65 : side === B2.b ? 0.35 : 0.5), win = aw ? B2.a : B2.b, lose = aw ? B2.b : B2.a;
      P2.power[win] += 8; P2.power[lose] = Math.max(5, P2.power[lose] - 8); P2.rel[relKey(B2.a, B2.b)] = clamp(P2.rel[relKey(B2.a, B2.b)] - 10, -80, 60);
      for (const id of B2.A.concat(B2.B)) { const n = st.people[id]; n.wait = 5; n.path = []; }
      Pol.rec(st, CREWS[win].n + ' came out on top in a brawl with ' + CREWS[lose].n + (side ? '; you fought for ' + CREWS[side].n : '') + '.', null, 0, null);
      Game.banner('Officers break up the brawl. ' + CREWS[win].n + ' walk away grinning.', 'warn', 5);
      P2.brawl = null; st.flags.brawls = num(st.flags.brawls) + 1; this.brawlOver && this.brawlOver(win, lose);
    }
  };
  P.joinBrawl = function (c) {
    const st = this.st, B2 = st.pol.brawl, other = c === B2.a ? B2.b : B2.a; B2.joined = c;
    Pol.rec(st, 'You fought for ' + CREWS[c].n + ' in a brawl with ' + CREWS[other].n + '.', c, 18, null); Fun.feat('p_brawl');
    st.respect += 3; st.mood = clamp(st.mood - 6, 0, 100); st.hunger = clamp(st.hunger - 6, 0, 100); st.heat = clamp(num(st.heat) + 30, 0, 100); Fun.pop('CO HEAT +30  brawling');
    for (const id of (c === B2.a ? B2.B : B2.A)) { const n = st.people[id]; n.anger = Math.max(num(n.anger), 2); n.mem = n.mem || []; n.mem.push('you fought us in the dayroom'); }
    Snd.sfx('thud'); Snd.sfx('thud', { v: 0.6 }); Input.haptic(70); this.fade = 0.3;
  };
  // ---- the politics screen, in [Tab] and the pause menu
  P.politics = function () {
    const st = this.st, P2 = Pol.init(st), run = Pol.runner(st);
    const rows = () => {
      const r = [{ head: 'RUNNING THE POD: ' + CREWS[run].n.toUpperCase() + (P2.side ? '   ·   YOU STAND WITH ' + CREWS[P2.side].n.toUpperCase() : '') }];
      for (const k of CREW_KEYS) {
        const C = CREWS[k], boss = st.people.find(n => n.role === C.boss), met = st.people.filter(n => n.crew === k && n.met).length, all = st.people.filter(n => n.crew === k).length, feud = CREW_KEYS.filter(o => o !== k && num(P2.rel[relKey(k, o)]) <= -20).map(o => CREWS[o].n), ally = CREW_KEYS.filter(o => o !== k && num(P2.rel[relKey(k, o)]) >= 10).map(o => CREWS[o].n);
        r.push({ label: C.n + (P2.side === k ? '  (your side)' : ''), right: Pol.word(P2.stand[k]) + ' ' + Math.round(P2.stand[k]), sub: 'Boss ' + boss.name + '  ·  ' + met + ' of ' + all + ' met  ·  power ' + P2.power[k] + (feud.length ? '  ·  feuding with ' + feud.join(', ') : '') + (ally.length ? '  ·  friendly with ' + ally.join(', ') : ''), act: () => this.crewDetail(k) });
      }
      if (P2.job) { const J = BOSS_JOBS[P2.job.boss]; r.push({ head: 'YOUR FAVOUR' }, { label: J.n, sub: 'For ' + st.people.find(n => n.role === P2.job.boss).name + (P2.job.target != null ? '  ·  collect from ' + st.people[P2.job.target].name : ''), act: () => {} }); }
      r.push({ head: 'WHAT THE POD REMEMBERS' });
      const h = P2.hist.slice(-14).reverse(); if (!h.length) r.push({ label: 'Nothing yet. Give them something to talk about.', act: () => {} });
      for (const e of h) r.push({ label: e.text, sub: 'Day ' + e.day + ', ' + hhmm(e.m) + (e.crew ? '  ·  ' + CREWS[e.crew].n : ''), act: () => {} });
      return r;
    };
    Game.push(podMenu('Pod politics', rows, { w: 600, vis: 11 }));
  };
  P.crewDetail = function (k) {
    const st = this.st, C = CREWS[k], mem = st.people.filter(n => n.crew === k).sort((a, b) => (b.met - a.met) || (b.resp - a.resp));
    Game.push(podMenu(C.n, () => [{ head: C.d.toUpperCase() }].concat(mem.map(n => ({ label: (n.met ? n.name : 'Someone on tier ' + n.t) + (n.role ? '  (boss)' : ''), right: n.met ? (num(n.anger) >= 2 ? 'ANGRY' : 'R ' + Math.round(n.resp)) : '', sub: n.met ? ((n.mem && n.mem.length) ? 'Remembers: ' + n.mem.slice(-2).join('; ') : 'Nothing between you yet.') + '  ·  tier ' + n.t : 'You have not met.', act: () => { if (n.met) { this.seek = n; Game.ov.length = 0; Fun.pop('Looking for ' + short(n)); } } }))), { w: 560, vis: 10 }));
  };
  const pk = P.pockets;
  P.pockets = function () { pk.call(this); const m = Game.ov[Game.ov.length - 1]; if (!m) return; const base = m.rows, self = this; if (typeof base === 'function') return; void base; const u = m.update; let added = false; m.update = function (d) { u.call(this, d); if (!added) { added = true; } if (this.rows[0] && this.rows[0].label !== 'Pod politics') this.rows.unshift({ label: 'Pod politics', sub: 'Crews, bosses, feuds, and what the pod remembers.', act: () => { Game.pop(); self.politics(); } }); }; };
  // ---- pause: Skip jail, and politics
  const pm = P.pauseMenu;
  P.pauseMenu = function () {
    pm.call(this); const m = Game.ov[Game.ov.length - 1], st = this.st; if (!m || !Array.isArray(m.rows)) return;
    m.rows.splice(1, 0,
      { label: 'Skip jail', sub: 'Leave the pod right now and go straight to the game.', act: () => { Game.ov.length = 0; st.released = true; st.skipped = true; this.out = true; podFinish(st, this.p, false); } },
      { label: 'Pod politics', sub: 'Crews, bosses, and what the pod remembers.', act: () => { Game.pop(); this.politics(); } });
  };
  // ---- your side's mark on people, in the world
  const rd = P.render;
  P.render = function (ctx) {
    rd.call(this, ctx); const st = this.st, me = st.me; if (!st.pol) return;
    const Z = 1.25, vw = W / Z, vh = H / Z, cx = clamp(me.x - vw / 2, Math.min(0, POD.MW - vw), Math.max(0, POD.MW - vw)), cy = clamp(me.y - vh / 2 - 10, -50, POD.MH - vh + 40);
    for (const n of st.people) { if (n.t !== me.t || !n.crew || !n.met) continue; const sx = (n.x - cx) * Z, sy = (n.y - cy) * Z; if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue; ctx.fillStyle = CREWS[n.crew].col; ctx.fillRect(sx - 12, sy + 13, 6, 3); }
    const B2 = st.pol.brawl; if (B2 && me.t === 1) { const sx = (B2.x - cx) * Z, sy = (B2.y - cy) * Z; txt(ctx, 'BRAWL', sx, sy - 52 + Math.sin(Game.time * 12) * 2, 14, '#ff7a66', 'center', { fixed: true }); }
  };
})();
if (DEBUG) window.__pol = { Pol, CREWS, BOSS_JOBS };
