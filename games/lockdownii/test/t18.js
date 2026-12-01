// 1.7: a chapter-end chase level with the Long Walk bot, chain perks, Hold the Door breathers, Hot Meal variety, wanted items, Endless care packages.
const { open } = require('./lib');
const PIECES = process.argv[2] ? process.argv[2].split(',') : ['crateWall', 'lever', 'plate', 'mover', 'water', 'collapse', 'elevator', 'debris', 'searchlight', 'tunnel', 'dog'];
(async () => {
  const T = await open();
  await T.ev(() => {
    const A = window.__ashen, G = A.Game, I = A.Input; I._st0 = I.state;
    I.state = function (d) {
      const st = I._st0.call(I, d), sc = G.scene; if (!sc || !sc.L || !sc.P || G.name !== 'Walk') return st;
      const P = sc.P, L = sc.L, f = P.x + 14, b = sc.bot || (sc.bot = { stuck: 0, lx: 0 });
      let mx = 1, jump = false;
      // wait for a moving platform at a pit edge, and ride it to the far side
      for (const m of L.movers) if (m.ay === m.by) {
        if (P.ride === m) { mx = m.x + m.w > m.bx + m.w - 6 ? 1 : 0; if (mx) jump = true; }
        else if (P.on && f < m.ax && f > m.ax - 40) { mx = Math.abs(m.x - m.ax) < 6 ? 1 : 0; }
      } else if (P.ride === m) mx = m.y < m.by + 4 ? 1 : 0;
      // stop for falling rubble
      for (const r of L.debris) if ((r.st === 'warn' || r.st === 'fall') && r.x > P.x - 10 && r.x < P.x + 140) mx = 0;
      // searchlight: wait under a roof until the beam has passed and is heading away
      for (const lt of L.lights) if (P.x > lt.x0 - 30 && P.x < lt.x1 && lt.bx != null) {
        const dir = Math.sign(lt.bx - (lt.pbx == null ? lt.bx : lt.pbx)); lt.pbx = lt.bx;
        const roof = L.solids.find(r => r.h <= 20 && r.y < 420 && P.x + 7 > r.x + 10 && P.x + 7 < r.x + r.w - 10);
        if (roof && !(lt.bx < P.x - 20 && dir < 0)) mx = 0;
      }
      // pull levers
      st.press.interact = L.levers.some(q => !q.on && Math.abs(q.x - P.x - 7) < 20);
      // gaps, spikes, ledges
      if (mx > 0 && P.on && (L.pits.some(p => !L.movers.some(m => m.ax >= p.x - 4 && m.ax <= p.x + p.w) && !L.falls.some(q => q.x >= p.x && q.x < p.x + p.w) && f + 6 > p.x && P.x < p.x) || L.spikes.some(s => f + 12 > s.x && P.x < s.x))) jump = true;
      if (mx > 0 && P.on && Math.abs(P.x - b.lx) < 0.3) { b.stuck += 1; if (b.stuck > 6) { jump = true; b.stuck = 0; } } else b.stuck = 0;
      b.lx = P.x;
      st.mx = mx; st.held.jump = jump || P.vy < 0; st.press.jump = jump; return st;
    };
  });

  const W = async (lvl) => { let r; for (let k = 0; k < 150; k++) { await T.wait(500); r = await T.ev(() => { const G = window.__ashen.Game, sc = G.scene; return { scene: G.name, x: sc.P ? Math.round(sc.P.x) : null, deaths: sc.deaths, last: sc.lastDeath, chase: sc.L && sc.L.chase ? { on: sc.L.chase.on, x: Math.round(sc.L.chase.x) } : null }; }); if (r.scene !== 'Walk') break; } return r; };
  // stars: each one sits within a jump of a surface; none can be taken by walking past on the ground
  console.log('stars', JSON.stringify(await T.ev(() => { const A = window.__ashen, bad = []; for (let i = 0; i < 50; i++) { const L = A.walkLevel(i); for (const s of L.stars) { const under = L.solids.filter(r => s.x > r.x && s.x < r.x + r.w && r.y > s.y).sort((a, b) => a.y - b.y)[0]; if (under && under.y - s.y < 30) bad.push(i + ':' + Math.round(s.x)); if (under && under.y - s.y > 146) bad.push(i + ':high:' + Math.round(s.x)); } } return { bad: bad.length, chases: [9, 19, 29, 39, 49].map(i => !!A.walkLevel(i).chase) }; })));
  for (const lvl of [9, 19]) {
    await T.ev(lvl => window.__ashen.Game.go('Walk', { lvl }), lvl);
    const r = await W(lvl); console.log('chase level', lvl, JSON.stringify(r));
  }
  await T.ev(() => { const I = window.__ashen.Input; I.state = I._st0; });
  // chain perks
  await T.ev(() => window.__ashen.Flow.start('scav', {})); await T.wait(2500);
  const wanted = await T.ev(() => { const sc = window.__ashen.Game.scene; const q = sc.wanted; if (!q) return null; window.__ashen.Bus.emit('itemPickup', { item: q.item, n: 1 }); return { item: q.item, who: q.who.name, done: q.done }; });
  console.log('wanted', JSON.stringify(wanted));
  await T.ev(() => window.__ashen.Game.scene.finish({})); await T.wait(1500);
  await T.ev(() => { const sc = window.__ashen.Game.scene; sc.menu.items[0].act(); }); await T.wait(600);
  console.log('perk draft open', await T.ev(() => window.__ashen.Game.ov.length));
  await T.shot('perks');
  await T.key('Enter', 80); await T.wait(2200);
  console.log('after perk', JSON.stringify(await T.state()), await T.ev(() => JSON.stringify(window.__ashen.Game.run.perks) + ' cap ' + window.__ashen.Game.scene.w.pack.cap));
  // Hold the Door breather
  await T.ev(() => window.__ashen.Flow.start('door', {})); await T.wait(2500);
  await T.ev(() => { const G = window.__ashen.Game; G.ov.length = 0; const sc = G.scene; sc.st.wave = 1; sc.st.pending = null; for (const n of sc.raiders()) n.gone = true; sc.st.wasBusy = true; });
  await T.wait(500); console.log('door breather', await T.ev(() => window.__ashen.Game.ov.length)); await T.shot('breather');
  await T.key('Enter', 80); await T.wait(1200); console.log('door after', JSON.stringify(await T.state()));
  // Hot Meal variety
  await T.ev(() => window.__ashen.Flow.start('meal', {})); await T.wait(2200);
  const meal = await T.ev(() => { const G = window.__ashen.Game, sc = G.scene; const pick = i => { G.ov.length = 0; sc.menu.items[i].act(); return sc.msg; }; return [pick(0), pick(0), pick(2)]; });
  console.log('meal', JSON.stringify(meal));
  // Endless care package
  const pk = await T.ev(() => { const A = window.__ashen; A.Flow.start('endless', {}); return true; }); await T.wait(2500);
  console.log('care', await T.ev(() => { const A = window.__ashen, run = A.Game.run; run.day = 4; const rep = A.Run.dawn(run, null); return rep && rep.lines ? rep.lines[0] : 'no report'; }));
  await T.done();
})();
