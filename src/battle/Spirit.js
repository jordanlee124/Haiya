import { linkOf } from './Link.js';

const GROWTH = 0.25; // how much each level past the first adds

// A guardian that answers one kind of link. Bolts with that link charge it fastest, and once
// charged it comes by itself. To add one: write a subclass and list it in SPIRITS.
class Spirit {
  // link: the link that charges it, made by the two elements in pair. seconds: how long it stays.
  // every: seconds between acts, for guardians that act more than once.
  constructor(data) { Object.assign(this, data); }

  power(level) { return 1 + GROWTH * (level - 1); }
  stay(level) { return this.seconds; }

  // Guardians hit for a share of what the pagoda deals in a second, so they keep pace with it.
  hit(battle, level) { return battle.pagoda.stat('damage') * battle.pagoda.stat('speed') * this.power(level); }
  // Empowering a charm strengthens the guardian of its links as well.
  force(battle) { return battle.ring.force(linkOf(...this.pair)); }
  sight(battle) { return battle.foesNear(0, 0, battle.pagoda.stat('range')); }

  // visit: { left, actIn } plus whatever the guardian wants to remember while it is here.
  arrive(battle, visit, level) {}
  act(battle, visit, level) {}

  // Whether a charged guardian should come now, or wait for a better moment.
  wanted(battle) { return this.sight(battle).length > 0; }
}

class Byakko extends Spirit {
  act(battle, visit, level) {
    const prey = this.sight(battle).sort((a, b) => b.hp - a.hp)[0];
    if (!prey) return;
    Object.assign(visit, { x: prey.x, y: prey.y });
    battle.emit({ t: 'pounce', x: prey.x, y: prey.y });
    linkOf(...this.pair).trigger(battle, prey, this.hit(battle, level) * 0.85, this.force(battle));
  }

  // Waits for a big foe or a group of three.
  wanted(battle) { return this.sight(battle).some((e, i) => e.type.big || i === 2); }
}

class Suzaku extends Spirit {
  act(battle, visit, level) {
    const damage = this.hit(battle, level) * 0.55 * this.force(battle);
    battle.emit({ t: 'wingbeat', r: battle.pagoda.stat('range') });
    for (const foe of this.sight(battle)) {
      foe.ignite(damage * 0.3, 3);
      battle.damage(foe, damage, 'overload');
    }
  }

  wanted(battle) { return this.sight(battle).length >= 3; }
}

class Genbu extends Spirit {
  stay(level) { return this.seconds * (1 + 0.1 * (level - 1)); }

  arrive(battle) {
    for (const foe of this.sight(battle)) linkOf(...this.pair).trigger(battle, foe, 0, this.force(battle));
  }

  wanted(battle) { return battle.pagoda.hp < battle.pagoda.stat('health') * 0.6 && this.sight(battle).length > 0; }
}

class Seiryu extends Spirit {
  stay(level) { return this.seconds * this.power(level); }
  wanted(battle) { return this.sight(battle).length >= 3; }
}

const list = [
  new Byakko({
    id: 'byakko', name: 'Byakko', kind: 'White tiger', link: 'shatter', pair: ['fire', 'frost'], seconds: 3, every: 0.5,
    does: 'Pounces on the toughest foes in sight, six times', grows: '25% more damage',
  }),
  new Suzaku({
    id: 'suzaku', name: 'Suzaku', kind: 'Vermilion bird', link: 'overload', pair: ['fire', 'storm'], seconds: 3, every: 0.75,
    does: 'Sets every foe in sight on fire, four times', grows: '25% more damage',
  }),
  new Genbu({
    id: 'genbu', name: 'Genbu', kind: 'Black tortoise', link: 'stasis', pair: ['frost', 'storm'], seconds: 4,
    does: 'Freezes all in sight and blocks every blow for a few seconds, once health is below 60%', grows: 'stays 10% longer',
  }),
  new Seiryu({
    id: 'seiryu', name: 'Seiryu', kind: 'Azure dragon', link: 'focus', seconds: 5,
    does: 'Doubles casting speed for a few seconds', grows: 'stays 25% longer',
  }),
];
export const SPIRITS = Object.fromEntries(list.map(s => [s.id, s]));
