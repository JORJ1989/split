// What happens in the city on top of the physics: pedestrians, police, delivery jobs.
// No DOM, so it runs under Node. Events for sound and messages collect in `events`.
import { Game, Car, moveBody, forwardOf, headingOf, angleDiff } from './sim.js';

const WALKABLE = /^(primary|secondary|tertiary|residential|unclassified|living_street)(_link)?$/;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const money = (n) => Math.round(n / 5) * 5;

/** Shortest paths over the road graph. */
export class Router {
  constructor(graph) {
    this.graph = graph;
    this.edges = graph.edges.filter((e) => !e.tunnel && !e.private && !/service|track/.test(e.class));
    this.legal = new Map(); // reverse arcs, honouring one-way
    this.any = new Map(); // either direction (police)
    const add = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
    for (const e of this.edges) {
      if (e.oneway !== -1) add(this.legal, e.to, { node: e.from, edge: e });
      if (e.oneway !== 1) add(this.legal, e.from, { node: e.to, edge: e });
      add(this.any, e.to, { node: e.from, edge: e });
      add(this.any, e.from, { node: e.to, edge: e });
    }
  }

  nearestNode(x, z, y = 0) {
    let best = null;
    let bestD = Infinity;
    for (const node of this.any.keys()) {
      const p = this.graph.nodes[node];
      const d = Math.hypot(p[0] - x, p[2] - z) + Math.abs(p[1] - y) * 6;
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  /** Dijkstra outwards from a destination; next.get(node) is the step towards it. */
  field(target, { oneWay = true } = {}) {
    const arcs = oneWay ? this.legal : this.any;
    const cost = new Map([[target, 0]]);
    const next = new Map();
    const heap = [[0, target]];
    while (heap.length) {
      const [c, node] = heap[0];
      const last = heap.pop();
      if (heap.length) {
        let i = 0;
        for (;;) {
          let m = 2 * i + 1;
          if (m >= heap.length) break;
          if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++;
          if (heap[m][0] >= last[0]) break;
          heap[i] = heap[m];
          i = m;
        }
        heap[i] = last;
      }
      if (c > cost.get(node)) continue;
      for (const a of arcs.get(node) ?? []) {
        const total = c + a.edge.length;
        if (total >= (cost.get(a.node) ?? Infinity)) continue;
        cost.set(a.node, total);
        next.set(a.node, { node, edge: a.edge });
        let i = heap.push([total, a.node]) - 1;
        for (let up = (i - 1) >> 1; i > 0 && heap[up][0] > total; i = up, up = (i - 1) >> 1) {
          [heap[up], heap[i]] = [heap[i], heap[up]];
        }
      }
    }
    return { cost, next, target };
  }

  /** The edge nearest a position, and the index of the first point after it. */
  locate(x, z, y = 0) {
    let best = null;
    for (const edge of this.edges) {
      const p = edge.points;
      for (let i = 1; i < p.length; i++) {
        const dx = p[i][0] - p[i - 1][0];
        const dz = p[i][2] - p[i - 1][2];
        const t = Math.max(0, Math.min(1, ((x - p[i - 1][0]) * dx + (z - p[i - 1][2]) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(x - p[i - 1][0] - dx * t, z - p[i - 1][2] - dz * t) + Math.abs(p[i][1] - y) * 6;
        if (!best || d < best.d) best = { d, edge, index: i };
      }
    }
    return best;
  }

  /**
   * Points to drive from a position to a spot {edge, mid, node} using a field built on spot.node,
   * or to field.target when there is no spot. Follows the current street first.
   */
  route(field, from, { spot = null, oneWay = true, limit = 400 } = {}) {
    const here = this.locate(from.x, from.z, from.y);
    if (!here) return [];
    const { edge, index } = here;
    const p = edge.points;
    const forward = !oneWay || edge.oneway !== -1;
    const backward = !oneWay || edge.oneway !== 1;
    if (spot && edge === spot.edge) {
      if (forward && index <= spot.mid) return p.slice(index, spot.mid + 1);
      if (backward && index > spot.mid) return p.slice(spot.mid, index).reverse();
    }
    const length = (pts) => pts.reduce((n, q, i) => (i ? n + Math.hypot(q[0] - pts[i - 1][0], q[2] - pts[i - 1][2]) : 0), 0);
    const options = [];
    if (forward) options.push({ node: edge.to, lead: p.slice(index) });
    if (backward) options.push({ node: edge.from, lead: p.slice(0, index).reverse() });
    let best = null;
    for (const o of options) {
      const cost = length(o.lead) + (field.cost.get(o.node) ?? Infinity);
      if (Number.isFinite(cost) && (!best || cost < best.cost)) best = { ...o, cost };
    }
    if (!best) return [];
    let tail = [];
    if (spot) {
      const q = spot.edge.points;
      tail = spot.node === spot.edge.to ? q.slice(spot.mid).reverse() : q.slice(0, spot.mid + 1);
    }
    return [...best.lead, ...this.path(field, best.node, limit), ...tail];
  }

  /** Points [x, y, z] along the route from a node to the field's target. */
  path(field, from, limit = 400) {
    const out = [];
    for (let node = from; node !== field.target && out.length < limit;) {
      const step = field.next.get(node);
      if (!step) break;
      const pts = step.edge.from === node ? step.edge.points : [...step.edge.points].reverse();
      out.push(...pts.slice(out.length ? 1 : 0));
      node = step.node;
    }
    return out;
  }
}

/** The part of a route still ahead of (x, z): skips what has been passed. */
export function ahead(path, x, z, reach = 7) {
  let best = 0;
  let bestD = Infinity;
  for (const [i, p] of path.entries()) {
    const d = Math.hypot(p[0] - x, p[2] - z);
    if (d < bestD) { bestD = d; best = i; }
  }
  if (bestD < reach + 3) while (best < path.length - 1 && Math.hypot(path[best][0] - x, path[best][2] - z) < reach) best++;
  return path.slice(best);
}

/** Controls that take a car towards a point, including a three-point turn when it is behind. */
export function steerTowards(car, aim, top) {
  const error = angleDiff(headingOf(aim.x - car.x, aim.z - car.z), car.heading);
  car.turning = Math.abs(error) > (car.turning ? 1.1 : 2.2);
  if (car.turning) return { throttle: car.speed > -4 ? -0.7 : 0, steer: error > 0 ? -1 : 1 };
  const limit = Math.abs(error) > 0.7 ? 3.5 : Math.abs(error) > 0.3 ? Math.min(top, 7) : top;
  const throttle = car.speed < limit ? 1 : car.speed > limit + 2 ? -0.8 : 0;
  return { throttle, steer: Math.max(-1, Math.min(1, error * 2.2)) };
}

export class Pedestrians {
  constructor(graph, colliders, { max = 36, seed = 5 } = {}) {
    this.graph = graph;
    this.colliders = colliders;
    this.max = max;
    this.seed = seed;
    this.list = [];
    this.edges = graph.edges.filter((e) => !e.tunnel && !e.bridge && WALKABLE.test(e.class) && e.points.length > 1);
    this.atNode = new Map();
    for (const e of this.edges) {
      for (const [node, dir] of [[e.from, 1], [e.to, -1]]) {
        if (!this.atNode.has(node)) this.atNode.set(node, []);
        this.atNode.get(node).push({ edge: e, dir });
      }
    }
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** Pavement point s metres along the ped's edge. */
  goal(ped, s) {
    const pts = ped.dir === 1 ? ped.edge.points : [...ped.edge.points].reverse();
    let walked = 0;
    let a = pts[0];
    let b = pts[1];
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      a = pts[i - 1];
      b = pts[i];
      len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (walked + len >= s || i === pts.length - 1) break;
      walked += len;
    }
    const t = len ? Math.max(0, Math.min(1, (s - walked) / len)) : 0;
    const fx = len ? (b[0] - a[0]) / len : 0;
    const fz = len ? (b[2] - a[2]) / len : -1;
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    let off = ped.edge.width / 2 + 1.2;
    // Pull in where a facade crowds the pavement.
    while (off > 0.5 && this.colliders.buildingAt(x - fz * off * ped.side, z + fx * off * ped.side)) off -= 0.7;
    return { x: x - fz * off * ped.side, z: z + fx * off * ped.side };
  }

  spawn(around, near, far) {
    if (!this.edges.length) return null;
    for (let tries = 0; tries < 20; tries++) {
      const edge = this.edges[Math.floor(this.random() * this.edges.length)];
      const ped = { edge, dir: this.random() < 0.5 ? 1 : -1, side: this.random() < 0.5 ? 1 : -1, s: this.random() * edge.length };
      const at = this.goal(ped, ped.s);
      const d = Math.hypot(at.x - around.x, at.z - around.z);
      if (d < near || d > far || this.colliders.buildingAt(at.x, at.z)) continue;
      Object.assign(ped, at, { y: 0, heading: 0, pace: 0.9 + this.random() * 0.7, speed: 0, stride: 0, down: 0, scared: 0, idle: this.random() < 0.25 ? 2 + this.random() * 8 : 0, wait: 0, shirt: Math.floor(this.random() * 6) });
      this.list.push(ped);
      return ped;
    }
    return null;
  }

  walk(ped, dx, dz, step) {
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const move = Math.min(step, len);
    const x = ped.x + (dx / len) * move;
    const z = ped.z + (dz / len) * move;
    const r = this.colliders.push(x, z, 0, 0.3);
    ped.x = r.x;
    ped.z = r.z;
    ped.heading = headingOf(dx, dz);
    ped.stride += move;
  }

  /** Returns the number of people knocked over this step. */
  update(dt, around, car, cars = []) {
    this.list = this.list.filter((p) => dist(p, around) < 170);
    for (let i = 0; i < 4 && this.list.length < this.max; i++) this.spawn(around, this.list.length < this.max / 2 ? 8 : 55, 130);
    let knocked = 0;
    for (const p of this.list) {
      if (p.down > 0) {
        p.down -= dt;
        if (p.down <= 0) p.scared = 6;
        p.speed = 0;
        continue;
      }
      if (car) {
        const d = dist(p, car);
        const f = forwardOf(car.heading);
        const v = car.speed;
        if (d < 1.9 && Math.abs(v) > 2.5 && car.y < 1.2) { p.down = 5; knocked++; continue; }
        const ahead = ((p.x - car.x) * f[0] + (p.z - car.z) * f[1]) * Math.sign(v);
        if (Math.abs(v) > 5 && d < 13 && ahead > 0) { // dive out of the way
          const side = Math.sign((p.x - car.x) * -f[1] + (p.z - car.z) * f[0]) || 1;
          p.scared = 3;
          p.speed = 4.5;
          this.walk(p, -f[1] * side, f[0] * side, p.speed * dt);
          continue;
        }
      }
      p.scared -= dt;
      // Never stand in a car: slide out of any body (parked, stopped or the player's).
      for (const c of car ? [car, ...cars] : cars) {
        if (Math.abs((c.y ?? 0) - p.y) > 2.5) continue;
        const cf = forwardOf(c.heading);
        const dx = p.x - c.x; const dz = p.z - c.z;
        const lf = dx * cf[0] + dz * cf[1]; const lr = dx * -cf[1] + dz * cf[0];
        if (Math.abs(lf) < 2.6 && Math.abs(lr) < 1.5) {
          if (Math.abs(lr) / 1.5 > Math.abs(lf) / 2.6) { const k = (1.5 - Math.abs(lr)) * Math.sign(lr || 1); p.x += -cf[1] * k; p.z += cf[0] * k; }
          else { const k = (2.6 - Math.abs(lf)) * Math.sign(lf || 1); p.x += cf[0] * k; p.z += cf[1] * k; }
        }
      }
      // Wait at the kerb while a moving car is about to pass close by.
      let yieldTo = null;
      for (const c of cars) {
        if (Math.abs(c.speed) < 1.5) continue;
        const cf = forwardOf(c.heading);
        const dx = p.x - c.x; const dz = p.z - c.z;
        const lf = dx * cf[0] + dz * cf[1]; const lr = Math.abs(dx * -cf[1] + dz * cf[0]);
        if (lf > -1 && lf < 6 + c.speed * 1.2 && lr < 2.6) { yieldTo = c; break; }
      }
      p.wait = yieldTo ? Math.min(p.wait + dt, 6) : 0;
      if (yieldTo && p.wait < 5) { p.speed = 0; continue; }
      // Pause to stand and chat, then carry on.
      if (p.idle > 0) {
        p.idle -= dt; p.speed = 0;
        const mate = this.list.find((o) => o !== p && dist(o, p) < 3.5);
        if (mate) p.heading += angleDiff(headingOf(mate.x - p.x, mate.z - p.z), p.heading) * Math.min(1, dt * 4);
        continue;
      }
      if (p.scared <= 0 && this.random() < dt * 0.015) p.idle = 3 + this.random() * 9;
      // Keep a little space from other people.
      for (const o of this.list) {
        if (o === p) continue;
        const d = dist(o, p);
        if (d > 0 && d < 0.75) { const k = (0.75 - d) * 0.5; p.x += ((p.x - o.x) / d) * k; p.z += ((p.z - o.z) / d) * k; }
      }
      p.speed = p.scared > 0 ? 3.8 : p.pace;
      p.s += p.speed * dt * (dist(p, this.goal(p, p.s)) < 3 ? 1 : 0); // wait for the walker to catch up
      if (p.s >= p.edge.length) {
        const node = p.dir === 1 ? p.edge.to : p.edge.from;
        const options = (this.atNode.get(node) ?? []).filter((o) => o.edge !== p.edge);
        if (options.length) Object.assign(p, options[Math.floor(this.random() * options.length)], { s: 0 });
        else Object.assign(p, { dir: -p.dir, side: -p.side, s: 0 });
      }
      const g = this.goal(p, p.s + 1.5);
      this.walk(p, g.x - p.x, g.z - p.z, p.speed * dt);
    }
    return knocked;
  }
}

/** Clear straight line between two points at street level. */
export function lineOfSight(colliders, a, b) {
  const n = Math.ceil(dist(a, b) / 3);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (colliders.buildingAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.y)) return false;
  }
  return true;
}

export class Police {
  constructor(router, world, { seed = 11 } = {}) {
    this.router = router;
    this.world = world;
    this.seed = seed;
    this.cars = [];
    this.heat = 0; // stars = ceil(heat), 0..3
    this.quiet = 0;
    this.field = null;
    this.stale = 0;
  }

  get stars() { return Math.max(0, Math.ceil(this.heat - 1e-9)); }

  crime(amount) {
    this.heat = Math.min(3, this.heat + amount);
    this.quiet = 0;
  }

  clear() {
    this.heat = 0;
    this.cars.length = 0;
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  spawn(target) {
    const { colliders } = this.world;
    for (let tries = 0; tries < 40; tries++) {
      const e = this.router.edges[Math.floor(this.random() * this.router.edges.length)];
      const i = Math.floor(e.points.length / 2);
      const [x, y, z] = e.points[i];
      const d = Math.hypot(x - target.x, z - target.z);
      if (d < 70 || d > 190 || !colliders.loadedAt(x, z)) continue;
      const a = e.points[Math.max(0, i - 1)];
      const b = e.points[Math.min(e.points.length - 1, i + 1)];
      const car = new Car({ x, y, z, heading: headingOf(b[0] - a[0], b[2] - a[2]) });
      Object.assign(car, { stuck: 0, reversing: 0, path: [], replan: 0 });
      this.cars.push(car);
      return;
    }
  }

  drive(car, target, dt) {
    const d = dist(car, target);
    car.replan -= dt;
    let aim = target;
    if (!(d < 45 && Math.abs(car.y - target.y) < 2 && lineOfSight(this.world.colliders, car, target))) {
      if (car.replan <= 0 && this.field) {
        car.replan = 1;
        car.path = this.router.route(this.field, car, { spot: this.spot, oneWay: false, limit: 80 });
      }
      car.path = ahead(car.path, car.x, car.z);
      if (car.path.length) aim = { x: car.path[0][0], z: car.path[0][2] };
    }
    const top = d < 14 ? 4 : 11 + this.stars * 3;
    let { throttle, steer } = steerTowards(car, aim, top);
    if (d < 6.5) throttle = car.speed > 0.5 ? -1 : car.speed < -0.5 ? 1 : 0;
    car.reversing -= dt;
    car.stuck = Math.abs(car.speed) < 0.8 && d > 8 ? car.stuck + dt : 0;
    if (car.stuck > 1.5) { car.reversing = 1.2; car.stuck = 0; car.replan = 0; }
    if (car.reversing > 0) { throttle = -1; steer = -steer; }
    car.update(dt, { throttle, steer }, this.world);
  }

  update(dt, player) {
    if (!this.heat) { this.cars.length = 0; return; }
    const seen = this.cars.some((c) => dist(c, player) < 70 && lineOfSight(this.world.colliders, c, player));
    this.quiet = seen ? 0 : this.quiet + dt;
    if (this.quiet > 18) { this.clear(); return; } // got away
    this.stale -= dt;
    if (this.stale <= 0) {
      this.stale = 1.5;
      // Aim at the player's place on their street, not just the nearest junction.
      const here = this.router.locate(player.x, player.z, player.y);
      const { edge, index: mid } = here;
      this.spot = { edge, mid, node: mid <= edge.points.length / 2 ? edge.from : edge.to };
      this.field = this.router.field(this.spot.node, { oneWay: false });
    }
    this.cars = this.cars.filter((c) => dist(c, player) < 260);
    const wanted = [0, 1, 2, 4][this.stars];
    if (this.cars.length < wanted) this.spawn(player);
    for (const car of this.cars) this.drive(car, player, dt);
    // Keep police cars from stacking.
    for (const [i, a] of this.cars.entries()) {
      for (const b of this.cars.slice(i + 1)) {
        const d = dist(a, b);
        if (d >= 4.4 || d < 1e-6) continue;
        const k = (4.4 - d) / 2 / d;
        moveBody(a, (a.x - b.x) * k, (a.z - b.z) * k, this.world, { radius: 1, offsets: [0] });
        moveBody(b, (b.x - a.x) * k, (b.z - a.z) * k, this.world, { radius: 1, offsets: [0] });
      }
    }
  }
}

/** Pick-up and drop-off jobs between named streets, against the clock. */
export class Jobs {
  constructor(router, bounds, { seed = 23 } = {}) {
    this.router = router;
    this.seed = seed;
    const inner = ([x, , z]) => x > bounds.minX + 20 && x < bounds.maxX - 20 && z > bounds.minZ + 20 && z < bounds.maxZ - 20;
    this.spots = router.edges
      .filter((e) => e.name && !e.bridge && !e.passage && e.length > 12 && WALKABLE.test(e.class) && e.points.every(inner))
      .map((e) => {
        const mid = Math.floor(e.points.length / 2);
        const [x, y, z] = e.points[mid];
        // Approach from whichever end may legally drive to the middle.
        return { x, y, z, street: e.name, node: e.oneway === -1 ? e.to : e.from, edge: e, mid };
      });
    this.current = null;
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** A spot reachable by legal driving from `from`, min..max metres by road. */
  pick(from, min, max, oneWay = true) {
    for (let tries = 0; tries < 60 && this.spots.length; tries++) {
      const spot = this.spots[Math.floor(this.random() * this.spots.length)];
      const d = Math.hypot(spot.x - from.x, spot.z - from.z);
      if (d < min / 1.6 || d > max) continue;
      const field = this.router.field(spot.node, { oneWay });
      const pts = this.router.route(field, from, { spot, oneWay });
      const road = pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]) : 0), 0);
      if (road >= min / 2 && road <= max * 2.5) return { spot, field, road, oneWay };
    }
    return null;
  }

  start(player) {
    // The last resort ignores one-way, for a player stranded where no legal route leads out.
    const found = this.pick(player, 80, 350) ?? this.pick(player, 20, 3000) ?? this.pick(player, 20, 3000, false);
    if (!found) return false;
    this.current = { stage: 'pickup', ...found, time: null, route: [], replan: 0, travelled: found.road };
    return true;
  }

  cancel() { this.current = null; }

  /** Returns null, or {type: 'pickup' | 'delivered' | 'failed', ...}. */
  update(dt, player) {
    const job = this.current;
    if (!job) return null;
    job.replan -= dt;
    if (job.replan <= 0) {
      job.replan = 1;
      job.route = this.router.route(job.field, player, { spot: job.spot, oneWay: job.oneWay });
    }
    if (job.time !== null) {
      job.time -= dt;
      if (job.time <= 0) { this.current = null; return { type: 'failed' }; }
    }
    const at = job.spot;
    if (dist(player, at) > 7 || Math.abs(player.y - at.y) > 3) return null;
    if (job.stage === 'pickup') {
      const next = this.pick(at, 250, 700) ?? this.pick(at, 60, 2000);
      if (!next) { this.current = null; return { type: 'failed' }; }
      this.current = { stage: 'dropoff', ...next, time: 30 + next.road / 5, route: [], replan: 0, travelled: next.road };
      return { type: 'pickup', street: next.spot.street };
    }
    this.current = null;
    return { type: 'delivered', pay: money(40 + job.travelled * 0.25 + job.time) };
  }

  describe() {
    const job = this.current;
    if (!job) return '';
    return job.stage === 'pickup' ? `Pick up on ${job.spot.street}` : `Deliver to ${job.spot.street} · ${Math.ceil(job.time)}s`;
  }
}

/** The full game: sim.js's Game plus the city around it. */
export class City extends Game {
  constructor(manifest, graph, colliders, { traffic = 22, people = 36, cash = 0 } = {}) {
    super(manifest, graph, colliders, { traffic });
    this.router = new Router(graph);
    this.people = new Pedestrians(graph, colliders, { max: people });
    this.police = new Police(this.router, this.world);
    this.jobs = new Jobs(this.router, manifest.bounds);
    this.cash = cash;
    this.events = [];
    this.arrest = 0;
    this.cooldown = 0;
    this.repairing = 0;
  }

