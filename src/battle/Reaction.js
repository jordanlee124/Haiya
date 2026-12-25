// A foe hit by one element carries its mark for a few seconds. Hitting it with a
// different element uses up the mark and sets off the reaction for that pair.
class Reaction {
  constructor(id, name, pair, does) { Object.assign(this, { id, name, pair, does }); }

  trigger(battle, foe, damage, force) {}
}

class Shatter extends Reaction {
  trigger(battle, foe, damage, force) { battle.damage(foe, damage * 2.4 * force, 'react'); }
}

class Overload extends Reaction {
  trigger(battle, foe, damage, force) {
    for (const f of battle.foesNear(foe.x, foe.y, 65)) battle.damage(f, damage * 1.1 * force, 'react');
  }
}

class Stasis extends Reaction {
  trigger(battle, foe, damage, force) { foe.freeze((foe.isBoss ? 0.4 : 1.5) * Math.sqrt(force)); }
}

export const REACTIONS = [
  new Shatter('shatter', 'Shatter', ['fire', 'frost'], 'heavy damage to one foe'),
  new Overload('overload', 'Overload', ['fire', 'storm'], 'an explosion around the foe'),
  new Stasis('stasis', 'Stasis', ['frost', 'storm'], 'freezes the foe, which then takes 30% more damage'),
];

export const reactionOf = (a, b) =>
  a === b ? undefined : REACTIONS.find(r => r.pair.includes(a) && r.pair.includes(b));
