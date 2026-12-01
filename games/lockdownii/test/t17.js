const { open } = require('./lib');
(async () => {
  const T = await open();
  const A = () => T.state();
  // ---- sortie
  await T.ev(() => window.__ashen.Flow.start('scav', {})); await T.wait(2500);
  for (let i=0;i<3;i++){ await T.key('Enter',80); await T.wait(300); }
  console.log('sortie', JSON.stringify(await A()));
  const r1 = await T.ev(() => { const G = window.__ashen.Game, F = window.__fun.Fun, sc = G.scene, w = sc.w;
    const jp = w.L.objs.filter(o => o.jackpot).length;
    window.__ashen.Bus.emit('closeCall', {}); window.__ashen.Bus.emit('distraction', {}); window.__ashen.Bus.emit('hidden', {});
    const s = sc.activeS(0); const c = w.L.objs.find(o => o.jackpot && o.items.length);
    const a = window.__ashen.OBJDEF.cont.act(w, s, c); a.fn();
    sc.funEvent(); sc.funEvent(); sc.funEvent();
    return { jp, label: a.label, streak: F.st.n, score: F.st.score, pack: w.packCount(), objs: w.L.objs.filter(o=>o.type==='fundrop').length, time: sc.timeLeft };
  });
  console.log(JSON.stringify(r1));
  await T.wait(800); await T.page.screenshot({ path: __dirname + '/fun_f1.png' });
  await T.wait(2500);
  console.log('drops landed', await T.ev(() => window.__ashen.Game.scene.w.L.objs.filter(o=>o.fundrop && o.type==='cont').length));
  await T.page.screenshot({ path: __dirname + '/fun_f2.png' });
  await T.ev(() => window.__ashen.Game.scene.finish({}));
  await T.wait(1200); await T.page.screenshot({ path: __dirname + '/fun_f3.png' });
  console.log('after', JSON.stringify(await A()), await T.ev(() => JSON.stringify(window.__fun.Fun.d)));
  // ---- home day
  await T.ev(() => window.__ashen.Flow.start('endless', {})); await T.wait(2500);
  for (let i=0;i<4;i++){ await T.key('Escape',60); await T.wait(200); }
  console.log('home', JSON.stringify(await A()));
  const r2 = await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; const sc = G.scene; if (sc.sparkT == null) return 'no spark timer ' + G.name; sc.sparkT = 0; return 'ok'; });
  await T.wait(600);
  const r3 = await T.ev(() => { const G = window.__ashen.Game, sc = G.scene, w = sc.w; const o = w.L.objs.find(o => o.type === 'spark'); if (!o) return 'no spark'; const me = sc.activeS(0); const a = window.__ashen.OBJDEF.spark.act(w, me, o); if (!a) return 'no act'; const m0 = o.who.morale; a.fn(); return { label: a.label, m: [m0, o.who.morale] }; });
  console.log(r2, JSON.stringify(r3));
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.sparkT = 0; }); await T.wait(700); await T.page.screenshot({ path: __dirname + '/fun_f4.png' });
  // pause menu
  await T.ev(() => window.__ashen.Game.scene.openPause()); await T.wait(300);
  console.log('pause items', await T.ev(() => window.__ashen.Game.ov[0].menu.items.map(i => typeof i.label === 'function' ? i.label() : i.label).join(' | ')));
  await T.ev(() => { window.__ashen.Game.ov.length = 0; });
  // ---- night home modes
  for (const m of ['door', 'candle', 'lantern', 'census', 'hunt']) {
    await T.ev(m => window.__ashen.Flow.start(m, {}), m); await T.wait(2200);
    await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; window.__ashen.Bus.emit('swing', {}); window.__ashen.Bus.emit('choreDone', {}); });
    const st = await A(); await T.wait(300);
    const r = await T.ev(() => { const sc = window.__ashen.Game.scene; if (!sc.finish || sc.constructor.name !== 'NightHome') return 'scene ' + window.__ashen.Game.name; const F = window.__fun.Fun; const sco = F.st && F.st.score; sc.finish({ win: true, lines: ['x'], score: 300 }); return 'graded ' + sco + ' ' + (F.stamp && F.stamp.grade); });
    console.log(m, st.scene, r); await T.wait(1500);
  }
  await T.page.screenshot({ path: __dirname + '/fun_f5.png' });
  // ---- panels
  for (const m of ['meal', 'ledger']) {
    await T.ev(m => window.__ashen.Flow.start(m, {}), m); await T.wait(2200);
    const r = await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; const sc = G.scene; if (G.name !== 'Panel') return G.name; let tries = 0; while (!G.ov.length && tries < 6) { sc.day++; sc.dayOpen = false; sc.evDone = false; sc.build(); tries++; } return { ov: G.ov.length, day: sc.day }; });
    await T.wait(400); await T.page.screenshot({ path: __dirname + '/fun_f6' + m + '.png' });
    await T.key('Enter', 60); await T.wait(500); await T.page.screenshot({ path: __dirname + '/fun_f7' + m + '.png' });
    console.log(m, JSON.stringify(r), JSON.stringify(await A()));
  }
  // ---- long walk
  await T.ev(() => window.__ashen.Game.go('Walk', { lvl: 0 })); await T.wait(1500);
  await T.page.keyboard.down('KeyD');
  for (let i = 0; i < 40; i++) { await T.key('Space', 120); await T.wait(250); const s = await A(); if (s.scene !== 'Walk') break; }
  await T.page.keyboard.up('KeyD');
  console.log('walk', JSON.stringify(await A()));
  await T.page.screenshot({ path: __dirname + '/fun_f8.png' });
  if ((await A()).scene === 'Walk') { await T.ev(() => { const sc = window.__ashen.Game.scene; sc.finish(); }); await T.wait(900); }
  await T.page.screenshot({ path: __dirname + '/fun_f9.png' });
  console.log('walkrec', await T.ev(() => JSON.stringify(window.__fun.Fun.d.walk)), await T.ev(() => Object.keys(window.__fun.GHOSTS.all())));
  // replay with ghost
  await T.ev(() => window.__ashen.Game.go('Walk', { lvl: 0 })); await T.wait(1500);
  await T.page.keyboard.down('KeyD'); await T.wait(3000); await T.page.keyboard.up('KeyD');
  await T.page.screenshot({ path: __dirname + '/fun_f10.png' });
  // ---- title + feats + settings
  await T.ev(() => window.__ashen.Game.go('Title', {})); await T.wait(1200);
  await T.page.screenshot({ path: __dirname + '/fun_f11.png' });
  await T.ev(() => window.__ashen.Game.push(window.__fun.funOverlay())); await T.wait(400);
  await T.page.screenshot({ path: __dirname + '/fun_f12.png' });
  console.log('settings has toggle', await T.ev(() => window.__ashen.settingsItems().some(i => i.label === 'Arcade extras')));
  await T.done();
})();
