import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, REALMS, UPGRADES } from '../src/data.js';
import { FESTIVALS, KEEPSAKES, TRIAL_PAGODA } from '../src/festivals.js';
import { Festival, dayOf, festivalOn, untilTomorrow } from '../src/Festival.js';
import { Shrine } from '../src/Shrine.js';
import { YokaiBook } from '../src/YokaiBook.js';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { SPIRITS } from '../src/battle/Spirit.js';
import { Trial } from '../src/battle/Trial.js';
import { decodeSave, encodeSave } from '../src/SaveCode.js';

const DAY = 20800;
const begin = (id, seed = 1) => { const trial = new Trial(id, DAY); return new Battle(TRIAL_PAGODA, seed, { trial, spirits: trial.rule.spirits }); };
const play = (battle, seconds, seen) => {
  for (let i = 0; i < seconds * 30 && !battle.over; i++) {
    if (battle.draft) battle.autoDraft();
    battle.step();
    if (seen) for (const e of battle.enemies) seen.add(e.kind);
  }
  return battle;
};
const player = (saved, shrine = new Shrine({ bestWave: 20, bestRate: 10, runs: 4 })) => new Festival(shrine, saved);
const ended = (festival, wave, day = DAY) => { const b = festival.begin('balanced', day); b.waves.number = wave; return festival.bank(b); };

test('every festival names only things that exist', () => {
  for (const [id, f] of Object.entries(FESTIVALS)) {
    assert.ok(REALMS[f.scene], id);
    for (const kind of Object.keys(f.foes ?? {})) assert.ok(ENEMIES[kind], `${id}: ${kind}`);
    for (const stat of [...Object.keys(f.stats ?? {}), ...(f.closed ?? [])]) assert.ok(UPGRADES[stat], `${id}: ${stat}`);
    for (const spirit of Object.keys(f.spirits ?? {})) assert.ok(SPIRITS[spirit], `${id}: ${spirit}`);
    if (f.foes) assert.ok(Object.values(f.foes).includes(1), `${id} has foes in its first wave`);
  }
});

test('a day always has the same festival, all of them come round, and none comes twice running', () => {
  const size = Object.keys(FESTIVALS).length;
  for (let n = 2000; n < 2100; n++) {
    const days = Array.from({ length: size }, (_, i) => festivalOn(n * size + i));
    assert.equal(new Set(days).size, size);
    assert.notEqual(days[0], festivalOn(n * size - 1));
  }
  assert.equal(festivalOn(DAY), festivalOn(DAY));
});

test('days follow the calendar of the player', () => {
  const late = new Date(2026, 11, 27, 23, 59).getTime(), next = new Date(2026, 11, 28, 0, 1).getTime();
  assert.equal(dayOf(next), dayOf(late) + 1);
  assert.equal(dayOf(new Date(2026, 11, 27, 0, 0).getTime()), dayOf(late));
  assert.equal(untilTomorrow(late), 60000);
});

test('trials open after the first boss, once a day', () => {
  assert.equal(player(null, new Shrine({ bestWave: 10 })).isReady(DAY), false);
  const f = player(null, new Shrine({ bestWave: 11 }));
  assert.equal(f.isReady(DAY), true);
  assert.ok(f.begin('balanced', DAY));
  assert.equal(f.begin('balanced', DAY), null);
  assert.equal(player(JSON.parse(JSON.stringify(f))).isReady(DAY), false, 'the day is remembered');
  assert.equal(f.isReady(DAY + 1), true);
});

test('everyone plays a day with the same pagoda and seed, whatever they own', () => {
  const rich = player(null, new Shrine({ bestWave: 90, levels: { damage: 80, health: 80 }, bests: { vale: 90 } }));
  const a = rich.begin('balanced', DAY), b = player().begin('balanced', DAY);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});

test('a trial pays lanterns and a little jade, and leaves records, relics and coins alone', () => {
  const f = player(), before = JSON.stringify({ ...f.shrine, jade: 0 });
  assert.deepEqual(ended(f, 9), { trial: festivalOn(DAY), wave: 9, lit: 0, jade: 0, record: false, brought: [] });
  const won = ended(f, 47, DAY + 1);
  assert.deepEqual([won.lit, won.jade, won.brought], [3, 150, ['strings']]);
  assert.equal(f.shrine.jade, 150);
  assert.equal(JSON.stringify({ ...f.shrine, jade: 0 }), before);
});

test('keepsakes come at their count and can be put away and shown again', () => {
  const f = player({ lanterns: KEEPSAKES.carp.lanterns });
  assert.deepEqual(f.shown, ['strings', 'carp']);
  f.toggle('carp'); f.toggle('gold');
  assert.deepEqual(f.shown, ['strings']);
  assert.deepEqual(player(JSON.parse(JSON.stringify(f))).shown, ['strings']);
  f.toggle('carp');
  assert.deepEqual(f.shown, ['strings', 'carp']);
});

test('only the yokai of the festival come', () => {
  const seen = new Set();
  const b = begin('setsubun');
  b.pagoda.permanent = { ...b.pagoda.permanent, damage: 150, health: 150 };
  play(b, 24 * 10, seen);
  assert.deepEqual([...seen].sort(), ['boss', 'nurikabe', 'oni']);
});

