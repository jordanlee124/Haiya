import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Research } from '../src/Research.js';
import { Shrine } from '../src/Shrine.js';
import { Battle } from '../src/battle/Battle.js';
import { RESEARCH, BELL_COOLDOWN } from '../src/data.js';
import { fmtTime } from '../src/ui/format.js';

const NOW = 1.8e12, MINUTE = 60000;
const reload = research => new Research(JSON.parse(JSON.stringify(research)));
const rich = (bestWave = 0) => new Shrine({ jade: 1e6, bestWave });

test('a study costs jade once and finishes on time, not before', () => {
  const r = new Research(), s = new Shrine({ jade: 50 });
  assert.ok(r.start('ink', s, NOW));
  assert.equal(s.jade, 20);
  assert.deepEqual(r.settle(NOW + 5 * MINUTE - 1), []);
  assert.deepEqual(r.settle(NOW + 5 * MINUTE), ['ink']);
  assert.deepEqual(r.settle(NOW + 50 * MINUTE), []);
  assert.equal(r.level('ink'), 1);
});

test('a study finishes while the game is closed, and the news waits for the player', () => {
  const r = new Research();
  r.start('bell', rich(), NOW);
  const back = reload(r);
  assert.deepEqual(back.settle(NOW + 86400000), ['bell']);
  assert.deepEqual(reload(back).news, ['bell']);
});

test('each scribe takes one study, no two take the same, and more join at later waves', () => {
  const r = new Research(), s = rich();
  assert.ok(r.start('ink', s, NOW));
  assert.equal(r.start('cedar', s, NOW), false);
  s.bestWave = 25;
  assert.equal(r.start('ink', s, NOW), false);
  assert.ok(r.start('cedar', s, NOW));
  assert.equal(r.hasFreeScribe(s), false);
});

test('a study cannot start without enough jade or past its last level', () => {
  assert.equal(new Research().start('ink', new Shrine({ jade: 29 }), NOW), false);
  assert.equal(new Research({ levels: { hourglass: 2 } }).start('hourglass', rich(), NOW), false);
});

test('stopping gives back exactly what was paid', () => {
  const r = new Research({ levels: { ink: 3 } }), s = rich();
  r.start('ink', s, NOW);
  assert.ok(s.jade < 1e6);
  r.stop('ink', s);
  assert.equal(s.jade, 1e6);
  assert.equal(r.level('ink'), 3);
  assert.equal(r.stop('ink', s), false);
});

test('setting the clock back never makes a study longer than its full time', () => {
  const r = new Research();
  r.start('ink', rich(), NOW);
  r.settle(NOW - 1e10);
  assert.equal(r.nextIn(NOW - 1e10), 5 * MINUTE);
});

test('night lamps shorten later studies', () => {
  assert.ok(new Research({ levels: { lamps: 5 } }).duration('ink') < new Research().duration('ink'));
});

test('finished studies strengthen the next run', () => {
  const levels = Object.fromEntries(Object.keys(RESEARCH).map(id => [id, 2]));
  const plain = new Battle({}, 1), wise = new Battle({}, 1, 0, levels);
  for (const id of ['damage', 'health', 'tithe']) assert.ok(wise.pagoda.stat(id) > plain.pagoda.stat(id), id);
  assert.equal(wise.pagoda.ki, plain.pagoda.ki + 50);
  assert.equal(wise.pagoda.hp, wise.pagoda.stat('health'));
  wise.castBell();
  assert.equal(wise.bellIn, BELL_COOLDOWN - 3);
});

test('saves from before the shrine load, with their run', () => {
  assert.deepEqual(new Research(undefined).studies, []);
  const old = JSON.parse(JSON.stringify(new Battle({}, 1)));
  delete old.pagoda.research;
  const b = Battle.fromJSON(old);
  assert.equal(b.pagoda.stat('damage'), new Battle({}, 1).pagoda.stat('damage'));
  assert.ok(b.castBell());
  assert.equal(b.bellIn, BELL_COOLDOWN);
});

test('waiting times read in two units at most', () => {
  assert.deepEqual([500, 60000, 250000, 12000000, 187200000].map(fmtTime), ['1s', '1m', '4m 10s', '3h 20m', '2d 4h']);
});
