// Game simulation: collision, ground height, car and walker physics, traffic.
// No DOM or rendering, so it runs under Node for tests.
// World axes: +X east, +Y up, +Z south. heading 0 faces north; positive turns left.
// (Keep imports out of this file: the single-file exporter inlines it.)

export const GARAGE_KINDS = /^(amenity:fuel|shop:car_repair|shop:tyres|amenity:car_wash|repair:parking)$/;
export const forwardOf = (heading) => [-Math.sin(heading), -Math.cos(heading)];
export const headingOf = (dx, dz) => Math.atan2(-dx, -dz);
const rightOf = ([fx, fz]) => [-fz, fx];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function closest(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return [ax + dx * t, az + dz * t, t];
}
function insideRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

class Grid {
  constructor(size) { this.size = size; this.cells = new Map(); }
  add(minX, minZ, maxX, maxZ, item) {
    const keys = [];
    for (let i = Math.floor(minX / this.size); i <= Math.floor(maxX / this.size); i++) {
      for (let j = Math.floor(minZ / this.size); j <= Math.floor(maxZ / this.size); j++) {
        const k = `${i},${j}`;
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(item);
        keys.push(k);
      }
    }
    return keys;
  }
  at(x, z) { return this.cells.get(`${Math.floor(x / this.size)},${Math.floor(z / this.size)}`) ?? []; }
}

/** Road surfaces from roads.json. */
export class RoadSurface {
  constructor(graph) {
    this.grid = new Grid(32);
    this.openings = new Grid(8);
    for (const [x, z] of graph.openings ?? []) this.openings.add(x - 4, z - 4, x + 4, z + 4, [x, z]);
    for (const edge of graph.edges) {
      if (edge.tunnel) continue;
      const p = edge.points;
      for (let i = 1; i < p.length; i++) {
        const pad = edge.width / 2 + 3;
        this.grid.add(Math.min(p[i - 1][0], p[i][0]) - pad, Math.min(p[i - 1][2], p[i][2]) - pad,
          Math.max(p[i - 1][0], p[i][0]) + pad, Math.max(p[i - 1][2], p[i][2]) + pad, { edge, a: p[i - 1], b: p[i] });
      }
    }
  }

  /** Near a spot where a mapped road runs through a wall. */
  opening(x, z) { return this.openings.at(x, z).some((o) => Math.hypot(o[0] - x, o[1] - z) < 4); }

  /** All road surfaces under (x, z). */
  under(x, z, margin = 0.6) {
    const out = [];
    for (const s of this.grid.at(x, z)) {
      const [cx, cz, t] = closest(x, z, s.a[0], s.a[2], s.b[0], s.b[2]);
      const d = Math.hypot(x - cx, z - cz);
      if (d <= s.edge.width / 2 + margin) out.push({ edge: s.edge, height: s.a[1] + (s.b[1] - s.a[1]) * t, distance: d, segment: s });
    }
    return out;
  }

  /**
   * Ground height for something currently at height y, or null if it may not move there
   * (off the side of a bridge, or into the side of a ramp).
   */
  resolve(x, z, y) {
    const hits = this.under(x, z);
    let best = null;
    for (const h of hits) if (Math.abs(h.height - y) < 1.2 && (!best || Math.abs(h.height - y) < Math.abs(best.height - y))) best = h;
    if (best) return { height: best.height < 0.35 ? 0.2 : best.height, onRoad: true, passage: hits.some((h) => h.edge.passage) || this.opening(x, z) };
    if (y > 1.3) return null;
    if (hits.some((h) => !h.edge.bridge && h.height > 0.9 && h.height < 3.5)) return null;
    return { height: 0, onRoad: hits.some((h) => h.height < 0.6), passage: this.opening(x, z) };
  }

