import test from 'node:test';
import assert from 'node:assert/strict';
import { Colliders, Car, Walker, Traffic, Game, RoadSurface } from '../viewer/sim.js';
import * as classify from '../src/classify.js';

const bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
const edge = (way, from, to, points, extra = {}) => ({
  way, from, to, points, class: 'residential', width: 8, oneway: 0, speedKmh: 40,
  length: points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - points[i][0], p[2] - points[i][2]), 0), ...extra,
});
const box = (x0, z0, x1, z1) => ({ base: 0, height: 10, footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], holes: [] });
const world = (edges, tile = {}) => {
  const colliders = new Colliders();
  colliders.addTile({ info: { key: 'a', bounds }, ...tile });
  return { surface: new RoadSurface({ edges }), colliders, bounds };
};
const drive = (car, w, seconds, input) => { for (let i = 0; i < seconds * 30; i++) car.update(1 / 30, input, w); };

test('car accelerates, brakes, reverses and steers', () => {
  const w = world([]);
  const car = new Car();
  drive(car, w, 3, { throttle: 1 });
  assert.ok(car.speed > 12 && car.z < -15 && Math.abs(car.x) < 0.01);
  drive(car, w, 2, { throttle: -1 });
  assert.ok(car.speed < 0);
  const turning = new Car({ speed: 0 });
  drive(turning, w, 1, { throttle: 1, steer: 1 });
  assert.ok(turning.heading > 0.2 && turning.x < 0, 'positive steer turns left');
});

test('walls stop cars and walkers, even at full speed and low frame rate', () => {
  const w = world([], { buildings: [box(-20, -40, 20, -30)] });
  const car = new Car();
  car.speed = 45;
  for (let i = 0; i < 40; i++) car.update(0.25, { throttle: 1 }, w);
  assert.ok(car.z > -30 && !w.colliders.buildingAt(car.x, car.z));
  const walker = new Walker();
  for (let i = 0; i < 600; i++) walker.update(0.1, { forward: 1, run: true }, 0, w);
  assert.ok(walker.z > -30 && walker.z < -29);
});

test('building passages let the road through', () => {
  const road = edge('p', 0, 1, [[0, 0.2, 0], [0, 0.2, -80]], { passage: true });
  const car = new Car({ y: 0.2 });
  drive(car, world([road], { buildings: [box(-20, -40, 20, -30)] }), 6, { throttle: 0.5 });
  assert.ok(car.z < -45);
  assert.equal(classify.road({ highway: 'residential', tunnel: 'building_passage' }).tunnel, false);
});

test('water blocks off-road but not across a mapped road', () => {
  const water = { positions: [-50, 0, -20, 50, 0, -20, 50, 0, -60, -50, 0, -60], indices: [0, 1, 2, 0, 2, 3] };
  const wet = new Car();
  drive(wet, world([], { layers: { water } }), 6, { throttle: 0.6 });
  assert.ok(wet.z > -21);
  const dry = new Car({ y: 0.2 });
  drive(dry, world([edge('r', 0, 1, [[0, 0.2, 10], [0, 0.2, -90]])], { layers: { water } }), 6, { throttle: 0.6 });
  assert.ok(dry.z < -40);
});

test('bridges: climb the ramp, no driving off the side, pass underneath', () => {
  const up = edge('b', 0, 1, [[0, 0.2, 0], [0, 5.7, -80], [0, 5.7, -160]], { bridge: true });
  const w = world([up]);
  const car = new Car({ y: 0.2 });
  for (let i = 0; i < 600 && car.z > -90; i++) car.update(1 / 30, { throttle: 0.5 }, w);
  assert.ok(car.y > 5, `climbed to ${car.y}`);
  drive(car, w, 3, { throttle: 0.4, steer: -1 });
  assert.ok(car.y > 5 && Math.abs(car.x) < 5);
  const under = new Car({ x: -30, z: -120, heading: -Math.PI / 2 });
  drive(under, w, 6, { throttle: 0.5 });
  assert.ok(under.x > 10 && under.y < 1);
});

const cross = {
  nodes: [[0, 0.2, 0], [0, 0.2, 100], [0, 0.2, -100], [100, 0.2, 0], [-100, 0.2, 0]],
  nodeIds: ['n0', 'n1', 'n2', 'n3', 'n4'],
  signals: [[3, 3]],
  edges: [1, 2, 3, 4].map((i) => edge(`w${i}`, i, 0, [[[0, 100], [0, -100], [100, 0], [-100, 0]][i - 1], [0, 0]].map(([x, z]) => [x, 0.2, z]))),
  turnRestrictions: [{ from: 'w1', to: 'w3', via: ['n0'], restriction: 'no_right_turn' }, { from: 'w2', to: 'w1', via: ['n0'], restriction: 'only_straight_on' }],
};

test('traffic: right-hand lanes, turn restrictions, signals', () => {
  const t = new Traffic(cross);
  const north = t.sample({ edge: cross.edges[0], dir: 1 }, 50); // heading north
  assert.ok(north.x > 1 && north.fz === -1);
  const to = (i) => t.choices(cross.edges[i], 1).map((m) => m.edge.way).sort();
  assert.deepEqual(to(0), ['w2', 'w4']);
  assert.deepEqual(to(1), ['w1']);
  assert.ok(t.signalled.has(0));
  let both = 0;
  for (t.time = 0; t.time < 60; t.time += 1) if (t.red(0, 0, -1) === t.red(0, 1, 0)) both++;
  assert.equal(both, 0, 'crossing approaches never share a phase');
});

test('game: leave the car, walk, take a passing car, reset', () => {
  const colliders = new Colliders();
  colliders.addTile({ info: { key: 'a', bounds } });
  const game = new Game({ bounds, spawnPoints: [{ position: [2, 0.2, 60], heading: 0 }] }, cross, colliders, { traffic: 0 });
  game.update(1, { up: true }, 0);
  game.car.speed = 20;
  assert.equal(game.toggleVehicle(), false, 'too fast to get out');
  game.car.speed = 0;
  assert.equal(game.toggleVehicle(), true);
  assert.ok(!game.driving && Math.hypot(game.walker.x - game.car.x, game.walker.z - game.car.z) < 3.1);
  game.traffic.cars.push({ x: game.walker.x + 1, y: 0.2, z: game.walker.z, heading: 1, colour: 3 });
  assert.equal(game.toggleVehicle(), true);
  assert.equal(game.car.colour, 3);
  assert.equal(game.traffic.cars.length, 0);
  Object.assign(game.car, { x: 40, z: 40 });
  game.reset();
  assert.ok(Math.min(Math.abs(game.car.x), Math.abs(game.car.z)) < 0.01);
});
