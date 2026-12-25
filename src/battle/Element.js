// What each charm does to a foe it hits. To add an element: write a subclass,
// list it in ELEMENTS, and give it reactions in Reaction.js.
class Element {
  constructor(id, name, does) { Object.assign(this, { id, name, does }); }

  // battle: the Battle. foe: who was hit. damage: what the bolt dealt.
  // strength: 1 or more, raised by empowering the element.
  strike(battle, foe, damage, strength) {}
}

class Fire extends Element {
  strike(battle, foe, damage, strength) { foe.ignite(damage * 0.15 * strength, 3); }
}

class Frost extends Element {
  strike(battle, foe, damage, strength) { foe.slow(2.5 * strength); }
}

class Storm extends Element {
  strike(battle, foe, damage, strength) {
    const arc = damage * 0.4 * strength;
    for (const other of battle.foesNear(foe.x, foe.y, 75).filter(f => f !== foe).slice(0, 2)) {
      battle.emit({ t: 'arc', x: foe.x, y: foe.y, x2: other.x, y2: other.y });
      battle.damage(other, arc, 'bolt');
      battle.mark(other, this, arc); // arcs mark and react, but never arc again
    }
  }
}

export const ELEMENTS = {
  fire: new Fire('fire', 'Fire', 'Burns for 3 seconds'),
  frost: new Frost('frost', 'Frost', 'Slows by a third'),
  storm: new Storm('storm', 'Storm', 'Arcs to 2 more foes'),
};
