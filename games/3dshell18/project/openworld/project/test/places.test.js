import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPlaces } from '../src/places.js';
import { worldId } from '../src/game-server.js';

const index = [
  { name: 'Newark', kind: 'city', rank: 9, lat: 40.73, lon: -74.17, label: 'New Jersey', population: 300000 },
  { name: 'Jersey City', kind: 'city', rank: 9, lat: 40.72, lon: -74.05, label: 'New Jersey', population: 290000 },
  { name: 'Jersey City', kind: 'station', rank: 4, lat: 40.73, lon: -74.06, label: 'New Jersey', population: 0 },
  { name: 'Columbus', kind: 'city', rank: 9, lat: 39.96, lon: -83.0, label: 'Ohio', population: 900000 },
  { name: 'Columbus', kind: 'hamlet', rank: 5, lat: 40.07, lon: -74.72, label: 'New Jersey', population: 0 },
  { name: 'Clendenin', kind: 'town', rank: 8, lat: 38.49, lon: -81.35, label: 'West Virginia', population: 1200 },
  { name: 'Clendenin', kind: 'town', rank: 8, lat: 38.4901, lon: -81.3501, label: 'West Virginia', population: 0 },
];

test('place search: names first, state words narrow, duplicates merged', () => {
  assert.deepEqual(searchPlaces(index, 'jersey city').map((p) => p.kind), ['city', 'station']);
  assert.equal(searchPlaces(index, 'columbus new jersey')[0].kind, 'hamlet');
  assert.equal(searchPlaces(index, 'COLUMBUS')[0].label, 'Ohio');
  assert.equal(searchPlaces(index, 'clendenin').length, 1);
  assert.deepEqual(searchPlaces(index, ''), []);
  assert.equal(worldId(38.4905, -81.3489), '38.490_-81.349');
});
