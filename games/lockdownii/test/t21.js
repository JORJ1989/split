// 2.0 sweep: start every mode, play it with random input for a while, and report any errors, crashes or stuck frames.
const { open } = require('./lib');
(async () => {
  const T = await open();
  const modes = await T.ev(() => window.__ashen.MODES ? window.__ashen.MODES.map(m => m.id) : []);
  const keys = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'KeyF', 'KeyC', 'KeyQ', 'ShiftLeft', 'Space', 'Enter', 'ArrowDown', 'ArrowUp'];
  const bad = [];
  for (const id of modes.concat(['story'])) {
    const before = T.errs.length;
    await T.ev(m => { try { window.__ashen.Game.ov.length = 0; window.__ashen.Flow.start(m, {}); } catch (e) { console.error('start ' + m + ': ' + e.message); } }, id); await T.wait(2200);
    for (let i = 0; i < 40; i++) { const k = keys[(i * 7 + id.length) % keys.length]; await T.page.keyboard.down(k); await T.wait(90 + (i % 4) * 40); await T.page.keyboard.up(k); if (i % 13 === 12) await T.ev(() => { const G = window.__ashen.Game; if (G.ov.length > 1) G.ov.length = 1; }); }
    const s = await T.state(); const e = T.errs.slice(before);
    console.log(id.padEnd(9), s.scene.padEnd(12), 'fps', String(s.fps).padStart(3), s.crashed ? 'CRASHED' : '', e.length ? 'ERR ' + e[0].slice(0, 160) : '');
    if (s.crashed || e.length) bad.push(id);
    if (s.crashed) { await T.page.reload(); await T.wait(1500); }
  }
  console.log('modes with problems:', bad.join(', ') || 'none');
  await T.done();
})();
