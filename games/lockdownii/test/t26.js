// 2.1: the jail, deeper. Character, tempers and heat, the bars, politics, skip jail, the kitchen, the day (chow, rec, searches, major lockdown),
// discipline (tickets, hearings, solitary, ad-seg), health and the infirmary, and the inmates' minds.
const { open } = require('./lib');
(async () => {
  const T = await open({ q: '' }), ev = (f, a) => T.ev(f, a).catch(e => 'ERR ' + e.message.split('\n')[0].slice(0, 160)), R = {};
  const shot = async n => { await ev(() => { const G = window.__ashen.Game; G.debug = false; }); await T.wait(350); await T.page.screenshot({ path: __dirname + '/' + n + '.png' }); };
  await ev(() => { window.__ashen.Save.s.podWho = null; window.__ashen.Flow.start('pod', {}); }); await T.wait(1600);
  R.picker = await ev(() => { const o = window.__ashen.Game.ov[window.__ashen.Game.ov.length - 1]; return o && o.title; });
  await shot('j_pick');
  R.who = await ev(() => { const G = window.__ashen.Game, m = G.ov[G.ov.length - 1]; m.update(0); const i = m.rows.findIndex(r => /Dov/.test(r.label)); m.sel = i >= 0 ? i : 1; m.choose(); return G.scene.st.me.name + ' / saved ' + window.__ashen.Save.s.podWho; });
  const day = h => (24 * 60 - 18 * 60) + h * 60;
  // tempers
  R.tempers = await ev(day2 => {
    const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, me = st.me; G.ov.length = 0; st.tips = []; st.t = day2;
    const n = st.people.find(z => z.t === 1 && !z.role) || st.people[10]; n.t = 1; n.x = 600; n.y = 430; n.path = []; n.wait = 999; me.t = 1; me.x = 560; me.y = 430;
    sc.bump(n, 1); const a1 = n.anger; sc.bump(n, 1); const a2 = Math.floor(n.anger); sc.bump(n, 2); const conf = G.ov.length && G.ov[G.ov.length - 1].title;
    G.ov.length = 0; return { a1, a2, conf, mem: (n.mem || []).join(' | '), stand: JSON.stringify(st.pol.stand) };
  }, day(13));
  // late for lockdown
  R.late = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, me = st.me; G.ov.length = 0; me.t = 1; me.x = 700; me.y = 200; st.t = (24 * 60 - 18 * 60) + 22 * 60 + 29; sc.update(0.05); sc.update(0.5); return { late: !!st.late, chasing: st.cos.filter(c => c.chase).length, heat: Math.round(st.heat) }; });
  await T.wait(1500); await shot('j_late');
  R.caught = await ev(() => { const G = window.__ashen.Game, sc = G.scene, st = sc.st, me = st.me, c = st.cos[0]; G.ov.length = 0; c.t = me.t; c.x = me.x + 10; c.y = me.y; sc.update(0.05); return { late: !!st.late, writeups: st.flags.writeups, tickets: st.disc.tickets.length, noshop: !!st.flags.noshop }; });
  // the bars: bang, kite, yell
  R.bars = await ev(day2 => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, me = st.me, c = sc.myCell(); G.ov.length = 0; st.t = day2; st.late = null; me.t = c.t; me.x = c.dx; me.y = c.top ? 98 : 662; const a = sc.findAct(); sc.bang(); const h = Math.round(st.heat); st.inv.paper = 2; const n = st.people.find(z => z.role === 'cellie'); n.met = true; st.stats.met = Math.max(1, st.stats.met); sc.kiteTo(); const m = G.ov[G.ov.length - 1]; m.update(0); m.sel = 0; m.choose(); const m2 = G.ov[G.ov.length - 1]; m2.update(0); m2.sel = 2; m2.choose(); const q = (st.q || []).length; G.ov.length = 0; sc.yell(); const y = G.ov[G.ov.length - 1].rows.length; G.ov.length = 0; st.t += 200; sc.update(0.05); return { act: a && a.label, heat: h, kitesQueued: q, yellRows: y, afterKite: (st.q || []).length }; }, day(23));
  // politics
  R.pol = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; sc.politics(); const m = G.ov[0]; m.update(0); const rows = m.rows.length, head = m.rows[0].head; G.ov.length = 0; const lou = st.people.find(n => n.role === 'lou'); st.pol.stand.table = 30; sc.talk(lou); const tm = G.ov[G.ov.length - 1]; tm.update(0); const labels = tm.rows.filter(r => !r.head).map(r => r.label); G.ov.length = 0; return { rows, head, louMenu: labels.slice(-3).join(' | '), hist: st.pol.hist.length }; });
  await ev(() => { const G = window.__ashen.Game; G.ov.length = 0; G.scene.politics(); }); await shot('j_politics'); await ev(() => { window.__ashen.Game.ov.length = 0; });
  // the kitchen
  R.kitchen = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, K = window.__kitchen; G.ov.length = 0; st.books = 40; st.t = (24 * 60 - 18 * 60) + 9 * 60; st.flags.noshop = 0; st.disc.noComm = 0; st.major = null; sc.shop(); const m = G.ov[0]; m.update(0); const aisles = m.rows.length; m.sel = 0; m.choose(); const a = G.ov[1]; a.update(0); const flavours = a.rows.length; a.sel = 5; a.choose(); a.sel = 9; a.choose(); G.ov.length = 0;
    Object.assign(st.inv, { rf_chili: 2, refried: 1, cheese: 1, hotwater: 1 }); sc.cookMenu(); const c = G.ov[0]; c.update(0); const ready = c.rows.filter(r => r.right === 'READY').map(r => r.label.replace('  ·  new', '')); const i = c.rows.findIndex(r => /^Chili Spread/.test(r.label)); c.sel = i; c.choose(); const cooking = !!sc.cook; if (sc.cook) { sc.cook.p = sc.cook.need; sc.cooked(); }
    return { aisles, flavours, recipes: K.COOKBOOK.length, ready: ready.slice(0, 4).join(', '), cooked: Object.keys(st.inv).filter(k => /^ck/.test(k)).map(k => A.PODI ? k : k).join(','), soups: (function () { st.inv.rf_kimchi = 3; return window.__ashen.Game.scene.st.inv.rf_kimchi; })() }; });
  // the day: chow line, rec, a search, a major lockdown
  R.day = await ev(day2 => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.t = day2; for (let i = 0; i < 60; i++) sc.update(0.05); const q = (st.chowQ || []).length; st.t = day2 + 5.5 * 60; for (let i = 0; i < 600; i++) sc.update(0.05); const gym = st.people.filter(n => n.t === 6).length, court = st.court.length; return { chowLine: q, ph: sc.phase().n, inGym: gym, onCourt: court, ball: !!st.ball, chatting: st.people.filter(n => n.chat).length, plans: [...new Set(st.people.map(n => n.plan))].join(',') }; }, day(12.1));
  await ev(() => { const s = window.__ashen.Game.scene, me = s.st.me; me.t = 6; me.x = 700; me.y = 520; s.view = 6; s.fade = 0; window.__ashen.Game.ov.length = 0; }); await shot('j_gym');
  await ev(() => { const s = window.__ashen.Game.scene, me = s.st.me; me.t = 1; me.x = 900; me.y = 460; s.st.t = (24 * 60 - 18 * 60) + 24 * 60 + 12.2 * 60; for (let i = 0; i < 300; i++) s.update(0.05); window.__ashen.Game.ov.length = 0; }); await shot('j_chow');
  R.search = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.t = (24 * 60 - 18 * 60) + 24 * 60 + 9 * 60; st.searchAt = [st.t - 1]; st.stash.spoon = 1; const r0 = Math.random; Math.random = () => 0.1; try { sc.update(0.05); } finally { Math.random = r0; } const s = st.search && st.search.mine; for (let i = 0; i < 700 && st.search; i++) sc.update(0.05); return { mine: s, done: !st.search }; });
  R.major = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.majorAt = st.t - 1; sc.update(0.05); const p1 = sc.phase().n; st.t = st.major.until + 1; sc.update(0.05); return { during: p1, after: sc.phase().n }; });
  // discipline, solitary, ad-seg
  R.disc = await ev(() => { const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.t = (24 * 60 - 18 * 60) + 24 * 60 + 9.5 * 60; const before = st.disc.tickets.length; st.flags.writeups = (st.flags.writeups || 0) + 1; G.lastWarn = 'Fighting on the tier.'; sc.update(0.05); st.disc.hearing = st.t - 1; sc.update(0.05); const h = G.ov[G.ov.length - 1]; if (!h) return { why: 'no hearing', ph: sc.phase().n, sleeping: sc.sleeping, seg: !!st.seg, inf: !!st.inf, hearing: st.disc.hearing, t: st.t, open: st.disc.tickets.filter(x => !x.done).length, tier: st.me.t }; const title = h && h.title; h.update(0); h.sel = 2; h.choose(); return { tickets: st.disc.tickets.length - before, hearing: title, seg: st.seg && st.seg.kind, tier: st.me.t }; });
  await ev(() => { window.__ashen.Game.ov.length = 0; }); await shot('j_seg');
  R.segOut = await ev(() => { const G = window.__ashen.Game, sc = G.scene, st = sc.st; G.ov.length = 0; if (!st.seg) sc.toSeg('hole', 12, 'Test.'); st.t = st.seg.until + 1; sc.update(0.05); return { seg: !!st.seg, tier: st.me.t }; });
  // infirmary
  R.inf = await ev(() => { const G = window.__ashen.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.health = 20; sc.update(0.05); const t = st.me.t; const a = (function () { st.me.x = 700; st.me.y = 405; return sc.findAct(); })(); if (a) a.fn(); return { tier: t, act: a && a.label, health: Math.round(st.health) }; });
  await ev(() => { window.__ashen.Game.ov.length = 0; }); await shot('j_inf');
  // skip jail from the pause menu
  R.skip = await ev(() => { const G = window.__ashen.Game, sc = G.scene; G.ov.length = 0; sc.pauseMenu(); const m = G.ov[0]; m.update(0); const labels = m.rows.map(r => r.label).join(' | '); m.sel = 1; m.choose(); return labels; });
  await T.wait(1500); R.after = (await T.state()).scene;
  for (const k in R) console.log(k.padEnd(8), JSON.stringify(R[k]));
  await T.done();
})();
