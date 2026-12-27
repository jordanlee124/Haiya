import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OMAMORI, OFFERING_COINS, LUCKY_KI } from '../src/data.js';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { Draft } from '../src/battle/Draft.js';
import { Sash } from '../src/battle/Sash.js';
import { Shrine } from '../src/Shrine.js';
import { OmamoriCase, OMAMORI_MAX } from '../src/OmamoriCase.js';

const wearing = (omamori, permanent = {}) => new Battle(permanent, 1, { omamori });
const foe = (b, kind = 'oni', x = 100, y = 0) => {
  const e = Enemy.spawn(b.nextId++, kind, 1, x, y);
  e.hp = e.max = 1e6;
  b.enemies.push(e);
  return e;
};
const caseAt = (bestWave, data) => new OmamoriCase(new Shrine({ bestWave }), data);

test('every omamori gets better with each level', () => {
  for (const [id, o] of Object.entries(OMAMORI)) {
    for (let l = 1; l < OMAMORI_MAX; l++) assert.ok(id === 'trade' ? o.value(l + 1) < o.value(l) : o.value(l + 1) > o.value(l), id);
    assert.ok(o.kanji.length === 2);
  }
});

test('the first offerings bring four different omamori, and the first is worn', () => {
  const c = caseAt(11, { coins: 4 * OFFERING_COINS });
  for (let i = 0; i < 4; i++) assert.ok(c.offer(() => 0).isNew);
  assert.equal(c.found.length, 4);
  assert.equal(c.worn.length, 1);
  assert.equal(c.coins, 0);
  assert.equal(c.offer(), null);
});

test('offerings never bring an omamori that is already at its highest level, and stop when all are', () => {
  const c = caseAt(100, { coins: 1e6 });
  let n = 0;
  while (c.offer()) assert.ok(++n < 1000);
  assert.equal(n, 15 * Object.keys(OMAMORI).length);
  assert.ok(Object.keys(OMAMORI).every(id => c.maxed(id)));
});

test('bosses leave one coin each, and three the first time', () => {
  const shrine = new Shrine(), c = new OmamoriCase(shrine), b = new Battle({}, 1);
  b.waves.number = 21;
  assert.equal(c.bank(21, shrine.bank(b).relics), 6);
  assert.equal(c.bank(21, shrine.bank(b).relics), 2);
  assert.equal(c.bank(9, 0), 0);
});

test('a player from before omamori gets coins for bosses already beaten, once', () => {
  const c = caseAt(35);
  assert.equal(c.coins, 9);
  c.offer();
  assert.equal(caseAt(35, JSON.parse(JSON.stringify(c))).coins, 6);
});

test('with no slot free, the one worn longest makes room', () => {
  const c = caseAt(25, { copies: { evil: 1, home: 1, ties: 1 }, worn: ['evil', 'home'] });
  assert.equal(c.toggle('ties'), 'evil');
  assert.deepEqual(c.worn, ['home', 'ties']);
  c.toggle('home');
  assert.deepEqual(c.worn, ['ties']);
  assert.equal(c.toggle('wealth'), null);
  assert.deepEqual(c.worn, ['ties']);
});

test('a damaged save cannot wear unknown, unowned or too many omamori', () => {
  const c = caseAt(1, { coins: 'x', copies: { evil: 2, home: 1, ghost: 5, ties: -3 }, worn: ['ghost', 'ties', 'evil', 'evil', 'home'] });
  assert.equal(c.coins, 0);
  assert.deepEqual(c.worn, ['evil']);
  assert.deepEqual(c.found.sort(), ['evil', 'home']);
});

test('a run saved while wearing omamori resumes exactly where it was', () => {
  const all = Object.fromEntries(Object.keys(OMAMORI).map(id => [id, 3]));
  const run = (b, seconds) => { for (let i = 0; i < seconds * 30; i++) { if (b.draft) b.autoDraft(); b.step(); } return b; };
  const live = run(wearing(all, { damage: 5 }), 70), loaded = Battle.fromJSON(JSON.parse(JSON.stringify(live)));
  assert.ok(loaded.sash instanceof Sash);
  live.events = [];
  assert.equal(JSON.stringify(run(live, 40)), JSON.stringify(run(loaded, 40)));
});

test('a run saved before omamori still loads and plays', () => {
  const data = JSON.parse(JSON.stringify(new Battle({}, 1)));
  delete data.sash;
  const b = Battle.fromJSON(data);
  for (let i = 0; i < 300; i++) b.step();
  assert.ok(b.time > 9);
});

