// What a bolt does because of the charm fired just before it. Two different elements
// in a row make a reaction; two the same make Focus.
class Link {
  constructor(id, name, pair, does) { Object.assign(this, { id, name, pair, does }); }

  boost(force) { return 1; } // multiplies the bolt's own damage
  trigger(battle, foe, damage, force) {}
}

class Focus extends Link {
  boost(force) { return 1.4 * force; }
}

class Shatter extends Link {
  trigger(battle, foe, damage, force) {
    battle.damage(foe, damage * 2 * force * (foe.type.big ? 2 : 1), 'shatter');
  }
}

class Overload extends Link {
  trigger(battle, foe, damage, force) {
    for (const f of battle.foesNear(foe.x, foe.y, 65)) battle.damage(f, damage * force, 'overload');
  }
}

class Stasis extends Link {
  trigger(battle, foe, damage, force) { foe.freeze((foe.isBoss ? 0.25 : 1.2) * Math.sqrt(force)); }
}

const focus = element => new Focus('focus', 'Focus', [element], 'one stronger bolt');

export const REACTIONS = [
  new Shatter('shatter', 'Shatter', ['fire', 'frost'], 'heavy damage, double against big foes'),
  new Overload('overload', 'Overload', ['fire', 'storm'], 'an explosion that hits a crowd'),
  new Stasis('stasis', 'Stasis', ['frost', 'storm'], 'freezes the foe, which then takes 30% more damage'),
];
const FOCUS = { fire: focus('fire'), frost: focus('frost'), storm: focus('storm') };

export const linkOf = (a, b) =>
  a === b ? FOCUS[a] : REACTIONS.find(r => r.pair.includes(a) && r.pair.includes(b));
export const LINK_NAMES = { focus: 'Focus', shatter: 'Shatter', overload: 'Overload', stasis: 'Stasis' };
