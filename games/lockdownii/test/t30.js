// Save games: slots, autosave, file/code format with checksum, import, backup, load
const { open } = require('./lib');
(async () => {
  const T = await open();
  const ev = T.ev;
  await ev(() => { window.__noPodIntro = true; window.__ashen.Flow.start('quick', {}); }); await T.wait(2500);
  console.log('scene', JSON.stringify(await T.state()));
  console.log('save slot 2', await ev(() => { const A = window.__ashen; A.Game.ov.length = 0; return A.Slots.save('2'); }));
  console.log('slots', await ev(() => { const A = window.__ashen; return JSON.stringify(Object.entries(A.Slots.all()).map(([k, r]) => [k, A.Slots.describe(r)])); }));
  const r = await ev(() => {
    const A = window.__ashen, text = A.SaveIO.pack('profile'), out = {};
    out.len = text.length; out.ok = A.SaveIO.parse(text).kind;
    const o2 = JSON.parse(text); o2.sum = '1234'; try { A.SaveIO.parse(JSON.stringify(o2)); out.tamper = 'accepted'; } catch (e) { out.tamper = e.message.slice(0, 40); }
    try { A.SaveIO.parse('garbage'); } catch (e) { out.junk = e.message; }
    const slotText = A.SaveIO.pack('slot', A.Slots.all()['2']); out.slot = A.SaveIO.parse(slotText).kind;
    out.codeBack = A.SaveIO.parse('LD2:' + btoa(unescape(encodeURIComponent(text)))).kind;
    return JSON.stringify(out);
  });
  console.log('format', r);
  // import a slot file into a free slot, then a full profile (with backup), then restore it
  console.log('import slot', await ev(() => { const A = window.__ashen, t = A.SaveIO.pack('slot', A.Slots.all()['2']); const e = A.SaveIO.apply(t); return JSON.stringify([e, Object.keys(A.Slots.all())]); }));
  console.log('import all', await ev(() => { const A = window.__ashen, t = A.SaveIO.pack('profile'); A.Save.data.embers = 777; const e = A.SaveIO.apply(t); return JSON.stringify([e, A.Save.data.embers, !!localStorage.getItem('ashen-windows-backup')]); }));
  await T.ev(() => { window.__ashen.Slots.load('2'); }); await T.wait(2500);
  console.log('after load', JSON.stringify(await T.state()));
  await T.ev(() => window.__ashen.Game.go('Title', {}, 'flicker')); await T.wait(1500);
  console.log('title rows', await ev(() => JSON.stringify(window.__ashen.Game.scene.menu.items.map(i => i.label).slice(0, 5))));
  await ev(() => { window.__ashen.Game.scene.menu.items.find(i => i.label === 'Saved games').act(); });
  await T.wait(600); await T.shot('saves_menu');
  await T.done();
})();
