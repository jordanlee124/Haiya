import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sync, compare } from '../src/Sync.js';
import { CloudSave } from '../src/CloudSave.js';

// One database, as the artifact gives it to every device of one account.
class Database {
  constructor() { this.docs = new Map(); this.leases = new Map(); this.down = false; this.cached = false; }
  collection(path) { return { doc: id => this.doc(`${path}/${id}`) }; }
  doc(path) {
    const answer = async value => { if (this.down) throw Object.assign(new Error('down'), { code: 'unavailable' }); return value(); };
    return {
      get: () => answer(() => ({ data: () => this.docs.get(path), metadata: { fromCache: this.cached } })),
      set: data => answer(() => { this.docs.set(path, structuredClone(data)); if (this.loseAnswer) throw new Error('lost'); }),
      acquire: ({ holder }) => answer(() => {
        const held = this.leases.get(path);
        if (held && held !== holder) return { acquired: false };
        if (this.keepLeases) this.leases.set(path, holder);
        return { acquired: true };
      }),
      onSnapshot: () => () => {},
    };
  }
}

// The parts of Game that syncing uses, with a save that is easy to read.
class Device {
  constructor(db, saved = {}) {
    this.saved = saved;
    this.shrine = { jade: 0, bestWave: 0, runs: 0, levels: {}, ...saved.shrine };
    this.backup = null;
    this.asked = 0;
    this.store = { keep: data => { if (this.full) return false; this.backup = data; return true; } };
    this.hud = { toast() {} };
    this.syncView = { ask: () => this.asked++ };
    this.sync = new Sync(this, saved, async () => db && new CloudSave(db, 'me'));
  }
  snapshot() { return structuredClone({ shrine: this.shrine, extra: this.extra ?? null, at: 1e12 }); }
  save() { this.saved = JSON.parse(JSON.stringify({ ...this.snapshot(), sync: this.sync })); }
  adopt(save) { this.shrine = save.shrine; this.extra = save.extra; this.adopted = (this.adopted ?? 0) + 1; this.save(); }
  play(runs, wave, seconds = 600) { this.shrine.runs += runs; this.shrine.bestWave = Math.max(this.shrine.bestWave, wave); this.sync.touch(); this.sync.played += seconds; return this; }
  async meet() { await this.sync.opened; await this.sync.run(); return this; }
  reopen(db) { return new Device(db, this.saved); }
}

test('progress moves to a new device and back, sections the sync does not know included', async () => {
  const db = new Database(), phone = await new Device(db).meet();
  phone.extra = { festival: [1, 2] };
  await phone.play(3, 12).meet();
  const pc = await new Device(db).meet();
  assert.deepEqual([pc.shrine.bestWave, pc.extra, pc.asked, pc.sync.dirty], [12, { festival: [1, 2] }, 0, false]);
  await pc.play(1, 20).meet();
  await phone.meet();
  assert.deepEqual([phone.shrine.bestWave, phone.asked, phone.backup], [20, 0, null]);
});

test('an existing save from before syncing is uploaded, and is asked about if another is there', async () => {
  const db = new Database(), old = { shrine: { runs: 4, bestWave: 15 } };
  const phone = await new Device(db, old).meet();
  assert.equal((await new Device(db).meet()).shrine.bestWave, 15);
  const pc = await new Device(db, { shrine: { runs: 9, bestWave: 30 } }).meet();
  assert.deepEqual([pc.asked > 0, pc.shrine.bestWave, pc.sync.state], [true, 30, 'choose']);
  await phone.meet();
  assert.equal(phone.shrine.bestWave, 15);
});

for (const mine of [true, false]) test(`when both were played the player chooses (${mine ? 'this' : 'the other'} device) and the other save is kept`, async () => {
  const db = new Database(), phone = await new Device(db).meet(), pc = await new Device(db).meet();
  await phone.play(1, 10).meet();
  await pc.play(5, 40).meet();
  assert.deepEqual([pc.sync.state, pc.shrine.bestWave], ['choose', 40]);
  assert.ok(pc.sync.choose(mine));
  await pc.meet();
  assert.deepEqual([pc.shrine.bestWave, pc.backup.shrine.bestWave], mine ? [40, 10] : [10, 40]);
  await phone.meet();
  assert.equal(phone.shrine.bestWave, mine ? 40 : 10);
});

