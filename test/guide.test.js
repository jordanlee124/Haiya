import test from 'node:test';
import assert from 'node:assert/strict';
import { Guide, FEATURES } from '../src/Guide.js';
import { Shrine } from '../src/Shrine.js';
import { OmamoriCase } from '../src/OmamoriCase.js';
import { Festival } from '../src/Festival.js';

function player(data, saved) {
  const shrine = new Shrine(data), omamori = new OmamoriCase(shrine), festival = new Festival(shrine);
  return { shrine, omamori, guide: new Guide({ shrine, omamori, festival }, saved) };
}
const reload = guide => JSON.parse(JSON.stringify(guide));

test('a new player starts with nothing but the run itself', () => {
  assert.deepEqual([...player({}).guide.open], []);
});

test('each run opens one feature, until all are open', () => {
  const { shrine, omamori, guide } = player({});
  shrine.bests.vale = shrine.bestWave = 12;
  omamori.coins = 3;
  for (let run = 1; run <= FEATURES.length; run++) {
    shrine.runs = run;
    guide.advance();
    assert.equal(guide.open.size, run);
    assert.equal(guide.fresh, FEATURES[run - 1]);
  }
  guide.advance();
  assert.equal(guide.fresh, null);
});

test('a feature with nothing to offer yet lets the next one go first', () => {
  const { shrine, guide } = player({});
  shrine.runs = 1; // fell before the first boss, so there are no coins
  guide.advance();
  assert.deepEqual([...guide.open], ['spirits']);
});

test('the realm picker comes as soon as a second realm opens', () => {
  const { shrine, guide } = player({});
  shrine.runs = 1;
  shrine.bests.vale = shrine.bestWave = 31;
  guide.advance();
  assert.ok(guide.has('realms'));
});

test('players from before the guide keep everything they had', () => {
  assert.deepEqual([...player({ runs: 9, bestWave: 35 }).guide.open], FEATURES);
  const early = player({ runs: 1, bestWave: 6 }).guide; // no boss beaten, so no omamori or festivals
  assert.deepEqual([...early.open], FEATURES.filter(id => id !== 'omamori' && id !== 'festival'));
  assert.equal(early.fresh, null);
});

test('what is open and what is new survive a reload', () => {
  const { shrine, guide } = player({});
  shrine.runs = 1;
  guide.advance();
  const again = player({ runs: 1 }, reload(guide)).guide;
  assert.deepEqual(reload(again), { open: ['spirits'], fresh: 'spirits' });
  again.visit('spirits');
  assert.equal(again.fresh, null);
  assert.ok(again.has('spirits'));
});
