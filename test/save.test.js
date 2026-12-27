import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle/Battle.js';
import { SaveStore } from '../src/SaveStore.js';
import { encodeSave, decodeSave, BadCode } from '../src/SaveCode.js';

const played = () => {
  const b = new Battle({ damage: 9 }, 7);
  for (let i = 0; i < 100 * 30; i++) { if (b.draft) b.autoDraft(); b.step(); }
  return b;
};
const save = extra => JSON.parse(JSON.stringify({ shrine: { jade: 77, levels: { damage: 9 }, bestWave: 12, bestRate: 14, runs: 3 }, battle: played(), at: 1e12, ...extra }));

test('a save code brings back the same save, run and unknown sections included', async () => {
  const data = save({ later: { a: [1, 2] } });
  assert.deepEqual(await decodeSave(await encodeSave(data)), data);
});

test('a code still loads when a chat app wraps it or adds words around it', async () => {
  const data = save(), code = await encodeSave(data);
  assert.deepEqual(await decodeSave(`my save:\n${code.replace(/.{40}/g, '$&\n')}\nenjoy`), data);
});

test('cut, changed and foreign text is refused with a reason', async () => {
  const code = await encodeSave(save()), other = code[20] === 'A' ? 'B' : 'A';
  for (const [text, reason] of [
    ['hello', /not a Haiya/], [code.slice(0, -20), /missing/], [code.slice(0, 20) + other + code.slice(21), /changed/],
    [await encodeSave({ shrine: null }), /no progress/],
  ]) await assert.rejects(decodeSave(text), e => e instanceof BadCode && reason.test(e.message));
});

test('a code with bad values loses only those', async () => {
  const data = save();
  Object.assign(data.shrine, { jade: 'lots', levels: { damage: 4, nonsense: 9 } });
  data.battle.ring.slots[0] = '<img>';
  const { shrine, battle } = await decodeSave(await encodeSave(data));
  assert.deepEqual([shrine.jade, shrine.levels, shrine.bestWave, battle], [0, { damage: 4 }, 12, null]);
});

test('a replaced save is kept, and a full or blocked storage says so', () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  const store = new SaveStore();
  assert.ok(store.keep({ n: 1 }) && store.save({ n: 2 }));
  assert.deepEqual([new SaveStore().load(), store.backup()], [{ n: 2 }, { n: 1 }]);
  globalThis.localStorage.setItem = () => { throw new Error('full'); };
  assert.equal(store.keep({ n: 3 }), false);
  delete globalThis.localStorage;
});

test('a run from before plans still loads from a code and can take a charm', async () => {
  const data = save();
  delete data.battle.ring.plan;
  data.battle.ring.slots = ['fire', null, 'storm', null, null];
  const { battle } = await decodeSave(await encodeSave(data)), run = Battle.fromJSON(battle);
  run.ring.add('frost');
  assert.equal(run.ring.slots.filter(Boolean).length, 3);
  data.battle.ring.plan = 'constructor';
  assert.equal((await decodeSave(await encodeSave(data))).battle, null);
});

test('research and guardians travel in a code, and bad values in them are dropped', async () => {
  const study = { id: 'ink', paid: 30, from: 1e12, until: 1e12 + 3e5 };
  const good = save({ research: { levels: { cedar: 2 }, studies: [study], news: ['cedar'], carryOn: false }, spirits: { levels: { byakko: 3 } } });
  assert.deepEqual(await decodeSave(await encodeSave(good)), good);
  const bad = save({ research: { levels: { ink: 999, cedar: '<b>' }, studies: [{ id: 'ink', paid: 'x' }, null], news: 'no' }, spirits: { levels: { byakko: 500, dog: 1 } } });
  const { research, spirits } = await decodeSave(await encodeSave(bad));
  assert.deepEqual([research, spirits], [{ levels: { ink: 20 }, studies: [], news: [], carryOn: true }, { levels: { byakko: 10 } }]);
});

test('a run with a realm, omamori, paths and guardians together resumes exactly from a code', async () => {
  const bring = { realm: 'bamboo', relics: 6, spirits: { byakko: 2 }, omamori: { healing: 2, trade: 1 }, research: { ink: 2 } };
  const b = new Battle({ damage: 40, health: 40 }, 5, bring);
  b.pagoda.ki = 1e4;
  b.paths.buy('cranes', b.pagoda);
  b.paths.buy('treasure', b.pagoda);
  const run = battle => { for (let i = 0; i < 60 * 30; i++) { if (battle.draft) battle.autoDraft(); battle.step(); } battle.events.length = 0; };
  run(b);
  const back = await decodeSave(await encodeSave(save({ battle: b, realm: 'bamboo', omamori: { coins: 2, copies: { healing: 3 }, worn: ['healing'] } })));
  const again = Battle.fromJSON(back.battle);
  run(b); run(again);
  assert.equal(JSON.stringify(again), JSON.stringify(b));
  assert.deepEqual([back.realm, back.omamori.worn, Object.keys(again.paths.walked)], ['bamboo', ['healing'], ['cranes', 'treasure']]);
});

test('what the guide has opened travels in a code, and a broken guide is dropped', async () => {
  const guide = { open: ['spirits'], fresh: 'spirits' };
  assert.deepEqual((await decodeSave(await encodeSave(save({ guide })))).guide, guide);
  for (const bad of [{ open: 'all' }, 'all', 5]) assert.equal((await decodeSave(await encodeSave(save({ guide: bad })))).guide, undefined);
});
