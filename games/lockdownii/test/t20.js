// 1.9: the pod. Starting a mode lands in County; phone, commissary, cooking, trading, War, count, release into the mode; defeat sends you back.
const { open } = require('./lib');
(async () => {
  const T = await open({ pod: true });
  const S = () => T.state();
  const P = () => T.ev(() => { const sc = window.__ashen.Game.scene, st = sc.st; return { t: Math.round(st.t), tier: st.me.t, books: st.books, inv: JSON.stringify(st.inv), met: st.stats.met, act: sc.act && sc.act.label }; });
  await T.ev(() => window.__ashen.Flow.start('door', {})); await T.wait(1800); await T.ev(() => { window.__ashen.Game.ov.length = 0; });
  console.log('start ->', JSON.stringify(await S()));
  await T.shot('pod_cell');
  // walk a little
  await T.page.keyboard.down('KeyS'); await T.wait(700); await T.page.keyboard.up('KeyS');
  console.log('moved', JSON.stringify(await P()));
  // teleport to tier 1, call home, buy, cook, trade, play War
  const r = await T.ev(() => {
    const A = window.__ashen, sc = A.Game.scene, st = sc.st, me = st.me, G = A.Game; G.ov.length = 0;
    st.t = 7 * 60 + 30 + (24 * 60 - 18 * 60);   // day 2 07:30, dayroom open
    me.t = 1; me.x = 130; me.y = 700; sc.update(0.016); const a1 = sc.act && sc.act.label; sc.phone(); G.ov.length = 0;
    me.x = 140; me.y = 50; sc.update(0.016); const a2 = sc.act && sc.act.label;
    sc.shop(); const m = G.ov[G.ov.length - 1]; m.update(0); for (const k of [0, 0, 1, 2]) { m.sel = k; m.choose(); } G.ov.length = 0;
    return { a1, a2, books: st.books, inv: JSON.stringify(st.inv) };
  });
  console.log('phone + shop', JSON.stringify(r));
  await T.ev(() => { const sc = window.__ashen.Game.scene, st = sc.st, me = st.me; me.x = 1250; me.y = 50; })
  await T.wait(200); await T.shot('dayroom');
  const ck = await T.ev(() => {
    const A = window.__ashen, sc = A.Game.scene, st = sc.st, me = st.me, G = A.Game;
    st.inv.hotwater = 1; const c = sc.myCell(); me.t = c.t; me.x = c.spot.x; me.y = c.spot.y; sc.update(0.016); const a = sc.act && sc.act.label;
    sc.cookMenu(); const m = G.ov[G.ov.length - 1]; m.update(0); m.sel = 0; m.choose(); const cooking = !!sc.cook; for (let i = 0; i < 300 && sc.cook; i++) { sc.cook.p += 0.02; if (sc.cook.p >= sc.cook.need) sc.cooked(); }
    return { a, cooking, inv: JSON.stringify(st.inv) };
  }).catch(e => 'err ' + e.message);
  console.log('cook', JSON.stringify(ck));
  const tr = await T.ev(() => {
    const A = window.__ashen, sc = A.Game.scene, st = sc.st, G = A.Game; G.ov.length = 0;
    const q = st.people.find(n => n.role === 'quill'); sc.talk(q); const m1 = G.ov.length; G.ov.length = 0;
    sc.trade(q); const m = G.ov[G.ov.length - 1]; m.update(0); const rows = m.rows.map(r => (r.head || r.label) + (r.dis ? ' [x]' : ''));
    const i = m.rows.findIndex(r => !r.head && !r.dis && /Sell Spread/.test(r.label)); let sold = false; if (i >= 0) { m.sel = i; m.choose(); sold = true; } G.ov.length = 0;
    return { talked: m1, met: st.stats.met, rows, sold, inv: JSON.stringify(st.inv) };
  });
  console.log('trade', JSON.stringify(tr));
  const war = await T.ev(() => {
    const A = window.__ashen, sc = A.Game.scene, st = sc.st, G = A.Game; G.ov.length = 0; st.inv.ramen = (st.inv.ramen || 0) + 5;
    const n = st.people.find(z => z.type === 'gambler'); const o = A.__pod ? null : null;
    const w = window.__pod.warOverlay(sc, n, 2); G.push(w); let k = 0; while (!w.over && k++ < 400) { if (w.phase === 'ready') w.flip(); else if (w.phase === 'show') w.resolve(); else if (w.phase === 'war') w.flip(); }
    return { over: w.over, wins: w.wins, res: w.res, ramen: st.inv.ramen, W: st.stats.warW, L: st.stats.warL };
  });
  console.log('war', JSON.stringify(war));
  await T.ev(() => { const G = window.__ashen.Game, sc = G.scene, n = sc.st.people.find(z => z.type === 'gambler'); G.ov.length = 0; const w = window.__pod.warOverlay(sc, n, 1); G.push(w); w.flip(); w.t = 0.3; }); await T.wait(300); await T.shot('war');
  // count: player outside cell gets walked back
  const cnt = await T.ev(() => { const A = window.__ashen, sc = A.Game.scene, st = sc.st, me = st.me; A.Game.ov.length = 0; me.t = 1; me.x = 700; me.y = 200; st.t = (24 * 60 - 18 * 60) + 11 * 60 + 31; sc.update(0.2); const c = sc.myCell(); return { phase: sc.phase().n, inCell: me.t === c.t && sc.inCell(me.x, me.y, c), wu: st.flags.writeups || 0 }; });
  console.log('count', JSON.stringify(cnt));
  // npcs at night are in their cells
  const night = await T.ev(() => { const A = window.__ashen, sc = A.Game.scene, st = sc.st; A.Game.ov.length = 0; st.t = (24 * 60 - 18 * 60) + 23 * 60; for (let i = 0; i < 5; i++) sc.update(0.05); let inside = 0; for (const n of st.people) { const c = sc.cellOf(n); if (n.t === c.t && sc.inCell(n.x, n.y, c)) inside++; } return { phase: sc.phase().n, inside, total: st.people.length }; });
  console.log('night', JSON.stringify(night));
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.sleeping = true; }); await T.wait(600); await T.shot('night');
  // day: npcs spread out across the tiers and the dayroom
  const day = await T.ev(() => { const A = window.__ashen, sc = A.Game.scene, st = sc.st; sc.sleeping = false; st.t = (24 * 60 - 18 * 60) + 24 * 60 + 12 * 60 + 30; for (let i = 0; i < 400; i++) sc.update(0.05); const per = [0, 0, 0, 0, 0, 0]; let seated = 0; for (const n of st.people) { per[n.t]++; if (n.act === 'sit') seated++; } return { per: per.slice(1), seated }; });
  console.log('day spread', JSON.stringify(day));
  await T.ev(() => { const sc = window.__ashen.Game.scene, me = sc.st.me; me.t = 1; me.x = 670; me.y = 390; }); await T.wait(400); await T.shot('dayroom_busy');
  await T.ev(() => { const sc = window.__ashen.Game.scene, me = sc.st.me; me.t = 3; me.x = 700; me.y = 180; }); await T.wait(400); await T.shot('tier3');
  // release -> the mode begins
  await T.ev(() => { const sc = window.__ashen.Game.scene; window.__ashen.Game.ov.length = 0; sc.st.disc && (sc.st.disc.hearing = null); sc.st.late = null; sc.st.t = sc.st.sentence + 1; sc.update(0.016); sc.st.me.t = 1; sc.st.me.x = 40; sc.st.me.y = 390; window.__ashen.Game.ov.length = 0; sc.update(0.016); }); await T.wait(300);
  console.log('at the door', JSON.stringify(await P()));
  await T.ev(() => { const sc = window.__ashen.Game.scene; window.__ashen.Game.ov.length = 0; (sc.act || sc.findAct()).fn(); }); await T.wait(800); await T.shot('release');
  await T.ev(() => { const G = window.__ashen.Game; G.ov[G.ov.length - 1].t = 2; }); await T.key('KeyE'); await T.wait(2500);
  console.log('released ->', JSON.stringify(await S()), await T.ev(() => JSON.stringify(window.__ashen.Game.run.stock)));
  // defeat at home -> pod -> back home
  await T.ev(() => { const G = window.__ashen.Game, sc = G.scene; G.ov.length = 0; window.__home = sc; sc.st.wave = 2; for (const s of sc.w.surv) { s.health = 0; s.down = true; } }); await T.wait(3000);
  console.log('door defeat ->', JSON.stringify(await S()), await T.ev(() => window.__ashen.Game.scene.st && window.__ashen.Game.scene.st.kind));
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.pauseMenu(); const m = window.__ashen.Game.ov[0]; m.update(0); m.sel = m.rows.findIndex(r => r.label === 'Do the rest of your time'); m.choose(); }); await T.wait(600);
  await T.ev(() => { const G = window.__ashen.Game; G.ov[G.ov.length - 1].t = 2; }); await T.key('KeyE'); await T.wait(2500);
  console.log('back home', JSON.stringify(await S()), await T.ev(() => window.__ashen.Game.scene === window.__home));
  // sortie defeat -> pod; vent -> lockup level -> escape -> onDone with loot
  await T.ev(() => { window.__noPodIntro = true; window.__ashen.Flow.start('scav', {}); }); await T.wait(2500);
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.w.pack.items = { can: 2, bandage: 1 }; for (const s of sc.w.surv) { s.health = 0; s.down = true; } }); await T.wait(3200);
  console.log('sortie defeat ->', JSON.stringify(await S()));
  await T.ev(() => { const sc = window.__ashen.Game.scene, st = sc.st; window.__ashen.Game.ov.length = 0; st.t = (24 * 60 - 18 * 60) + 9 * 60; st.inv.spoon = 1; st.me.t = 5; st.me.x = 40; st.me.y = 380; sc.update(0.016); window.__lab = sc.act && sc.act.label; sc.vent(); }); await T.wait(2500);
  console.log('vent (' + await T.ev(() => window.__lab) + ') ->', JSON.stringify(await S()), await T.ev(() => window.__ashen.Game.scene.p.loc));
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.cell.open = true; sc.finish({}); }); await T.wait(2500);
  console.log('escaped ->', JSON.stringify(await S()), await T.ev(() => { const G = window.__ashen.Game; return G.scene.p && G.scene.p.lines ? G.scene.p.lines.join(' / ') : ''; }));
  // the standalone mode
  await T.ev(() => window.__ashen.Flow.start('pod', {})); await T.wait(1500);
  console.log('pod mode ->', JSON.stringify(await S()));
  await T.done();
})();
