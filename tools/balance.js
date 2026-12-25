// Plays a series of runs with a simple bot and prints how progress feels.
// Usage: npm run balance [-- runs]
import { UPGRADES } from '../src/data.js';
import { Battle } from '../src/battle/Battle.js';
import { Sanctum } from '../src/Sanctum.js';

const WEIGHT = { damage: 1, speed: 1.2, crit: 2, critPow: 2.2, range: 2.5, health: 1.1, regen: 1.6, armour: 1.6, thorns: 2.5, bounty: 1.7, tribute: 1.7, tithe: 2.5 };

export class Bot {
  // Buys whatever is cheapest once weighted by usefulness. Works on a Spire or a Sanctum.
  shop(shop) {
    const [id] = Object.keys(UPGRADES).sort((a, b) => shop.cost(a) * WEIGHT[a] - shop.cost(b) * WEIGHT[b]);
    return shop.buy(id);
  }

  play(permanent, seed, fixedRing) {
    const battle = new Battle(permanent, seed);
    if (fixedRing) battle.ring.slots = [...fixedRing];
    for (let tick = 1; !battle.over && battle.time < 7200; tick++) {
      battle.step();
      battle.events.length = 0;
      if (battle.draft) { if (fixedRing) battle.draft = null; else battle.autoDraft(); }
      if (tick % 15) continue;
      if (battle.enemies.length > 8) battle.castNova();
      this.shop(battle.spire);
    }
    return battle;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const bot = new Bot(), sanctum = new Sanctum(), runs = Number(process.argv[2]) || 25;
  let total = 0;
  console.log('run  wave  minutes  embers  shatter/overload/stasis');
  for (let r = 1; r <= runs; r++) {
    const b = bot.play(sanctum.levels, r * 101), { shatter, overload, stasis } = b.stats;
    total += b.time / 60;
    const { embers } = sanctum.bank(b);
    while (bot.shop(sanctum));
    console.log(String(r).padStart(3), String(b.wave).padStart(5), (b.time / 60).toFixed(1).padStart(8), String(embers).padStart(7), `  ${shatter}/${overload}/${stasis}`);
  }
  console.log(`total ${total.toFixed(0)} min at 1x speed\n\nSame spire, fixed rings, average wave over 20 seeds:`);
  const rings = {
    'fire only': 'fire fire fire fire fire',
    'fire and storm, alternating': 'fire storm fire storm frost',
    'same runes, grouped': 'fire fire storm storm frost',
    'fire and frost, alternating': 'fire frost fire frost storm',
    'frost and storm, alternating': 'frost storm frost storm fire',
  };
  for (const [name, ring] of Object.entries(rings)) {
    let waves = 0;
    for (let k = 0; k < 20; k++) waves += bot.play({ damage: 10, health: 10, speed: 5 }, 7 + k * 13, ring.split(' ')).wave;
    console.log(name.padEnd(30), (waves / 20).toFixed(1));
  }
}