  nearest(x, z) {
    let best = null;
    for (const cell of this.grid.cells.values()) {
      for (const s of cell) {
        if (s.edge.private || /service|track/.test(s.edge.class)) continue;
        const [cx, cz, t] = closest(x, z, s.a[0], s.a[2], s.b[0], s.b[2]);
        const d = Math.hypot(x - cx, z - cz);
        if (!best || d < best.distance) {
          const heading = headingOf(s.b[0] - s.a[0], s.b[2] - s.a[2]);
          best = { distance: d, x: cx, z: cz, y: s.a[1] + (s.b[1] - s.a[1]) * t, heading: s.edge.oneway === -1 ? heading + Math.PI : heading };
        }
      }
    }
    return best;
  }
}

/** Solid things from loaded tiles: buildings, props, barriers, water. */
export class Colliders {
  constructor() { this.tiles = new Map(); }

  addTile(tile) {
    const grid = new Grid(16);
    for (const b of tile.buildings ?? []) {
      const xs = b.footprint.map((p) => p[0]);
      const zs = b.footprint.map((p) => p[1]);
      grid.add(Math.min(...xs) - 2, Math.min(...zs) - 2, Math.max(...xs) + 2, Math.max(...zs) + 2, { building: b });
    }
    for (const p of tile.props ?? []) grid.add(p.x - 2, p.z - 2, p.x + 2, p.z + 2, { prop: p });
    for (const s of tile.barriers ?? []) grid.add(Math.min(s[0], s[2]) - 2, Math.min(s[1], s[3]) - 2, Math.max(s[0], s[2]) + 2, Math.max(s[1], s[3]) + 2, { barrier: s });
    const water = tile.layers?.water;
    if (water) {
      const { positions: v, indices } = water;
      for (let i = 0; i < indices.length; i += 3) {
        const tri = [0, 1, 2].map((k) => [v[indices[i + k] * 3], v[indices[i + k] * 3 + 2]]);
        grid.add(Math.min(...tri.map((p) => p[0])), Math.min(...tri.map((p) => p[1])), Math.max(...tri.map((p) => p[0])), Math.max(...tri.map((p) => p[1])), { water: tri });
      }
    }
    const garages = (tile.pois ?? []).filter((p) => GARAGE_KINDS.test(p.kind));
    this.tiles.set(tile.info.key, { bounds: tile.info.bounds, grid, garages });
  }

  removeTile(key) { this.tiles.delete(key); }

  /** Gas stations and repair shops in loaded tiles. */
  garages() { return [...this.tiles.values()].flatMap((t) => t.garages); }

  *near(x, z) {
    for (const { bounds: b, grid } of this.tiles.values()) {
      // Buildings are owned by one tile but may overhang its neighbours.
      if (x < b.minX - 250 || x > b.maxX + 250 || z < b.minZ - 250 || z > b.maxZ + 250) continue;
      yield* grid.at(x, z);
    }
  }

  loadedAt(x, z) {
    for (const { bounds: b } of this.tiles.values()) if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true;
    return false;
  }

  buildingAt(x, z, y = 0) {
    for (const item of this.near(x, z)) {
      const b = item.building;
      if (b && y + 1.5 > b.base && y < b.height && insideRing(x, z, b.footprint) && !b.holes.some((h) => insideRing(x, z, h))) return b;
    }
    return null;
  }

