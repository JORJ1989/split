// 1.8: matchboxes, forged papers, the keepsake chime, quick handoffs, Snowbound sparks, the market rumour.
const { open } = require('./lib');
(async () => {
  const T = await open();
  const S = () => T.state();
  // (1.9: defeats go to the pod; the lockup and its escape are covered in t20.js)
  // ---- the other modes
  await T.ev(() => window.__ashen.Flow.start('candle', {})); await T.wait(2200);
  await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; G.scene.st.mbT = 0.01; }); await T.wait(400);
  console.log('candle matchbox', await T.ev(() => { const sc = window.__ashen.Game.scene, w = sc.w, o = w.L.objs.find(o => o.type === 'matchbox'); if (!o) return 'none'; const m = w.candle.matches; window.__ashen.OBJDEF.matchbox.act(w, sc.activeS(0), o).fn(); return m + ' -> ' + w.candle.matches; }));
  await T.ev(() => window.__ashen.Flow.start('census', {})); await T.wait(2200);
  await T.shot('census0');console.log('census papers', await T.ev(() => { const G = window.__ashen.Game, sc = G.scene, w = sc.w; G.ov.length = 0; const ps = w.L.objs.filter(o => o.type === 'papers'); window.__ashen.OBJDEF.papers.act(w, sc.activeS(0), ps[0]).fn(); const s = w.surv[0]; sc.on('censusFound', { s, n: null }); return ps.length + ' found, papers left ' + sc.st.papers + ', still here ' + (w.surv.indexOf(s) >= 0) + ', scene ' + G.name; }));
  await T.wait(600); await T.shot('census');
  await T.ev(() => window.__ashen.Flow.start('hunt', {})); await T.wait(2400);
  console.log('hunt chime', await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; return G.scene.st.dowse; }));
  await T.shot('hunt');
  await T.ev(() => window.__ashen.Flow.start('lantern', {})); await T.wait(2200);
  console.log('lantern', await T.ev(() => { const G = window.__ashen.Game, sc = G.scene; G.ov.length = 0; sc.st.battery = 50; sc.st.handoffs++; }).then(() => T.wait(300)).then(() => T.ev(() => Math.round(window.__ashen.Game.scene.st.battery))));
  await T.ev(() => window.__ashen.Flow.start('snow', {})); await T.wait(2200);
  await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; G.scene.st.spT = 0; }); await T.wait(500);
  console.log('snow spark', await T.ev(() => !!window.__ashen.Game.scene.w.L.objs.find(o => o.type === 'spark')));
  await T.ev(() => window.__ashen.Flow.start('market', {})); await T.wait(2200);
  console.log('market', await T.ev(() => { const sc = window.__ashen.Game.scene; return sc.hot + ' | ' + sc.msg + ' | ' + sc.menu.items.filter(i => typeof i.label === 'string' && i.label.indexOf('HOT') > 0).length; }));
  await T.done();
})();
