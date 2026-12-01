/* ==========================================================================
   SECTION 37: RELEASE 2.0 - SITE VARIETY
   Every night out rolls a different version of the place you go into:
   - a shape (block, tower, wing, stepped, terrace, high bridge, twin roofs,
     long and low, tall and narrow), with its width and floors jittered;
   - none, one or two conditions out of eighteen (flooded, blackout, lamplit,
     barricaded, ransacked, untouched, squatters' camp, dog den, creaking,
     sniper-watched, child-sized gaps, quiet, patrolled, fog-bound,
     storeroom, cluttered, collapsed stairs, fresh tracks);
   - a loot theme (medical, pantry, workshop, household, fuel, scavenger's
     mix, or as usual), and sometimes a different interior and darkness.
   Around ten thousand versions of each site, before the per-seed layout.
   The name of the version is shown when you arrive. Story set pieces and
   mode-specific courses keep their shape; they still get conditions.
   Settings > Gameplay > Site variety switches it off.
   ========================================================================== */
const SITE_SHAPES = {
  block: { n: 'a plain block' }, tower: { n: 'a tower at the near end' }, wing: { n: 'a low wing by the door' }, stepped: { n: 'stepped floors' },
  terrace: { n: 'terraced floors' }, bridge: { n: 'a high walkway' }, twin: { n: 'a split roof' }, long: { n: 'long and low' }, tall: { n: 'tall and narrow' }
};
const SITE_CONDS = {
  flooded: { n: 'Flooded', d: 'Black water on the ground floor. Wading is loud.' },
  blackout: { n: 'Blackout', d: 'No bulbs at all. Your lamp is the only light.' },
  lamplit: { n: 'Lamplit', d: 'Every lamp is working. Good for looking, bad for hiding.' },
  barricaded: { n: 'Barricaded', d: 'More doors, and more of them locked.' },
  ransacked: { n: 'Ransacked', d: 'Somebody got here first. Less in the cupboards, more rubble to hide in.' },
  untouched: { n: 'Untouched', d: 'Nobody has been through. Full cupboards, and someone guarding them.' },
  squatters: { n: 'Squatters\' camp', d: 'People living here around a fire barrel. They might trade.' },
  dogs: { n: 'Dog den', d: 'Dogs sleep on the ground floor. They hear everything.' },
  creaking: { n: 'Creaking', d: 'Loose boards everywhere. Walk softly.' },
  watched: { n: 'Watched', d: 'A rifle covers part of the ground floor. Count the glances.' },
  gaps: { n: 'Child-sized gaps', d: 'Holes in the walls only a small person fits through, with something behind them.' },
  quiet: { n: 'Quiet', d: 'Fewer people about, and darker for it.' },
  patrolled: { n: 'Patrolled', d: 'Extra guards on regular rounds.' },
  fog: { n: 'Fog-bound', d: 'Fog has come in through the broken windows. Everyone sees less, you included.' },
  storeroom: { n: 'Storeroom', d: 'One locked room is packed with supplies.' },
  cluttered: { n: 'Cluttered', d: 'Furniture everywhere: plenty of places to hide.' },
  stairs: { n: 'Collapsed stairs', d: 'Some stairs are down. Ladders only.' },
  tracks: { n: 'Fresh tracks', d: 'Someone came through tonight and left a crate behind.' }
};
const SITE_THEMES = {
  usual: { n: '', items: [] }, medical: { n: 'medicine', items: ['meds', 'bandage', 'antibio', 'syrup', 'herbs'] }, pantry: { n: 'food', items: ['can', 'raw', 'water', 'herbs', 'tea', 'egg'] },
  workshop: { n: 'tools and parts', items: ['parts', 'battery', 'wood', 'fuel', 'matches'] }, household: { n: 'household things', items: ['cloth', 'coat', 'candle', 'matches', 'book', 'toy', 'pan', 'blanket'] },
  fuel: { n: 'fuel', items: ['fuel', 'wood', 'matches', 'candle', 'battery'] }, mix: { n: 'a scavenger\'s mix', items: ['can', 'bandage', 'parts', 'cloth', 'battery', 'water'] }
};
const SITE_CLASH = { flooded: ['dogs'], blackout: ['lamplit'], lamplit: ['blackout', 'fog'], ransacked: ['untouched', 'storeroom'], untouched: ['ransacked'], quiet: ['patrolled', 'squatters', 'dogs'], patrolled: ['quiet'], fog: ['lamplit'], storeroom: ['ransacked'] };
const INDOOR_BG = ['shop', 'hall', 'flats', 'nave'];

