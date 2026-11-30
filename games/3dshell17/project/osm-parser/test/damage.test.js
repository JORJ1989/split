import test from 'node:test';
import assert from 'node:assert/strict';
import { Colliders, Car } from '../viewer/sim.js';
import { City } from '../viewer/city.js';
import { pitchedRoof } from '../src/world/build.js';
import { signedArea } from '../src/geometry.js';

const bounds = { minX: -600, maxX: 600, minZ: -600, maxZ: 600 };
const line = (n) => Array.from({ length: n + 1 }, (_, i) => [-300 + (600 * i) / n, 0.2, 0]);
const graph = { nodes: [[-300, 0.2, 0], [300, 0.2, 0]], edges: [{ way: 'w1', from: 0, to: 1, points: line(60), length: 600, width: 8, oneway: 0, speedKmh: 40, class: 'residential', name: 'Main' }] };
const world = (tile = {}) => {
  const c = new Colliders();
  c.addTile({ info: { key: 'a', bounds }, ...tile });
  return c;
};
const manifest = { bounds, spawnPoints: [{ position: [-200, 0.2, 0], heading: -Math.PI / 2 }] };
const wall = { base: 0, height: 10, footprint: [[-150, -20], [-140, -20], [-140, 20], [-150, 20]], holes: [] };

test('crashing into a wall damages the car, and a wreck cannot drive', () => {
  const game = new City(manifest, graph, world({ buildings: [wall] }), { traffic: 0, people: 0 });
  for (let i = 0; i < 30 * 8; i++) game.update(1 / 30, { up: true }, 0);
  assert.ok(game.car.health < 100 && game.car.health > 0, `health ${game.car.health}`);
  assert.ok(game.events.some((e) => e.type === 'crash'));
  game.hurt(500);
  assert.equal(game.car.health, 0);
  assert.ok(game.events.some((e) => e.type === 'wrecked'));
  Object.assign(game.car, { x: -250, speed: 0 });
  for (let i = 0; i < 30 * 3; i++) game.update(1 / 30, { up: true }, 0);
  assert.ok(Math.abs(game.car.x + 250) < 0.01, 'dead engine');
  assert.equal(game.toggleVehicle(), true);
  assert.equal(game.toggleVehicle(), false, 'cannot get back into a wreck');
});

test('gentle bumps do no damage', () => {
  const car = new Car();
  const game = new City(manifest, graph, world({ buildings: [{ ...wall, footprint: [[-200, -6], [-195, -6], [-195, -4], [-200, -4]] }] }), { traffic: 0, people: 0 });
  game.car.speed = 0;
  for (let i = 0; i < 30 * 4; i++) game.update(1 / 30, { up: i < 20 }, 0);
  assert.equal(game.car.health, 100);
  assert.equal(car.health, 100);
});

test('stopping at a mapped gas station repairs the car for cash', () => {
  const game = new City(manifest, graph, world({ pois: [{ kind: 'amenity:fuel', name: null, x: -195, z: 6 }] }), { traffic: 0, people: 0, cash: 50 });
  game.car.health = 40;
  for (let i = 0; i < 30 * 3; i++) game.update(1 / 30, {}, 0);
  assert.equal(game.car.health, 100);
  assert.equal(game.cash, 20);
  assert.ok(game.events.some((e) => e.type === 'repair'));
  game.car.health = 10;
  game.cash = 0;
  for (let i = 0; i < 30 * 3; i++) game.update(1 / 30, {}, 0);
  assert.equal(game.car.health, 100, 'free when broke');
});

test('pitched roofs on small rectangular houses only', () => {
  const house = (outer, extra = {}) => ({ id: 'w5', kind: 'house', outer, holes: [], ...extra });
  const rect = [[0, 0], [12, 0], [12, 0.001 + 8], [6, 8.0005], [0, 8]]; // extra collinear node
  const roof = pitchedRoof(house(rect), 0, 7);
  assert.ok(roof);
  assert.ok(roof.eaves < 7 && Math.abs(roof.ridge - 7) < 1e-9);
  let plan = 0;
  for (const f of [...roof.slopes, ...(roof.gable ? [] : roof.ends)]) plan += Math.abs(signedArea(f.map(([x, y]) => [x, y])));
  if (roof.gable) for (const f of roof.ends) assert.ok(Math.abs(signedArea(f.map(([x, y]) => [x, y]))) < 1e-6, 'gable ends are vertical');
  assert.ok(Math.abs(plan - 96) < 0.1, `roof covers the footprint (${plan})`);
  assert.equal(pitchedRoof(house(rect, { roofShape: 'flat' }), 0, 7), null);
  assert.equal(pitchedRoof(house(rect, { kind: 'office' }), 0, 7), null);
  assert.equal(pitchedRoof(house([[0, 0], [12, 0], [6, 8]]), 0, 7), null, 'not a rectangle');
  assert.equal(pitchedRoof(house([[0, 0], [60, 0], [60, 40], [0, 40]]), 0, 7), null, 'too big');
  const tagged = pitchedRoof(house([[0, 0], [60, 0], [60, 40], [0, 40]], { kind: 'church', roofShape: 'hipped' }), 0, 20);
  assert.ok(tagged && !tagged.gable);
});

test('controller buttons register once per press', async () => {
  const { PadReader } = await import('../viewer/controls.js');
  const fake = { connected: true, axes: [0.05, -1, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  globalThis.navigator ??= {};
  const nav = globalThis.navigator;
  const old = nav.getGamepads;
  Object.defineProperty(nav, 'getGamepads', { value: () => [null, fake], configurable: true });
  const pad = new PadReader();
  assert.equal(pad.read().pressed(0), false);
  fake.buttons[0] = { pressed: true, value: 1 };
  const first = pad.read();
  assert.equal(first.pressed(0), true);
  assert.equal(first.lx, 0, 'dead zone');
  assert.equal(first.ly, -1);
  assert.equal(pad.read().pressed(0), false, 'held, not pressed again');
  Object.defineProperty(nav, 'getGamepads', { value: old, configurable: true });
});
