import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, REALMS, UPGRADES } from '../src/data.js';
import { YOKAI, STAMPS_AT, STAMP_JADE, VOWS, ROOFS } from '../src/yokai.js';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { Shrine } from '../src/Shrine.js';
import { YokaiBook, PAGES } from '../src/YokaiBook.js';
import { encodeSave, decodeSave } from '../src/SaveCode.js';

const at = (wave, realm = 'vale') => { const b = new Battle({}, 1, { realm }); b.waves.number = wave; return b; };
const everything = () => ({ beaten: Object.fromEntries(Object.keys(YOKAI).map(k => [k, 1e6])), stamps: Object.fromEntries(Object.keys(YOKAI).map(k => [k, 3])), vows: [...PAGES] });

test('every yokai has one entry, on the page of a realm it lives in', () => {
  assert.deepEqual(Object.keys(YOKAI).sort(), Object.keys(ENEMIES).sort());
  for (const [kind, { page }] of Object.entries(YOKAI)) assert.ok(REALMS[page].foes[kind] || REALMS[page].boss === kind, kind);
  assert.deepEqual(Object.keys(VOWS), PAGES);
});

test('a battle counts each yokai by kind, and the book takes the count once', () => {
  const b = at(1), book = new YokaiBook(new Shrine());
  for (const kind of ['kappa', 'kappa', 'oni']) {
    const foe = Enemy.spawn(b.nextId++, kind, 1, 100, 0);
    b.enemies.push(foe);
    b.damage(foe, 1e9, 'bolt');
  }
  assert.deepEqual(book.record(b).met, ['kappa', 'oni']);
  assert.deepEqual(book.record(b).met, []);
  assert.equal(book.count('kappa'), 2);
});

test('a yokai that gets up again counts once, and one that crashes does not count', () => {
  const b = at(1, 'yomi'), hone = Enemy.spawn(1, 'hone', 1, 100, 0);
  b.damage(hone, 1e12, 'bolt');
  assert.deepEqual(b.felled, {});
  b.damage(hone, 1e12, 'bolt');
  assert.deepEqual(b.felled, { hone: 1 });
  const wheel = Enemy.spawn(2, 'wanyudo', 1, 10, 0);
  b.enemies = [wheel];
  while (wheel.alive) b.moveEnemies(0.1);
  assert.deepEqual(b.felled, { hone: 1 });
});

test('stamps pay jade once, by the realm of their page', () => {
  const shrine = new Shrine(), book = new YokaiBook(shrine), b = at(1);
  b.felled = { kappa: STAMPS_AT.foe[1], jorogumo: 1 };
  assert.equal(book.record(b).stamps, 3);
  const jade = Math.floor(STAMP_JADE[0] + STAMP_JADE[1] + STAMP_JADE[0] * REALMS.bamboo.jade);
  assert.equal(shrine.jade, jade);
  const again = new YokaiBook(shrine, JSON.parse(JSON.stringify(book)));
  assert.equal(again.record(b).stamps, 0);
  assert.equal(shrine.jade, jade);
  assert.equal(again.unseen, 3);
});

test('a vow is kept only without that kind of upgrade in the run, in its own realm', () => {
  const { wave, without } = VOWS.vale, book = new YokaiBook(new Shrine());
  const broken = at(wave);
  broken.pagoda.bought = { [Object.keys(UPGRADES).find(id => UPGRADES[id].tab === without)]: 1 };
  assert.deepEqual(book.record(broken).vows, []);
  assert.deepEqual(book.record(at(wave - 1)).vows, []);
  assert.deepEqual(book.record(at(wave)).vows, ['vale']);
  assert.deepEqual(book.record(at(wave)).vows, []);
  assert.ok(!book.kept('bamboo'));
});

test('a whole page brings a roof, and the whole book the last one', () => {
  const book = new YokaiBook(new Shrine(), everything());
  assert.deepEqual(book.roofs, Object.keys(ROOFS));
  assert.equal(book.total, book.most);
  const fresh = new YokaiBook(new Shrine());
  assert.deepEqual(fresh.roofs, ['indigo']);
  fresh.wear('gold');
  assert.equal(fresh.roof, 'indigo');
  const b = at(VOWS.vale.wave);
  for (const kind of book.kinds('vale')) b.felled[kind] = fresh.needs(kind)[1];
  assert.deepEqual(fresh.record(b).roofs, [Object.keys(ROOFS).find(id => ROOFS[id].page === 'vale')]);
});

test('players from before the book keep what they must have met', () => {
  const book = new YokaiBook(new Shrine({ bestWave: 25 }));
  assert.ok(book.count('kappa') && book.count('tengu') && !book.count('nurikabe') && !book.count('karakasa'));
  assert.equal(book.count('boss'), 2);
  assert.equal(book.record(at(1)).stamps, 1);
});

test('the book survives a save code, and bad values are dropped', async () => {
  const shrine = new Shrine({ bestWave: 5 });
  const data = await decodeSave(await encodeSave({ shrine, book: { ...everything(), roof: 'gold' } }));
  assert.equal(new YokaiBook(shrine, data.book).roof, 'gold');
  const bad = new YokaiBook(shrine, { beaten: { kappa: 'x', nobody: 4, oni: -2 }, stamps: { kappa: 99 }, vows: 'vale', unseen: null, roof: 'toString' });
  assert.deepEqual(bad.beaten, {});
  assert.equal(bad.stampsOf('kappa'), 3);
  assert.deepEqual([bad.vows, bad.unseen, bad.roof], [[], 0, 'indigo']);
  const old = JSON.parse(JSON.stringify(at(3)));
  delete old.felled;
  assert.deepEqual(Battle.fromJSON(old).felled, {});
});