/* the version of a site for one seed: same seed, same version */
function siteVariant(id, seed, o) {
  const r = new RNG(((seed | 0) ^ hashStr('variety:' + id)) >>> 0), loc = LOCS[id];
  const fixed = !!(o.goal || o.signal || o.tuner || o.shutter || o.collapse || o.mail || o.keeps || o.floors || o.w || loc.tower || id === 'metro');
  const shapes = Object.keys(SITE_SHAPES); let shape = fixed ? 'block' : r.pick(shapes);
  const nc = r.chance(0.18) ? 0 : r.chance(0.55) ? 1 : 2, conds = [], keys = Object.keys(SITE_CONDS);
  for (let k = 0; k < 20 && conds.length < nc; k++) {
    const c = r.pick(keys); if (conds.indexOf(c) >= 0 || conds.some(x => (SITE_CLASH[x] || []).indexOf(c) >= 0 || (SITE_CLASH[c] || []).indexOf(x) >= 0)) continue;
    if (c === 'flooded' && (loc.water || o.noFlood)) continue; if (c === 'watched' && (loc.snipers || 0) >= 2) continue; conds.push(c);
  }
  const theme = r.chance(0.4) ? 'usual' : r.pick(Object.keys(SITE_THEMES).filter(k => k !== 'usual'));
  const bg = !fixed && INDOOR_BG.indexOf(loc.bg) >= 0 && r.chance(0.35) ? r.pick(INDOOR_BG) : loc.bg;
  let floors = loc.floors, wMul = r.r(0.86, 1.18);
  if (shape === 'long') { floors = Math.max(2, loc.floors - 1); wMul = r.r(1.2, 1.4); shape = 'block'; var label = 'long'; }
  else if (shape === 'tall') { floors = 4; wMul = r.r(0.72, 0.85); shape = 'block'; label = 'tall'; }
  else if (!fixed && r.chance(0.3)) floors = clamp(loc.floors + (r.chance(0.5) ? 1 : -1), 3, 4);
  return { id, shape, label: label || shape, conds, theme, bg, floors: fixed ? null : floors, wMul: fixed ? 1 : wMul, dark: clamp(loc.dark + r.r(-0.04, 0.04), 0.72, 0.92), seed };
}
function variantName(v) {
  const bits = v.conds.map(c => SITE_CONDS[c].n);
  const sh = SITE_SHAPES[v.label] ? SITE_SHAPES[v.label].n : '';
  return (bits.length ? bits.join(', ') + '; ' : '') + sh + (SITE_THEMES[v.theme].n ? '; heavy on ' + SITE_THEMES[v.theme].n : '');
}