  inWater(x, z) {
    for (const { water: t } of this.near(x, z)) {
      if (!t) continue;
      const side = (a, b) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
      const s = [side(t[0], t[1]), side(t[1], t[2]), side(t[2], t[0])];
      if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) return true;
    }
    return false;
  }

  /**
   * Push a circle out of solids. Returns the corrected position and the contact normal (or null).
   * ignore: {passage} lets roads run through buildings; {onRoad} opens gates in barriers.
   */
  push(x, z, y, radius, ignore = {}) {
    let normal = null;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      const shove = (nx, nz, depth) => {
        x += nx * depth;
        z += nz * depth;
        normal = [nx, nz];
        moved = true;
      };
      for (const item of [...this.near(x, z)]) {
        if (item.building && !ignore.passage) {
          const b = item.building;
          if (!(y + 1.5 > b.base && y < b.height)) continue;
          let best = null;
          for (const ring of [b.footprint, ...b.holes]) {
            for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
              const [cx, cz] = closest(x, z, ring[j][0], ring[j][1], ring[i][0], ring[i][1]);
              const d = Math.hypot(x - cx, z - cz);
              if (!best || d < best.d) best = { d, cx, cz };
            }
          }
          const inside = insideRing(x, z, b.footprint) && !b.holes.some((h) => insideRing(x, z, h));
          if (!inside && best.d >= radius) continue;
          if (best.d < 1e-6) continue;
          const nx = ((inside ? best.cx - x : x - best.cx)) / best.d;
          const nz = ((inside ? best.cz - z : z - best.cz)) / best.d;
          shove(nx, nz, (inside ? best.d + radius : radius - best.d) + 0.001);
        } else if (item.prop && y < 1.5) {
          const p = item.prop;
          const d = Math.hypot(x - p.x, z - p.z);
          const min = radius + p.radius;
          if (d < min && d > 1e-6) shove((x - p.x) / d, (z - p.z) / d, min - d);
        } else if (item.barrier && !ignore.onRoad && y < 1) {
          const [ax, az, bx, bz] = item.barrier;
          const [cx, cz] = closest(x, z, ax, az, bx, bz);
          const d = Math.hypot(x - cx, z - cz);
          if (d < radius && d > 1e-6) shove((x - cx) / d, (z - cz) / d, radius - d);
        }
      }
      if (!moved) break;
    }
    return { x, z, normal };
  }
}

/**
 * Move a body made of circles at `offsets` along its heading. Mutates body.x/y/z.
 * Returns the contact normal when something solid was touched.
 */
export function moveBody(body, dx, dz, world, { radius, offsets }) {
  const { surface, colliders, bounds } = world;
  const from = { x: body.x, y: body.y, z: body.z };
  const x = clamp(body.x + dx, bounds.minX + 1, bounds.maxX - 1);
  const z = clamp(body.z + dz, bounds.minZ + 1, bounds.maxZ - 1);
  const ground = surface.resolve(x, z, body.y);
  if (!ground) return [-Math.sign(dx), -Math.sign(dz)];
  if (!ground.onRoad && ground.height < 0.5 && colliders.inWater(x, z) && !colliders.inWater(from.x, from.z)) {
    const n = Math.hypot(dx, dz) || 1;
    return [-dx / n, -dz / n];
  }
  body.x = x;
  body.z = z;
  body.y = ground.height;
  let normal = null;
  const f = forwardOf(body.heading);
  for (const o of offsets) {
    const cx = body.x + f[0] * o;
    const cz = body.z + f[1] * o;
    const r = colliders.push(cx, cz, body.y, radius, ground);
    body.x += r.x - cx;
    body.z += r.z - cz;
    normal = r.normal ?? normal;
  }
  // Never accept a position that leaves the centre inside a wall. Stepping out of an
  // opening into the building around it counts as entering the wall.
  if (!ground.passage && colliders.buildingAt(body.x, body.z, body.y)
    && (!colliders.buildingAt(from.x, from.z, from.y) || surface.resolve(from.x, from.z, from.y)?.passage)) {
    Object.assign(body, from);
    normal ??= [-Math.sign(dx), -Math.sign(dz)];
  }
  return normal;
}

const CAR_SHAPE = { radius: 1.0, offsets: [1.35, 0, -1.35] };
const WALKER_SHAPE = { radius: 0.35, offsets: [0] };
const STEP = 1 / 120;

export class Car {
  constructor({ x = 0, y = 0, z = 0, heading = 0, colour = 0, model = 0 } = {}) {
    Object.assign(this, { x, y, z, heading, colour, model, speed: 0, steer: 0, impact: 0, health: 100 });
  }

