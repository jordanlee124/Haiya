const SPEED = 420;

export class Bolt {
  constructor({ element, link }, targetId, x = 0, y = -34) {
    Object.assign(this, { element, link, targetId, x, y, done: false });
  }

  // Flies at its target, or at whoever is closest if the target died first.
  // Returns the foe it hit, if any.
  fly(battle, dt) {
    const foe = battle.foe(this.targetId) ?? battle.closestTo(this.x, this.y, 160);
    if (!foe) { this.done = true; return null; }
    this.targetId = foe.id;
    const dx = foe.x - this.x, dy = foe.y - this.y, d = Math.hypot(dx, dy), v = SPEED * dt;
    if (d <= v + 6) { this.done = true; return foe; }
    this.x += (dx / d) * v;
    this.y += (dy / d) * v;
    return null;
  }
}
