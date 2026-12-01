// Records a five-minute, gameplay-only video (no captions): the jail, story mode, then the other modes.
// node tools/gameplay_video.js -> build/*.webm (convert with ffmpeg). Needs PLAYWRIGHT and CHROME like the tests.
const path = require('path');
const { open } = require(path.join(__dirname, '..', 'test', 'lib'));
const OUT = path.join(__dirname, '..', 'build');
(async () => {
  const T = await open({ pod: true, q: '', ctx: { recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } } });
  const { page } = T, W = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a).catch(() => null);
  const t0 = Date.now(), at = () => (Date.now() - t0) / 1000;
  await ev(() => {
    const A = window.__ashen; A.Game.debug = false; A.Save.s.fireflies = false; A.Save.s.podTodo = false;
    const K = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
    window.__keys = (dx, dy) => { const I = A.Game.input; I.keys[K.left] = dx < -0.35; I.keys[K.right] = dx > 0.35; I.keys[K.up] = dy < -0.35; I.keys[K.down] = dy > 0.35; };
    window.__walk = (x, y, max) => new Promise(res => {
      const sc = A.Game.scene; if (!sc.st) return res(); const me = sc.st.me, pts = window.__pod.PodMap.path(me.t, me.x, me.y, x, y); let k = 0, n = 0;
      const id = setInterval(() => { const s2 = A.Game.scene; if (!s2.st || n++ > (max || 500) || A.Game.ov.length) { window.__keys(0, 0); clearInterval(id); return res(); } const m = s2.st.me, q = pts[k]; if (!q) { window.__keys(0, 0); clearInterval(id); return res(); } const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy); if (d < (k === pts.length - 1 ? 6 : 14)) k++; else window.__keys(dx / d, dy / d); }, 16);
    });
  });
  const walk = (x, y, max) => ev(a => window.__walk(a.x, a.y, a.max), { x, y, max });
  const key = async (k, n, gap) => { for (let i = 0; i < (n || 1); i++) { await page.keyboard.press(k); await W(gap || 260); } };
  const hold = async (k, ms) => { await page.keyboard.down(k); await W(ms); await page.keyboard.up(k); };
  const pod = f => ev(f);
  const quiet = () => ev(() => { const G = window.__ashen.Game; G.ov.length = 0; G.noteS = null; G.bannerS = null; if (G.scene && G.scene.st) G.scene.st.tips = []; });
  const D2 = h => (24 * 60 - 18 * 60) + h * 60;
  const place = (t, x, y) => ev(a => { const s = window.__ashen.Game.scene, me = s.st.me; me.t = a.t; me.x = a.x; me.y = a.y; s.view = a.t; s.fade = 1; }, { t, x, y });
  const clock = m => ev(v => { window.__ashen.Game.scene.st.t = v; }, m);

  /* ---------------- THE JAIL ---------------- */
  // the five jails: a few seconds in each dayroom at lunch
  for (const f of ['county', 'northgate', 'armoury', 'harbour']) {
    await ev(f => { const A = window.__ashen; A.Save.s.podFac = f; A.Save.s.podWho = 'dov'; A.Game.ov.length = 0; A.Flow.start('pod', {}); }, f); await W(700); await quiet();
    await pod(() => { const s = window.__ashen.Game.scene, st = s.st; st.majorAt = 1e9; st.t = (24 * 60 - 18 * 60) + 12.1 * 60; st.plots = { day: 2, list: [], seen: {}, done: 0 }; for (let i = 0; i < 260; i++) s.update(0.05); const me = st.me; me.t = 1; me.x = 640 + Math.random() * 200; me.y = 400; s.view = 1; s.fade = 1; }); await quiet(); await hold('ArrowRight', 1200); await hold('ArrowUp', 600); await W(900); await quiet();
  }
  await ev(() => { const A = window.__ashen; A.Save.s.podFac = 'riverside'; A.Save.s.podWho = null; A.Game.ov.length = 0; A.Flow.start('door', {}); }); await W(2200);
  await W(1400); await key('ArrowDown'); await W(700); await key('KeyE'); await W(900); await quiet();
  // the cell, the cellie, out onto the tier
  await pod(() => { const s = window.__ashen.Game.scene, n = s.st.people.find(z => z.role === 'cellie'), c = s.myCell(); n.x = c.spot.x + 30; n.y = c.spot.y + (c.top ? 12 : -12); n.path = []; n.wait = 999; });
  await W(1500); await pod(() => { const s = window.__ashen.Game.scene, c = s.myCell(); window.__door = { x: c.dx, y: c.top ? 178 : 582 }; }); await ev(() => window.__walk(window.__door.x, window.__door.y)); await walk(900, 175); await walk(1290, 400);
  for (let i = 0; i < 4 && await ev(() => window.__ashen.Game.scene.st.me.t) > 1; i++) { await pod(() => window.__ashen.Game.scene.stairs(-1)); await W(900); }
  // the dayroom at lunch: the chow line, tables, a tray
  await pod(() => { window.__ashen.Game.scene.st.majorAt = 1e9; }); await clock(D2(12.05)); await quiet(); await place(1, 900, 470); await W(2500); await walk(1060, 430); await key('KeyE'); await W(1200); await quiet(); await walk(670, 400); await W(1800);
  // bump into someone: a warning, a shove
  await pod(() => { const s = window.__ashen.Game.scene, st = s.st, n = st.people.find(z => z.t === 1 && !z.role && z.act === 'sit') || st.people.find(z => !z.role); n.t = 1; n.x = st.me.x + 70; n.y = st.me.y; n.path = []; n.wait = 999; window.__bumpee = n.id; });
  await hold('ArrowRight', 900); await W(500); await hold('ShiftLeft', 10); await page.keyboard.down('ShiftLeft'); await hold('ArrowRight', 700); await page.keyboard.up('ShiftLeft'); await W(1600); await quiet();
  // War at a table
  await pod(() => { const A = window.__ashen, s = A.Game.scene, st = s.st; st.inv.ramen = (st.inv.ramen || 0) + 6; const n = st.people.find(z => z.type === 'gambler'); n.t = 1; n.x = 612; n.y = 450; n.seat = '4:0'; n.act = 'sit'; n.path = []; n.wait = 999; n.anger = 0; st.me.x = 560; st.me.y = 500; s.warAsk(n); }); await W(700);
  await key('ArrowDown'); await key('KeyE'); await W(500); for (let i = 0; i < 6; i++) await key('KeyE', 1, 900); await hold('KeyE', 3500);
  await pod(() => { const w = window.__ashen.Game.ov[window.__ashen.Game.ov.length - 1]; if (w && w.flip && !w.over) while (!w.over) { if (w.phase === 'ready' || w.phase === 'war') w.flip(); else w.resolve(); } }); await W(1200); await quiet();
  // the gym: the pickup game, shooting around
  await clock(D2(13.3)); await pod(() => { const s = window.__ashen.Game.scene; for (let i = 0; i < 300; i++) s.update(0.05); }); await quiet(); await place(6, 700, 690); await W(1500); await walk(560, 420); await W(2500); await walk(380, 390);
  await pod(() => window.__ashen.Game.push(window.__ashen.Game.scene.shootOverlay(null))); await W(600);
  for (let i = 0; i < 5; i++) { await W(450 + (i % 3) * 180); await key('KeyE', 1, 120); await W(700); }
  await W(1200); await key('KeyE'); await quiet(); await walk(110, 380); await page.keyboard.down('KeyE'); await W(1700); await page.keyboard.up('KeyE'); await W(800); await quiet();
  // cooking in the cell with hot water from the tap
  await pod(() => { const s = window.__ashen.Game.scene, st = s.st; Object.assign(st.inv, { rf_chili: 2, refried: 1, cheese: 1, hotwater: 1 }); const c = s.myCell(); st.me.t = c.t; st.me.x = c.spot.x; st.me.y = c.spot.y; s.view = c.t; s.fade = 1; s.cookMenu(); const m = window.__ashen.Game.ov[0]; m.update(0); const i = m.rows.findIndex(r => /^Chili Spread/.test(r.label)); m.sel = i; }); await W(1400); await key('KeyE'); await W(400); await quiet();
  await page.keyboard.down('KeyE'); await W(3300); await page.keyboard.up('KeyE'); await W(1200); await quiet();
  // a dayroom brawl
  await clock(D2(14.4)); await place(1, 820, 520); await pod(() => { const s = window.__ashen.Game.scene, st = s.st; st.pol.rel['coll|table'] = -60; const tables = window.__pod.PodMap.tiers[1].objs.filter(o => o.type === 'table'), tb = tables[2]; const A = st.people.filter(n => n.crew === 'table' && !n.role).slice(0, 3), B = st.people.filter(n => n.crew === 'coll' && !n.role).slice(0, 3); st.pol.brawl = { a: 'table', b: 'coll', A: A.map(n => n.id), B: B.map(n => n.id), x: tb.x, y: tb.y, t: 9, asked: true }; for (const n of A.concat(B)) { n.t = 1; n.x = tb.x + (Math.random() - 0.5) * 120; n.y = tb.y + (Math.random() - 0.5) * 90; n.path = []; n.wait = 999; } });
  await W(5500); await quiet();
  // lockdown: late, the officers come
  await clock(D2(22.48)); await place(1, 300, 470); await quiet(); await W(3500); await walk(700, 200); await W(2500); await quiet();
  // night at the bars: bang, the tier joins
  await pod(() => { const s = window.__ashen.Game.scene, st = s.st, c = s.myCell(); st.late = null; for (const co of st.cos) co.chase = false; st.respect = 40; st.t = (24 * 60 - 18 * 60) + 23.2 * 60; st.me.t = c.t; st.me.x = c.dx; st.me.y = c.top ? 96 : 664; s.view = c.t; s.fade = 1; }); await W(1500);
  await pod(() => window.__ashen.Game.scene.bang()); await W(2600); await pod(() => window.__ashen.Game.scene.bang()); await W(2200); await quiet();
  // solitary, then the infirmary
  await pod(() => window.__ashen.Game.scene.toSeg('hole', 6, '')); await quiet(); await W(600); await hold('ArrowLeft', 500); await hold('ArrowRight', 600); await W(600);
  await pod(() => { const s = window.__ashen.Game.scene; s.st.seg.until = s.st.t; }); await W(800); await quiet();
  await pod(() => { const s = window.__ashen.Game.scene; s.st.t = (24 * 60 - 18 * 60) + 24 * 60 + 10 * 60; s.toInf('', 0); }); await quiet(); await W(800); await walk(660, 405); await W(2500); await quiet();
  // release
  await pod(() => { const s = window.__ashen.Game.scene, st = s.st; st.t = st.sentence + 2; }); await place(1, 140, 420); await W(800); await walk(40, 392); await pod(() => window.__ashen.Game.scene.walkOut()); await W(3000); await key('KeyE');
  await W(5500); await quiet();
  console.log('jail done at', at());

  /* ---------------- STORY MODE ---------------- */
  await ev(() => { window.__noPodIntro = true; window.__ashen.Flow.start('story', {}); }); await W(1500);
  await W(2500); for (let i = 0; i < 3 && await ev(() => window.__ashen.Game.name) === 'Cutscene'; i++) await key('Escape', 1, 900);
  await W(1000); await quiet(); await hold('KeyD', 2000); await hold('KeyA', 1400); await key('KeyE'); await W(1000); await quiet(); await hold('KeyD', 1500); await W(800); await quiet();
  // the first night out
  await ev(() => { const G = window.__ashen.Game, s = G.scene, run = G.run; G.ov.length = 0; if (s.startNight) s.startNight({ loc: 'pharmacy', scout: run.surv[0].id, scout2: 'none', bottles: 1, food: 0, bandage: 1, battery: 1, clatter: 0 }, null); }); await W(2600);
  for (let i = 0; i < 4 && await ev(() => /Cutscene|Interlude/.test(window.__ashen.Game.name)); i++) await key('Escape', 1, 600);
  await quiet(); { const e = Date.now() + 16000; let i = 0; while (Date.now() < e) { const k = i++ % 5; if (k === 0) await hold('KeyD', 1400); else if (k === 1) { await key('KeyE'); await W(800); } else if (k === 2) await hold('KeyD', 1000); else if (k === 3) await hold('KeyW', 500); else { await key('KeyE'); await W(600); } if (await ev(() => window.__ashen.Game.ov.length)) await quiet(); } }
  console.log('story done at', at());

  /* ---------------- THE OTHER MODES ---------------- */
  const play = async (id, secs, script) => {
    await ev(m => { window.__ashen.Game.ov.length = 0; window.__ashen.Flow.start(m, {}); }, id); await W(2600);
    for (let i = 0; i < 6 && await ev(() => /Cutscene|Interlude/.test(window.__ashen.Game.name)); i++) await key('Enter', 1, 500);
    await quiet(); const end = Date.now() + secs * 1000; let i = 0;
    while (Date.now() < end) { await script(i++); if (await ev(() => window.__ashen.Game.ov.length)) await quiet(); }
  };
  const roam = async i => { const k = i % 6; if (k === 0) await hold('KeyD', 1300); else if (k === 1) { await key('KeyE'); await W(900); } else if (k === 2) await hold('KeyD', 900); else if (k === 3) { await hold('KeyW', 500); } else if (k === 4) await hold('KeyA', 700); else { await key('KeyE'); await W(700); } };
  await play('scav', 10, roam);
  await play('door', 8, async i => { await hold(i % 2 ? 'KeyA' : 'KeyD', 900); await key('KeyE'); await W(500); });
  await play('watch', 7, roam);
  await play('silent', 6, roam);
  await play('candle', 7, async i => { await hold(i % 2 ? 'KeyA' : 'KeyD', 800); await key('KeyE'); await W(400); });
  await play('lantern', 7, roam);
  await play('snow', 7, async i => { await hold(i % 2 ? 'KeyA' : 'KeyD', 1000); await key('KeyE'); });
  await play('hunt', 7, roam);
  await play('census', 6, roam);
  await play('market', 5, async () => { await key('ArrowDown', 2, 400); await key('Enter', 1, 600); });
  await ev(() => window.__ashen.Game.go('Walk', { lvl: 1, free: true })); await W(2200); await quiet();
  const wend = Date.now() + 12000; let j = 0; while (Date.now() < wend) { await page.keyboard.down('KeyD'); await W(700); if (j++ % 2 === 0) await key('Space', 1, 380); await page.keyboard.up('KeyD'); await W(80); }
  console.log('modes done at', at());
  const left = 300 - at(); if (left > 0) { await ev(() => window.__ashen.Flow.start('scav', {})); await W(2600); await quiet(); const e2 = Date.now() + left * 1000; let k = 0; while (Date.now() < e2) await roam(k++); }
  const vid = page.video(); await T.browser.contexts()[0].close(); console.log(await vid.path()); await T.browser.close();
})();
