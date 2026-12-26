import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle/Battle.js';
import { Enemy } from '../src/battle/Enemy.js';
import { SpiritCircle } from '../src/battle/SpiritCircle.js';
import { SPIRITS } from '../src/battle/Spirit.js';
import { SpiritGrove } from '../src/SpiritGrove.js';
import { Shrine } from '../src/Shrine.js';
import { SPIRIT_CHARGE, SPIRIT_MAX } from '../src/data.js';

const ALL = { byakko: 1, suzaku: 1, genbu: 1, seiryu: 1 };
const battleWith = (levels = ALL, foes = []) => {
  const b = new Battle({ health: 200 }, 1);
  b.spirits = new SpiritCircle(levels);
  for (const [kind, x] of foes) b.enemies.push(Object.assign(Enemy.spawn(b.nextId++, kind, 1, x, 0), { hp: 1e6, max: 1e6 }));
  return b;
};
const call = (b, id) => { b.spirits.charges[id] = SPIRIT_CHARGE; assert.ok(b.spirits.summon(id, b)); };
const run = (b, seconds) => { for (let i = 0; i < seconds * 30; i++) { b.draft = null; b.step(); } return b; };

test('a link charges its own guardian in full and the others a little', () => {
  const s = new SpiritCircle(ALL);
  s.charge('shatter', 3);
  assert.equal(s.charges.byakko, 3);
  for (const id of ['suzaku', 'genbu', 'seiryu']) assert.ok(s.charges[id] > 0 && s.charges[id] < 1);
});

test('sleeping guardians neither charge nor come', () => {
  const b = battleWith({ byakko: 1 });
  b.spirits.charge('overload', 999);
  assert.ok(!b.spirits.ready('suzaku') && !b.spirits.summon('suzaku', b));
});

test('the order of the same charms decides who gets charged', () => {
  const charged = slots => {
    const b = battleWith(ALL, [['oni', 120]]);
    b.ring.slots = slots;
    return run(b, 8).spirits.charges;
  };
  const crowd = charged(['fire', 'storm', 'fire', 'storm', 'frost']), big = charged(['fire', 'frost', 'fire', 'frost', 'storm']);
  assert.ok(crowd.suzaku > (crowd.byakko || 0));
  assert.ok(big.byakko > (big.suzaku || 0));
});

test('summoning spends the charge, and the guardian leaves in time', () => {
  const b = battleWith();
  call(b, 'byakko');
  assert.ok(b.spirits.here('byakko') && !b.spirits.ready('byakko'));
  assert.equal(b.spirits.summon('byakko', b), false);
  run(b, SPIRITS.byakko.seconds + 0.1);
  assert.ok(!b.spirits.here('byakko'));
});

test('Byakko pounces six times and Suzaku beats its wings four times', () => {
  const count = (id, t) => {
    const b = battleWith(ALL, [['oni', 100]]);
    call(b, id); run(b, 5);
    return b.events.filter(e => e.t === t).length;
  };
  assert.equal(count('byakko', 'pounce'), 6);
  assert.equal(count('suzaku', 'wingbeat'), 4);
});

test('Genbu blocks every blow while it is here, and not after', () => {
  const b = battleWith(ALL, [['kappa', 40]]);
  const { hp } = b.pagoda;
  call(b, 'genbu');
  assert.ok(b.enemies[0].frozen);
  run(b, 3.5);
  assert.equal(b.pagoda.hp, hp);
  assert.ok(b.events.some(e => e.t === 'blocked'));
  run(b, 3);
  assert.ok(b.events.some(e => e.t === 'struck'));
});

test('Seiryu doubles casting speed', () => {
  const casts = summoned => {
    const b = battleWith(ALL, [['oni', 120]]), cast = b.ring.draw.bind(b.ring);
    let n = 0;
    b.ring.draw = () => { n++; return cast(); };
    if (summoned) call(b, 'seiryu');
    run(b, 4);
    return n;
  };
  assert.equal(casts(true), 2 * casts(false));
});

test('higher levels and empowered charms make a guardian hit harder', () => {
  const lost = (level, power) => {
    const b = battleWith({ suzaku: level }, [['oni', 100]]);
    b.ring.power.storm = power;
    SPIRITS.suzaku.act(b, {}, level);
    return 1e6 - b.enemies[0].hp;
  };
  assert.ok(lost(2, 0) > lost(1, 0));
  assert.ok(lost(1, 1) > lost(1, 0));
});

test('a run saved while guardians are out resumes exactly', () => {
  const live = battleWith(ALL, [['oni', 200]]);
  run(live, 20);
  call(live, 'byakko'); call(live, 'genbu');
  run(live, 1);
  const loaded = Battle.fromJSON(JSON.parse(JSON.stringify(live)));
  live.events = [];
  assert.equal(JSON.stringify(run(live, 20)), JSON.stringify(run(loaded, 20)));
});

test('saves from before the guardians still load', () => {
  const data = JSON.parse(JSON.stringify(run(new Battle({}, 3), 20)));
  delete data.spirits;
  assert.deepEqual(run(Battle.fromJSON(data), 5).spirits.awake, []);
  assert.deepEqual(new SpiritGrove(new Shrine(), undefined).levels, {});
});

test('awakening costs jade, rises with each guardian, and stops at the top level', () => {
  const shrine = new Shrine({ jade: 39 }), grove = new SpiritGrove(shrine);
  assert.equal(grove.buy('genbu'), false);
  shrine.jade = 1e9;
  const first = grove.cost('byakko');
  assert.ok(grove.buy('genbu'));
  assert.equal(shrine.jade, 1e9 - first);
  assert.ok(grove.cost('byakko') > first);
  while (grove.buy('genbu'));
  assert.equal(grove.level('genbu'), SPIRIT_MAX);
  const again = new SpiritGrove(shrine, JSON.parse(JSON.stringify(grove)));
  assert.deepEqual(again.levels, grove.levels);
});

test('a charged guardian comes by itself, once it would be of use', () => {
  const b = battleWith({ byakko: 1 });
  b.spirits.charges.byakko = SPIRIT_CHARGE;
  run(b, 0.1);
  assert.ok(!b.spirits.here('byakko'));
  b.enemies.push(Enemy.spawn(b.nextId++, 'oni', 1, 100, 0));
  run(b, 0.1);
  assert.ok(b.spirits.here('byakko'));
});

test('Genbu waits until the pagoda is hurt', () => {
  const b = battleWith({ genbu: 1 }, [['oni', 100]]);
  b.spirits.charges.genbu = SPIRIT_CHARGE;
  run(b, 0.1);
  assert.ok(!b.spirits.here('genbu'));
  b.pagoda.hp *= 0.55;
  run(b, 0.1);
  assert.ok(b.spirits.here('genbu'));
});