(function () {
  const build0 = buildSite;
  buildSite = function (id, seed, o) {
    o = o || {}; const loc0 = LOCS[id];
    if (!loc0 || id === 'lockup' || o.noVariety || (Save.data && Save.s.variety === false)) return build0(id, seed, o);
    const v = siteVariant(id, seed, o), loc = Object.assign({}, loc0), oo = Object.assign({}, o), has = c => v.conds.indexOf(c) >= 0;
    // the loot table, leaning toward the theme
    const lt = Object.assign({}, loc0.loot); for (const k of SITE_THEMES[v.theme].items) if (ITEMS[k]) lt[k] = (lt[k] || 0) * 2.5 + 2; loc.loot = lt;
    loc.bg = v.bg; loc.partial = loc0.partial && v.shape === 'block';
    if (has('flooded')) loc.water = true;
    if (has('watched')) loc.snipers = (loc0.snipers || 0) + 1;
    if (has('gaps')) loc.gaps = (loc0.gaps || 0) + 1;
    if (has('creaking')) loc.danger = loc0.danger + 3;
    if (v.floors && o.floors == null) oo.floors = v.floors;
    if (v.wMul !== 1 && o.w == null) oo.w = Math.round(loc0.w * v.wMul / 10) * 10;
    if (v.shape !== 'block') oo.shape = v.shape;
    if (o.dark == null) oo.dark = v.dark + (has('blackout') ? 0.03 : 0) + (has('quiet') ? 0.03 : 0) - (has('lamplit') ? 0.04 : 0);
    if (has('blackout')) oo.blackout = true;
    if (oo.cont == null) oo.cont = loc0.cont + (has('untouched') ? 2 : 0) - (has('ransacked') ? 1 : 0);
    if (has('patrolled')) oo.extraNpc = num(oo.extraNpc) + 1;
    if (has('quiet')) oo.extraNpc = num(oo.extraNpc) - 1;
    LOCS[id] = loc; let L;
    try { L = build0(id, seed, oo); } finally { LOCS[id] = loc0; }
    // conditions that act on the finished level
    const r = new RNG(((seed | 0) ^ 0x5eed) >>> 0), nF = L.floors.length, Gf = nF - 1, w = L.w || oo.w || loc0.w, fl = f => L.floors[f];
    const spot = (f, a, b) => { const q = fl(f); a = Math.max(a, q.x0 + 50); b = Math.min(b, q.x1 - 50); if (b <= a) return null; for (let k = 0; k < 30; k++) { const x = Math.round(r.r(a, b)); if (!L.objs.some(z => z.f === f && Math.abs(z.x - x) < 46) && !L.blockers.some(z => z.f === f && Math.abs(z.x - x) < 46) && !L.ladders.some(l => (l.fa === f && Math.abs(l.xa - x) < 50) || (l.fb === f && Math.abs(l.xb - x) < 50))) return x; } return null; };
    if (has('lamplit')) for (let f = 0; f < nF; f++) for (let x = fl(f).x0 + 160; x < fl(f).x1 - 80; x += 300 + r.i(0, 120)) L.lights.push({ x, f, r: 130, flick: false, bulb: true });
    if (has('barricaded')) { for (const b of L.blockers) if (b.type === 'door' && r.chance(0.45)) b.locked = true; for (let k = 0; k < nF; k++) { const f = r.i(0, nF - 1), x = spot(f, 300, w - 200); if (x != null) L.blockers.push({ type: 'door', x, f, open: false, locked: r.chance(0.5) }); } }
    if (has('ransacked')) { for (const c of L.conts || []) if (!c.story && c.items.length > 1 && r.chance(0.5)) c.items.pop(); for (let k = 0; k < nF + 1; k++) { const f = r.i(0, nF - 1), x = spot(f, 200, w - 80); if (x != null) L.objs.push({ type: 'hide', kind: 'rubble', x, f }); } }
    if (has('untouched')) { for (const c of L.conts || []) if (r.chance(0.6)) c.items.push(r.w(lt)); L.npcSpec.push(guard(L, r, Gf > 0 ? r.i(0, Gf - 1) : 0, 'patrol')); }
    if (has('squatters')) { const x = spot(Gf, w * 0.35, w * 0.8); if (x != null) { L.objs.push({ type: 'firebarrel', x, f: Gf, lit: true, camp: true }); L.lights.push({ x, f: Gf, r: 150, flick: true, bulb: false }); for (let k = 0; k < 2; k++) L.npcSpec.push({ type: 'civ', x: x + (k ? 70 : -70), f: Gf, p0: x - 140, p1: x + 140 }); } }
    if (has('dogs')) for (let k = 0; k < 2; k++) L.npcSpec.push(guard(L, r, Gf, 'dog'));
    if (has('patrolled')) L.npcSpec.push(guard(L, r, r.i(0, Gf), 'patrol'));
    if (has('fog')) L.fog = true;
    if (has('cluttered')) for (let f = 0; f < nF; f++) for (let k = 0; k < 2; k++) { const x = spot(f, 200, w - 80); if (x != null) L.objs.push({ type: 'hide', kind: r.pick(['wardrobe', 'rubble', 'stairs']), x, f }); }
    if (has('stairs')) { for (const l of L.ladders) if (l.stairs && r.chance(0.6)) { l.stairs = false; l.xa = l.xb; } }
    if (has('storeroom')) { const f = r.i(0, Gf), x = spot(f, w * 0.45, w - 120); if (x != null) { L.blockers.push({ type: 'door', x: x - 46, f, open: false, locked: true }); L.objs.push({ type: 'cont', kind: 'locker', x, f, items: [r.w(lt), r.w(lt), r.w(lt), loc0.guarantee], rich: true }); } }
    if (has('tracks')) { const f = r.i(0, Gf), x = spot(f, w * 0.4, w - 80); if (x != null) L.objs.push({ type: 'crate', x, f }); }
    L.variant = v; L.variantName = variantName(v); L.name = loc0.n;
    return L;
  };
  function guard(L, r, f, type) { const q = L.floors[f], w = q.x1 - q.x0, x = Math.round(q.x0 + w * r.r(0.35, 0.9)), span = r.i(120, 220); return { type, x, f, p0: Math.max(q.x0 + 30, x - span), p1: Math.min(q.x1 - 30, x + span) }; }
  // a squatters' fire barrel: warm your hands, nothing to do with the one at home
  const fb = OBJDEF.firebarrel.act;
  OBJDEF.firebarrel.act = function (w, s, o) { if (o && o.camp) return { label: 'Warm your hands by their fire', hold: 1.2, fn() { s.cold = clamp(num(s.cold) + 10, 0, 100); s.addMorale(1, true); } }; return fb.apply(this, arguments); };
  // fog: everyone sees less
  const enter = SortieScene.prototype.enter;
  SortieScene.prototype.enter = function (p) {
    enter.call(this, p); const L = this.w && this.w.L; if (!L || !L.variant || p.jail) return;
    if (L.fog) { this.w.run.mods = Object.assign({}, this.w.run.mods); this._fogMod = true; this.w.run.mods.fog = true; }
    const v = L.variant, dsc = v.conds.map(c => SITE_CONDS[c].d).join(' ');
    const short = v.conds.length ? v.conds.map(c => SITE_CONDS[c].n).join(', ') : (SITE_SHAPES[v.label] || {}).n;
    setTimeout(() => { if (Game.scene === this && !this.over) Game.banner(L.name + ': ' + short, 'star', 5); }, 900);
    setTimeout(() => { if (Game.scene === this && !this.over) Game.note('Tonight: ' + L.variantName + '. ' + dsc, 8); }, 7200);
  };
  const exit = SortieScene.prototype.exit;
  SortieScene.prototype.exit = function () { if (this._fogMod && this.w && this.w.run.mods) delete this.w.run.mods.fog; if (exit) return exit.apply(this, arguments); };
})();

function hookVariety() {
  const si = settingsItems;
  settingsItems = function () {
    const a = si.apply(this, arguments), s = Save.s;
    a.push({ type: 'toggle', label: 'Site variety', get: () => s.variety !== false, set: v => { s.variety = v; Save.write(); }, sub: 'Each night out, the place is a different version: its shape, condition, loot and light. Off: the sites as they were before 2.0.' });
    return a;
  };
}
if (DEBUG) window.__variety = { siteVariant, variantName, SITE_SHAPES, SITE_CONDS, SITE_THEMES, build: (a, b, c) => buildSite(a, b, c) };
