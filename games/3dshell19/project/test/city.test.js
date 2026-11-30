import test from 'node:test';
import assert from 'node:assert/strict';
import { Colliders } from '../viewer/sim.js';
import { City, Router, Pedestrians, Police, Jobs, ahead, steerTowards, lineOfSight } from '../viewer/city.js';

const bounds = { minX: -600, maxX: 600, minZ: -600, maxZ: 600 };
const NODES = [[-200, 0.2, 0], [0, 0.2, 0], [200, 0.2, 0], [200, 0.2, -200], [0, 0.2, -200]];
const edge = (way, from, to, extra = {}) => {
  const a = NODES[from];
  const b = NODES[to];
  const points = Array.from({ length: 41 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 40, 0.2, a[2] + ((b[2] - a[2]) * i) / 40]);
  return { way, from, to, points, length: Math.hypot(b[0] - a[0], b[2] - a[2]), width: 8, oneway: 0, speedKmh: 40, class: 'residential', name: way, ...extra };
};
// A rectangle of streets east of a spur; the top street is one-way westbound.
const graph = {
  nodes: NODES,
  edges: [edge('West', 0, 1), edge('South', 1, 2), edge('East', 2, 3), edge('North', 3, 4, { oneway: 1 }), edge('Mid', 4, 1)],
};
const open = (tile = {}) => {
  const colliders = new Colliders();
  colliders.addTile({ info: { key: 'a', bounds }, ...tile });
  return colliders;
};
const manifest = { bounds, spawnPoints: [{ position: [-100, 0.2, 0], heading: -Math.PI / 2 }] };
const wall = { base: 0, height: 10, footprint: [[-5, -30], [5, -30], [5, -20], [-5, -20]], holes: [] };

test('routing honours one-way for the player but not for police', () => {
  const r = new Router(graph);
  const legal = r.field(3);
  assert.equal(legal.cost.get(4), 600); // cannot go east along North
  assert.equal(r.field(3, { oneWay: false }).cost.get(4), 200);
  const route = r.route(legal, { x: -100, y: 0.2, z: 0 });
  assert.deepEqual(route.at(-1), NODES[3]);
  assert.ok(route[0][0] > -101 && route[0][0] < -90, 'starts on the current street, ahead of the car');
});

test('route following helpers', () => {
  const path = [[0, 0, 0], [0, 0, -5], [0, 0, -10], [0, 0, -15]];
  assert.deepEqual(ahead(path, 0, -4)[0], [0, 0, -15]);
  assert.ok(steerTowards({ x: 0, z: 0, heading: 0, speed: 0 }, { x: -10, z: -10 }, 10).steer > 0);
  const behind = steerTowards({ x: 0, z: 0, heading: 0, speed: 0 }, { x: 1, z: 30 }, 10);
  assert.ok(behind.throttle < 0, 'backs up to turn round');
  assert.equal(lineOfSight(open({ buildings: [wall] }), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -60 }), false);
});

test('pedestrians stay on pavements, get knocked down, get up again', () => {
  const peds = new Pedestrians(graph, open(), { max: 10 });
  for (let i = 0; i < 300; i++) peds.update(0.05, { x: 0, z: 0 });
  assert.equal(peds.list.length, 10);
  const p = peds.list[0];
  const car = { x: p.x, y: 0.2, z: p.z + 1, heading: 0, speed: 10 };
  assert.ok(peds.update(0.05, p, car) >= 1);
  assert.ok(p.down > 0);
  const parked = { ...car, x: p.x, z: p.z, speed: 0 };
  assert.equal(peds.update(0.05, p, parked), 0, 'a stationary car hurts nobody');
  for (let i = 0; i < 120; i++) peds.update(0.05, p);
  assert.ok(p.down <= 0);
});

test('wanted level: police chase and arrest, or give up', () => {
  const game = new City(manifest, graph, open(), { traffic: 0, people: 0, cash: 250 });
  game.police.crime(5);
  assert.equal(game.police.stars, 3);
  for (let i = 0; i < 30 * 90 && !game.events.some((e) => e.type === 'busted'); i++) game.update(1 / 30, {}, 0);
  assert.ok(game.events.some((e) => e.type === 'busted'));
  assert.equal(game.cash, 150);
  assert.equal(game.police.stars, 0);

  const police = new Police(new Router(graph), { colliders: open(), surface: game.world.surface, bounds });
  police.crime(1);
  const hidden = { x: 5000, y: 0, z: 5000 };
  for (let i = 0; i < 200 && police.heat; i++) police.update(0.1, hidden);
  assert.equal(police.heat, 0);
});

test('jobs: pick up, deliver for cash, or run out of time', () => {
  const game = new City(manifest, graph, open(), { traffic: 0, people: 0 });
  game.takeJob();
  assert.equal(game.jobs.current.stage, 'pickup');
  const go = () => { const s = game.jobs.current.spot; Object.assign(game.car, { x: s.x, y: s.y, z: s.z, speed: 0 }); game.update(0.05, {}, 0); };
  go();
  assert.equal(game.jobs.current.stage, 'dropoff');
  go();
  assert.equal(game.jobs.current, null);
  assert.ok(game.cash > 0);
  const jobs = new Jobs(game.router, bounds);
  jobs.start({ x: -100, y: 0.2, z: 0 });
  jobs.current.time = 0.01;
  assert.equal(jobs.update(1, { x: -100, y: 0.2, z: 0 }).type, 'failed');
});

test('pedestrians never stand inside cars and traffic keeps its distance', () => {
  const city = new City(manifest, graph, open(), { traffic: 14, people: 30 });
  city.driving = false;
  city.walker.x = 0; city.walker.z = 5;
  let worstCar = Infinity;
  let overlaps = 0;
  for (let i = 0; i < 60 * 90; i++) {
    city.update(1 / 20, { throttle: 0, brake: 0, steer: 0 }, 0);
    const cars = city.traffic.cars;
    for (let a = 0; a < cars.length; a++) {
      for (let b = a + 1; b < cars.length; b++) worstCar = Math.min(worstCar, Math.hypot(cars[a].x - cars[b].x, cars[a].z - cars[b].z));
      for (const p of city.people.list) {
        const f = [Math.sin(-cars[a].heading), -Math.cos(cars[a].heading)];
        const dx = p.x - cars[a].x; const dz = p.z - cars[a].z;
        if (p.down <= 0 && Math.abs(dx * f[0] + dz * f[1]) < 1.8 && Math.abs(dx * -f[1] + dz * f[0]) < 0.9 && Math.abs(cars[a].speed) > 1) overlaps++;
      }
    }
  }
  assert.ok(city.traffic.cars.length > 0);
  assert.ok(worstCar > 1.8, `cars came within ${worstCar.toFixed(2)} m`);
  assert.equal(overlaps, 0);
});