  /** Damage the player's car; 100 is a full-health car. */
  hurt(amount) {
    const car = this.car;
    if (car.health <= 0 || amount <= 0) return;
    car.health = Math.max(0, car.health - amount);
    if (car.health === 0) this.say('wrecked', 'Car wrecked! Press F and find another');
  }

  /** Nearest gas station or repair shop, with its distance. */
  nearestGarage() {
    let best = null;
    for (const g of this.world.colliders.garages()) {
      const d = Math.hypot(g.x - this.player.x, g.z - this.player.z);
      if (!best || d < best.distance) best = { ...g, distance: d };
    }
    return best;
  }

  say(type, text = '') { this.events.push({ type, text }); }

  /** Cars stop for people and police before they reach them. */
  extraObstacles() {
    return [...this.people.list.filter((p) => p.down <= 0).map((p) => ({ x: p.x, y: p.y, z: p.z, person: true })), ...this.police.cars];
  }

  takeJob() {
    if (this.jobs.current) { this.jobs.cancel(); this.say('info', 'Job cancelled'); return; }
    if (this.jobs.start(this.player)) this.say('pickup', this.jobs.describe());
    else this.say('info', 'No jobs from here');
  }

  update(dt, input, cameraHeading) {
    if (!this.world.colliders.loadedAt(this.player.x, this.player.z)) return;
    dt = Math.min(dt, 0.1);
    super.update(dt, input, cameraHeading);
    const { car, police } = this;
    const player = this.player;
    this.cooldown -= dt;

    const knocked = this.people.update(dt, player, car, this.traffic.cars);
    if (knocked) { police.crime(1); this.hurt(2 * knocked); this.say('knock', 'Pedestrian down: police alerted'); }

    if (car.impact > 6) { this.say('crash'); this.hurt((car.impact - 5) * 3); }
    car.impact = 0;
    if (this.driving && Math.abs(car.speed) > 8 && this.cooldown <= 0 && this.traffic.cars.some((o) => dist(o, car) < 2.9 && Math.abs(o.y - car.y) < 2)) {
      this.cooldown = 3;
      police.crime(0.5);
      this.hurt(Math.abs(car.speed) * 1.2);
      this.say('crash', 'You hit a car');
    }

    const before = police.stars;
    police.update(dt, player);
    for (const cop of police.cars) {
      const d = dist(cop, player);
      const min = this.driving ? 4.2 : 2.4;
      if (d >= min || d < 1e-6 || Math.abs(cop.y - player.y) > 2) continue;
      if (this.driving && Math.abs(car.speed) > 9 && this.cooldown <= 0) { this.cooldown = 3; police.crime(1); this.hurt(Math.abs(car.speed) * 1.2); this.say('crash', 'You rammed the police'); }
      // The police car gives way, so a stopped player is not shoved around.
      moveBody(cop, ((cop.x - player.x) / d) * (min - d), ((cop.z - player.z) / d) * (min - d), this.world, { radius: 1, offsets: [0] });
      car.speed *= this.driving ? 0.92 : 1;
      cop.speed *= 0.5;
    }
    if (before && !police.stars) this.say('info', 'You lost the police');

    const reach = this.driving ? 7.5 : 5;
    const cornered = police.stars && Math.abs(player.speed) < 2 && police.cars.some((c) => dist(c, player) < reach && Math.abs(c.y - player.y) < 2);
    this.arrest = cornered ? this.arrest + dt : Math.max(0, this.arrest - dt);
    if (this.arrest > 3) {
      const fine = Math.min(this.cash, 100);
      this.cash -= fine;
      this.arrest = 0;
      police.clear();
      this.jobs.cancel();
      this.say('busted', `Busted! Fined $${fine}`);
      car.speed = 0;
      this.reset();
    }

    // Repairs: stop at a mapped gas station or garage for two seconds.
    const garage = this.driving && car.health > 0 && car.health < 100 && Math.abs(car.speed) < 2 ? this.nearestGarage() : null;
    this.repairing = garage && garage.distance < 18 ? this.repairing + dt : 0;
    if (this.repairing > 2) {
      const cost = Math.min(this.cash, Math.ceil((100 - car.health) / 2));
      this.cash -= cost;
      car.health = 100;
      this.repairing = 0;
      this.say('repair', cost ? `Repaired for $${cost}` : 'Repaired on the house');
    }

    const job = this.jobs.update(dt, player);
    if (job?.type === 'pickup') this.say('pickup', `Picked up. Deliver to ${job.street}`);
    if (job?.type === 'delivered') { this.cash += job.pay; this.say('delivered', `Delivered! +$${job.pay}`); }
    if (job?.type === 'failed') this.say('failed', 'Too slow. Job failed');

    // Traffic also stops for people crossing and for police.
    for (const t of this.traffic.cars) {
      const f = forwardOf(t.heading);
      const blocked = [...this.people.list, ...police.cars].some((o) => {
        const ahead = (o.x - t.x) * f[0] + (o.z - t.z) * f[1];
        return ahead > 0 && ahead < 6 && Math.abs((o.x - t.x) * -f[1] + (o.z - t.z) * f[0]) < 1.6;
      });
      if (blocked) t.speed = Math.max(0, t.speed - 14 * dt);
    }
  }
}