  /** input: throttle -1..1 (negative brakes, then reverses), steer -1..1 (positive left), handbrake. */
  update(dt, { throttle = 0, steer = 0, handbrake = false }, world) {
    const dead = this.health <= 0;
    if (dead) throttle = 0; // wrecked: rolls to a stop
    for (let left = Math.min(dt, 0.25); left > 1e-6; left -= STEP) {
      const h = Math.min(STEP, left);
      const v = this.speed;
      let a = 0;
      if (throttle > 0) a = v < -0.5 ? 14 : 8 * (1 - Math.max(0, v) / 48);
      else if (throttle < 0) a = v > 0.5 ? -14 : -4 * (1 + Math.min(0, v) / 10);
      a *= Math.abs(throttle);
      a -= v * 0.08 + Math.sign(v) * (handbrake ? 9 : dead ? 3 : 0.6);
      this.speed = v + a * h;
      if (!throttle && Math.sign(this.speed) !== Math.sign(v)) this.speed = 0;

      this.steer += clamp(steer - this.steer, -4 * h, 4 * h);
      const lock = 0.6 / (1 + Math.abs(this.speed) / 14);
      const turn = (this.speed * Math.tan(this.steer * lock)) / 2.7;
      this.heading += clamp(turn, -2, 2) * (handbrake ? 1.5 : 1) * h;

      const f = forwardOf(this.heading);
      const normal = moveBody(this, f[0] * this.speed * h, f[1] * this.speed * h, world, CAR_SHAPE);
      if (normal) {
        const into = -(f[0] * normal[0] + f[1] * normal[1]) * Math.sign(this.speed);
        if (into > 0.2) {
          this.impact = Math.max(this.impact, Math.abs(this.speed) * into); // read and cleared by the game
          this.speed *= into > 0.8 ? -0.2 : 1 - into * 0.15;
        }
      }
    }
  }
}

export class Walker {
  constructor({ x = 0, y = 0, z = 0, heading = 0 } = {}) {
    Object.assign(this, { x, y, z, heading, speed: 0, stride: 0 });
  }

  /** forward / strafe are relative to the camera heading. */
  update(dt, { forward = 0, strafe = 0, run = false }, cameraHeading, world) {
    const f = forwardOf(cameraHeading);
    const r = rightOf(f);
    let dx = f[0] * forward + r[0] * strafe;
    let dz = f[1] * forward + r[1] * strafe;
    const len = Math.hypot(dx, dz);
    this.speed = len > 0.05 ? (run ? 6 : 2.2) * Math.min(1, len) : 0;
    if (!this.speed) return;
    dx /= len;
    dz /= len;
    this.heading = headingOf(dx, dz);
    for (let left = Math.min(dt, 0.25); left > 1e-6; left -= 0.02) {
      const h = Math.min(0.02, left);
      moveBody(this, dx * this.speed * h, dz * this.speed * h, world, WALKER_SHAPE);
      this.stride += this.speed * h;
    }
  }
}

const TRAFFIC_ROADS = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/;

