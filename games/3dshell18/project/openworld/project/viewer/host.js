// Where worlds come from: the `play` server (search and warp anywhere) or an offline file
// with a fixed set of baked worlds. Both give the viewer the same interface.
// (Keep imports out of this file: the single-file exporter inlines it.)

const HOME_KEY = 'osm-city-home';
const ARRIVE_KEY = 'osm-city-arrive';

const store = {
  get(area, key) { try { return JSON.parse(globalThis[area].getItem(key)); } catch { return null; } },
  set(area, key, value) { try { globalThis[area].setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
  drop(area, key) { try { globalThis[area].removeItem(key); } catch { /* storage unavailable */ } },
};

/** Where to stand after a warp; consumed once. */
function takeArrival(world) {
  const a = store.get('sessionStorage', ARRIVE_KEY);
  store.drop('sessionStorage', ARRIVE_KEY);
  return a && a.world === world ? a : null;
}

function baseHost({ mode, world, read, home, go }) {
  // A home the player saved belongs to one default home; forget it if the default changed.
  const saved0 = store.get('localStorage', HOME_KEY);
  if (saved0 && saved0.base !== home.world) store.drop('localStorage', HOME_KEY);
  const saved = store.get('localStorage', HOME_KEY);
  return {
    mode,
    world,
    read: (path) => read(`${world}/${path}`),
    arrival: takeArrival(world),
    /** Saved home if any, else the default. {world, name, lat, lon, x?, z?} */
    home: () => store.get('localStorage', HOME_KEY) ?? saved ?? home,
    setHome(info) { store.set('localStorage', HOME_KEY, { ...info, world, base: home.world }); },
    defaultHome: home,
    clearHome() { store.drop('localStorage', HOME_KEY); },
    /** Load another world and stand at (x, z) there. */
    enter(target, { x = null, z = null, play = false } = {}) {
      store.set('sessionStorage', ARRIVE_KEY, { world: target, x, z, play });
      go(target);
    },
  };
}

export async function serverHost() {
  const config = await (await fetch('./api/config')).json();
  const params = new URLSearchParams(location.search);
  const saved = store.get('localStorage', HOME_KEY);
  const world = params.get('world') || saved?.world || config.home.id;
  const host = baseHost({
    mode: 'server',
    world,
    home: { world: config.home.id, name: config.home.name, label: config.home.label, lat: config.home.lat, lon: config.home.lon },
    read: async (path) => {
      const res = await fetch(`./worlds/${path}`);
      if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
      return res.arrayBuffer();
    },
    go: (target) => { location.href = `./?world=${encodeURIComponent(target)}`; },
  });
  host.states = config.states;
  host.categories = async () => (await fetch('./api/categories')).json();
  host.browse = async (group, state, q = '', offset = 0) => (await fetch(`./api/browse?group=${group}&state=${encodeURIComponent(state)}&q=${encodeURIComponent(q)}&offset=${offset}`)).json();
  host.search = async (q) => (await (await fetch(`./api/places?q=${encodeURIComponent(q)}`)).json());
  /** Bake (if needed) the area around a point, reporting progress, then go there. */
  host.warp = async ({ lat, lon, name, x = null, z = null, play = false }, progress = () => {}) => {
    const ask = await (await fetch(`./api/warp?lat=${lat}&lon=${lon}&name=${encodeURIComponent(name ?? '')}`)).json();
    if (ask.error) throw new Error(ask.error);
    for (let status = ask; status.status !== 'ready';) {
      if (status.status === 'failed') throw new Error(status.message);
      progress(status.status === 'queued' ? 'Waiting for another area…' : `Building ${name || 'area'}: ${status.message}`);
      await new Promise((r) => setTimeout(r, 700));
      status = await (await fetch(`./api/status?id=${encodeURIComponent(ask.id)}`)).json();
    }
    host.enter(ask.id, { x, z, play });
  };
  // A home saved in another server's cache would not exist here.
  return host;
}

/** worlds: [{id, name, lat, lon}], the first being the default home. */
export function offlineHost(worlds, read) {
  const known = new Set(worlds.map((w) => w.id));
  const saved = store.get('localStorage', HOME_KEY);
  const fromHash = location.hash.slice(1);
  const homeWorld = saved && known.has(saved.world) ? saved.world : worlds[0].id;
  const world = known.has(fromHash) ? fromHash : homeWorld;
  const host = baseHost({
    mode: 'offline',
    world,
    home: { world: worlds[0].id, name: worlds[0].name, lat: worlds[0].lat, lon: worlds[0].lon },
    read,
    go: (target) => { location.hash = target; location.reload(); },
  });
  host.worlds = worlds;
  host.search = async (q) => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return worlds.filter((w) => words.every((x) => w.name.toLowerCase().includes(x)))
      .map((w) => ({ name: w.name, kind: 'area', label: 'included', lat: w.lat, lon: w.lon, world: w.id }));
  };
  host.warp = async ({ world: target, lat, lon, x = null, z = null, play = false }) => {
    const match = target ?? worlds.find((w) => Math.abs(w.lat - lat) < 1e-6 && Math.abs(w.lon - lon) < 1e-6)?.id;
    if (!match) throw new Error('This offline copy only includes the areas listed. Run "node cli.js play" to go anywhere.');
    host.enter(match, { x, z, play });
  };
  return host;
}