test('warding off evil saves the pagoda once', () => {
  const b = wearing({ evil: 1 }), e = foe(b, 'oni', 60);
  b.pagoda.hp = -1; b.step();
  assert.ok(!b.over && b.pagoda.hp >= b.pagoda.stat('health') * 0.38 && e.distance > 200);
  b.pagoda.hp = -1; b.step();
  assert.ok(b.over);
});

test('safe home stops the first blows of each wave', () => {
  const b = wearing({ home: 1 }), blows = OMAMORI.home.value(1);
  b.sash.greetWave(b.pagoda);
  assert.deepEqual(Array.from({ length: blows + 1 }, () => b.sash.stopsBlow()), [...Array(blows).fill(true), false]);
  b.sash.greetWave(b.pagoda);
  assert.ok(b.sash.stopsBlow());
});

test('safe travels slows a walk, but not how long a freeze lasts', () => {
  const walk = levels => { const b = wearing(levels), e = foe(b, 'tengu', 200); b.moveEnemies(1); return 200 - e.x; };
  assert.ok(Math.abs(walk({ travel: 5 }) / walk({}) - 0.74) < 1e-9);
  const b = wearing({ travel: 5 }), e = foe(b);
  e.freeze(1); b.moveEnemies(0.5);
  assert.equal(e.frozenT, 0.5);
});

test('healing mends at the start of a wave, never past full health', () => {
  const b = wearing({ healing: 5 }), full = b.pagoda.stat('health');
  b.pagoda.hp = full * 0.2; b.sash.greetWave(b.pagoda);
  assert.ok(Math.abs(b.pagoda.hp - full * 0.7) < 1e-9);
  b.sash.greetWave(b.pagoda);
  assert.equal(b.pagoda.hp, full);
});

test('victory hurts the big foes more and nobody else', () => {
  const b = wearing({ victory: 5 }), lost = kind => { const e = foe(b, kind); b.damage(e, 100, 'bolt'); return Math.round(1e6 - e.hp); };
  assert.deepEqual(['boss', 'oni', 'kappa', 'tengu'].map(lost), [190, 190, 100, 100]);
});

test('tied fates strikes the nearest other foe, and no one when alone', () => {
  const b = wearing({ ties: 5 }), a = foe(b, 'oni', 100, 0), near = foe(b, 'oni', 120, 0), far = foe(b, 'oni', 180, 0);
  b.rng.next = () => 0;
  b.sash.tieFates(b, a, 50);
  assert.deepEqual([a, near, far].map(e => Math.round(1e6 - e.hp)), [0, 50, 0]);
  b.enemies = [a];
  b.sash.tieFates(b, a, 50);
  assert.equal(a.hp, 1e6);
});

test('thriving trade makes every twentieth upgrade free, even with no ki', () => {
  const { pagoda } = wearing({ trade: 1 });
  pagoda.ki = 1e9;
  for (let i = 0; i < 19; i++) { assert.ok(pagoda.cost('damage') > 0); pagoda.buy('damage'); }
  pagoda.ki = 0;
  assert.equal(pagoda.cost('tithe'), 0);
  assert.ok(pagoda.buy('tithe'));
  assert.ok(pagoda.cost('tithe') > 0 && !pagoda.canBuy('damage'));
});

test('better fortune multiplies the ki of lucky kills', () => {
  const ki = levels => { const b = wearing(levels), e = foe(b), before = b.pagoda.ki; b.rng.next = () => 0; e.hp = 1; b.damage(e, 10, 'bolt'); return b.pagoda.ki - before; };
  assert.ok(Math.abs(ki({ fortune: 1 }) / ki({}) - LUCKY_KI) < 1e-9);
});

test('passing exams gives a gift twice, but never overfills the ring', () => {
  const b = wearing({ exams: 5 });
  b.rng.next = () => 0;
  const gift = (kind, id) => { b.draft = new Draft([{ kind, id }]); b.chooseDraft(0); };
  gift('empower', 'fire');
  assert.equal(b.ring.power.fire, 2);
  for (let i = 0; i < 2; i++) gift('charm', 'storm');
  assert.equal(b.ring.slots.length, 5);
  assert.equal(b.ring.count('storm'), 4);
});

test('money luck adds jade from bosses only', () => {
  const jade = (levels, kind) => { const b = wearing(levels), e = foe(b, kind); e.hp = 1; b.damage(e, 10, 'bolt'); return b.jade; };
  assert.ok(Math.abs(jade({ wealth: 5 }, 'boss') / jade({}, 'boss') - 3) < 1e-9);
  assert.equal(jade({ wealth: 5 }, 'oni'), 0);
});
