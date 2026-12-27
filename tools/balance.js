// Plays a series of runs with a simple bot and prints how progress feels.
// Usage: npm run balance [-- runs], or npm run balance -- choices
import { UPGRADES, RESEARCH } from '../src/data.js';
import { Rng } from '../src/battle/Rng.js';
import { Battle } from '../src/battle/Battle.js';
import { PATHS } from '../src/battle/Path.js';
import { SPIRITS } from '../src/battle/Spirit.js';
import { SpiritGrove } from '../src/SpiritGrove.js';
import { Shrine } from '../src/Shrine.js';
import { Research } from '../src/Research.js';
import { OmamoriCase } from '../src/OmamoriCase.js';

const WEIGHT = { damage: 1, speed: 1.2, crit: 2, critPow: 2.2, range: 2.5, health: 1.1, regen: 1.6, armour: 1.6, thorns: 2.5, bounty: 1.7, tribute: 1.7, tithe: 2.5 };

export class Bot {
  // Buys whatever is cheapest once weighted by usefulness. Works on a Pagoda or a Shrine.
  // without: a tab, or one upgrade, that it leaves alone.
  shop(shop, without) {
    const [id] = Object.keys(UPGRADES).filter(x => x !== without && UPGRADES[x].tab !== without && !shop.maxed(x) && !shop.isClosed?.(x)).sort((a, b) => shop.cost(a) * WEIGHT[a] - shop.cost(b) * WEIGHT[b]);
    return shop.buy(id);
  }

  // Walks the given paths one after another. Saves up once a step costs less than six cheap upgrades.
  walk({ paths, pagoda }, ids) {
    const next = ids.find(id => !paths.maxed(id)), cheapest = Math.min(...Object.keys(UPGRADES).filter(id => !pagoda.maxed(id) && !pagoda.isClosed(id)).map(id => pagoda.cost(id)));
    if (next && paths.cost(next) < 6 * cheapest) { paths.buy(next, pagoda); return true; }
    return paths.step('treasure') > 1 && pagoda.ki < 8 * cheapest; // keeps a hoard for the treasure ship
  }

  // Starts whichever study is quickest, for as many scribes as are free.
  studyNext(research, shrine, now) {
    const ids = Object.keys(RESEARCH).filter(id => research.canStart(id, shrine)).sort((a, b) => research.duration(a) - research.duration(b));
    return ids.length > 0 && research.start(ids[0], shrine, now);
  }

  // Offers every coin, then wears the omamori with the highest levels.
  offerAll(omamori, random) {
    while (omamori.offer(random));
    omamori.worn = omamori.found.sort((a, b) => omamori.level(b) - omamori.level(a)).slice(0, omamori.slots);
  }

  play(permanent, { seed, relics, plan, research, spirits, omamori, realm, ring, paths = [], without, maxWave = 400 } = {}) {
    return this.fight(new Battle(permanent, seed, { relics, plan, research, spirits, omamori, realm }), { ring, paths, without, maxWave });
  }

  // Plays a battle that is already set up.
  fight(battle, { ring, paths = [], without, maxWave = 400 } = {}) {
    if (ring) battle.ring.slots = [...ring];
    for (let tick = 1; !battle.over && battle.wave < maxWave; tick++) {
      battle.step();
      battle.events.length = 0;
      if (battle.draft) { if (ring) battle.draft = null; else battle.autoDraft(); }
      if (tick % 15) continue;
      if (!this.walk(battle, paths)) this.shop(battle.pagoda, without);
    }
    return battle;
  }
}

// The bot goes to the hardest open realm, and back one for a run when it falls there before wave 10. Studies here only run while it plays. A person's also run between sessions.
function campaign(bot, runs) {
  const shrine = new Shrine(), research = new Research(), grove = new SpiritGrove(shrine), omamori = new OmamoriCase(shrine), luck = new Rng(9);
  const pairs = Object.keys(PATHS).flatMap((a, i, all) => all.slice(i + 1).map(b => [a, b]));
  let total = 0, beaten;
  console.log('run  realm   wave  relics  minutes    jade  hours so far  studies  omamori  guardians');
  for (let r = 1; r <= runs; r++) {
    const open = shrine.openRealms, realm = open.at(open.at(-1) === beaten ? -2 : -1);
    const b = bot.play(shrine.levels, { seed: r * 101, relics: shrine.relics, research: research.levels, spirits: grove.levels, omamori: omamori.wornLevels, realm, paths: pairs[(r * 7) % pairs.length] }), minutes = b.time / 60;
    beaten = b.wave < 10 ? realm : null;
    const { jade, relics } = shrine.bank(b);
    omamori.bank(b.wave, relics);
    bot.offerAll(omamori, () => luck.next());
    total += minutes;
    const now = total * 60000;
    research.settle(now, shrine);
    while (bot.studyNext(research, shrine, now));
    for (const id of Object.keys(SPIRITS)) if (!grove.level(id) || shrine.jade > 3 * grove.cost(id)) grove.buy(id);
    while (bot.shop(shrine));
    const lucky = omamori.found.reduce((sum, id) => sum + omamori.level(id), 0);
    const studies = Object.values(research.levels).reduce((a, b) => a + b, 0);
    if (r <= 5 || r % 5 === 0) console.log(String(r).padStart(3), realm.padStart(6), String(b.wave).padStart(5), String(shrine.relics).padStart(7), minutes.toFixed(1).padStart(8), String(jade).padStart(7), (total / 60).toFixed(1).padStart(8), String(studies).padStart(12), String(lucky).padStart(8), `  ${Object.entries(grove.levels).map(e => e.join(' ')).join(', ')}`);
  }
}

