const { open } = require('./lib');
(async () => {
  const T = await open();
  const S = () => T.state();
  await T.ev(() => { window.__noPodIntro = true; window.__ashen.Flow.start('scav', {}); }); await T.wait(2500);
  console.log('sortie', JSON.stringify(await S()));
  await T.ev(() => { const sc = window.__ashen.Game.scene, s = sc.w.surv[0]; const n = sc.w.npcs && sc.w.npcs.find(x => x.type === 'patrol'); window.__n = !!n; window.__ashen.Bus.emit('arrest', { s, n }); });
  await T.wait(4500);
  console.log('after arrest', JSON.stringify(await S()), await T.ev(() => { const sc = window.__ashen.Game.scene; return sc.st ? sc.st.kind + ' ' + (sc.st.sentence / 60) : 'n/a'; }));
  // clock speed
  const r = await T.ev(() => { const sc = window.__ashen.Game.scene; if (!sc.st) return null; sc.sleeping = false; const t0 = sc.st.t; sc.update(1); const a = sc.st.t - t0; sc.ff = 4; const t1 = sc.st.t; sc.update(1); return [a, sc.st.t - t1]; });
  console.log('clock per sec x1,x4', JSON.stringify(r));
  await T.done();
})();
