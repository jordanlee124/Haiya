import { UPGRADES, BOONS, RELIC, RESEARCH, KI_GROWTH, SPAWN_RADIUS } from '../data.js';

export const isMaxed = (id, level) => level >= (UPGRADES[id].max ?? Infinity);

// The player's tower in one run: its health, ki, upgrades and boons.
export class Pagoda {
  constructor(permanent = {}, relics = 0, research = {}) {
    this.relics = relics;
    this.research = { ...research };
    this.permanent = { ...permanent };
    this.bought = {};
    this.boons = {};
    this.freeEvery = 0; // every so many upgrades one costs nothing; 0 for never
    this.purchases = 0;
    this.ki = this.lore('offering');
    this.hp = this.stat('health');
  }

  level(id) { return (this.permanent[id] || 0) + (this.bought[id] || 0); }

  // What a scroll shrine study is worth in this run.
  lore(id) { return RESEARCH[id].value(this.research?.[id] || 0); }

  stat(id) {
    let value = UPGRADES[id].value(this.level(id));
    for (const [key, boon] of Object.entries(BOONS)) {
      if (boon.stat === id) value *= 1 + boon.each * (this.boons[key] || 0);
    }
    value *= (RELIC[id] ?? 1) ** (this.relics || 0);
    for (const key in RESEARCH) if (RESEARCH[key].stat === id) value *= this.lore(key);
    value *= this.favour?.[id] ?? 1; // what a festival multiplies
    return id === 'range' ? Math.min(SPAWN_RADIUS - 25, value) : value;
  }

  get nextFree() { return this.freeEvery > 0 && (this.purchases + 1) % this.freeEvery === 0; }
  cost(id) { return this.nextFree ? 0 : Math.ceil(UPGRADES[id].ki * KI_GROWTH ** (this.bought[id] || 0)); }
  maxed(id) { return isMaxed(id, this.level(id)); }
  isClosed(id) { return !!this.closed?.includes(id); } // some upgrades cannot be bought at a festival
  canBuy(id) { return !this.isClosed(id) && this.ki >= this.cost(id) && !this.maxed(id); }

  buy(id) {
    if (!this.canBuy(id)) return false;
    this.ki -= this.cost(id);
    this.purchases = (this.purchases || 0) + 1;
    this.keepingWounds(() => { this.bought[id] = (this.bought[id] || 0) + 1; });
    return true;
  }

  addBoon(key) { this.keepingWounds(() => { this.boons[key] = (this.boons[key] || 0) + 1; }); }

  // Raising maximum health also raises current health by the same amount.
  keepingWounds(change) {
    const before = this.stat('health');
    change();
    this.hp += this.stat('health') - before;
  }

  mend(dt) { this.hp = Math.min(this.stat('health'), this.hp + this.stat('regen') * dt); }
  heal(share) { this.hp = Math.min(this.stat('health'), this.hp + this.stat('health') * share); }
  takeHit(damage) { this.hp = Math.max(0, this.hp - damage * (1 - this.stat('armour'))); }
  get fallen() { return this.hp <= 0; }
}