// The same five charms in every order that differs, from the same starting pagoda.
function orders(bot, title, setup, rings) {
  console.log(`\n${title}, average wave over 12 seeds:`);
  for (const ring of rings) {
    let waves = 0;
    for (let k = 0; k < 12; k++) waves += bot.play(setup.levels, { seed: 7 + k * 13, relics: setup.relics, spirits: setup.spirits, ring: ring.split(' ') }).wave;
    console.log(' ', ring.padEnd(32), (waves / 12).toFixed(1));
  }
}

// Every path alone, from the same starting pagoda.
function styles(bot, title, setup) {
  console.log(`\n${title}, average wave over 12 seeds:`);
  for (const paths of [[], ...Object.keys(PATHS).map(id => [id])]) {
    let waves = 0;
    for (let k = 0; k < 12; k++) waves += bot.play(setup.levels, { seed: 7 + k * 13, relics: setup.relics, paths }).wave;
    console.log(' ', (paths[0] ?? 'no path').padEnd(32), (waves / 12).toFixed(1));
  }
}

// The same runs without one tab of upgrades, or one defence upgrade. Permanent levels stay.
// Every kind should cost some waves to leave out.
function choices(bot, title, setup, seeds = 24) {
  const paths = Object.keys(PATHS), defence = Object.keys(UPGRADES).filter(id => UPGRADES[id].tab === 'defence');
  console.log(`\n${title}, average wave over ${seeds} seeds:`);
  for (const without of [undefined, 'attack', 'defence', 'fortune', ...defence]) {
    let waves = 0;
    for (let k = 0; k < seeds; k++) waves += bot.play(setup.levels, { seed: 7 + k * 13, relics: setup.relics, realm: setup.realm, paths: [paths[k % 6], paths[(k * 5 + 1) % 6]], without }).wave;
    console.log(' ', (without ? `without ${without}` : 'every upgrade').padEnd(32), (waves / seeds).toFixed(1));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const bot = new Bot();
  if (process.argv[2] === 'choices') {
    const even = l => Object.fromEntries(Object.keys(UPGRADES).map(id => [id, Math.min(l, UPGRADES[id].max ?? l)]));
    choices(bot, 'First run', { levels: {}, relics: 0 });
    choices(bot, 'Blossom vale, every upgrade at level 8', { levels: even(8), relics: 2 });
    choices(bot, 'Snow pass, every upgrade at level 40', { levels: even(40), relics: 10, realm: 'snow' }, 12);
    process.exit();
  }
  campaign(bot, Number(process.argv[2]) || 40);
  const rings = ['fire storm fire storm frost', 'fire fire storm storm frost', 'fire storm storm fire frost', 'storm fire fire storm frost', 'fire fire fire fire fire'];
  orders(bot, 'Early', { levels: { damage: 10, health: 10, speed: 5 }, relics: 0 }, rings);
  orders(bot, 'Later', { levels: { damage: 25, health: 25, speed: 15, range: 10, crit: 10 }, relics: 2 }, rings);
  styles(bot, 'Paths, early', { levels: { damage: 10, health: 10, speed: 5 }, relics: 0 });
  styles(bot, 'Paths, later', { levels: { damage: 25, health: 25, speed: 15, range: 10, crit: 10 }, relics: 2 });
  const spirits = Object.fromEntries(Object.keys(SPIRITS).map(id => [id, 5]));
  orders(bot, 'Later, with every guardian at level 5', { levels: { damage: 25, health: 25, speed: 15, range: 10, crit: 10 }, relics: 2, spirits }, rings);
}
