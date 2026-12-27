import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { Tally } from '../src/battle/Tally.js';
import { Recap, SOURCES } from '../src/Recap.js';
import { Hindsight } from '../src/Hindsight.js';
import { FESTIVALS } from '../src/festivals.js';
import { Trial } from '../src/battle/Trial.js';
import { SPIRITS } from '../src/battle/Spirit.js';
import { PATHS } from '../src/battle/Path.js';
import { Bot } from '../tools/balance.js';

const sum = counts => Object.values(counts).reduce((a, b) => a + b, 0);

// Plays until the pagoda falls, and lets hindsight watch if there is any.
function fall(battle, hindsight) {
  const bot = new Bot();
  for (let tick = 1; !battle.over; tick++) {
    battle.step();
    hindsight?.watch(battle);
    battle.events.length = 0;
    if (battle.draft) battle.autoDraft();
    if (tick % 15 === 0) bot.shop(battle.pagoda);
  }
  return battle;
}

test('damage counts only the health a foe still had, under the source that dealt it', () => {
  const b = new Battle({}, 1), foe = Enemy.spawn(1, 'kappa', 1, 100, 0);
  b.enemies.push(foe);
  b.damage(foe, foe.max / 4, 'burn');
  b.damage(foe, foe.max * 50, 'bolt', 'thorns');
  assert.deepEqual(b.tally.dealt, { burn: foe.max / 4, thorns: foe.max * 0.75 });
});

test('what a guardian does through a charm link is credited to the guardian', () => {
  const b = new Battle({ damage: 20 }, 1, { spirits: { byakko: 1 } });
  b.arrive('oni', 80, 0);
  b.spirits.charges.byakko = 1e9;
  b.spirits.tick(b, 1 / 30);
  assert.ok(b.tally.dealt.byakko > 0);
  assert.equal(b.tally.dealt.shatter, undefined);
  assert.equal(b.spirits.acting, null);
});

test('every source of damage in the game has a name in the recap', () => {
  const seen = new Set();
  const note = b => Object.keys(b.tally.dealt).forEach(id => seen.add(id));
  const spirits = Object.fromEntries(Object.keys(SPIRITS).map(id => [id, 3])), ids = Object.keys(PATHS);
  for (let i = 0; i < ids.length; i += 2) {
    const b = new Battle({ damage: 15, health: 15, thorns: 5 }, i + 1, { spirits, omamori: { ties: 3 } });
    b.pagoda.ki = 5000;
    for (const id of ids.slice(i, i + 2)) while (b.paths.buy(id, b.pagoda));
    note(fall(b));
  }
  for (const id of Object.keys(FESTIVALS)) note(fall(new Battle({}, 3, { trial: new Trial(id, 1) })));
  assert.deepEqual([...seen].filter(id => !Object.hasOwn(SOURCES, id)), []);
  for (const id of ['bolt', 'storm', 'thorns', 'crane', 'star', 'bramble', 'soul', 'ties', 'react', 'burst', 'byakko', 'suzaku']) assert.ok(seen.has(id), id);
});

test('the culprit is whoever did most harm in the last two waves', () => {
  const tally = new Tally();
  tally.struck('oni', 900, 900);
  tally.nextWave();
  tally.struck('kappa', 10, 8);
  tally.nextWave();
  tally.struck('kitsune', 5, 5);
  tally.struck('kappa', 100, 7, true);
  assert.deepEqual(tally.culprit, { kind: 'kappa', share: 0.75 });
  assert.equal(tally.held.armour, 2); // the last blow was cut short by the fall
});

test('a recap adds up, and keeps to five rows', () => {
  const recap = new Recap(fall(new Battle({ damage: 20, health: 20, thorns: 3 }, 4, { spirits: { byakko: 3, suzaku: 3 } })));
  assert.ok(recap.fell && recap.culprit.share > 0 && recap.culprit.share <= 1);
  assert.equal(recap.damage.length, 5);
  assert.ok(Math.abs(recap.damage.reduce((n, d) => n + d.share, 0) - 1) < 0.03);
  assert.ok(recap.gains.damage > 1 && recap.gains.health > 1);
});

test('a retreat blames nobody, and a run that never began has nothing to tell', () => {
  const b = new Battle({}, 2);
  assert.ok(new Recap(b).empty);
  for (let i = 0; i < 600; i++) b.step();
  assert.equal(new Recap(b).culprit, null);
});

test('counts survive a save, and values that are no counts are dropped', () => {
  const b = fall(new Battle({}, 2));
  assert.deepEqual(Battle.fromJSON(JSON.parse(JSON.stringify(b))).tally, b.tally);
  const bad = Tally.fromJSON({ dealt: { bolt: 5, burn: '<b>', storm: -1 }, blows: 'x', last: {} });
  assert.deepEqual([bad.dealt, bad.blows, bad.last], [{ bolt: 5 }, {}, null]);
  assert.equal(sum(Battle.fromJSON({ ...JSON.parse(JSON.stringify(b)), tally: undefined }).tally.dealt), 0);
});

test('hindsight gives the same extra ki to each upgrade and leaves the finished run alone', () => {
  const hindsight = new Hindsight(), b = fall(new Battle({}, 6), hindsight), before = JSON.stringify(b);
  hindsight.ask();
  assert.equal(hindsight.done, false);
  while (!hindsight.done) hindsight.think(50);
  assert.equal(JSON.stringify(b), before);
  const { answer } = hindsight;
  assert.ok(answer.length && answer.every((a, i) => a.waves > 0 && (!i || a.waves <= answer[i - 1].waves)));
  assert.ok(!answer.some(a => ['bounty', 'tribute', 'tithe'].includes(a.id)));
  hindsight.forget();
  assert.ok(hindsight.done && !hindsight.answer.length);
});

test('hindsight never offers what a festival has closed', () => {
  const [id] = Object.entries(FESTIVALS).find(([, f]) => f.closed?.includes('health')), hindsight = new Hindsight();
  fall(new Battle({}, 6, { trial: new Trial(id, 1) }), hindsight);
  hindsight.ask();
  assert.ok(hindsight.tests.length && !hindsight.tests.some(t => t.id === 'health'));
});
