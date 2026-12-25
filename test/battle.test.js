import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { ELEMENTS } from '../src/battle/Element.js';
import { Shrine } from '../src/Shrine.js';
import { upgradeV1 } from '../src/SaveStore.js';

const run = (battle, seconds) => {
  for (let i = 0; i < seconds * 30; i++) { if (battle.draft) battle.autoDraft(); battle.step(); }
  return battle;
};
const withFoe = (kind = 'oni', x = 100, y = 0) => {
  const b = new Battle({}, 1), foe = Enemy.spawn(b.nextId++, kind, 1, x, y);
  b.enemies.push(foe);
  return [b, foe];
};

test('the same seed plays out the same run', () => {
  const a = run(new Battle({}, 42), 90), b = run(new Battle({}, 42), 90);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('a run saved mid-battle resumes exactly where it was', () => {
  const live = run(new Battle({ damage: 5 }, 7), 70);
  const loaded = Battle.fromJSON(JSON.parse(JSON.stringify(live)));
  live.events = [];
  assert.equal(JSON.stringify(run(live, 40)), JSON.stringify(run(loaded, 40)));
});

test('an undefended pagoda falls, and the run stops', () => {
  const b = run(new Battle({}, 3), 1200);
  assert.ok(b.over);
  const { time } = b;
  b.step();
  assert.equal(b.time, time);
});

test('each pair of elements sets off its own reaction and uses up the mark', () => {
  for (const [first, second, id] of [['fire', 'frost', 'shatter'], ['storm', 'fire', 'overload'], ['frost', 'storm', 'stasis']]) {
    const [b, foe] = withFoe();
    b.mark(foe, ELEMENTS[first], 1);
    assert.equal(foe.mark, first);
    b.mark(foe, ELEMENTS[second], 1);
    assert.equal(b.stats[id], 1, id);
    assert.equal(foe.mark, null);
  }
});

test('the same element twice does not react', () => {
  const [b, foe] = withFoe();
  b.mark(foe, ELEMENTS.fire, 1);
  b.mark(foe, ELEMENTS.fire, 1);
  assert.deepEqual([b.stats.shatter, b.stats.overload, b.stats.stasis], [0, 0, 0]);
});

test('a frozen foe stands still and takes 30% more damage', () => {
  const [b, foe] = withFoe();
  foe.freeze(1);
  foe.advance(0.1);
  assert.equal(foe.x, 100);
  const { hp } = foe;
  b.damage(foe, 10, 'bolt');
  assert.ok(Math.abs(hp - foe.hp - 13) < 1e-9);
});

test('bolts follow the ring order and skip empty slots', () => {
  const { ring } = new Battle({}, 1);
  ring.slots = ['fire', null, 'storm', 'frost', null];
  assert.deepEqual([ring.draw(), ring.draw(), ring.draw(), ring.draw()], ['fire', 'storm', 'frost', 'fire']);
});

test('ki buys an upgrade once and never goes negative', () => {
  const { pagoda } = new Battle({}, 1);
  pagoda.ki = pagoda.cost('damage');
  const before = pagoda.stat('damage');
  assert.ok(pagoda.buy('damage'));
  assert.ok(pagoda.stat('damage') > before);
  assert.equal(pagoda.ki, 0);
  assert.equal(pagoda.buy('damage'), false);
});

test('every draft offers three different choices', () => {
  const b = new Battle({ health: 80, damage: 80 }, 5);
  let drafts = 0;
  for (let i = 0; i < 24 * 30 * 30; i++) {
    b.step();
    if (!b.draft) continue;
    drafts++;
    assert.equal(new Set(b.draft.options.map(o => o.kind + o.id)).size, 3);
    b.chooseDraft(drafts % 3);
  }
  assert.ok(drafts >= 6);
});

test('the shrine banks a run and caps offline jade at 8 hours', () => {
  const s = new Shrine(), b = new Battle({}, 1);
  Object.assign(b, { jade: 120.9, time: 120 });
  b.waves.number = 9;
  assert.deepEqual(s.bank(b), { jade: 120, record: true, wave: 9 });
  const day = s.keepVigil(86400);
  assert.equal(day, 8 * 60 * 60 * 0.2);
  assert.equal(s.keepVigil(-50), 0);
  assert.equal(s.jade, 120 + day);
});

test('a save from the first theme still loads, with its run', () => {
  const b = run(new Battle({ damage: 9 }, 7), 60);
  b.events = [];
  const now = JSON.stringify({ shrine: { jade: 77, levels: { damage: 9 } }, battle: b });
  const names = { shrine: 'sanctum', jade: 'embers', pagoda: 'spire', ki: 'mana', bellIn: 'novaIn', charm: 'rune', kappa: 'goblin', kitsune: 'wolf', oni: 'troll', lantern: 'hexer' };
  const old = now.replace(/"(\w+)"/g, (whole, w) => (names[w] ? `"${names[w]}"` : whole));
  assert.notEqual(old, now);
  assert.equal(upgradeV1(old), now);
  const loaded = Battle.fromJSON(JSON.parse(upgradeV1(old)).battle);
  assert.equal(JSON.stringify(run(loaded, 20)), JSON.stringify(run(b, 20)));
});
