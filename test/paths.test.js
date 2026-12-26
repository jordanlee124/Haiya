import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATH_COSTS } from '../src/data.js';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { Bolt } from '../src/battle/Bolt.js';
import { PATHS } from '../src/battle/Path.js';

// A battle some steps along a path, with foes of one kind standing at the given places.
const on = (id, step, places = [], kind = 'oni') => {
  const b = new Battle({}, 1);
  b.paths.walked[id] = { step };
  for (const [x, y] of places) b.enemies.push(Enemy.spawn(b.nextId++, kind, 1, x, y));
  return b;
};
const cast = b => { const bolt = new Bolt({ element: 'fire', link: 'focus' }, b.enemies[0].id); b.bolts.push(bolt); b.paths.tell('cast', b, bolt); return bolt; };

test('a path costs ki step by step and ends at its last step', () => {
  const b = new Battle({}, 1);
  assert.equal(b.paths.buy('star', b.pagoda), false);
  b.pagoda.ki = PATH_COSTS.reduce((x, y) => x + y);
  for (const _ of PATH_COSTS) assert.ok(b.paths.buy('star', b.pagoda));
  assert.equal(b.pagoda.ki, 0);
  b.pagoda.ki = 1e9;
  assert.equal(b.paths.buy('star', b.pagoda), false);
});

test('a run can walk two paths, and the rest close', () => {
  const b = new Battle({}, 1);
  b.pagoda.ki = 1e6;
  assert.ok(b.paths.buy('star', b.pagoda) && b.paths.buy('souls', b.pagoda));
  assert.equal(b.paths.buy('bell', b.pagoda), false);
  assert.ok(b.paths.buy('star', b.pagoda));
});

test('every path has a line of text for every step', () => {
  for (const p of Object.values(PATHS)) {
    assert.equal(p.steps.length, PATH_COSTS.length);
    assert.ok(p.steps.every(s => s.does));
  }
});

test('cranes fly at other foes, and carry the link from step three', () => {
  const places = [[100, 0], [0, 100], [-100, 0], [0, -100]];
  const b = on('cranes', 2, places), bolt = cast(b), cranes = b.bolts.filter(x => x !== bolt);
  assert.equal(cranes.length, 2);
  assert.ok(cranes.every(x => x.targetId !== bolt.targetId && x.link === null));
  const linked = on('cranes', 3, places);
  cast(linked);
  assert.ok(linked.bolts.every(x => x.link === 'focus'));
});

test('every sixth bolt is a star, and it seeks the toughest foe', () => {
  const b = on('star', 2, [[60, 0], [0, 100]]);
  b.enemies[1].hp *= 5;
  const bolts = Array.from({ length: 6 }, () => cast(b));
  assert.deepEqual(bolts.map(x => x.look === 'star'), [false, false, false, false, false, true]);
  assert.equal(bolts[5].targetId, b.enemies[1].id);
});

test('brambles hurt only foes within reach, by pagoda health', () => {
  const b = on('brambles', 1, [[60, 0], [200, 0]]), [near, far] = b.enemies;
  b.paths.tell('tick', b, 0.1);
  assert.ok(Math.abs(near.max - near.hp - b.pagoda.stat('health') * 0.015) < 1e-9);
  assert.equal(far.hp, far.max);
});

test('the bronze bell heals, freezes and rings again', () => {
  const b = on('bell', 5, [[60, 0], [0, 100], [-100, 0]]);
  for (const e of b.enemies) e.hp = e.max = 1e6;
  b.pagoda.hp = 1;
  b.paths.tell('tick', b, 1 / 30);
  assert.ok(b.pagoda.hp > 1 && b.enemies.every(e => e.frozen));
  b.events = [];
  for (let i = 0; i < 100; i++) b.paths.tell('tick', b, 1 / 30);
  assert.equal(b.events.filter(e => e.t === 'bell').length, 1);
});

test('unspent ki grows each wave and strengthens bolts', () => {
  const b = on('treasure', 2);
  b.pagoda.ki = 1000;
  const boost = b.paths.boost(b);
  b.paths.tell('wave', b);
  assert.ok(Math.abs(b.pagoda.ki - 1080) < 1e-9);
  assert.ok(boost > 1 && b.paths.boost(b) > boost);
});

test('a slain foe sends its soul at the next one', () => {
  const b = on('souls', 1, [[100, 0], [100, 40]]), [dead, next] = b.enemies;
  b.damage(dead, 1e9, 'bolt');
  assert.equal(b.bolts.length, 1);
  for (let i = 0; i < 30; i++) b.moveBolts(1 / 30);
  assert.ok(Math.abs(next.max - next.hp - dead.max * 0.2) < 1e-9);
});

const play = (b, seconds) => { for (let i = 0; i < seconds * 30; i++) { if (b.draft) b.autoDraft(); b.step(); } return b; };

test('a run with paths resumes exactly where it was, and one saved before paths still loads', () => {
  for (const id of Object.keys(PATHS)) {
    const live = new Battle({ damage: 9, health: 20 }, 7);
    live.paths.walked[id] = { step: 5 };
    play(live, 70);
    const saved = JSON.parse(JSON.stringify(live));
    live.events = [];
    assert.equal(JSON.stringify(play(live, 30)), JSON.stringify(play(Battle.fromJSON(saved), 30)), id);
    delete saved.paths;
    assert.equal(play(Battle.fromJSON(saved), 5).paths.full, false);
  }
});

test('a save cannot bring unknown paths, extra paths or steps past the end', () => {
  const data = JSON.parse(JSON.stringify(new Battle({}, 1)));
  data.paths.walked = { nonsense: { step: 2 }, star: { step: 99 }, bell: { step: 'x' }, souls: { step: 1 }, cranes: { step: 1 } };
  const { paths } = Battle.fromJSON(data);
  assert.deepEqual([paths.step('star'), paths.step('bell'), paths.step('souls'), paths.step('cranes')], [5, 0, 1, 0]);
  assert.equal(Object.hasOwn(paths.walked, 'nonsense'), false);
});
