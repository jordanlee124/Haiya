import { Bolt } from './Bolt.js';

// A way for the pagoda to fight in one run, walked step by step with ki. Paths change the
// rules rather than raise a number. To add one: write a subclass and list it in PATHS.
class Path {
  // steps: what each step changes. Later steps override the values of earlier ones.
  constructor(data) { Object.assign(this, data); }

  at(step) { return Object.assign({}, ...this.steps.slice(0, step)); }

  // Moments in a battle. now: the values in force. own: what the path remembers in this run.
  tick(battle, now, own, dt) {}
  wave(battle, now, own) {}
  cast(battle, now, own, bolt) {}
  kill(battle, now, own, foe) {}
  bell(battle, now, own, foes) {}

  boost(battle, now) { return 1; } // multiplies the damage of bolts
}

class Cranes extends Path {
  cast(battle, now, own, bolt) {
    const others = battle.foesNear(0, 0, battle.pagoda.stat('range')).filter(e => e.id !== bolt.targetId);
    others.sort((a, b) => a.distance - b.distance);
    for (const foe of others.slice(0, now.count)) {
      const crane = new Bolt({ element: bolt.element, link: now.linked ? bolt.link : null }, foe.id);
      battle.bolts.push(Object.assign(crane, { look: 'crane', share: now.share }));
    }
  }
}

class Star extends Path {
  cast(battle, now, own, bolt) {
    own.casts = (own.casts || 0) + 1;
    if (own.casts < now.every) return;
    own.casts = 0;
    Object.assign(bolt, { look: 'star', share: now.force, sure: !!now.sure });
    if (!now.seek) return;
    const [toughest] = battle.foesNear(0, 0, battle.pagoda.stat('range')).sort((a, b) => b.hp - a.hp);
    if (toughest) bolt.targetId = toughest.id;
  }
}

class Brambles extends Path {
  tick(battle, now, own, dt) {
    const bite = battle.pagoda.stat('health') * now.share * dt;
    for (const foe of battle.foesNear(0, 0, now.reach)) {
      if (now.slow) foe.slow(0.2);
      battle.damage(foe, bite, 'bramble');
    }
  }

  kill(battle, now, own, foe) {
    if (now.heal && foe.distance < now.reach) battle.pagoda.heal(now.heal);
  }
}

class Bell extends Path {
  tick(battle, now, own, dt) {
    battle.bellIn = Math.max(0, battle.bellIn - dt * (now.haste - 1));
    if (own.echoIn > 0) {
      own.echoIn -= dt;
      if (own.echoIn <= 0) battle.ringBell();
    } else if (battle.bellIn <= 0 && battle.foesNear(0, 0, battle.pagoda.stat('range')).length >= now.crowd && battle.castBell() && now.echo) {
      own.echoIn = now.echo;
    }
  }

  bell(battle, now, own, foes) {
    if (now.heal) battle.pagoda.heal(now.heal);
    for (const foe of foes) {
      battle.damage(foe, battle.pagoda.stat('damage') * now.toll, 'react');
      if (now.freeze) foe.freeze(foe.isBoss ? now.freeze / 4 : now.freeze);
    }
  }
}

class Treasure extends Path {
  wave(battle, now) { battle.pagoda.ki *= 1 + now.rate; }

  // Grows with each doubling of the hoard, so a bigger one always helps but never runs away.
  boost(battle, now) { return 1 + (now.might || 0) * Math.log2(1 + battle.pagoda.ki / 50); }
}

class Souls extends Path {
  kill(battle, now, own, foe) {
    if (now.ki) battle.pagoda.ki += foe.type.ki * battle.pagoda.stat('bounty') * now.ki;
    const near = battle.foesNear(foe.x, foe.y, 160).sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y));
    for (const next of near.slice(0, now.count)) {
      const soul = new Bolt({ element: null, link: null }, next.id, foe.x, foe.y);
      battle.bolts.push(Object.assign(soul, { look: 'soul', flat: foe.max * now.share, burst: now.burst || 0 }));
    }
  }
}

const list = [
  new Cranes({
    id: 'cranes', name: 'Thousand cranes', suits: 'crowds',
    steps: [
      { count: 1, share: 0.35, does: 'Every cast also sends a paper crane at another foe, for 35% damage' },
      { count: 2, does: 'Two cranes with every cast' },
      { linked: true, does: 'Cranes carry the charm link of their bolt' },
      { count: 3, does: 'Three cranes with every cast' },
      { count: 4, share: 0.5, does: 'Four cranes, for 50% damage' },
    ],
  }),
  new Star({
    id: 'star', name: 'Falling star', suits: 'bosses',
    steps: [
      { every: 6, force: 4, does: 'Every 6th bolt is a star that hits 4 times as hard' },
      { seek: true, does: 'Stars seek the toughest foe in sight' },
      { sure: true, does: 'Stars are always critical' },
      { every: 4, does: 'Every 4th bolt is a star' },
      { force: 10, does: 'Stars hit 10 times as hard' },
    ],
  }),
  new Brambles({
    id: 'brambles', name: 'Bramble garden', suits: 'high pagoda health',
    steps: [
      { reach: 75, share: 0.15, does: 'Foes at the walls lose 15% of your pagoda health each second' },
      { heal: 0.02, does: 'Each foe that dies in the brambles heals 2% of pagoda health' },
      { reach: 130, does: 'Brambles spread far enough to catch lanterns' },
      { slow: true, does: 'Brambles slow foes by a third' },
      { share: 1, does: 'Foes in the brambles lose as much as your full pagoda health each second' },
    ],
  }),
  new Bell({
    id: 'bell', name: 'Bronze bell', suits: 'close calls',
    steps: [
      { haste: 2, crowd: 3, toll: 20, does: 'The bell is ready twice as fast, hits harder and rings for any 3 foes' },
      { heal: 0.1, does: 'Each ring heals 10% of pagoda health' },
      { freeze: 2, does: 'Each ring freezes foes for 2 seconds' },
      { toll: 44, does: 'The bell hits twice as hard' },
      { echo: 3, does: 'The bell rings a second time, 3 seconds later' },
    ],
  }),
  new Treasure({
    id: 'treasure', name: 'Treasure ship', suits: 'saving ki',
    steps: [
      { rate: 0.08, does: 'Ki you have not spent grows by 8% every wave' },
      { might: 0.08, does: 'Unspent ki makes bolts stronger' },
      { rate: 0.14, does: 'Unspent ki grows by 14% every wave' },
      { might: 0.13, does: 'Unspent ki strengthens bolts even more' },
      { rate: 0.2, might: 0.18, does: 'Both again: 20% every wave, and even stronger bolts' },
    ],
  }),
  new Souls({
    id: 'souls', name: 'Wandering souls', suits: 'long chains',
    steps: [
      { count: 1, share: 0.2, does: 'A slain foe sends its soul at the next one, for 20% of its own health' },
      { ki: 0.3, does: 'Souls bring 30% more ki from kills' },
      { count: 2, does: 'Two souls from every foe' },
      { share: 0.3, does: 'Souls hit for 30% of the slain foe\'s health' },
      { burst: 45, does: 'Souls burst and hit every foe around' },
    ],
  }),
];
export const PATHS = Object.fromEntries(list.map(p => [p.id, p]));
