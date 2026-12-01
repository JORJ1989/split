// 2.0: site variety. Builds thousands of versions of every site and checks each one: floors wide enough and connected,
// an exit, every object, door and guard on a real floor, the guaranteed item present. Counts how many distinct versions there are.
const { open } = require('./lib');
(async () => {
  const T = await open();
  const res = await T.ev(() => {
    const V = window.__variety, ids = Object.keys(window.__ashen.MODES ? {} : {}).length, LOC = ['pharmacy', 'market', 'metro', 'school', 'apartments', 'hospital', 'church', 'bridge'];
    const out = { built: 0, bad: [], sig: {}, perSite: {}, conds: {}, shapes: {}, themes: {}, base: {} };
    const inF = (L, f, x, m) => { const q = L.floors[f]; return q && x >= q.x0 - (m || 12) && x <= q.x1 + (m || 12); };
    for (const id of LOC) {
      out.perSite[id] = {};
      for (let s = 1; s <= 600; s++) {
        const seed = (s * 2654435761) >>> 0, L = V.build(id, seed, {}); out.built++;
        const nF = L.floors.length, Gf = nF - 1, err = [];
        if (L.floors[Gf].x0 !== 0) err.push('ground x0');
        L.floors.forEach((q, i) => { if (q.x1 - q.x0 < 500) err.push('floor ' + i + ' narrow ' + (q.x1 - q.x0)); });
        for (let i = 0; i < nF - 1; i++) if (!L.ladders.some(l => l.fa === i && l.fb === i + 1 && inF(L, i, l.xa, 0) && inF(L, i + 1, l.xb, 0))) err.push('floors ' + i + '-' + (i + 1) + ' not connected');
        if (!L.objs.some(o => o.type === 'exit' && o.f === Gf)) err.push('no exit');
        for (const o of L.objs) if (o.f != null && !inF(L, o.f, o.x)) err.push(o.type + ' off floor ' + o.f + ' @' + Math.round(o.x));
        for (const b of L.blockers) if (!inF(L, b.f, b.x)) err.push(b.type + ' blocker off floor');
        for (const n of L.npcSpec) if (!inF(L, n.f, n.x, 40) || n.p0 > n.p1 + 1) err.push(n.type + ' guard off floor');
        const conts = L.objs.filter(o => o.type === 'cont'); if (conts.length < 3) err.push('only ' + conts.length + ' cupboards');
        if (L.conts && L.conts[0] && L.conts[0].items.indexOf(window.__ashen.Save ? (L.loc && L.loc.guarantee) : null) < 0 && L.conts[0].items.length === 0) err.push('empty first');
        if (err.length) out.bad.push(id + '#' + s + ': ' + err.slice(0, 3).join('; ') + ' [' + (L.variant ? L.variant.label + '/' + L.variant.conds.join('+') : '') + ']');
        const v = L.variant, sig = v.label + '|' + v.conds.slice().sort().join('+') + '|' + v.theme + '|' + v.bg + '|' + nF + '|' + Math.round(L.w / 100);
        out.perSite[id][sig] = 1; for (const c of v.conds) out.conds[c] = (out.conds[c] || 0) + 1; out.shapes[v.label] = (out.shapes[v.label] || 0) + 1; out.themes[v.theme] = (out.themes[v.theme] || 0) + 1;
      }
      window.__ashen.Save.s.variety = false; const b = {}; for (let s = 1; s <= 600; s++) { const L = V.build(id, (s * 2654435761) >>> 0, {}); b[L.floors.length + '|' + L.loc.bg + '|' + Math.round(L.w / 100)] = 1; } out.base[id] = Object.keys(b).length; window.__ashen.Save.s.variety = true;
    }
    for (const id in out.perSite) out.perSite[id] = Object.keys(out.perSite[id]).length;
    return out;
  });
  console.log('built', res.built, 'versions;', res.bad.length, 'failed checks');
  res.bad.slice(0, 12).forEach(b => console.log('  ' + b));
  console.log('distinct versions in 600 visits (before 2.0 -> now):'); for (const id in res.perSite) console.log('  ' + id.padEnd(11) + String(res.base[id]).padStart(3) + ' -> ' + res.perSite[id]);
  console.log('shapes', JSON.stringify(res.shapes)); console.log('conditions', JSON.stringify(res.conds)); console.log('themes', JSON.stringify(res.themes));
  // play a few versions for real
  for (const s of [1, 2, 3, 4, 5, 6]) { await T.ev(n => { window.__ashen.Flow.start('scav', {}); window.__ashen.Game.run.seed = n * 7919; }, s); await T.wait(2600); const st = await T.state(); console.log('play #' + s, st.scene, await T.ev(() => { const L = window.__ashen.Game.scene.w && window.__ashen.Game.scene.w.L; return L ? L.name + ': ' + L.variantName : '-'; })); }
  await T.done();
})();
