import { AWAKEN_JADE, SPIRIT_MAX, spiritJade } from './data.js';
import { SPIRITS } from './battle/Spirit.js';

// The guardians the player has awakened, kept between runs and paid for with the shrine's jade.
export class SpiritGrove {
  constructor(shrine, data = {}) {
    this.shrine = shrine;
    this.levels = Object.fromEntries(Object.entries(data.levels ?? {}).filter(([id]) => SPIRITS[id]));
    this.auto = !!data.auto; // summon without being asked
  }

  toJSON() { return { levels: this.levels, auto: this.auto }; }

  level(id) { return this.levels[id] || 0; }
  maxed(id) { return this.level(id) >= SPIRIT_MAX; }
  cost(id) { return this.level(id) ? spiritJade(this.level(id)) : AWAKEN_JADE[Object.keys(this.levels).length]; }
  canBuy(id) { return !this.maxed(id) && this.shrine.jade >= this.cost(id); }

  buy(id) {
    if (!this.canBuy(id)) return false;
    this.shrine.jade -= this.cost(id);
    this.levels[id] = this.level(id) + 1;
    return true;
  }
}
