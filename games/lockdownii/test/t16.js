// 1.5: the Cellar Workshop, the generator, side jobs, salvage, strongboxes, fuse boxes, chores, parts crates.
const { open } = require('./lib');
(async () => {
  const T = await open();
  const ok = (name, v) => { console.log((v ? 'ok   ' : 'FAIL ') + name); if (!v) process.exitCode = 1; };
  const go = async (n, p) => { await T.ev(([n, p]) => { const G = window.__ashen.Game; while (G.ov.length) G.pop(); G.switchTo(n, p); }, [n, p || {}]); await T.wait(700); };
  const has = () => T.ev(() => window.__ashen.Game.scene.menu.items.some(i => i.label === 'Cellar Workshop'));
  await go('Title'); ok('title has the cellar', await has()); await T.shot('w-title');
  await T.ev(() => window.__cellar.openCellar()); await T.wait(500); await T.shot('w-cellar');
  const built = await T.ev(() => { const S = window.__cellar.Shop; S.bank({ scrap: 40, wire: 20, parts: 20, fuel: 5, cloth: 6, wood: 10 }); const r = ['charger', 'gen', 'charger', 'heater', 'still', 'grow'].map(id => S.build(id)); const f = S.refuel(); return { r, f, tank: S.d.tank, saved: !!JSON.parse(localStorage.getItem('ashen-windows-v1')).shop.built.gen }; });
  ok('generator needed first, then everything builds: ' + JSON.stringify(built), built.r.join() === 'false,true,true,true,true,true' && built.f && built.tank === 3 && built.saved);
  // drive the menus with the keyboard
  await T.key('Enter'); await T.wait(300); await T.key('Escape'); await T.wait(300);
  await T.ev(() => { const G = window.__ashen.Game, m = G.ov[G.ov.length - 1].menu; m.items.find(i => /Generator/.test(i.label)).act(); }); await T.wait(500); await T.shot('w-gen');
  await T.ev(() => { const G = window.__ashen.Game; G.pop(); G.ov[G.ov.length - 1].menu.items.find(i => i.label === 'Workbench').act(); }); await T.wait(500); await T.shot('w-bench');
  const reload = await T.ev(async () => 1);
  // storage with a saved campaign
  await T.ev(() => { const A = window.__ashen; while (A.Game.ov.length) A.Game.pop(); A.Flow.start('endless', {}); }); await T.wait(1800);
  console.log(JSON.stringify(await T.state()));
  // home day: chores and a generator in the cellar
  await go('HomeDay');
  const home = await T.ev(() => { const sc = window.__ashen.Game.scene; return { chores: sc.w.L.objs.filter(o => o.type === 'chore').length, gen: sc.w.L.objs.filter(o => o.type === 'generator').length, jobs: window.__cellar.Jobs2.list.length }; });
  ok('home has chores, generator, jobs ' + JSON.stringify(home), home.chores === 3 && home.gen === 1 && home.jobs === 3); await T.shot('w-home');
  const move = await T.ev(() => { const A = window.__ashen, G = A.Game, S = window.__cellar.Shop; const run = G.run; A.Save.data.story = A.Run.serialize(run); G.switchTo('Title', {}); const t = S.target(); const a = A.Save.data.story.stock.wood || 0, b = S.n('wood'); const m = S.move(t, 'wood', -2); return { m, run: (A.Save.data.story.stock.wood || 0) - a, shop: S.n('wood') - b }; });
  ok('storage moves goods both ways ' + JSON.stringify(move), move.m && move.run === 2 && move.shop === -2);
  // dawn burns fuel and pays out
  const dawn = await T.ev(() => { const A = window.__ashen, S = window.__cellar.Shop; A.Flow.start('endless', {}); const run = A.Game.run, w = run.stock.water || 0, t = S.d.tank; const rep = A.Run.dawn(run, null); return { t: t - S.d.tank, line: rep.lines[0] }; });
  ok('generator runs at dawn ' + JSON.stringify(dawn), dawn.t === 1 && /generator/.test(dawn.line));
  // every site gets the new objects
  const sites = await T.ev(() => ['pharmacy', 'market', 'metro', 'school', 'apartments', 'hospital', 'church', 'bridge'].map(id => { const c = {}; for (let s = 1; s < 8; s++) for (const o of window.__cellar.buildSite(id, s * 977, {}).objs) c[o.type] = (c[o.type] || 0) + 1; return [id, c.salvage || 0, c.strongbox || 0, c.fusebox || 0]; }));
  ok('sites ' + JSON.stringify(sites), sites.every(s => s[1] >= 26 && s[2] >= 6));
  // a sortie: use each new object and bank the haul
  await T.ev(() => { const A = window.__ashen; A.Flow.start('scav', {}); }); await T.wait(1500);
  console.log('scav', JSON.stringify(await T.state()));
  if ((await T.state()).scene === 'Interlude') { ok('interlude has the cellar', await has()); await T.ev(() => window.__ashen.Game.scene.p.opts[0].fn()); await T.wait(1800); }
  const sortie = await T.ev(() => { const G = window.__ashen.Game, C = window.__cellar, sc = G.scene, w = sc.w, s = w.surv[0], used = [];
    for (const type of ['salvage', 'strongbox', 'fusebox']) { const o = w.L.objs.find(o => o.type === type); if (!o) continue; const a = window.__ashen; const def = w.bestAct; s.x = o.x; s.f = o.f; const act = w.bestAct(s); used.push([type, act && act.label]); if (act && act.fn) act.fn(); }
    return { scene: G.name, used, bag: w.salvage, battery: w.battery, jobs: C.Jobs2.list.map(j => j.id + ':' + j.have) }; });
  console.log('sortie', JSON.stringify(sortie)); ok('charger gives a spare', sortie.battery >= 100); ok('salvage collected', sortie.bag && sortie.bag.scrap > 0);
  await T.wait(800); await T.shot('w-sortie');
  const bank = await T.ev(() => { const G = window.__ashen.Game, S = window.__cellar.Shop, a = S.n('scrap'); G.scene.finish({}); return S.n('scrap') - a; });
  ok('haul banked ' + bank, bank > 0); await T.wait(1800); console.log(JSON.stringify(await T.state()));
  // night home chores
  await T.ev(() => { window.__ashen.Flow.start('door', {}); }); await T.wait(1500);
  if ((await T.state()).scene === 'Interlude') { await T.ev(() => window.__ashen.Game.scene.p.opts[0].fn()); await T.wait(1500); }
  await T.wait(9000); const night = await T.ev(() => { const G = window.__ashen.Game; return { scene: G.name, chores: G.scene.w ? G.scene.w.L.objs.filter(o => o.type === 'chore').length : -1, jobs: window.__cellar.Jobs2.list.length }; });
  ok('night chores ' + JSON.stringify(night), night.scene === 'NightHome' && night.chores > 0); await T.shot('w-night');
  // panels and market
  for (const m of ['meal', 'ledger', 'market']) { await T.ev(m => window.__ashen.Flow.start(m, {}), m); await T.wait(2000); const r = await T.ev(() => ({ scene: window.__ashen.Game.name, jobs: window.__cellar.Jobs2.list.length })); ok(m + ' ' + JSON.stringify(r), r.jobs === 3); await T.shot('w-' + m); }
  // The Long Walk
  const walk = [];
  for (let i = 0; i < 50; i++) walk.push(await T.ev(i => { const G = window.__ashen.Game; while (G.ov.length) G.pop(); G.switchTo('Walk', { lvl: i }); return (G.scene.L.partsCrates || []).filter(c => c.y < 600).length; }, i));
  ok('crates on all 50 levels ' + walk.join(''), walk.every(n => n === 2));
  await go('Walk', { lvl: 3 }); await T.ev(() => { const sc = window.__ashen.Game.scene, c = sc.L.partsCrates[0]; sc.P.x = c.x - 7; sc.P.y = c.y + 16 - sc.P.h; sc.P.vy = 0; }); await T.wait(400);
  ok('crate pickup', await T.ev(() => window.__ashen.Game.scene.L.partsCrates[0].got)); await T.shot('w-walk');
  await go('WalkInterlude', { lvl: 3, deaths: 0 }); await T.wait(900); await T.shot('w-walkinter');
  await T.ev(() => { window.__ashen.Input.ptr; }); await T.page.mouse.click(1280 * 115 / 960, 720 * 515 / 540); await T.wait(600);
  ok('cellar opens between walk levels', (await T.state()).ov === 1 && (await T.state()).scene === 'WalkInterlude');
  // sandboxes bank nothing
  const free = await T.ev(() => { const A = window.__ashen; while (A.Game.ov.length) A.Game.pop(); A.FREE.mode('census'); return { real: window.__cellar.Shop.real(A.Game.run) }; });
  ok('All Unlocked is a sandbox', free.real === false);
  console.log(JSON.stringify(await T.state()));
  await T.done();
})();
