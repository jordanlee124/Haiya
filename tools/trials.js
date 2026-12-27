// Plays every festival trial with the balance bot, to compare how hard they are.
// Usage: npm run trials [-- seeds festival...]
import { FESTIVALS, TRIAL_GOALS, TRIAL_PAGODA } from '../src/festivals.js';
import { Battle } from '../src/battle/Battle.js';
import { PATHS } from '../src/battle/Path.js';
import { Trial } from '../src/battle/Trial.js';
import { Bot } from './balance.js';

const bot = new Bot(), seeds = Number(process.argv[2]) || 12, ids = Object.keys(PATHS);
const pairs = ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b]));
const run = (id, seed, paths) => {
  const trial = new Trial(id, seed);
  return bot.fight(new Battle(TRIAL_PAGODA, seed, { trial, spirits: trial.rule.spirits }), { paths }).wave;
};

console.log(`festival    no paths   two paths: low, middle, high   lanterns lit (of ${TRIAL_GOALS.length})`);
for (const id of process.argv.length > 3 ? process.argv.slice(3) : Object.keys(FESTIVALS)) {
  const plain = [], walked = [];
  for (let k = 0; k < seeds; k++) { plain.push(run(id, k * 31 + 5, [])); walked.push(run(id, k * 31 + 5, pairs[(k * 7) % pairs.length])); }
  walked.sort((a, b) => a - b);
  const lit = walked.reduce((sum, w) => sum + TRIAL_GOALS.filter(g => w >= g).length, 0) / seeds;
  console.log(id.padEnd(10), (plain.reduce((a, b) => a + b) / seeds).toFixed(1).padStart(8), String(walked[0]).padStart(16), String(walked[seeds >> 1]).padStart(7), String(walked.at(-1)).padStart(7), lit.toFixed(1).padStart(16));
}
