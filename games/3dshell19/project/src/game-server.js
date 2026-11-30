// `play`: serves the game, a place search across every loaded state, and bakes any spot
// on demand so the player can warp anywhere. Worlds are cached on disk.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat, rm, rename } from 'node:fs/promises';
import { resolve, join, sep, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { OsmPbfReader } from './reader.js';
import { OsmXmlReader, isXml } from './osmxml.js';
import { bboxAround } from './extract.js';
import { bake } from './world/bake.js';
import { buildPlaceIndex, searchPlaces, browsePlaces, categories } from './places.js';

const VIEWER = resolve(fileURLToPath(new URL('../viewer/', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const STATES = { 'west-virginia': 'West Virginia', 'new-jersey': 'New Jersey', ohio: 'Ohio' };

export const worldId = (lat, lon) => `${lat.toFixed(3)}_${lon.toFixed(3)}`;

function labelFor(path) {
  const base = basename(path)
    .replace(/\.pbf$/i, '').replace(/\.osm$/i, '')
    .replace(/^[0-9a-f]{8}-(?=[a-z])/i, '')
    .replace(/(_osm)?(_+\d+_?)?$/i, '')
    .replace(/-\d{6}$/, '').replace(/-latest$/, '');
  return STATES[base] ?? base.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export class GameServer {
  constructor(pbfs, { cache = 'game-cache', home, homeName = 'Home base', homeLabel, radius = 1100, log = console.error } = {}) {
    if (!pbfs.length) throw new Error('play needs at least one .pbf file');
    const xml = pbfs.filter(isXml).map((p) => resolve(p));
    this.files = pbfs.filter((p) => !isXml(p)).map((path) => ({ path: resolve(path), label: labelFor(path), reader: new OsmPbfReader(resolve(path)) }));
    // All .osm exports are merged into one detailed map that wins wherever it covers the whole area.
    if (xml.length) this.files.unshift({ path: xml[0], paths: xml, label: 'Detailed OSM export', detail: true, reader: new OsmXmlReader(xml) });
    this.cache = resolve(cache);
    this.home = home ? { ...home, name: homeName, label: homeLabel ?? homeName } : null;
    this.radius = radius;
    this.log = log;
    this.jobs = new Map(); // id -> {status, message, promise}
    this.queue = Promise.resolve();
  }

  async start() {
    await mkdir(join(this.cache, 'worlds'), { recursive: true });
    for (const f of this.files) { await f.reader.open(); f.bbox = f.reader.header.bbox; }
    this.places = await this.loadPlaces();
    if (!this.home) { // default: the biggest city in the first file
      const best = this.places.filter((p) => p.label === this.files.find((f) => !f.detail).label).sort((a, b) => b.rank - a.rank || b.population - a.population)[0];
      this.home = { lat: best?.lat ?? 0, lon: best?.lon ?? 0, name: best?.name ?? 'Home base' };
    }
    this.log(`home base: ${this.home.name} (${this.home.lat}, ${this.home.lon})`);
    await this.request(this.home.lat, this.home.lon, this.home.name, { lat: this.home.lat, lon: this.home.lon, label: this.home.label }).promise;
  }

  async loadPlaces() {
    const stamps = await Promise.all(this.files.filter((f) => !f.detail).map(async (f) => { const s = await stat(f.path); return `${basename(f.path)}:${s.size}:${s.mtimeMs}`; }));
    const file = join(this.cache, 'places.json');
    const cached = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
    if (cached?.version === 2 && cached?.stamps?.join() === stamps.join()) return cached.places;
    const places = await buildPlaceIndex(this.files.filter((f) => !f.detail), { log: this.log });
    await writeFile(file, JSON.stringify({ version: 2, stamps, places }));
    return places;
  }

  /** Files whose header box holds the point, nearest centre first. */
  filesFor(lat, lon, box = null) {
    const inside = this.files.filter(({ bbox: b, reader }) => b && (reader.touches ? reader.touches(lat, lon) : lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon));
    const centre = ({ bbox: b }) => Math.hypot((b.minLat + b.maxLat) / 2 - lat, (b.minLon + b.maxLon) / 2 - lon);
    const whole = (f) => (f.reader.covers && box ? (f.reader.covers(box) ? 0 : 1) : 0);
    // A detailed export that covers the whole area first, then nearest file centre.
    return inside.sort((a, b) => (whole(a) - whole(b)) || ((b.detail ? 1 : 0) * (whole(b) === 0 ? 1 : 0) - (a.detail ? 1 : 0) * (whole(a) === 0 ? 1 : 0)) || centre(a) - centre(b));
  }

  /** Start (or join) a bake of the area around a point. */
  request(lat, lon, name, start = null) {
    if (!(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180)) throw new Error('bad coordinates');
    const id = worldId(lat, lon);
    const existing = this.jobs.get(id);
    if (existing && existing.status !== 'failed') return { id, ...existing };
    const job = { status: 'queued', message: 'Waiting…' };
    this.jobs.set(id, job);
    const dir = join(this.cache, 'worlds', id);
    job.promise = this.queue = this.queue.then(async () => {
      try {
        if (await stat(join(dir, 'manifest.json')).catch(() => null)) { job.status = 'ready'; return; }
        const files = this.filesFor(lat, lon, bboxAround(lat, lon, this.radius));
        if (!files.length) throw new Error('That spot is outside every loaded map file');
        let built = null;
        for (const f of files) {
          job.status = 'baking';
          const tmp = `${dir}.tmp`;
          await rm(tmp, { recursive: true, force: true });
          try {
            built = await bake(f.reader, bboxAround(lat, lon, this.radius), tmp, {
              name: name || `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
              start,
              log: (m) => { job.message = `${f.label}: ${m}`; },
            });
            await rm(dir, { recursive: true, force: true });
            await rename(tmp, dir);
            break;
          } catch (err) {
            await rm(tmp, { recursive: true, force: true });
            if (!/nothing found/.test(err.message)) throw err;
          }
        }
        if (!built) throw new Error('No roads or buildings mapped there');
        job.status = 'ready';
        this.log(`baked ${id} (${name ?? ''}) ${built.totals.tiles} tiles`);
      } catch (err) {
        job.status = 'failed';
        job.message = err.message;
        this.log(`bake ${id} failed: ${err.message}`);
      }
    });
    return { id, ...job };
  }

  async handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = decodeURIComponent(url.pathname);
    const send = (code, body, type = 'application/json') => {
      res.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache' });
      res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
    };
    if (path === '/') {
      const page = await readFile(join(VIEWER, 'page.html'), 'utf8');
      return send(200, page.replace('__TITLE__', 'OSM City').replace('__SCRIPT__', '<script type="module" src="./main.js"></script>'), TYPES['.html']);
    }
    if (path === '/api/config') {
      return send(200, { mode: 'server', home: { ...this.home, id: worldId(this.home.lat, this.home.lon) }, states: this.files.filter((f) => !f.detail).map((f) => f.label) });
    }
    if (path === '/api/home-world') { // re-bake home (with its driveway) if the cache lost it
      const h = this.home;
      const job = this.request(h.lat, h.lon, h.name, { lat: h.lat, lon: h.lon, label: h.label });
      return send(200, { id: job.id, status: job.status, message: job.message });
    }
    if (path === '/api/categories') return send(200, categories(this.places));
    if (path === '/api/browse') {
      const g = url.searchParams;
      return send(200, browsePlaces(this.places, { group: g.get('group'), state: g.get('state') ?? '', q: g.get('q') ?? '', offset: Number(g.get('offset')) || 0 }));
    }
    if (path === '/api/places') return send(200, searchPlaces(this.places, url.searchParams.get('q') ?? '', 40));
    if (path === '/api/warp') {
      try {
        const job = this.request(Number(url.searchParams.get('lat')), Number(url.searchParams.get('lon')), (url.searchParams.get('name') ?? '').slice(0, 80));
        return send(200, { id: job.id, status: job.status, message: job.message });
      } catch (err) { return send(400, { error: err.message }); }
    }
    if (path === '/api/status') {
      const job = this.jobs.get(url.searchParams.get('id') ?? '');
      return send(job ? 200 : 404, job ? { status: job.status, message: job.message } : { error: 'unknown world' });
    }
    let root = VIEWER;
    let rest = path.slice(1);
    const m = path.match(/^\/worlds\/([-0-9._]+)\/(.+)$/);
    if (m) { root = join(this.cache, 'worlds', m[1]); rest = m[2]; }
    const file = resolve(root, rest);
    if (!file.startsWith(root + sep)) return send(404, 'not found', 'text/plain');
    const body = await readFile(file).catch(() => null);
    if (!body) return send(404, 'not found', 'text/plain');
    return send(200, body, TYPES[extname(file)] ?? 'application/octet-stream');
  }

  /** host '127.0.0.1' (this computer only) or '0.0.0.0' (phones on the same network). */
  async listen(port = 8080, host = '127.0.0.1') {
    const server = createServer((req, res) => this.handle(req, res).catch(() => { res.writeHead(500); res.end(); }));
    await new Promise((ok, fail) => server.once('error', fail).listen(port, host, ok));
    this.server = server;
    return server;
  }
}

export function lanAddresses() {
  return Object.values(networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address);
}
