import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { linkOf } from '../src/battle/Link.js';
import { Shrine } from '../src/Shrine.js';
import { BOSS_WARDING } from '../src/data.js';
import { Bot } from '../tools/balance.js';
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

const ringOf = (...slots) => { const { ring } = new Battle({}, 1); ring.slots = slots; return ring; };
const ids = ring => ring.links.map(l => l?.id ?? null);

test('each charm links to the one before it, going round the ring', () => {
  assert.deepEqual(ids(ringOf('fire', 'frost', 'frost', 'storm', 'fire')), ['focus', 'shatter', 'focus', 'stasis', 'overload']);
});

test('links skip empty slots, and a lone charm has none', () => {
  assert.deepEqual(ids(ringOf('fire', null, 'storm', null, null)), ['overload', null, 'overload', null, null]);
  assert.deepEqual(ids(ringOf('fire', null, null, null, null)), [null, null, null, null, null]);
});

test('the same charms in another order make different links', () => {
  const count = (ring, id) => ids(ring).filter(x => x === id).length;
  assert.equal(count(ringOf('fire', 'storm', 'fire', 'storm', 'frost'), 'overload'), 3);
  assert.equal(count(ringOf('fire', 'storm', 'storm', 'fire', 'frost'), 'shatter'), 2);
  assert.equal(count(ringOf('storm', 'fire', 'fire', 'storm', 'frost'), 'stasis'), 2);
});

test('shatter hits big foes twice as hard and ignores a stone hide', () => {
  const lost = kind => {
    const [b, foe] = withFoe(kind);
    foe.hp = foe.max = 1e6;
    linkOf('fire', 'frost').trigger(b, foe, 100, 1);
    return Math.round(1e6 - foe.hp);
  };
  assert.equal(lost('oni'), 2 * lost('kappa'));
  assert.equal(lost('nurikabe'), lost('oni'));
});

test('a tengu cannot be frozen or slowed', () => {
  const [, foe] = withFoe('tengu');
  foe.freeze(5); foe.slow(5);
  assert.ok(!foe.frozen && !foe.slowed);
});

test('passing a boss for the first time earns one lasting relic', () => {
  const s = new Shrine(), b = new Battle({}, 1);
  b.waves.number = 10;
  assert.equal(s.bank(b).relics, 0);
  b.waves.number = 11;
  assert.equal(s.bank(b).relics, 1);
  assert.equal(s.bank(b).relics, 0);
  assert.ok(new Battle({}, 1, { relics: s.relics }).pagoda.stat('damage') > new Battle({}, 1).pagoda.stat('damage'));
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
  assert.deepEqual([1, 2, 3, 4].map(() => ring.draw().element), ['fire', 'storm', 'frost', 'fire']);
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

test('the shrine banks a run, and its vigil lasts 10 minutes per best wave up to 8 hours', () => {
  const s = new Shrine(), b = new Battle({}, 1);
  Object.assign(b, { jade: 120.9, time: 120 });
  b.waves.number = 9;
  assert.deepEqual(s.bank(b), { jade: 120, record: true, wave: 9, realm: 'vale', relics: 0, opened: undefined });
  const day = s.keepVigil(86400);
  assert.equal(day, 90 * 60 * 0.2);
  assert.equal(s.keepVigil(-50), 0);
  assert.equal(s.jade, 120 + day);
  s.bestWave = 60;
  assert.equal(s.keepVigil(86400), 8 * 60 * 60 * 0.2);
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

test('charms arrange themselves for the plan, without gaps', () => {
  const links = plan => {
    const ring = new Battle({}, 1, { plan }).ring;
    for (const el of ['fire', 'storm', 'storm', 'frost']) ring.add(el);
    assert.deepEqual([...ring.slots].sort(), ['fire', 'fire', 'frost', 'storm', 'storm']);
    return id => ids(ring).filter(x => x === id).length;
  };
  assert.equal(links('bosses')('shatter'), 2);
  assert.equal(links('crowds')('overload'), 3);
});

test('a run needs no taps: the bell rings itself when a crowd is close', () => {
  const [b] = withFoe('kappa', 60, 0);
  b.waves.clock = 1; b.step();
  assert.equal(b.bellIn, 0);
  for (let i = 0; i < 8; i++) b.enemies.push(Enemy.spawn(b.nextId++, 'oni', 5, 80, i));
  b.step();
  assert.ok(b.bellIn > 0);
});

test('repairs mend a share of full health, so they keep up with it', () => {
  for (const levels of [{ regen: 10 }, { regen: 10, health: 60 }]) {
    const { pagoda } = new Battle(levels, 1), full = pagoda.stat('health');
    pagoda.hp = full / 2;
    pagoda.mend(1);
    assert.ok(Math.abs(pagoda.hp / full - 0.5 - pagoda.stat('regen')) < 1e-9);
    pagoda.mend(1000);
    assert.equal(pagoda.hp, full);
  }
});

test('warding takes a share of the health of whoever strikes, and less from a boss', () => {
  for (const [kind, share] of [['oni', 1], ['boss', BOSS_WARDING]]) {
    const b = new Battle({ thorns: 10 }, 1), foe = Enemy.spawn(1, kind, 1, 30, 0);
    foe.hitIn = 0;
    b.enemies.push(foe);
    b.moveEnemies(1 / 30);
    assert.ok(Math.abs(foe.hp / foe.max - (1 - b.pagoda.stat('thorns') * share)) < 1e-9, kind);
  }
});

test('leaving out defence or attack upgrades costs waves', () => {
  const bot = new Bot(), levels = Object.fromEntries(['damage', 'speed', 'crit', 'critPow', 'range', 'health', 'regen', 'armour', 'thorns', 'bounty', 'tribute'].map(id => [id, 8]));
  const waves = without => [1, 2, 3, 4, 5, 6, 7, 8].reduce((sum, k) => sum + bot.play(levels, { seed: k * 13, relics: 2, without }).wave / 8, 0);
  const all = waves();
  for (const tab of ['attack', 'defence']) assert.ok(all - waves(tab) > 1.5, tab);
});
