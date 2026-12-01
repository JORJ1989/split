/* More places to go (v2.3). Eleven new sites join the eight originals, and every new game rolls its own order in which
   they appear on the map (easy places first, but never the same three every time). Each site also reshuffles every time
   you walk in, so the same name on the same day still gives a different building, loot and hiding places. */
(function () {
  const N = {
    bakery: { n: 'Salt Street Bakery', d: 'Cold ovens, flour dust, and a smell that has outlasted the bread.', w: 1900, floors: 3, danger: 1, dark: 0.82, cont: 9, loot: { can: 3, raw: 4, water: 3, matches: 2, pan: 2, cloth: 1, bottle: 2 }, npcs: ['civ', 'dog'], guarantee: 'raw', bg: 'shop' },
    laundromat: { n: 'The Laundromat', d: 'Rows of dead machines. Somebody left a whole load behind.', w: 1800, floors: 3, danger: 1, dark: 0.84, cont: 8, loot: { cloth: 6, coat: 2, water: 2, matches: 1, bottle: 3, can: 1 }, npcs: ['civ'], guarantee: 'cloth', bg: 'shop' },
    library: { n: 'Municipal Library', d: 'Stacks that echo. Winnie would call it a sacred place.', w: 2400, floors: 4, danger: 2, dark: 0.86, cont: 10, loot: { book: 6, candle: 3, cloth: 2, wood: 3, matches: 2, toy: 1 }, npcs: ['patrol', 'civ'], guarantee: 'book', bg: 'hall' },
    garage: { n: 'Bus Garage', d: 'Pits, hoists and a smell of old diesel. Magpies like it too.', w: 2700, floors: 3, danger: 3, dark: 0.84, cont: 10, loot: { fuel: 6, parts: 5, battery: 3, wood: 2, can: 1 }, npcs: ['scav', 'dog'], guarantee: 'fuel', bg: 'hall' },
    clinic: { n: 'Night Clinic', d: 'A walk-in clinic with its blinds down. The shelves are not all empty.', w: 2000, floors: 3, danger: 3, dark: 0.85, cont: 9, loot: { meds: 4, bandage: 5, syrup: 3, herbs: 2, water: 2, cloth: 1 }, npcs: ['patrol', 'civ'], guarantee: 'bandage', bg: 'hall' },
    hotel: { n: 'Hotel Meridian', d: 'Forty rooms, one working lift shaft, and thick carpet that swallows footsteps.', w: 2900, floors: 5, danger: 2, dark: 0.85, cont: 13, loot: { cloth: 4, coat: 2, can: 3, candle: 3, book: 2, matches: 2, pan: 1 }, npcs: ['civ', 'scav'], guarantee: 'cloth', gaps: 1, bg: 'flats' },
    warehouse: { n: 'Dock Warehouse', d: 'Crates to the ceiling and gulls on the roof. A sniper likes the crane.', w: 3100, floors: 3, danger: 4, dark: 0.82, cont: 12, loot: { can: 5, raw: 3, wood: 4, fuel: 3, parts: 3, water: 2 }, npcs: ['scav', 'scav', 'dog'], guarantee: 'can', snipers: 1, bg: 'open' },
    cinema: { n: 'The Rialto Cinema', d: 'Velvet seats, a torn screen, and a projectionist\'s room nobody has opened.', w: 2300, floors: 4, danger: 2, dark: 0.9, cont: 9, loot: { cloth: 4, candle: 3, toy: 2, book: 2, battery: 3, matches: 1 }, npcs: ['civ', 'dog'], guarantee: 'candle', bg: 'nave' },
    firehouse: { n: 'Fire Station 4', d: 'The engine is gone. The hose tower and the locker room are not.', w: 2200, floors: 4, danger: 3, dark: 0.84, cont: 10, loot: { fuel: 3, water: 3, bandage: 3, battery: 2, coat: 2, can: 2, parts: 2 }, npcs: ['patrol', 'scav'], guarantee: 'water', bg: 'hall' },
    glasshouse: { n: 'Botanical Glasshouse', d: 'Cracked glass, overgrown beds, and a cold green quiet.', w: 2500, floors: 3, danger: 2, dark: 0.78, cont: 10, loot: { herbs: 6, raw: 3, water: 3, wood: 2, bottle: 2, tea: 1 }, npcs: ['civ', 'dog'], guarantee: 'herbs', gaps: 1, bg: 'open' },
    tramdepot: { n: 'Tram Depot', d: 'Dead trams in rows. Water on the pit floor and voices in the dark.', w: 2800, floors: 3, danger: 4, dark: 0.9, cont: 10, loot: { parts: 5, battery: 3, fuel: 3, can: 2, wood: 2, dirty: 2 }, npcs: ['scav', 'scav', 'dog'], guarantee: 'parts', water: true, bg: 'tunnel' }
  };
  for (const id in N) { if (!LOCS[id]) LOCS[id] = N[id]; if (LOC_ORDER.indexOf(id) < 0) LOC_ORDER.push(id); }
  // a fresh order of appearance for each run: easier places first, with jitter
  const create = Run.create;
  Run.create = function (mode, o) {
    const run = create.call(this, mode, o); if (!run || mode === 'story' || (o && o.sites && mode !== 'quick')) return run;
    const r = new RNG((run.seed ^ 0x51735) >>> 0);
    run.siteOrder = LOC_ORDER.filter(id => id !== 'lockup').map(id => [LOCS[id].danger + r.r(0, 1.9), id]).sort((a, b) => a[0] - b[0]).map(z => z[1]);
    run.sites = run.siteOrder.slice(0, mode === 'quick' ? 4 : 3); return run;
  };
})();
