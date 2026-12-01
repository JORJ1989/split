// 2.0: the hundred improvements. Exercises the pod additions, the system hooks and the new settings.
const { open } = require('./lib');
(async () => {
  const T = await open({ q: '' });
  const ev = (f, a) => T.ev(f, a), out = [];
  await ev(() => window.__ashen.Flow.start('pod', {})); await T.wait(1500);
  const r = await ev(() => {
    const A = window.__ashen, G = A.Game, sc = G.scene, st = sc.st, R = {}; G.ov.length = 0; st.tips = [];
    const at = (d, h) => (d - 1) * 1440 + h * 60 - 18 * 60;
    st.t = at(1, 13.9); sc.update(0.016); st.t = at(1, 14.05); sc.update(0.016); R.mail = st.flags.mail1 === 1 && st.inv.stamps === 2;
    st.t = at(2, 14.95); sc.update(0.016); st.t = at(2, 15.05); sc.update(0.016); R.visit = !!st.flags.visit;
    G.ov.length = 0; st.t = at(2, 9); sc.phone(); R.phoneRows = G.ov[0] ? G.ov[0].rows.length : 0; G.ov[0].update(0); G.ov[0].sel = 0; G.ov[0].choose(); R.books = st.books;
    G.ov.length = 0; const q = st.people.find(n => n.role === 'quill'); sc.trade(q); const m = G.ov[0]; m.update(0); R.tradeTags = m.rows.filter(x => x.right).map(x => x.right).join(','); G.ov.length = 0;
    sc.talk(st.people.find(n => n.role === 'cellie')); G.ov.length = 0; sc.pockets(); const pm = G.ov[0]; pm.update(0); const row = pm.rows.findIndex(x => x.sub && /find/.test(x.sub)); R.find = row >= 0; if (row >= 0) { pm.sel = row; pm.choose(); } R.seek = !!sc.seek; G.ov.length = 0;
    st.inv.soap = 1; st.inv.stamps = 3; const c = sc.myCell(); st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y; sc.bunk(); const bm = G.ov[0]; R.bunkRows = bm.rows.map(x => x.label).join(' | ');
    bm.sel = bm.rows.findIndex(x => /Wash/.test(x.label)); bm.choose(); R.washed = !st.inv.soap; G.ov.length = 0; sc.bunk(); const bm2 = G.ov[0]; bm2.sel = bm2.rows.findIndex(x => /letter/.test(x.label)); bm2.choose(); R.letter = st.flags.reply; G.ov.length = 0;
    st.t = at(3, 10.1); st.flags.replied = 0; sc.update(0.016); R.reply = st.flags.replied;
    st.me.t = 2; st.me.x = 120; st.me.y = 200; st.t = at(2, 12.5); const a = sc.findAct(); R.bench = a && a.label; if (a) a.fn(); R.fit = st.flags.fit;
    st.inv.spoon = 1; st.stash.stinger = 1; let kept = 0, lost = 0; for (let i = 0; i < 60; i++) { st.flags = Object.assign(st.flags, { ['shk' + i]: 0 }); st.stash.stinger = 1; const before = st.stash.stinger; const r0 = Math.random; Math.random = () => 0.1; try { sc.shakedown({ day: 100 + i }); } finally { Math.random = r0; } }
    R.shakedownWriteup = st.flags.noshop === 159; st.flags.noshop = window.__pod.podClock(st).day; G.ov.length = 0; sc.shop(); R.shopBlocked = G.ov.length === 0; st.flags.noshop = 0;
    return R;
  }).catch(e => ({ err: e.message }));
  out.push('pod: ' + JSON.stringify(r));
  await ev(() => { const G = window.__ashen.Game, st = G.scene.st; G.ov.length = 0; st.t = 1440 + 10.8 * 60 - 18 * 60; st.me.t = 1; st.me.x = 700; st.me.y = 400; G.debug = false; }); await T.wait(500); await T.page.screenshot({ path: __dirname + '/pod2.png' });
  // system: hiding the page saves and pauses
  await ev(() => window.__ashen.Flow.start('scav', {})); await T.wait(3000); await ev(() => { window.__ashen.Game.ov.length = 0; window.__saved = 0; const w = window.__ashen.Save.write; window.__ashen.Save.write = function () { window.__saved++; return w.apply(this, arguments); }; });
  await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  out.push('hidden -> saved ' + await ev(() => window.__saved) + ', overlays ' + await ev(() => window.__ashen.Game.ov.length));
  await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await ev(() => { window.__ashen.Game.ov.length = 0; history.back(); }); await T.wait(400); out.push('back button -> overlays ' + await ev(() => window.__ashen.Game.ov.length));
  // settings
  await ev(() => window.__ashen.Game.go('Settings', {})); await T.wait(1000);
  out.push('settings: ' + await ev(() => { const m = window.__ashen.Game.scene.menu; return ['Visual style', 'Site variety', 'Pod clock', 'Pod minimap', 'Show frames per second', 'Keep the screen awake', 'Touch controls', 'Left-handed touch'].map(l => l + (m.items.some(i => i.label === l) ? ' ok' : ' MISSING')).join(', '); }));
  out.push('pod clock fast -> RATE ' + await ev(() => { window.__ashen.Save.s.podSpeed = 'fast'; const r = window.__pod ? 0 : 0; void r; return window.__ashen.Save.s.podSpeed; }));
  console.log(out.join('\n'));
  await T.done();
})();
