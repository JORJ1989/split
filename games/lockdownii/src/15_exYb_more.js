/* Double the variety (v2.3.1): nineteen more places (thirty-eight in all), eighteen more site conditions (thirty-six),
   and seven more loot themes (fourteen). They plug into the same site-variety system as the first set. */
(function () {
  const N = {
    bookshop: { n: 'Corner Bookshop', d: 'Paper on every shelf. It burns, and it also keeps people company.', w: 1800, floors: 3, danger: 1, dark: 0.84, cont: 9, loot: { book: 6, candle: 2, cloth: 1, matches: 2, wood: 2 }, npcs: ['civ'], guarantee: 'book', bg: 'shop' },
    florist: { n: 'The Florist', d: 'Dry stems, cold water buckets, a ribbon on every nail.', w: 1700, floors: 3, danger: 1, dark: 0.82, cont: 8, loot: { herbs: 5, water: 3, cloth: 2, bottle: 3, matches: 1 }, npcs: ['civ', 'dog'], guarantee: 'herbs', bg: 'shop' },
    tailor: { n: 'Tailor and Alterations', d: 'Racks of coats nobody collected. Pins in the floorboards.', w: 1900, floors: 3, danger: 1, dark: 0.84, cont: 8, loot: { cloth: 6, coat: 3, matches: 1, can: 1 }, npcs: ['civ'], guarantee: 'cloth', bg: 'shop' },
    pub: { n: 'The Drowned Lamb', d: 'A pub with one lamp lit and nobody admitting to it.', w: 2100, floors: 3, danger: 2, dark: 0.8, cont: 9, loot: { can: 3, raw: 2, bottle: 4, matches: 3, candle: 2, water: 1 }, npcs: ['scav', 'civ', 'dog'], guarantee: 'bottle', bg: 'hall' },
    barber: { n: 'Barbershop', d: 'Mirrors, towels and a shelf of tonic nobody should drink.', w: 1700, floors: 3, danger: 1, dark: 0.84, cont: 8, loot: { cloth: 4, bottle: 3, water: 2, herbs: 2, matches: 1 }, npcs: ['civ'], guarantee: 'cloth', bg: 'shop' },
    gym: { n: 'Riverside Gym', d: 'Rope, mats and the smell of old effort. The lockers still have things in them.', w: 2500, floors: 3, danger: 2, dark: 0.85, cont: 10, loot: { cloth: 3, water: 3, can: 2, coat: 2, bandage: 2, battery: 1 }, npcs: ['patrol', 'civ'], guarantee: 'water', bg: 'hall' },
    pool: { n: 'Municipal Pool', d: 'Drained and echoing. Tiles ring under every step.', w: 2700, floors: 3, danger: 3, dark: 0.88, cont: 9, loot: { cloth: 3, bottle: 3, parts: 3, can: 1, dirty: 2, battery: 1 }, npcs: ['scav', 'dog'], guarantee: 'parts', water: true, bg: 'tunnel' },
    observatory: { n: 'The Observatory', d: 'A dome on a hill. It sees everything, and so can whoever is inside it.', w: 2300, floors: 4, danger: 3, dark: 0.9, cont: 9, loot: { battery: 4, parts: 3, book: 2, candle: 2, cloth: 2 }, npcs: ['patrol', 'civ'], guarantee: 'battery', snipers: 1, bg: 'nave' },
    lighthouse: { n: 'The Old Lighthouse', d: 'A spiral stair, a dead lamp, and the best view of the front line.', w: 2000, floors: 4, danger: 4, dark: 0.9, cont: 8, loot: { fuel: 4, battery: 3, candle: 3, cloth: 2, can: 2 }, npcs: ['patrol'], guarantee: 'fuel', snipers: 2, bg: 'nave' },
    ferry: { n: 'Ferry Terminal', d: 'Timetables for boats that are not coming. Chains in the water.', w: 2900, floors: 3, danger: 3, dark: 0.84, cont: 11, loot: { fuel: 3, parts: 3, can: 3, wood: 3, coat: 2, bottle: 2 }, npcs: ['scav', 'patrol', 'dog'], guarantee: 'fuel', snipers: 1, bg: 'open' },
    ropeworks: { n: 'The Ropeworks', d: 'Coils to the ceiling. Everything you would want to tie or climb.', w: 2600, floors: 3, danger: 2, dark: 0.85, cont: 10, loot: { cloth: 4, wood: 3, parts: 2, fuel: 2, can: 1 }, npcs: ['scav', 'civ'], guarantee: 'cloth', gaps: 1, bg: 'hall' },
    brewery: { n: 'Old Brewery', d: 'Copper vats the size of rooms. The cellars go down further than they should.', w: 3000, floors: 4, danger: 3, dark: 0.88, cont: 12, loot: { bottle: 5, can: 3, water: 3, wood: 3, fuel: 2, parts: 2 }, npcs: ['scav', 'scav', 'dog'], guarantee: 'bottle', water: true, bg: 'tunnel' },
    cannery: { n: 'The Cannery', d: 'Rusted conveyors, a few forgotten pallets, and a rumour about tins.', w: 3000, floors: 3, danger: 3, dark: 0.85, cont: 12, loot: { can: 7, raw: 2, parts: 3, bottle: 2, fuel: 1 }, npcs: ['scav', 'patrol', 'dog'], guarantee: 'can', bg: 'hall' },
    theatre: { n: 'Grand Theatre', d: 'Velvet, ropes and trapdoors. Everyone hides better here.', w: 2800, floors: 4, danger: 2, dark: 0.9, cont: 11, loot: { cloth: 5, candle: 3, coat: 2, toy: 2, battery: 2, book: 1 }, npcs: ['civ', 'patrol'], guarantee: 'cloth', gaps: 1, bg: 'nave' },
    courthouse: { n: 'The Courthouse', d: 'Marble, records and a cellar of confiscated things.', w: 3000, floors: 4, danger: 4, dark: 0.86, cont: 11, loot: { book: 3, can: 3, meds: 2, battery: 2, cloth: 2, matches: 2 }, npcs: ['patrol', 'patrol', 'civ'], guarantee: 'can', bg: 'hall' },
    crypt: { n: 'Chapel Undercroft', d: 'Cold stone, old candles, and a door that was never meant to be opened.', w: 2200, floors: 3, danger: 3, dark: 0.92, cont: 8, loot: { candle: 6, matches: 3, herbs: 2, cloth: 2, book: 1 }, npcs: ['civ', 'dog'], guarantee: 'candle', bg: 'tunnel' },
    roofgardens: { n: 'Rooftop Gardens', d: 'Planters, wind and lanterns. A neighbour\'s secret, in plain sight.', w: 2400, floors: 3, danger: 2, dark: 0.78, cont: 9, loot: { herbs: 4, raw: 4, water: 3, wood: 2, bottle: 2 }, npcs: ['civ', 'dog'], guarantee: 'raw', snipers: 1, bg: 'open' },
    signalbox: { n: 'The Signal Box', d: 'Levers, lamps and a long-dead timetable. The batteries are not all dead.', w: 1900, floors: 3, danger: 3, dark: 0.88, cont: 8, loot: { battery: 4, parts: 4, fuel: 2, wood: 1, can: 1 }, npcs: ['patrol', 'scav'], guarantee: 'battery', bg: 'tunnel' },
    bunkerhall: { n: 'The Civic Shelter', d: 'Concrete, bunks and a shelf of ration tins. Whoever left, left in a hurry.', w: 2600, floors: 3, danger: 4, dark: 0.9, cont: 11, loot: { can: 5, water: 3, bandage: 3, meds: 2, battery: 2, cloth: 2 }, npcs: ['patrol', 'patrol', 'dog'], guarantee: 'can', bg: 'tunnel' }
  };
  for (const id in N) { if (!LOCS[id]) LOCS[id] = N[id]; if (LOC_ORDER.indexOf(id) < 0) LOC_ORDER.push(id); }

  Object.assign(SITE_CONDS, {
    bountiful: { n: 'Bountiful', d: 'More cupboards than usual, and most of them closed.' },
    sparse: { n: 'Sparse', d: 'Less on the shelves, and more places to hide.' },
    dim: { n: 'Dim', d: 'Darker than it should be. Your lamp matters.' },
    moonlit: { n: 'Moonlit', d: 'Cold light through every window. You can see, and so can they.' },
    twoguards: { n: 'Two patrols', d: 'A second patrol covers the first one\'s gaps.' },
    strays: { n: 'Strays', d: 'A dog sleeps near the door. A light sleeper.' },
    sentry: { n: 'Rooftop sentry', d: 'Someone watches from the top floor.' },
    lockedup: { n: 'Locked up', d: 'Most doors are shut tight. Bring patience.' },
    hidey: { n: 'Hiding places', d: 'A spare wardrobe or heap of rubble on every floor.' },
    crates: { n: 'Spare crates', d: 'Two crates were left in the open.' },
    openlocker: { n: 'Open locker', d: 'A locker has been left open, with a few things inside.' },
    firelit: { n: 'Warm corner', d: 'Someone left a fire barrel burning. Nobody is here.' },
    snipernest: { n: 'Sniper nest', d: 'A rifle covers the stairs. The room it guards is full.' },
    treasure: { n: 'A locked cache', d: 'A small locked locker with something good in it.' },
    wideopen: { n: 'Wide open', d: 'Doors hang off their hinges. Easy to move, easy to be seen.' },
    scrapheap: { n: 'Scrap heap', d: 'A pile of broken things that hide a person, and sometimes some parts.' }
  });
  Object.assign(SITE_CLASH, { dim: ['moonlit', 'lamplit'], moonlit: ['dim', 'blackout'], bountiful: ['sparse', 'ransacked'], sparse: ['bountiful', 'untouched'], lockedup: ['wideopen', 'barricaded'], wideopen: ['lockedup'], twoguards: ['quiet'] });
  Object.assign(SITE_THEMES, {
    fabric: { n: 'cloth and clothes', items: ['cloth', 'coat'] }, light: { n: 'light', items: ['candle', 'matches', 'battery'] },
    kitchen: { n: 'kitchen goods', items: ['pan', 'can', 'raw', 'water', 'herbs', 'tea', 'egg'] }, reading: { n: 'books', items: ['book', 'candle', 'toy'] },
    warmth: { n: 'warmth', items: ['coat', 'wood', 'fuel', 'cloth', 'matches'] }, clean: { n: 'clean water', items: ['water', 'bottle', 'herbs'] },
    junk: { n: 'junk and scrap', items: ['parts', 'bottle', 'pan', 'battery', 'cloth'] }
  });

  const inner = buildSite;
  buildSite = function (id, seed, o) {
    o = o || {}; const loc0 = LOCS[id];
    if (!loc0 || id === 'lockup' || o.noVariety || (Save.data && Save.s.variety === false)) return inner(id, seed, o);
    const v = siteVariant(id, seed, o), has = c => v.conds.indexOf(c) >= 0, oo = Object.assign({}, o);
    if (has('bountiful')) oo.cont = (oo.cont != null ? oo.cont : loc0.cont) + 3;
    if (has('sparse')) oo.cont = Math.max(4, (oo.cont != null ? oo.cont : loc0.cont) - 2);
    if (oo.dark == null && (has('dim') || has('moonlit'))) oo.dark = clamp(v.dark + (has('dim') ? 0.05 : -0.07), 0.7, 0.94);
    if (has('twoguards')) oo.extraNpc = num(oo.extraNpc) + 2;
    const L = inner(id, seed, oo); if (!L || !L.variant || !L.floors) return L;
    const r = new RNG(((seed | 0) ^ 0x2e7a) >>> 0), nF = L.floors.length, Gf = nF - 1, w = L.w || loc0.w, fl = f => L.floors[f], lt = loc0.loot;
    const spot = (f, a, b) => { const q = fl(f); a = Math.max(a, q.x0 + 50); b = Math.min(b, q.x1 - 50); if (b <= a) return null; for (let k = 0; k < 30; k++) { const x = Math.round(r.r(a, b)); if (!L.objs.some(z => z.f === f && Math.abs(z.x - x) < 46) && !L.blockers.some(z => z.f === f && Math.abs(z.x - x) < 46) && !L.ladders.some(l => (l.fa === f && Math.abs(l.xa - x) < 50) || (l.fb === f && Math.abs(l.xb - x) < 50))) return x; } return null; };
    const guard = (f, type) => { const q = fl(f), ww = q.x1 - q.x0, x = Math.round(q.x0 + ww * r.r(0.35, 0.9)), span = r.i(120, 220); return { type, x, f, p0: Math.max(q.x0 + 30, x - span), p1: Math.min(q.x1 - 30, x + span) }; };
    const hide = (f, kinds) => { const x = spot(f, 200, w - 80); if (x != null) L.objs.push({ type: 'hide', kind: r.pick(kinds), x, f }); };
    if (has('moonlit')) for (let f = 0; f < nF; f++) for (let x = fl(f).x0 + 200; x < fl(f).x1 - 100; x += 380 + r.i(0, 140)) L.lights.push({ x, f, r: 110, flick: false, bulb: false });
    if (has('twoguards')) L.npcSpec.push(guard(r.i(0, Gf), 'patrol'));
    if (has('strays')) L.npcSpec.push(guard(Gf, 'dog'));
    if (has('sentry')) L.npcSpec.push(guard(0, 'patrol'));
    if (has('lockedup')) for (const b of L.blockers) if (b.type === 'door' && r.chance(0.7)) b.locked = true;
    if (has('wideopen')) for (const b of L.blockers) if (b.type === 'door') { b.locked = false; b.open = true; }
    if (has('hidey')) for (let f = 0; f < nF; f++) hide(f, ['wardrobe', 'rubble']);
    if (has('sparse')) for (let k = 0; k < 3; k++) hide(r.i(0, Gf), ['wardrobe', 'rubble', 'stairs']);
    if (has('crates')) for (let k = 0; k < 2; k++) { const f = r.i(0, Gf), x = spot(f, 200, w - 80); if (x != null) L.objs.push({ type: 'crate', x, f }); }
    if (has('openlocker')) { const f = r.i(0, Gf), x = spot(f, 250, w - 100); if (x != null) L.objs.push({ type: 'cont', kind: 'locker', x, f, items: [r.w(lt), r.w(lt)] }); }
    if (has('treasure')) { const f = r.i(0, Gf), x = spot(f, w * 0.4, w - 120); if (x != null) { L.blockers.push({ type: 'door', x: x - 46, f, open: false, locked: true }); L.objs.push({ type: 'cont', kind: 'locker', x, f, items: [r.w(lt), r.w(lt), loc0.guarantee, loc0.guarantee], rich: true }); } }
    if (has('firelit')) { const x = spot(Gf, w * 0.2, w * 0.7); if (x != null) { L.objs.push({ type: 'firebarrel', x, f: Gf, lit: true, camp: true }); L.lights.push({ x, f: Gf, r: 150, flick: true, bulb: false }); } }
    if (has('snipernest')) { const f = Gf, x = spot(f, w * 0.5, w - 120); if (x != null) L.objs.push({ type: 'cont', kind: 'locker', x, f, items: [r.w(lt), r.w(lt), r.w(lt)], rich: true }); L.npcSpec.push(guard(0, 'patrol')); }
    if (has('scrapheap')) for (let f = 0; f < nF; f++) hide(f, ['rubble']);
    L.variant = v; L.variantName = variantName(v);
    return L;
  };
})();
