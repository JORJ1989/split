import test from 'node:test';
import assert from 'node:assert/strict';
import { daylight, GameClock } from '../viewer/daylight.js';

test('sun: up at noon, down at midnight, rising in the east', () => {
  const noon = daylight(12);
  const midnight = daylight(0);
  const sunrise = daylight(6.2);
  assert.ok(noon.elevation > 0.8 && noon.night === 0 && noon.day > 0.99);
  assert.ok(midnight.elevation < -0.8 && midnight.night === 1);
  assert.ok(sunrise.sunDir[0] > 0.9, 'east is +X');
  assert.ok(daylight(17.9).dusk > 0.3, 'sunset glow');
  assert.ok(midnight.lightDir[1] > 0, 'moonlight comes from above');
});

test('clock runs one game hour per real minute and keeps its time', () => {
  let now = 0;
  const clock = new GameClock({ key: 'test-clock', now: () => now, start: 23.5 });
  assert.equal(clock.label(), '11:30 PM');
  now += 60_000;
  assert.equal(clock.label(), '12:30 AM');
  clock.advance(2);
  assert.equal(clock.label(), '2:30 AM');
  now += 30 * 60_000;
  assert.ok(Math.abs(clock.time - 8.5) < 1e-9);
});