/** AI cars following the road graph: one-way, turn restrictions, signals, queuing. */
export class Traffic {
  constructor(graph, { max = 24, seed = 1 } = {}) {
    this.graph = graph;
    this.max = max;
    this.seed = seed;
    this.time = 0;
    this.cars = [];
    this.nextId = 1;
    this.edges = graph.edges.filter((e) => !e.tunnel && !e.private && TRAFFIC_ROADS.test(e.class) && e.points.length > 1);
    this.out = new Map(); // node -> [{edge, dir}]
    for (const edge of this.edges) {
      if (edge.oneway !== -1) this.link(edge.from, { edge, dir: 1 });
      if (edge.oneway !== 1) this.link(edge.to, { edge, dir: -1 });
    }
    const signals = graph.signals ?? [];
    const degree = new Map();
    for (const e of this.edges) for (const n of [e.from, e.to]) degree.set(n, (degree.get(n) ?? 0) + 1);
    this.signalled = new Set();
    for (const [node, d] of degree) {
      if (d < 3) continue;
      const [x, , z] = graph.nodes[node];
      if (signals.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 18)) this.signalled.add(node);
    }
  }

  link(node, move) {
    if (!this.out.has(node)) this.out.set(node, []);
    this.out.get(node).push(move);
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** Legal continuations after arriving at the end of (edge, dir). */
  choices(edge, dir) {
    const node = dir === 1 ? edge.to : edge.from;
    const id = this.graph.nodeIds?.[node];
    let moves = (this.out.get(node) ?? []).filter((m) => !(m.edge === edge && m.dir === -dir));
    for (const r of this.graph.turnRestrictions ?? []) {
      if (r.from !== edge.way || !r.via.includes(id) || !r.restriction) continue;
      if (r.restriction.startsWith('only_')) moves = moves.filter((m) => m.edge.way === r.to);
      else if (r.restriction.startsWith('no_')) moves = moves.filter((m) => m.edge.way !== r.to);
    }
    return moves;
  }

  /** true when the approach with this heading must stop at the node. */
  red(node, fx, fz) {
    if (!this.signalled.has(node)) return false;
    const axis = Math.abs(fx) > Math.abs(fz) ? 1 : 0;
    return (Math.floor((this.time + (node % 7) * 3) / 12) & 1) !== axis;
  }

  /** Position and direction s metres along a directed edge, in the right-hand lane. */
  sample({ edge, dir }, s) {
    const p = edge.points;
    const n = p.length;
    const at = (i) => p[dir === 1 ? i : n - 1 - i];
    let i = 1;
    let walked = 0;
    let len = 0;
    for (; i < n; i++) {
      len = Math.hypot(at(i)[0] - at(i - 1)[0], at(i)[2] - at(i - 1)[2]);
      if (walked + len >= s || i === n - 1) break;
      walked += len;
    }
    const a = at(i - 1);
    const b = at(i);
    const t = len ? clamp((s - walked) / len, 0, 1) : 0;
    const fx = len ? (b[0] - a[0]) / len : 0;
    const fz = len ? (b[2] - a[2]) / len : -1;
    const [rx, rz] = rightOf([fx, fz]);
    const lane = edge.oneway ? 0 : Math.min(edge.width / 4, 2.2);
    return { x: a[0] + (b[0] - a[0]) * t + rx * lane, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t + rz * lane, fx, fz };
  }

  spawn(px, pz, near, far) {
    if (!this.edges.length) return null;
    for (let tries = 0; tries < 30; tries++) {
      const edge = this.edges[Math.floor(this.random() * this.edges.length)];
      const dir = edge.oneway || (this.random() < 0.5 ? 1 : -1);
      const s = this.random() * edge.length;
      const at = this.sample({ edge, dir }, s);
      const d = Math.hypot(at.x - px, at.z - pz);
      if (d < near || d > far || this.cars.some((c) => Math.hypot(c.x - at.x, c.z - at.z) < 12)) continue;
      const car = { id: this.nextId++, edge, dir, s, next: null, speed: 5, stuck: 0, ghost: 0, colour: Math.floor(this.random() * 6), model: Math.floor(this.random() * 3), heading: headingOf(at.fx, at.fz), ...at };
      this.cars.push(car);
      return car;
    }
    return null;
  }

  remove(car) {
    const i = this.cars.indexOf(car);
    if (i >= 0) this.cars.splice(i, 1);
  }

  /** obstacles: [{x, y, z}] such as the player or the player's car. */
  update(dt, player, obstacles = []) {
    dt = Math.min(dt, 0.1);
    this.time += dt;
    for (const car of [...this.cars]) if (Math.hypot(car.x - player.x, car.z - player.z) > 320) this.remove(car);
    for (let i = 0; i < 3 && this.cars.length < this.max; i++) this.spawn(player.x, player.z, this.time < 1 ? 20 : 90, 260);

    for (const car of [...this.cars]) {
      const end = car.edge.length - car.s;
      if (!car.next) {
        const moves = this.choices(car.edge, car.dir);
        car.next = moves.length ? moves[Math.floor(this.random() * moves.length)] : null;
      }
      let target = Math.min(car.edge.speedKmh / 3.6, 17);
      const f = [car.fx, car.fz];
      if (car.next && end < 18) {
        const after = this.sample(car.next, Math.min(4, car.next.edge.length));
        if (f[0] * after.fx + f[1] * after.fz < 0.85) target = Math.min(target, 4.5);
      }
      const node = car.dir === 1 ? car.edge.to : car.edge.from;
      if (end > 7 && end < 30 && this.red(node, f[0], f[1])) target = Math.min(target, Math.max(0, (end - 9) * 0.6));
      const yields = (o, ghostable) => {
        // A car that broke a deadlock may pass crossing traffic, but never drives into a queue.
        if (ghostable && car.ghost > 0 && !(o.speed < 0.5 && o.fx * f[0] + o.fz * f[1] > 0.7)) return;
        const dx = o.x - car.x;
        const dz = o.z - car.z;
        const ahead = dx * f[0] + dz * f[1];
        const side = Math.abs(dx * -f[1] + dz * f[0]);
        const reachAhead = 8 + car.speed * (o.person ? 1.8 : 1.3);
        if (ahead > 0.5 && ahead < reachAhead && side < (o.person ? 2.6 : 2.2) && Math.abs((o.y ?? 0) - car.y) < 2.5) {
          target = Math.min(target, Math.max(0, (ahead - (o.person ? 5 : 6)) * 0.9));
        }
      };
      for (const other of this.cars) if (other !== car) yields(other, true);
      for (const o of obstacles) yields(o, false);
      // Crossing and merging traffic: look 2.5 s ahead; the car with the higher id gives way.
      if (car.ghost <= 0) {
        for (const o of this.cars) {
          if (o === car || o.id > car.id) continue;
          const gap = Math.hypot(o.x - car.x, o.z - car.z);
          if (gap > 6 + (car.speed + o.speed) * 2.5) continue;
          const ahead = (o.x - car.x) * f[0] + (o.z - car.z) * f[1];
          if (ahead < -1) continue; // already behind us
          for (let t = 0.5; t <= 2.5; t += 0.5) {
            const px = car.x + f[0] * car.speed * t - (o.x + o.fx * o.speed * t);
            const pz = car.z + f[1] * car.speed * t - (o.z + o.fz * o.speed * t);
            if (Math.hypot(px, pz) < 3.4) { target = Math.min(target, Math.max(0, (gap - 6) * 0.7)); break; }
          }
        }
      }

      car.speed += clamp(target - car.speed, -12 * dt, 4 * dt);
      car.ghost -= dt;
      car.stuck = car.speed < 0.3 ? car.stuck + dt : 0;
      if (car.stuck > 16) { car.ghost = 4; car.stuck = 0; } // break mutual waits at junctions
      car.s += car.speed * dt;
      if (car.s >= car.edge.length) {
        if (!car.next) { this.remove(car); continue; }
        car.s -= car.edge.length;
        ({ edge: car.edge, dir: car.dir } = car.next);
        car.next = null;
      }
      const at = this.sample(car, car.s);
      Object.assign(car, at);
      car.heading += angleDiff(headingOf(at.fx, at.fz), car.heading) * Math.min(1, dt * 8);
    }
  }
}

