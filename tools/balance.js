// Plays a series of runs with a simple bot and prints how progress feels.
// Usage: npm run balance [-- runs]
import { UPGRADES } from '../src/data.js';
import { Battle } from '../src/battle/Battle.js';
import { SpiritCircle } from '../src/battle/SpiritCircle.js';
import { SPIRITS } from '../src/battle/Spirit.js';
import { SpiritGrove } from '../src/SpiritGrove.js';
import { Shrine } from '../src/Shrine.js';

const WEIGHT = { damage: 1, speed: 1.2, crit: 2, critPow: 2.2, range: 2.5, health: 1.1, regen: 1.6, armour: 1.6, thorns: 2.5, bounty: 1.7, tribute: 1.7, tithe: 2.5 };

export class Bot {
  // Buys whatever is cheapest once weighted by usefulness. Works on a Pagoda or a Shrine.
  shop(shop) {
    const [id] = Object.keys(UPGRADES).filter(x => !shop.maxed(x)).sort((a, b) => shop.cost(a) * WEIGHT[a] - shop.cost(b) * WEIGHT[b]);
    return shop.buy(id);
  }

  play(permanent, { seed, relics = 0, ring, spirits, maxWave = 400 } = {}) {
    const battle = new Battle(permanent, seed, relics);
    battle.spirits = new SpiritCircle(spirits);
    if (ring) battle.ring.slots = [...ring];
    for (let tick = 1; !battle.over && battle.wave < maxWave; tick++) {
      battle.step();
      battle.events.length = 0;
      if (battle.draft) { if (ring) battle.draft = null; else battle.autoDraft(); }
      battle.spirits.autoSummon(battle);
      if (tick % 15) continue;
      if (battle.enemies.length > 8) battle.castBell();
      this.shop(battle.pagoda);
    }
    return battle;
  }
}

function campaign(bot, runs) {
  const shrine = new Shrine(), grove = new SpiritGrove(shrine);
  let total = 0;
  console.log('run  wave  relics  minutes    jade  hours so far  guardians');
  for (let r = 1; r <= runs; r++) {
    const b = bot.play(shrine.levels, { seed: r * 101, relics: shrine.relics, spirits: grove.levels }), minutes = b.time / 60;
    const { jade } = shrine.bank(b);
    total += minutes;
    for (const id of Object.keys(SPIRITS)) if (!grove.level(id) || shrine.jade > 3 * grove.cost(id)) grove.buy(id);
    while (bot.shop(shrine));
    if (r <= 5 || r % 5 === 0) console.log(String(r).padStart(3), String(b.wave).padStart(5), String(shrine.relics).padStart(7), minutes.toFixed(1).padStart(8), String(jade).padStart(7), (total / 60).toFixed(1).padStart(8), `  ${Object.entries(grove.levels).map(e => e.join(' ')).join(', ')}`);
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

if (import.meta.url === `file://${process.argv[1]}`) {
  const bot = new Bot();
  campaign(bot, Number(process.argv[2]) || 40);
  const rings = ['fire storm fire storm frost', 'fire fire storm storm frost', 'fire storm storm fire frost', 'storm fire fire storm frost', 'fire fire fire fire fire'];
  orders(bot, 'Early', { levels: { damage: 10, health: 10, speed: 5 }, relics: 0 }, rings);
  orders(bot, 'Later', { levels: { damage: 25, health: 25, speed: 15, range: 10, crit: 10 }, relics: 2 }, rings);
  const spirits = Object.fromEntries(Object.keys(SPIRITS).map(id => [id, 5]));
  orders(bot, 'Later, with every guardian at level 5', { levels: { damage: 25, health: 25, speed: 15, range: 10, crit: 10 }, relics: 2, spirits }, rings);
}
