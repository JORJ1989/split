import { chromium } from 'playwright';
import fs from 'fs';
// usage: node test/demo.mjs <scene 0|1|2> <outdir> [frames=300]
const [,, sceneArg, outDir, framesArg = '300'] = process.argv;
const SC = [
  { trail: 261, hour: 9.4, gain: 0.2, run: false, name: 'Awaawapuhi (Kauai)', rain: true },
  { trail: 485, hour: 16.9, run: false, name: 'Halemauu (Maui)', cal: 90, third: true },
  { trail: 26, hour: 19.7, run: false, lamp: true, thirdAt: 120, name: 'Munro (Lanai) night' },
][+sceneArg];
const N = +framesArg, FPS = 30;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
await page.addInitScript(() => {
  let vnow = 1000; const q = [];
  performance.now = () => vnow;
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.__step = (ms) => { vnow += ms; const c = q.splice(0); for (const f of c) f(vnow); };
});
await page.goto('http://localhost:8765/');
await page.waitForTimeout(2500);
await page.evaluate(() => { window.__step(33); });
await page.evaluate(async ([t, h, lamp, wet, gain]) => {
  const T = window.__trails;
  // game awaits real timers; drive frames while it loads
  let done = false; const p = T.startAtTrail(t).then(() => { done = true; });
  for (let i = 0; i < 400 && !done; i++) { window.__step(33); await new Promise(r => setTimeout(r, 30)); }
  await p;
  window.__steerOn = true;
  const S = T.S, world = T.world;
  // pick a day with fair weather (lowest cloud), then clear any rain
  let bestDay = 1, bestC = 9;
  for (let d = 1; d <= 14; d++) { S.day = d; T.env.rain = 0; window.__step(33); const c = wet ? -T.env.cloud : T.env.cloud; if (c < bestC) { bestC = c; bestDay = d; } }
  S.day = bestDay; T.env.rain = wet ? 0.5 : 0; T.setTime(h);
  window.__push = 0; window.__gain = gain || 0.1;
  window.__steer = () => {
    if (!window.__steerOn) return;
    const P = S.p, id = t;
    const [tx, ty] = world.tileOf(P.x, P.y);
    let best = null, bs = -1e9, near = null, nd = 1e9;
    for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) {
      const Tl = world.getTile(tx + ix, ty + iy); if (!Tl) continue;
      for (const ln of Tl.lines) {
        if (ln.trail !== id) continue;
        const pts = ln.pts;
        for (let k = 0; k < pts.length; k += 2) {
          const X = Tl.ox + pts[k], Y = Tl.oy + pts[k + 1];
          const dx = X - P.x, dy = Y - P.y, d = Math.hypot(dx, dy);
          if (d < nd) { nd = d; near = [dx, dy]; }
          if (d < 14 || d > 50) continue;
          let da = Math.atan2(dx, dy) - P.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > 0.9) continue;
          const sc = d - Math.abs(da) * 25; if (sc > bs) { bs = sc; best = da; }
        }
      }
    }
    if (best != null) P.yaw += best * window.__gain;
    else if (near && nd > 4) { let da = Math.atan2(near[0], near[1]) - P.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); P.yaw += da * 0.08; }
    if (window.__push) { const dt = 1 / 30, ex = P.x + Math.sin(P.yaw) * window.__push * dt, ey = P.y + Math.cos(P.yaw) * window.__push * dt; if (world.hasTile(ex, ey)) { P.x = ex; P.y = ey; } }
  };
  if (lamp && !S.lamp) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
}, [SC.trail, SC.hour, !!SC.lamp, !!SC.rain, SC.gain]);
// settle: let tiles / flora stream in
for (let i = 0; i < 90; i++) { await page.evaluate(() => { window.__step(33); }); await page.waitForTimeout(40); }
if (SC.third) await page.keyboard.press('c');
await page.keyboard.down('w'); if (SC.run) await page.keyboard.down('Shift');
let panStart = null, yaw0 = 0;
for (let f = 0; f < N; f++) {
  const t = f / FPS;
  if (SC.cal && f === SC.cal) await page.keyboard.press('t');
  if (SC.thirdAt && f === SC.thirdAt) await page.keyboard.press('c');
  await page.evaluate(([t, panAt, N]) => {
    const P = window.__trails.S.p;
    if (t < panAt) { window.__steer(); window.__push = 5; P.pitch += ((window.__trails.settings.third ? -0.1 : 0) + Math.sin(t * 0.7) * 0.03 - P.pitch) * 0.05; }
    window.__step(1000 / 30);
  }, [t, 7.4, N]);
  if (t >= 7.4 && panStart === null) {
    await page.keyboard.up('w'); if (SC.run) await page.keyboard.up('Shift');
    panStart = f; yaw0 = await page.evaluate(() => { window.__steerOn = false; return window.__trails.S.p.yaw; });
  }
  if (panStart !== null) {
    const u = Math.min(1, (f - panStart) / (2.6 * FPS)), e = u * u * (3 - 2 * u);
    await page.evaluate(([y, p]) => { const P = window.__trails.S.p; P.yaw = y; P.pitch = p + (window.__trails.settings.third ? -0.1 : 0); }, [yaw0 + 1.5 * e, 0.14 * e]);
  }
  await page.screenshot({ path: `${outDir}/f${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  if (f % 30 === 0) console.log(SC.name, 'frame', f, new Date().toISOString().slice(11,19), await page.evaluate(() => window.__trails.perfText()));
}
await browser.close();