/** The whole playable state. input uses plain booleans so any control scheme can drive it. */
export class Game {
  constructor(manifest, graph, colliders, { traffic = 24 } = {}) {
    this.world = { surface: new RoadSurface(graph), colliders, bounds: manifest.bounds };
    this.traffic = new Traffic(graph, { max: traffic });
    const s = manifest.spawnPoints[0] ?? { position: [0, 0.2, 0], heading: 0 };
    const [x, y, z] = s.position;
    this.car = new Car({ x, y, z, heading: s.heading, colour: 6 });
    this.walker = new Walker({ x, y, z, heading: s.heading });
    this.driving = true;
  }

  /** Hook for subclasses: more things traffic must stop for. */
  extraObstacles() { return []; }

  get player() { return this.driving ? this.car : this.walker; }

  /** Get out, or get into the nearest car within reach (your own or a passing one). */
  toggleVehicle() {
    const { car, walker, world } = this;
    if (this.driving) {
      if (Math.abs(car.speed) > 3) return false;
      const r = rightOf(forwardOf(car.heading));
      for (const side of [-1.9, 1.9, -3, 3]) {
        const x = car.x + r[0] * side;
        const z = car.z + r[1] * side;
        const ground = world.surface.resolve(x, z, car.y);
        if (!ground || world.colliders.buildingAt(x, z, ground.height)) continue;
        Object.assign(walker, { x, z, y: ground.height, heading: car.heading, speed: 0 });
        car.speed = 0;
        this.driving = false;
        return true;
      }
      return false;
    }
    const reach = (c) => Math.hypot(c.x - walker.x, c.z - walker.z) + Math.abs(c.y - walker.y);
    const best = [...(car.health > 0 ? [car] : []), ...this.traffic.cars].filter((c) => reach(c) < 4).sort((a, b) => reach(a) - reach(b))[0];
    if (!best) return false;
    if (best !== car) {
      this.traffic.remove(best);
      Object.assign(car, { x: best.x, y: best.y, z: best.z, heading: best.heading, colour: best.colour, model: best.model ?? 0, health: 100 });
    }
    car.speed = 0;
    car.steer = 0;
    this.driving = true;
    return true;
  }

