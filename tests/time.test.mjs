import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayAt, fromSpot, marks, rest, spots, toSpot } from '../src/lib/time.ts';
import { speedometer } from '../src/lib/drag.ts';

const landing = ['2026-08-05', '2026-08-05', '2026-09-29', '2026-10-21', '2026-12-23'];
const iso = (d) => d.toISOString().slice(0, 10);

test('versions stand by their dates, with room between two from the same day', () => {
  const s = spots(landing, 0.1);
  assert.equal(s[0], 0);
  assert.equal(s.at(-1), 1);
  assert.ok(Math.abs(s[1] - 0.1) < 1e-9);
  assert.ok(Math.abs(s[2] - 55 / 140) < 1e-9);
  // Pushed together at the end, or more versions than fit: still in order, still inside.
  for (const [dates, gap] of [[['2026-01-01', '2026-12-29', '2026-12-30', '2026-12-31'], 0.2], [landing, 0.9], [Array(5).fill('2026-01-01'), 0.1]]) {
    const all = spots(dates, gap);
    assert.equal(all[0], 0);
    assert.equal(all.at(-1), 1);
    for (let i = 1; i < all.length; i++) assert.ok(all[i] > all[i - 1], `${all}`);
  }
  assert.deepEqual(spots(['2026-01-01']), [0]);
});

test('a place in time and its spot on the ruler lead back to each other', () => {
  const s = spots(landing);
  for (const at of [0, 0.3, 1, 1.5, 2.99, 4]) assert.ok(Math.abs(fromSpot(toSpot(at, s), s) - at) < 1e-9, `${at}`);
  assert.equal(fromSpot(-1, s), 0);
  assert.equal(fromSpot(2, s), 4);
});

test('the date runs through the days between two versions', () => {
  assert.equal(iso(dayAt(0, landing)), '2026-08-05');
  assert.equal(iso(dayAt(1.5, landing)), '2026-09-02');
  assert.equal(iso(dayAt(4, landing)), '2026-12-23');
});

test('the marks are Mondays and the first of each month', () => {
  const all = marks(landing, spots(landing));
  assert.equal(all.filter((m) => m.month).length, 4); // September to December
  assert.equal(all.length, 20 + 4 - 0); // no first of a month in there is a Monday
});

test('a drag rests on a version nearby, a flick goes on, and anywhere else it stays', () => {
  assert.equal(rest(1.05, 0, 4), 1);
  assert.equal(rest(1.5, 0, 4), 1.5);
  assert.equal(rest(1.2, 3, 4), 2);
  assert.equal(rest(1.8, -3, 4), 1);
  assert.equal(rest(4, 3, 4), 4);
});

test('the speed is that of the last moment: a drag held still has none', () => {
  let t = 0;
  const s = speedometer(() => t);
  s.reset(0);
  for (let i = 1; i <= 5; i++) { t += 16; s.add(i * 0.1); }
  assert.ok(Math.abs(s.read() - 6.25) < 0.01);
  t += 300;
  assert.equal(s.read(), 0);
});
