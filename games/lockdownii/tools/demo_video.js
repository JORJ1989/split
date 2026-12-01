// Records the 1.9 demo video: node tools/demo_video.js  ->  build/demo.webm (convert to mp4 with ffmpeg)
// Needs PLAYWRIGHT and CHROME like the tests.
const path = require('path');
const { open } = require(path.join(__dirname, '..', 'test', 'lib'));
const OUT = path.join(__dirname, '..', 'build');

(async () => {
  const T = await open({ pod: true, ctx: { recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } } });
  const { page } = T, W = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
  await ev(() => {
    window.__ashen.Game.debug = false;
    const cap = document.createElement('div'); cap.id = 'cap';
    cap.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#0c0c0c;color:#fff;border:2px solid #eee;padding:8px 18px;font:bold 17px monospace;z-index:99;max-width:760px;text-align:center;opacity:0;transition:opacity .3s;border-radius:0';
    document.body.appendChild(cap);
    window.__cap = t => { cap.textContent = t || ''; cap.style.opacity = t ? 1 : 0; };
    // a little autopilot for walking in the pod, using the game's own path finder
    const K = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
    const keys = (dx, dy) => { const I = window.__ashen.Game.input; I.keys[K.left] = dx < -0.35; I.keys[K.right] = dx > 0.35; I.keys[K.up] = dy < -0.35; I.keys[K.down] = dy > 0.35; };
    window.__walk = (x, y) => new Promise(res => {
      const sc = window.__ashen.Game.scene, me = sc.st.me, pts = window.__pod.PodMap.path(me.t, me.x, me.y, x, y); let k = 0, n = 0;
      const id = setInterval(() => { const sc2 = window.__ashen.Game.scene; if (!sc2.st || n++ > 900) { keys(0, 0); clearInterval(id); return res(); } const m = sc2.st.me, q = pts[k]; const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy);
        if (d < (k === pts.length - 1 ? 6 : 14)) { k++; if (k >= pts.length) { keys(0, 0); clearInterval(id); return res(); } } else keys(dx / d, dy / d); }, 16);
    });
  });
  const cap = t => ev(t2 => window.__cap(t2), t);
  const key = async (k, n, gap) => { for (let i = 0; i < (n || 1); i++) { await page.keyboard.press(k); await W(gap || 260); } };
  const sc = (f, a) => ev(f, a);

  const D2 = h => (24 * 60 - 18 * 60) + h * 60;   // minutes since booking for day 2 at hour h
  const place = (t, x, y) => sc(a => { const s = window.__ashen.Game.scene, me = s.st.me; me.t = a.t; me.x = a.x; me.y = a.y; s.view = a.t; s.fade = 1; }, { t, x, y });
  const clear = () => sc(() => { const G = window.__ashen.Game; G.ov.length = 0; G.noteS = null; if (G.scene.st) { G.scene.st.tips = []; G.scene.cook = null; } });
  const clock = m => sc(v => { window.__ashen.Game.scene.st.t = v; }, m);
  const walk = (x, y) => ev(p => window.__walk(p.x, p.y), { x, y });
  // 1. title
  await cap('ASHEN WINDOWS 1.9  ·  THE POD'); await W(2600);
  // 2. every mode starts in County
  await cap('Every mode now starts in jail: County Pod C, 48 hours'); await ev(() => window.__ashen.Flow.start('door', {})); await W(4600);
  await clear();
  await cap('You start in your cell with nothing. Meet your cellie');
  await sc(() => { const s = window.__ashen.Game.scene, n = s.st.people.find(z => z.role === 'cellie'), c = s.myCell(); n.x = c.spot.x + 30; n.y = c.spot.y + (c.top ? 10 : -10); n.path = []; n.wait = 999; n.act = 'idle'; s.talk(n); }); await W(3800); await clear(); await W(300);
  // 3. the tier, the stairs
  await cap('Top-down: 5 tiers, 10 cells a tier, 2 to a cell, 100 people');
  await sc(() => { const s = window.__ashen.Game.scene, c = s.myCell(); window.__door = { x: c.dx, y: c.top ? 175 : 585 }; }); await ev(() => window.__walk(window.__door.x, window.__door.y));
  await sc(() => { const s = window.__ashen.Game.scene, me = s.st.me; me.x = Math.max(me.x, 1000); }); await walk(1300, 418); await W(300);
  await cap('Tiers 2 to 5 look down on the dayroom. Stairs on the right');
  for (let t = await sc(() => window.__ashen.Game.scene.st.me.t); t > 1; t--) { await sc(() => window.__ashen.Game.scene.stairs(-1)); await W(1100); }
  // 4. the dayroom
  await clock(D2(8)); await clear();
  await cap('Call home: someone from your party puts money on your books'); await place(1, 230, 610); await walk(132, 712); await sc(() => window.__ashen.Game.scene.phone()); await W(3800);
  await clear(); await cap('Commissary window: soups, chips, summer sausage, honey buns...'); await place(1, 230, 160); await walk(140, 54); await sc(() => window.__ashen.Game.scene.shop()); await W(900);
  await key('KeyE'); await key('KeyE'); await key('ArrowDown'); await key('KeyE'); await key('ArrowDown'); await key('KeyE'); await key('ArrowDown', 3); await key('KeyE'); await W(1000); await clear();
  await cap('Free hot water from the tap, for bootleg cooking'); await place(1, 1200, 170); await walk(1250, 46); await sc(() => { const s = window.__ashen.Game.scene, a = s.findAct(); if (a && /hot water/.test(a.label)) a.fn(); else s.st.inv.hotwater = 1; }); await W(1200);
  // 5. cook in the cell
  await cap('Cook in your cell: a spread in a bag, hot water, a towel');
  await sc(() => { const s = window.__ashen.Game.scene, c = s.myCell(), me = s.st.me; me.t = c.t; s.view = c.t; s.fade = 1; me.x = c.spot.x; me.y = c.spot.y; s.bunk(); }); await W(1000);
  await key('KeyE'); await W(1200); await key('KeyE'); await W(400);
  await page.keyboard.down('KeyE'); await W(3400); await page.keyboard.up('KeyE'); await W(1800); await clear();
  await cap('[Tab]: your pockets, your locker, and everyone you have met'); await key('Tab'); await W(2800); await clear();
  // 6. trade
  await cap('Trade with the others: Quill buys a spread for a dozen soups');
  await sc(() => { const s = window.__ashen.Game.scene, q = s.st.people.find(z => z.role === 'quill'); q.path = []; q.wait = 999; q.act = 'idle'; s.st.me.t = q.t; s.view = q.t; s.fade = 1; s.st.me.x = q.x + 30; s.st.me.y = q.y; s.trade(q); }); await W(1400);
  await sc(() => { const m = window.__ashen.Game.ov[window.__ashen.Game.ov.length - 1]; m.update(0); const i = m.rows.findIndex(r => !r.head && /Sell Spread/.test(r.label)); if (i >= 0) m.sel = i; }); await W(900); await key('KeyE'); await W(1800); await clear();
  // 7. War
  await cap('Play War at the dayroom tables, betting soups');
  await sc(() => { const A = window.__ashen, s = A.Game.scene, st = s.st; st.t = (24 * 60 - 18 * 60) + 13 * 60; st.me.t = 1; s.view = 1; s.fade = 1; st.inv.ramen = (st.inv.ramen || 0) + 4; const n = st.people.find(z => z.type === 'gambler'); n.t = 1; n.x = 612; n.y = 450; n.seat = '4:0'; n.act = 'sit'; n.path = []; n.wait = 999; st.me.x = 560; st.me.y = 500; s.warAsk(n); }); await W(1500);
  await key('ArrowDown'); await key('KeyE'); await W(800);
  for (let i = 0; i < 7; i++) await key('KeyE', 1, 1250);
  await page.keyboard.down('KeyE'); await W(4500); await page.keyboard.up('KeyE'); await W(800);
  await sc(() => { const w = window.__ashen.Game.ov[window.__ashen.Game.ov.length - 1]; if (w && w.flip && !w.over) { while (!w.over) { if (w.phase === 'ready' || w.phase === 'war') w.flip(); else w.resolve(); } } }); await W(2000); await clear();
  // 8. count, lockdown
  await cap('Count three times a day. The doors roll shut: be in your cell');
  await sc(() => { const s = window.__ashen.Game.scene, c = s.myCell(); window.__spot = c.spot; window.__out = { t: c.t, x: c.dx + 40, y: c.top ? 180 : 580 }; }); await clock(D2(10) + 44);
  await sc(() => { const s = window.__ashen.Game.scene, o = window.__out, me = s.st.me; me.t = o.t; me.x = o.x; me.y = o.y; s.view = o.t; s.fade = 1; }); await W(1500);
  await ev(() => window.__walk(window.__spot.x, window.__spot.y)); await W(1200); await clock(D2(11) + 29); await W(3000);
  await cap('Lockdown at night: sleep it off on your bunk'); await clock(D2(22) + 40); await W(600); await sc(() => window.__ashen.Game.scene.bunk()); await W(900); await key('KeyE'); await W(3600);
  // 9. release
  await clear(); await cap('Serve your 48 hours and walk out to your party');
  await sc(() => { const s = window.__ashen.Game.scene, st = s.st; s.sleeping = false; st.t = st.sentence + 2; st.released = false; }); await place(1, 140, 420); await W(1400);
  await walk(40, 392); await sc(() => window.__ashen.Game.scene.walkOut()); await W(4600); await key('KeyE');
  for (let i = 0; i < 40 && await sc(() => window.__ashen.Game.name) !== 'NightHome'; i++) await W(250);
  await cap('...then the mode you picked: Hold the Door'); await W(5000);
  // 10. beaten -> back to County
  await cap('Beaten by raiders or caught on a sortie? Back to County for 48 hours');
  await sc(() => { const G = window.__ashen.Game, s = G.scene; G.ov.length = 0; s.st.wave = 2; for (const v of s.w.surv) { v.health = 0; v.down = true; } }); await W(5600);
  // 11. the vent
  await clear(); await cap('Or break out: a bent spoon handle opens the tier 5 vent');
  await clock(D2(9)); await sc(() => { window.__ashen.Game.scene.st.inv.spoon = 1; }); await place(5, 150, 392); await W(700);
  await walk(34, 384); await page.keyboard.down('KeyE'); await W(2900); await page.keyboard.up('KeyE'); await W(4600);
  await cap('...into the lockup level: get your things back and run'); await W(6000);
  await cap('ASHEN WINDOWS 1.9  ·  THE POD'); await W(2500);
  const vid = page.video(); await T.browser.contexts()[0].close(); console.log(await vid.path()); await T.browser.close();
})();