  /** Put the player back on the closest street. */
  reset() { this.teleport(this.player.x, this.player.z); }

  /** Put the player in their car exactly at (x, z), e.g. in a driveway. */
  placeAt(x, z, heading) {
    const y = this.world.surface.resolve(x, z, 0)?.height ?? 0;
    Object.assign(this.car, { x, y, z, heading, speed: 0, steer: 0 });
    Object.assign(this.walker, { x, y, z, heading, speed: 0 });
    this.driving = true;
  }

  /** Move the player (and their car, if driving) to the street nearest (x, z). */
  teleport(x, z) {
    const n = this.world.surface.nearest(x, z) ?? { x, z, y: 0, heading: 0 };
    const at = { x: n.x, y: n.y, z: n.z, heading: n.heading, speed: 0 };
    if (this.driving) Object.assign(this.car, at, { steer: 0 });
    else Object.assign(this.walker, at);
    return at;
  }

  update(dt, input, cameraHeading) {
    const axis = (a, b) => (input[a] ? 1 : 0) - (input[b] ? 1 : 0);
    // Analog values (controller, touch stick) override the on/off keys when given.
    const throttle = input.throttle ?? axis('up', 'down');
    const steer = input.steer ?? axis('left', 'right');
    // Wait for the ground under the player to stream in before moving.
    if (!this.world.colliders.loadedAt(this.player.x, this.player.z)) return;
    if (this.driving) {
      this.car.update(dt, { throttle, steer, handbrake: input.brake }, this.world);
    } else {
      this.walker.update(dt, { forward: input.forward ?? axis('up', 'down'), strafe: input.strafe ?? axis('right', 'left'), run: input.run }, cameraHeading, this.world);
    }
    const car = this.car;
    for (const other of this.traffic.cars) {
      const dx = this.player.x - other.x;
      const dz = this.player.z - other.z;
      const d = Math.hypot(dx, dz);
      const min = this.driving ? 2.6 : 1.5;
      if (d >= min || d < 1e-6 || Math.abs(this.player.y - other.y) > 2) continue;
      const shape = this.driving ? CAR_SHAPE : WALKER_SHAPE;
      moveBody(this.player, (dx / d) * (min - d), (dz / d) * (min - d), this.world, shape);
      if (this.driving) car.speed *= 0.9;
      other.speed = 0;
    }
    this.traffic.update(dt, this.player, [...(this.driving ? [car] : [car, this.walker]), ...this.extraObstacles()]);
  }
}