test('nothing is swapped when the other save cannot be kept', async () => {
  const db = new Database(), phone = await new Device(db).meet(), pc = await new Device(db).meet();
  await phone.play(1, 10).meet();
  await pc.play(5, 40).meet();
  pc.full = true;
  assert.equal(pc.sync.choose(false), false);
  assert.equal(pc.shrine.bestWave, 40);
});

test('a few unsynced seconds give way to a device that went at least as far, and are kept', async () => {
  const db = new Database(), phone = await new Device(db).meet(), pc = await new Device(db).meet();
  await phone.play(2, 10).meet();
  pc.play(0, 0, 5);
  pc.shrine.jade = 7;
  await pc.meet();
  assert.deepEqual([pc.asked, pc.shrine.bestWave, pc.backup.shrine.jade], [0, 10, 7]);
  phone.play(0, 11, 5);
  await pc.play(1, 9).meet();
  await phone.meet();
  assert.equal(phone.asked > 0, true, 'a short record is still asked about');
});

test('play while the cloud is down is kept and goes up later', async () => {
  const db = new Database();
  let phone = await new Device(db).meet();
  db.down = true;
  await phone.play(1, 14).meet();
  assert.equal(phone.sync.state, 'waiting');
  phone.save();
  phone = await phone.reopen(db).meet();
  db.down = false;
  await phone.meet();
  assert.equal((await new Device(db).meet()).shrine.bestWave, 14);
});

test('an upload whose answer was lost is recognised as our own', async () => {
  const db = new Database();
  let phone = await new Device(db).meet();
  db.loseAnswer = true;
  await phone.play(1, 14).meet();
  db.loseAnswer = false;
  phone = await phone.reopen(db).meet();
  assert.deepEqual([phone.asked, phone.sync.state, phone.sync.dirty], [0, 'synced', false]);
});

test('a cached copy, a busy lease and a save from a newer game never cause an overwrite', async () => {
  const db = new Database(), phone = await new Device(db).meet();
  await phone.play(1, 10).meet();
  const before = db.docs.get('data/users/me/save');
  db.cached = true;
  await phone.play(1, 11).meet();
  db.cached = false;
  db.leases.set('data/users/me/turn', 'someone else');
  await phone.meet();
  db.leases.clear();
  assert.equal(db.docs.get('data/users/me/save'), before);
  db.docs.set('data/users/me/save', { ...before, format: 2, rev: 'new' });
  await phone.meet();
  assert.deepEqual([phone.sync.state, db.docs.get('data/users/me/save').rev, phone.shrine.bestWave], ['unread', 'new', 11]);
});

test('without a cloud the game plays on at once', async () => {
  const sync = new Sync(new Device(null), {});
  assert.deepEqual([sync.state, sync.holding, sync.clear(() => {})], ['off', false, true]);
  const none = await new Device(null).play(1, 5).meet();
  assert.deepEqual([none.sync.state, none.sync.holding], ['off', false]);
});

test('compare adds up the best wave of every realm and does not guess when it is mixed', () => {
  const save = (runs, bests) => ({ shrine: { runs, bests, bestWave: Math.max(...Object.values(bests)) } });
  assert.equal(compare(save(5, { vale: 60, bamboo: 10 }), save(4, { vale: 60 })), 1);
  assert.equal(compare(save(4, { vale: 60 }), save(5, { vale: 60 })), -1);
  assert.equal(compare(save(9, { vale: 20 }), save(5, { vale: 60 })), 0);
  const going = (wave, realm) => ({ ...save(5, { vale: 20 }), battle: { realm, waves: { number: wave } } });
  assert.deepEqual([compare(going(9), save(5, { vale: 20 })), compare(going(9), going(12)), compare(going(9, 'bamboo'), save(6, { vale: 20 }))], [1, -1, 0]);
});

test('a festival trial is not mistaken for progress in a realm, and lanterns are not given up', () => {
  const shrine = { runs: 3, bests: { vale: 12 }, bestWave: 12 };
  assert.equal(compare({ shrine, battle: { trial: { id: 'x' }, wave: 40 } }, { shrine: { ...shrine, bests: { vale: 20 } } }), 0); // so the player is asked
  assert.equal(compare({ shrine, festival: { lanterns: 3 } }, { shrine, festival: { lanterns: 0 } }), 1);
  assert.equal(compare({ shrine, festival: { lanterns: 3 } }, { shrine: { ...shrine, runs: 4 }, festival: { lanterns: 0 } }), 0);
});