test('Gion brings a boss every third wave', () => {
  const b = begin('gion'), bosses = [];
  for (let w = 1; w <= 9; w++) { b.waves.queue = []; b.waves.begin(b.rng); if (b.waves.queue.some(q => q.kind === 'boss')) bosses.push(w); }
  assert.deepEqual(bosses, [3, 6, 9]);
});

test('at Obon every yokai gets up once', () => {
  const b = begin('obon');
  b.arrive('kitsune', 100, 0);
  const [foe] = b.enemies;
  b.damage(foe, foe.max * 2, 'bolt');
  assert.equal(foe.hp, foe.max / 2);
  b.damage(foe, foe.max * 2, 'bolt');
  assert.equal(foe.alive, false);
});

test('on fireworks night a slain yokai hurts its neighbours, and a crowd can go off at once', () => {
  const b = begin('hanabi');
  for (let i = 0; i < 40; i++) b.arrive('kappa', 100 + i, 0);
  const foes = [...b.enemies];
  b.damage(foes[0], foes[0].max, 'bolt');
  assert.ok(foes[1].hp < foes[1].max);
  for (const f of foes) f.hp = Math.min(f.hp, f.max * 0.4);
  b.damage(foes[1], foes[1].max, 'bolt');
  assert.ok(foes.every(f => !f.alive));
});

test('closed upgrades cannot be bought, and never come as gifts', () => {
  const b = begin('hadaka');
  b.pagoda.ki = 1e6;
  for (const id of ['health', 'regen', 'armour', 'thorns', 'tithe']) assert.equal(b.pagoda.buy(id), false, id);
  assert.equal(b.pagoda.buy('damage'), true);
  for (let w = 0; w < 200; w++) {
    b.waves.number = 2; b.waves.clock = 24; b.draft = null;
    b.nextWave();
    assert.ok(!b.draft.options.some(o => ['stonelantern', 'tithe'].includes(o.id)));
  }
});

test('Ebisu pays at the start instead of for kills', () => {
  const b = begin('ebisu'), { ki } = b.pagoda;
  assert.ok(ki >= FESTIVALS.ebisu.ki);
  b.arrive('oni', 100, 0);
  b.damage(b.enemies[0], 1e9, 'bolt');
  assert.equal(b.pagoda.ki, ki);
});

test('the lent pagoda starts at full health, also when a festival changes it', () => {
  for (const id of Object.keys(FESTIVALS)) { const { pagoda } = begin(id); assert.equal(pagoda.hp, pagoda.stat('health'), id); }
});

test('a saved trial carries on exactly, through a save code too', async () => {
  for (const id of Object.keys(FESTIVALS)) {
    const a = play(begin(id, 5), 60);
    const { battle } = await decodeSave(await encodeSave({ shrine: {}, battle: a }));
    const b = Battle.fromJSON(battle);
    play(a, 60); play(b, 60);
    assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(a)), id);
  }
});

test('broken festival data loses only what is broken', async () => {
  const data = { shrine: { jade: 5 }, festival: { lanterns: 'many', day: '<b>', lit: 99, bests: { obon: 12, nope: 3 }, stored: ['nope', 'carp'] }, battle: { ...JSON.parse(JSON.stringify(begin('obon'))), trial: { id: 'nope', day: 1 } } };
  const save = await decodeSave(await encodeSave(data));
  assert.equal(save.battle, null);
  const f = new Festival(new Shrine(save.shrine), save.festival);
  assert.deepEqual(f.toJSON(), { lanterns: 0, day: null, lit: 3, bests: { obon: 12 }, stored: ['carp'] });
});

test('runs from before trials still load and have none', () => {
  const old = JSON.parse(JSON.stringify(play(new Battle({}, 3), 20)));
  delete old.trial;
  const b = play(Battle.fromJSON(old), 20);
  assert.equal(b.trial, null);
  assert.equal(Enemy.spawn(1, 'kappa', 1, 0, 0).swift, undefined);
});

test('a trial leaves the yokai book alone', () => {
  const shrine = new Shrine({ bestWave: 15, runs: 2 }), book = new YokaiBook(shrine), before = JSON.stringify([book, shrine]);
  const battle = new Festival(shrine).begin('balanced');
  battle.felled = { kappa: 500 };
  battle.waves.number = 60;
  assert.deepEqual(book.record(battle), { met: [], vows: [], roofs: [], stamps: 0, jade: 0 });
  assert.equal(JSON.stringify([book, shrine]), before);
});

test('a trial under way, lanterns and the yokai book all travel in a save code', async () => {
  const shrine = new Shrine({ bestWave: 15, runs: 2 }), festival = new Festival(shrine, { lanterns: 4 }), book = new YokaiBook(shrine);
  const battle = festival.begin('balanced');
  for (let i = 0; i < 900; i++) battle.step();
  battle.events.length = 0;
  const save = JSON.parse(JSON.stringify({ shrine, festival, book, battle }));
  assert.deepEqual(await decodeSave(await encodeSave(save)), save);
});
