import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, REALMS } from '../src/data.js';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { Shrine } from '../src/Shrine.js';
import { decodeSave, encodeSave } from '../src/SaveCode.js';

const STRONG = { damage: 90, speed: 30, health: 90, range: 20, regen: 60 };
const run = (battle, seconds) => {
  for (let i = 0; i < seconds * 30; i++) { if (battle.draft) battle.autoDraft(); battle.step(); }
  return battle;
};
const withFoe = (kind, x = 100) => {
  const b = new Battle({}, 1), foe = Enemy.spawn(b.nextId++, kind, 1, x, 0);
  b.waves.clock = 1; // keeps the first wave away
  b.enemies.push(foe);
  return [b, foe];
};
const ended = (realm, wave) => {
  const b = new Battle({}, 1, { realm });
  b.waves.number = wave;
  return b;
};

test('every realm sends only its own yokai, and its own boss at wave 10', () => {
  for (const [id, realm] of Object.entries(REALMS)) {
    const b = new Battle({ ...STRONG, damage: 220, health: 220 }, 3, { realm: id }), seen = new Set();
    for (let i = 0; i < 24 * 10 * 30; i++) { run(b, 1 / 30); for (const e of b.enemies) seen.add(e.kind); }
    const { boss } = realm, allowed = [...Object.keys(realm.foes), boss, ENEMIES[boss].calls];
    assert.deepEqual([...seen].filter(kind => !allowed.includes(kind)), []);
    assert.ok(seen.has(boss), `${boss} never came`);
    assert.equal(realm.foes[Object.keys(realm.foes)[0]], 1, 'the common yokai is there from the first wave');
  }
});

test('a harder realm has tougher foes and pays more jade', () => {
  const vale = Enemy.spawn(1, 'oni', 5, 0, 0), snow = Enemy.spawn(1, 'oni', 5, 0, 0, 'snow');
  assert.equal(snow.max, vale.max * REALMS.snow.hp);
  assert.equal(snow.dmg, vale.dmg * REALMS.snow.dmg);
  const jade = realm => { const b = new Battle({}, 1, { realm }); b.earnJade(10); return b.jade; };
  assert.equal(jade('snow'), jade('vale') * REALMS.snow.jade);
});

test('a realm opens once the boss before it has fallen', () => {
  const s = new Shrine();
  assert.deepEqual(s.openRealms, ['vale']);
  assert.equal(s.bank(ended('vale', 30)).opened, undefined);
  assert.equal(s.bank(ended('vale', 31)).opened, 'bamboo');
  assert.deepEqual(s.openRealms, ['vale', 'bamboo']);
  assert.equal(s.bank(ended('vale', 90)).opened, undefined);
});

test('each realm keeps its own best wave, and its bosses leave relics of their own', () => {
  const s = new Shrine();
  s.bank(ended('vale', 31));
  assert.equal(s.relics, 3);
  const result = s.bank(ended('bamboo', 11));
  assert.ok(result.record);
  assert.equal(result.relics, 1);
  assert.equal(s.relics, 4);
  assert.deepEqual([s.best('vale'), s.best('bamboo'), s.bestWave], [31, 11, 31]);
});

test('progress and a run from before there were realms carry on in the first one', () => {
  const s = new Shrine({ bestWave: 34 });
  assert.equal(s.best('vale'), 34);
  assert.equal(s.relics, 3);
  assert.ok(s.isOpen('bamboo'));
  const old = JSON.parse(JSON.stringify(run(new Battle(STRONG, 7), 40)));
  delete old.realm; delete old.waves.realm;
  const b = run(Battle.fromJSON(old), 60);
  assert.equal(b.realm, 'vale');
  assert.ok(b.wave > 2 && b.enemies.every(e => REALMS.vale.foes[e.kind]));
});

