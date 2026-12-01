// 2.0: touch controls on an iPhone, an Android phone and an iPad (landscape), with real multi-touch events.
const path = require('path');
const { chromium, devices } = require(process.env.PLAYWRIGHT || 'playwright');
const GAME = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?debug';
const DEV = ['iPhone 13 landscape', 'Pixel 7 landscape', 'iPad Pro 11 landscape'];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let bad = 0;
  for (const name of DEV) {
    const d = devices[name], ctx = await browser.newContext({ viewport: d.viewport, deviceScaleFactor: d.deviceScaleFactor, isMobile: d.isMobile, hasTouch: true, userAgent: d.userAgent });
    const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.addInitScript(() => { window.__noPodIntro = true; }); await page.goto(GAME); await page.waitForTimeout(1800);
    const cdp = await ctx.newCDPSession(page), pts = {};
    const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.values(pts) });
    const css = (lx, ly) => page.evaluate(([x, y]) => { const r = document.getElementById('c').getBoundingClientRect(); const LW = window.__touch.unit() * r.width; return { x: r.left + x / LW * r.width, y: r.top + y / 540 * r.height }; }, [lx, ly]);
    const down = async (id, lx, ly) => { const p = await css(lx, ly); pts[id] = { x: p.x, y: p.y, id }; await send('touchStart'); };
    const move = async (id, lx, ly) => { const p = await css(lx, ly); pts[id] = { x: p.x, y: p.y, id }; await send('touchMove'); };
    const up = async id => { const keep = Object.assign({}, pts); delete pts[id]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: Object.values(pts) }); void keep; };
    const ev = (f, a) => page.evaluate(f, a), W8 = ms => page.waitForTimeout(ms);
    const btn = id => ev(i => { const b = window.__touch.btns.find(z => z.id === i); return b ? { x: b.cx, y: b.cy, s: b.s } : null; }, id);
    const out = [];
    // a sortie
    await ev(() => window.__ashen.Flow.start('scav', {})); await W8(3200); await ev(() => { window.__ashen.Game.ov.length = 0; window.__ashen.Save.s.autoFull = false; });
    await down(9, 600, 300); await up(9); await W8(200);
    const info = await ev(() => { const T = window.__touch, r = document.getElementById('c').getBoundingClientRect(); return { ok: T.ok(), unit: +T.unit().toFixed(2), btns: T.btns.map(b => b.id + ':' + Math.round(b.s / T.unit())).join(' '), canvas: Math.round(r.width) + 'x' + Math.round(r.height) }; });
    out.push('pad ' + (info.ok ? 'on' : 'OFF') + ', canvas ' + info.canvas + ' css, buttons (css px) ' + info.btns);
    const minCss = Math.min(...info.btns.split(' ').map(s => +s.split(':')[1]));
    if (!info.ok || minCss < 36) bad++;
    const x0 = await ev(() => window.__ashen.Game.scene.activeS(0).x);
    const st = await ev(() => ({ x: window.__touch.stick.hx, y: window.__touch.stick.hy }));
    await down(1, st.x, st.y); await move(1, st.x + 30, st.y); await move(1, st.x + 70, st.y); await W8(900);
    const jb = await btn('jump'); await down(2, jb.x, jb.y); await W8(120); const air = await ev(() => { const s = window.__ashen.Game.scene.activeS(0); return Math.round(+s.jz || 0) + '/' + (window.__ashen.Input.tHeld.jump ? 'held' : '-'); }); await up(2);
    await W8(500); await up(1); await W8(200);
    const x1 = await ev(() => window.__ashen.Game.scene.activeS(0).x);
    out.push('stick moved survivor ' + Math.round(x1 - x0) + 'px; second finger on JUMP while moving: ' + air);
    if (x1 - x0 < 40) bad++;
    out.push('ACTION reads: ' + await ev(() => window.__touch.verb));
    await page.screenshot({ path: __dirname + '/touch_' + name.split(' ')[0] + '.png' });
    // slide from DUCK to ACTION without lifting
    const db = await btn('duck'), ab = await btn('act'); await down(3, db.x, db.y); await W8(80); await move(3, ab.x, ab.y); await W8(80);
    out.push('slide DUCK -> ACTION: ' + await ev(() => JSON.stringify(window.__touch.held))); await up(3);
    // pause: the pad hides, a tap reaches the menu
    const pb = await btn('pause'); await down(4, pb.x, pb.y); await up(4); await W8(500);
    const pz = await ev(() => ({ ov: window.__ashen.Game.ov.length, ok: window.__touch.ok() })); out.push('pause opened: ' + pz.ov + ' overlay, pad hidden: ' + !pz.ok);
    const r = await ev(() => { const m = window.__ashen.Game.ov[0].menu || window.__ashen.Game.ov[0]; const q = m.rects && m.rects[0]; return q ? { x: q.x + 30, y: q.y + q.h / 2 } : null; });
    if (r) { await down(5, r.x, r.y); await up(5); await W8(500); }
    out.push('tap Resume: overlays now ' + await ev(() => window.__ashen.Game.ov.length));
    // the Pod: diagonal movement and pockets
    await ev(() => window.__ashen.Flow.start('pod', {})); await W8(2200); await ev(() => { const G = window.__ashen.Game; G.ov.length = 0; const s = G.scene.st; s.tips = []; s.me.t = 1; s.me.x = 600; s.me.y = 420; s.t = (24 * 60 - 18 * 60) + 13 * 60; });
    await down(9, 600, 300); await up(9); await W8(150);
    const p0 = await ev(() => ({ x: window.__ashen.Game.scene.st.me.x, y: window.__ashen.Game.scene.st.me.y })), st2 = await ev(() => ({ x: window.__touch.stick.hx, y: window.__touch.stick.hy }));
    await down(1, st2.x, st2.y); await move(1, st2.x + 25, st2.y - 25); await move(1, st2.x + 45, st2.y - 45); await W8(700); await up(1); await W8(100);
    const p1 = await ev(() => ({ x: window.__ashen.Game.scene.st.me.x, y: window.__ashen.Game.scene.st.me.y }));
    out.push('pod stick up-right: dx ' + Math.round(p1.x - p0.x) + ' dy ' + Math.round(p1.y - p0.y));
    if (!(p1.x - p0.x > 20 && p0.y - p1.y > 20)) bad++;
    const ib = await btn('inv'); await down(6, ib.x, ib.y); await up(6); await W8(400);
    out.push('POCKETS opens: ' + await ev(() => window.__ashen.Game.ov.length + ' overlay, title ' + (window.__ashen.Game.ov[0] && window.__ashen.Game.ov[0].title)));
    await ev(() => { window.__ashen.Game.ov.length = 0; }); await W8(300); await page.screenshot({ path: __dirname + '/touch_pod_' + name.split(' ')[0] + '.png' });
    // the Long Walk
    await ev(() => window.__ashen.Game.go('Walk', { lvl: 0, free: true })); await W8(2600); await ev(() => { window.__ashen.Game.ov.length = 0; });
    await down(9, 600, 200); await up(9); await W8(150);
    const w0 = await ev(() => Math.round(window.__ashen.Game.scene.P.x)), st3 = await ev(() => ({ x: window.__touch.stick.hx, y: window.__touch.stick.hy }));
    await down(1, st3.x, st3.y); await move(1, st3.x + 60, st3.y); await W8(800);
    const jb2 = await btn('jump'); await down(2, jb2.x, jb2.y); await W8(60); const vy = await ev(() => Math.round(window.__ashen.Game.scene.P.vy)); await W8(250); await up(2); await up(1); await W8(200);
    const w1 = await ev(() => Math.round(window.__ashen.Game.scene.P.x));
    out.push('walk: stick moved Toby ' + (w1 - w0) + 'px, JUMP vy ' + vy);
    if (w1 - w0 < 40 || vy >= 0) bad++;
    await page.screenshot({ path: __dirname + '/touch_walk_' + name.split(' ')[0] + '.png' });
    console.log('== ' + name + '\n  ' + out.join('\n  ') + (errs.length ? '\n  ERRORS ' + errs.slice(0, 3).join(' | ') : ''));
    if (errs.length) bad++;
    await ctx.close();
  }
  console.log(bad ? 'PROBLEMS: ' + bad : 'all touch checks passed');
  await browser.close();
})();
