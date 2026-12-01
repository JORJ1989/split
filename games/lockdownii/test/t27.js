// 2.1: the five jails, the new jail art, and the hundred plot lines.
const { open } = require('./lib');
(async () => {
  const T = await open({ q: '' }), ev = (f, a) => T.ev(f, a).catch(e => 'ERR ' + e.message.split('\n')[0].slice(0, 200)), R = {};
  const shot = async n => { await ev(() => { window.__ashen.Game.debug = false; }); await T.wait(300); await T.page.screenshot({ path: __dirname + '/' + n + '.png' }); };
  const day = h => (24 * 60 - 18 * 60) + h * 60;
  R.plots = await ev(() => ({ n: window.__plots.length, bad: window.__plots.filter(p => p.opts.length < 2 || !p.q || !p.none).map(p => p.n) }));
  // random pick: start a few times and see which jails come up
  R.random = await ev(async () => { const A = window.__ashen, G = A.Game, seen = {}; A.Save.s.podFac = null; A.Save.s.podWho = 'dov'; for (let i = 0; i < 15; i++) { G.ov.length = 0; A.Flow.start('pod', {}); await new Promise(r => setTimeout(r, 700)); const f = G.scene.st && G.scene.st.fac; if (f) seen[f.id] = (seen[f.id] || 0) + 1; } G.ov.length = 0; return seen; });
  for (const id of ['county', 'riverside', 'northgate', 'armoury', 'harbour']) {
    R[id] = await ev(async ([id, d]) => {
      const A = window.__ashen, G = A.Game; A.Save.s.podFac = id; A.Save.s.podWho = 'dov'; G.ov.length = 0; A.Flow.start('pod', {}); await new Promise(r => setTimeout(r, 900)); G.ov.length = 0;
      const sc = G.scene, st = sc.st; st.tips = []; st.t = d; sc.update(0.05); G.ov.length = 0; const me = st.me; me.t = 1; me.x = 640; me.y = 400; sc.view = 1; sc.fade = 0;
      return { fac: st.fac.n, cos: st.cos.map(c => c.name).join(','), looks: new Set(st.people.map(n => (n.look || {}).style)).size };
    }, [id, day(13.5)]);
    await T.wait(500); await shot('f_' + id + '_1');
    await ev(() => { const sc = window.__ashen.Game.scene, me = sc.st.me, c = sc.myCell(); window.__ashen.Game.ov.length = 0; me.t = c.t; me.x = c.dx; me.y = c.top ? 150 : 610; sc.view = c.t; sc.fade = 0; });
    await T.wait(400); await shot('f_' + id + '_tier');
  }
  // night in the armoury
  R.night = await ev(d => { const A = window.__ashen, G = A.Game, sc = G.scene; G.ov.length = 0; sc.st.t = d; sc.update(0.05); G.ov.length = 0; return sc.phase().id; }, day(23.5));
  await T.wait(400); await shot('f_night');
  // facility rules: Northgate heat, Harbour cheap deals
  R.rules = await ev(async () => {
    const A = window.__ashen, G = A.Game, out = {}; A.Save.s.podFac = 'northgate'; G.ov.length = 0; A.Flow.start('pod', {}); await new Promise(r => setTimeout(r, 700)); G.ov.length = 0;
    const sc = G.scene, st = sc.st; out.northCos = st.cos.length; st.heat = 10; st.tips = []; st.t = (24 * 60 - 18 * 60) + 13 * 60; sc.bang(); out.northHeat = Math.round(st.heat);
    A.Save.s.podFac = 'harbour'; G.ov.length = 0; A.Flow.start('pod', {}); await new Promise(r => setTimeout(r, 700)); G.ov.length = 0;
    const s2 = G.scene.st; out.harbourContra = s2.people.filter(p => p.contra).length; out.armouryCos = (A.Save.s.podFac = 'armoury', G.ov.length = 0, A.Flow.start('pod', {}), await new Promise(r => setTimeout(r, 700)), G.ov.length = 0, G.scene.st.cos.length);
    return out;
  });
  // plots: plan a day, start one, answer it
  R.plot = await ev(d => {
    const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.t = d; st.seg = null; st.major = null; st.majorAt = 1e9; st.plots = null; sc.planPlots(window.__pod.podClock(st).day); const n = st.plots.list.length, at = st.plots.list.map(q => Math.round(q.at - st.t));
    const q = st.plots.list[0]; q.at = st.t - 1; const ph0 = sc.phase().id; sc.update(0.05); const live = q.state + '/' + ph0 + '/ov' + G.ov.length + '/' + (G.ov[0] && G.ov[0].title); let menu = null, after = null;
    if (q.state === 'live') { G.ov.length = 0; sc.plotChoice(q); const m = G.ov[G.ov.length - 1]; m.update(0); menu = m.title + ': ' + m.rows.map(r => r.label).join(' / '); const i = m.rows.findIndex(r => !r.dis && !r.head); m.sel = i; m.choose(); after = q.state; }
    G.ov.length = 0; return { planned: n, at, live, menu, after, done: st.plots.done };
  }, day(24 + 9));
  // start every plot once, choose every option of each, to catch broken effects
  R.allPlots = await ev(d => {
    const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, P = window.__plots, errs = [], skipped = []; let ran = 0;
    for (let i = 0; i < P.length; i++) for (let o = 0; o < P[i].opts.length; o++) {
      try { G.ov.length = 0; st.seg = null; st.t = d; st.inv.ramen = 20; st.books = 30; st.plots = { day: 99, list: [], seen: {}, done: 0 }; const q = { i, at: 0, state: 'wait' }; st.plots.list.push(q); sc.startPlot(q); if (q.state !== 'live') { skipped.push(P[i].n); break; } sc.plotFx(q, P[i].opts[o].fx); ran++; if (st.seg) { st.seg = null; st.me.t = st.cell.t; } }
      catch (e) { errs.push(P[i].n + '#' + o + ': ' + e.message); }
    }
    G.ov.length = 0; return { ran, errs: errs.slice(0, 6), skipped: [...new Set(skipped)].slice(0, 8) };
  }, day(24 + 10));
  await ev(d => { const G = window.__ashen.Game, sc = G.scene, st = sc.st; G.ov.length = 0; st.t = d; st.major = null; st.majorAt = 1e9; st.plots = null; sc.planPlots(window.__pod.podClock(st).day); const q = st.plots.list[0]; q.at = st.t - 1; sc.update(0.05); G.ov.length = 0; if (q.A && q.A.t) { st.me.t = q.A.t; st.me.x = q.A.x - 60; st.me.y = q.A.y; sc.view = q.A.t; sc.fade = 0; } }, day(48 + 10));
  await T.wait(600); await shot('f_plot');
  for (const k in R) console.log(k.padEnd(9), JSON.stringify(R[k]));
  await T.done();
})();