test('a run in a harder realm resumes exactly where it was', () => {
  const live = run(new Battle({ damage: 150, health: 150, speed: 30 }, 7, { realm: 'bamboo' }), 250);
  assert.ok(live.wave > 10 && !live.over);
  const loaded = Battle.fromJSON(JSON.parse(JSON.stringify(live)));
  live.events = [];
  assert.equal(JSON.stringify(run(live, 40)), JSON.stringify(run(loaded, 40)));
});

test('a save code keeps realms, and drops ones that do not exist', async () => {
  const battle = new Battle({}, 1, { realm: 'snow' });
  const good = await decodeSave(await encodeSave({ shrine: { bestWave: 60, bests: { vale: 60, bamboo: 45, moon: 9 } }, realm: 'snow', battle }));
  assert.deepEqual(good.shrine.bests, { vale: 60, bamboo: 45 });
  assert.equal(good.realm, 'snow');
  assert.equal(good.battle.realm, 'snow');
  const bad = await decodeSave(await encodeSave({ shrine: {}, realm: 'moon', battle: { ...battle, realm: 'toString' } }));
  assert.equal(bad.realm, undefined);
  assert.equal(bad.battle, null);
});

test('a snow spirit shrugs off its first three hits, but not burning', () => {
  const [b, foe] = withFoe('yukidaruma');
  for (let i = 0; i < 3; i++) b.damage(foe, 5, 'bolt');
  assert.equal(foe.hp, foe.max);
  b.damage(foe, 5, 'bolt');
  assert.equal(foe.hp, foe.max - 5);
  const [b2, other] = withFoe('yukidaruma');
  b2.damage(other, 2, 'burn');
  assert.equal(other.hp, other.max - 2);
});

test('a fallen warrior gets up once, and pays ki only when it is gone', () => {
  const [b, foe] = withFoe('hone'), { ki } = b.pagoda;
  b.damage(foe, 1e6, 'bolt');
  assert.equal(foe.hp, foe.max / 2);
  assert.equal(b.pagoda.ki, ki);
  b.damage(foe, 1e6, 'bolt');
  assert.ok(!foe.alive);
  assert.ok(b.pagoda.ki > ki);
});

test('a burning wheel strikes once, is gone, and pays nothing', () => {
  const [b, foe] = withFoe('wanyudo', 41), { ki } = b.pagoda;
  b.pagoda.permanent.health = 50; b.pagoda.hp = 500;
  b.castIn = 99; b.bellIn = 99;
  run(b, 1);
  assert.ok(!foe.alive);
  assert.equal(b.pagoda.ki, ki);
  assert.ok(b.pagoda.hp < b.pagoda.stat('health'));
});

test('small spiders come in threes, and Jorogumo keeps calling them, up to a limit', () => {
  const b = new Battle({}, 1);
  b.spawn('kumo');
  assert.equal(b.enemies.length, 3);
  const [c, boss] = withFoe('jorogumo', 200);
  for (let i = 0; i < 30 * 120; i++) c.callBrood(boss, 1 / 30);
  const brood = c.enemies.filter(e => e.kind === 'kumo').length;
  assert.ok(brood > 9 && brood <= 15);
});

test('Yuki-onna slows casting only while she is in sight', () => {
  const [b, boss] = withFoe('yukionna', 120);
  assert.ok(b.chill < 1);
  boss.x = 280;
  assert.equal(b.chill, 1);
  boss.x = 120; boss.hp = 0;
  assert.equal(b.chill, 1);
});

test('Orochi moves faster as it weakens', () => {
  const step = share => { const [, boss] = withFoe('orochi', 200); boss.hp = boss.max * share; boss.advance(1); return 200 - boss.x; };
  assert.ok(step(0.1) > 2 * step(1));
});

test('an umbrella hops, but covers ground at its listed speed', () => {
  const [, foe] = withFoe('karakasa', 280);
  let still = 0;
  for (let i = 0; i < 90; i++) { const { x } = foe; foe.advance(1 / 30); if (foe.x === x) still++; }
  assert.ok(still > 20);
  assert.ok(Math.abs((280 - foe.x) / 3 - ENEMIES.karakasa.speed) < 5);
});
