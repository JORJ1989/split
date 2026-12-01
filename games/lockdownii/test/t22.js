// 2.0: the Ember look. Every main scene renders in Ember, Classic, high contrast and reduced intensity without errors; edges are square in Ember.
const { open } = require('./lib');
(async () => {
  const T = await open();
  const scenes = [['Title', () => window.__ashen.Game.go('Title', {})], ['Settings', () => window.__ashen.Game.go('Settings', {})], ['sortie', () => window.__ashen.Flow.start('scav', {})], ['home', () => window.__ashen.Flow.start('quick', {})], ['night', () => window.__ashen.Flow.start('door', {})], ['market', () => window.__ashen.Flow.start('market', {})], ['pod', () => window.__ashen.Flow.start('pod', {})]];
  for (const [look, extra] of [['ember', {}], ['classic', {}], ['ember', { contrast: true }], ['ember', { reduce: true, quality: 'low' }]]) {
    await T.ev(a => { const s = window.__ashen.Save.s; s.look = a.look; s.contrast = !!a.extra.contrast; s.reduce = !!a.extra.reduce; if (a.extra.quality) s.quality = a.extra.quality; else s.quality = 'high'; }, { look, extra });
    const fps = [];
    for (const [n, f] of scenes) { await T.ev(f); await T.wait(1800); await T.ev(() => { window.__ashen.Game.ov.length = 0; }); await T.wait(700); fps.push(n + ' ' + (await T.state()).fps); }
    console.log(look + JSON.stringify(extra), '|', fps.join('  '), '| errors so far', T.errs.length);
  }
  const sq = await T.ev(() => { const s = window.__ashen.Save.s; s.look = 'ember'; s.contrast = false; s.reduce = false; const c = document.createElement('canvas').getContext('2d'); window.__look.rr(c, 0, 0, 40, 20, 8); return c.isPointInPath(0.5, 0.5); });
  console.log('square corners in Ember:', sq);
  console.log('fireflies hidden by default:', await T.ev(() => { const f = document.getElementById('fireflies'); return !f || f.style.display === 'none'; }));
  await T.done();
})();
