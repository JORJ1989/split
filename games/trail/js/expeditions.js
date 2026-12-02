// Expedition catalog: thousands of start-maps generated from the OSM index, grouped into categories.
// An expedition = where you start, what you must reach, the conditions (time, weather, supplies) and the rewards.

export const CATS = [
  { id: 'trail', name: 'Classic Trails', icon: '🥾', blurb: 'Walk a named trail from its trailhead.' },
  { id: 'summit', name: 'Summit Pushes', icon: '⛰', blurb: 'Climb to a named summit.' },
  { id: 'dawn', name: 'Dawn Patrol', icon: '🌅', blurb: 'Start at first light and top out before the clouds build.' },
  { id: 'view', name: 'Lookout Quests', icon: '🔭', blurb: 'Reach a scenic viewpoint.' },
  { id: 'falls', name: 'Waterfall Chasers', icon: '💧', blurb: 'Find a waterfall.' },
  { id: 'beach', name: 'Beach Walks', icon: '🏖', blurb: 'Walk to a beach.' },
  { id: 'hidden', name: 'Hidden Places', icon: '🗿', blurb: 'Caves, craters, heritage sites and lighthouses.' },
  { id: 'spring', name: 'Spring Runs', icon: '🚰', blurb: 'You are dry. Find water before you collapse.' },
  { id: 'camp', name: 'Camp to Camp', icon: '⛺', blurb: 'Reach a campsite or shelter for the night.' },
  { id: 'night', name: 'Night Hikes', icon: '🌙', blurb: 'Hike after dark with your headlamp.' },
  { id: 'storm', name: 'Storm Chasers', icon: '⛈', blurb: 'Heavy rain and wind. Slippery ground.' },
  { id: 'long', name: 'Marathons', icon: '🏁', blurb: 'Very long trails with a time limit.' },
];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function buildCatalog(index) {
  const out = [];
  // access points: places a hiker can plausibly start from
  const access = [];
  index.trails.forEach((t, i) => { if (t.len > 300) access.push({ x: t.x, y: t.y, isl: t.isl, name: t.name, kind: 't', i }); });
  index.pois.forEach((p, i) => { if (p[0] === 'trailhead' || p[0] === 'camp' || p[0] === 'shelter') access.push({ x: p[1], y: p[2], isl: p[5], name: p[3] || p[0], kind: 'p', i }); });
  const grid = new Map(), K = 2000;
  for (const a of access) { const k = Math.floor(a.x / K) + ',' + Math.floor(a.y / K); (grid.get(k) || grid.set(k, []).get(k)).push(a); }
  const near = (x, y, isl, lo, hi, want) => {
    let best = null, bs = 1e18;
    const r = Math.ceil(hi / K);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const l = grid.get((Math.floor(x / K) + dx) + ',' + (Math.floor(y / K) + dy)); if (!l) continue;
      for (const a of l) {
        if (a.isl !== isl) continue;
        const d = Math.hypot(a.x - x, a.y - y); if (d < lo || d > hi) continue;
        const s = Math.abs(d - want); if (s < bs) { bs = s; best = a; }
      }
    }
    return best;
  };
  let uid = 0;
  const add = (e) => { e.id = e.cat + ':' + (e.key ?? uid++); out.push(e); return e; };
  const fmtH = (h) => h < 1 ? Math.round(h * 60) + ' min' : (h < 10 ? h.toFixed(1) : Math.round(h)) + ' h';
  const nm = (p, fallback) => p[3] || fallback;

  // ---- trails: classic, dawn/night/storm variants, marathons
  index.trails.forEach((t, i) => {
    if (t.len < 600 || (t.road > 600 && !/trail/i.test(t.name)) || /\b(road|rd|street|st|highway|hwy|avenue|ave|drive|dr|lane|ln)\b/i.test(t.name) && !/trail/i.test(t.name)) return;
    const gain = Math.round(t.hmax - t.hmin), diff = gain > 900 || t.len > 14000 ? 3 : gain > 350 || t.len > 6000 ? 2 : 1;
    const base = { isl: t.isl, sx: t.x, sy: t.y, trail: i, goalName: t.name, ele: t.hmax, gain, len: t.len, diff, tname: t.name };
    const par = Math.max(0.5, t.len * 0.6 / 3800 + gain / 500);   // game hours to finish 60% of it
    add({ ...base, key: i, cat: 'trail', title: t.name, sub: `${(t.len / 1000).toFixed(1)} km · ${gain.toLocaleString()} m climbing`, hour: 8, par, xp: 60 + diff * 40 });
    if (t.len > 1500) {
      add({ ...base, key: 'n' + i, cat: 'night', title: `Night: ${t.name}`, sub: `Dusk start · headlamp · ${(t.len / 1000).toFixed(1)} km`, hour: 19.3, lamp: true, par: par * 1.3, xp: 90 + diff * 50, mod: ['Night', 'Lamp'] });
      add({ ...base, key: 's' + i, cat: 'storm', title: `Storm: ${t.name}`, sub: `Heavy rain and wind · ${(t.len / 1000).toFixed(1)} km`, hour: 11, storm: 0.95, par: par * 1.4, xp: 90 + diff * 50, mod: ['Storm'] });
    }
    if (t.len > 9000) add({ ...base, key: 'm' + i, cat: 'long', title: `Marathon: ${t.name}`, sub: `${(t.len / 1000).toFixed(0)} km · must finish in ${Math.round(par * 1.6)} h`, hour: 6.2, limit: par * 1.6, par: par * 1.15, xp: 200 + diff * 80, mod: ['Time limit'] });
  });

  // ---- goal-based quests from points of interest
  const quest = (cat, p, i, o) => {
    const isl = p[5], gx = p[1], gy = p[2];
    const a = near(gx, gy, isl, o.lo || 300, o.hi || 9000, o.want || 2600); if (!a) return null;
    const d = dist([a.x, a.y], [gx, gy]);
    return add({ cat, key: i, isl, sx: a.x, sy: a.y, gx, gy, gr: o.gr, goalName: o.name, ele: p[4], diff: o.diff ?? (d > 5000 ? 3 : d > 2500 ? 2 : 1), hour: o.hour ?? 8, par: Math.max(0.4, d * 1.35 / 3800), poi: i,
      title: o.title, sub: o.sub ? o.sub(d) : `${(d / 1000).toFixed(1)} km from ${a.name}`, xp: o.xp, lamp: !!o.lamp, supplies: o.supplies, mod: o.mod, startName: a.name });
  };
  index.pois.forEach((p, i) => {
    const k = p[0], name = p[3];
    if (k === 'peak' && name && p[4] > 300) {
      quest('summit', p, i, { name, title: `Summit: ${name}`, gr: 60, xp: 80 + Math.min(200, p[4] / 15), sub: (d) => `${Math.round(p[4]).toLocaleString()} m · ${(d / 1000).toFixed(1)} km walk` });
      if (p[4] > 800) quest('dawn', p, 'd' + i, { name, title: `Dawn: ${name}`, hour: 5.6, gr: 60, xp: 120 + Math.min(200, p[4] / 12), lamp: true, mod: ['Pre-dawn'], sub: (d) => `${Math.round(p[4]).toLocaleString()} m · start before sunrise` });
    } else if (k === 'view') quest('view', p, i, { name: nm(p, 'Viewpoint'), title: nm(p, 'Viewpoint') === 'Viewpoint' ? 'Unnamed viewpoint' : `Lookout: ${name}`, gr: 55, xp: 70 });
    else if (k === 'waterfall') quest('falls', p, i, { name: nm(p, 'Waterfall'), title: name ? `Falls: ${name}` : 'Unnamed waterfall', gr: 90, xp: 90 });
    else if (k === 'beach') quest('beach', p, i, { name: nm(p, 'Beach'), title: name ? `Beach: ${name}` : 'Unnamed beach', gr: 140, xp: 60, hi: 12000, want: 3500 });
    else if (['cave', 'heritage', 'volcano', 'lighthouse'].includes(k)) quest('hidden', p, i, { name: nm(p, k), title: `${{ cave: 'Cave', heritage: 'Heritage', volcano: 'Crater', lighthouse: 'Lighthouse' }[k]}: ${name || 'unnamed'}`, gr: k === 'volcano' ? 220 : 50, xp: k === 'volcano' ? 160 : 100 });
    else if (k === 'spring' || k === 'water') quest('spring', p, i, { name: nm(p, 'Spring'), title: name ? `Dry: ${name}` : 'Find the spring', gr: 25, xp: 110, hour: 12.3, supplies: 'dry', mod: ['No water', 'Midday heat'], sub: (d) => `Bone dry · ${(d / 1000).toFixed(1)} km to water` });
    else if (k === 'camp' || k === 'shelter') quest('camp', p, i, { name: nm(p, k === 'camp' ? 'Campsite' : 'Shelter'), title: name ? `${k === 'camp' ? 'Camp' : 'Shelter'}: ${name}` : (k === 'camp' ? 'Reach the campsite' : 'Reach the shelter'), gr: 40, xp: 80, hour: 15.2, mod: ['Before dark'], sub: (d) => `Arrive before dark · ${(d / 1000).toFixed(1)} km` });
  });
  out.forEach((e, n) => { e.n = n; e.search = (e.title + ' ' + (e.goalName || '') + ' ' + (e.startName || '') + ' ' + e.cat).toLowerCase(); });
  return out;
}

// three deterministic "daily" picks for a calendar day
export function dailyPicks(catalog, dayKey) {
  let h = 2166136261 >>> 0; for (const c of String(dayKey)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0, (h >>> 8) / 16777216);
  const pools = [['summit', 'dawn'], ['falls', 'view', 'beach'], ['storm', 'night', 'spring', 'long']];
  return pools.map(p => { const l = catalog.filter(e => p.includes(e.cat) && e.diff <= 3); return l[Math.floor(rnd() * l.length)]; }).filter(Boolean);
}
