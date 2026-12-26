import { PATH_COSTS, PATH_LIMIT } from '../data.js';
import { PATHS } from './Path.js';

// The paths this run has started on, and how far along each one is.
export class PathBook {
  // Leaves out anything this version does not know, since save codes can come from anyone.
  static fromJSON(data) {
    const book = new PathBook();
    for (const [id, own] of Object.entries(data?.walked ?? {})) {
      const step = Math.min(PATH_COSTS.length, Math.floor(own?.step));
      if (Object.hasOwn(PATHS, id) && step > 0 && !book.full) book.walked[id] = { ...own, step };
    }
    return book;
  }

  constructor() { this.walked = {}; } // path id: { step, and whatever the path remembers }

  get full() { return Object.keys(this.walked).length >= PATH_LIMIT; }
  step(id) { return this.walked[id]?.step ?? 0; }
  maxed(id) { return this.step(id) >= PATH_COSTS.length; }
  closed(id) { return this.full && !this.step(id); }
  cost(id) { return PATH_COSTS[this.step(id)]; }
  canBuy(id, pagoda) { return !this.maxed(id) && !this.closed(id) && pagoda.ki >= this.cost(id); }

  buy(id, pagoda) {
    if (!this.canBuy(id, pagoda)) return false;
    pagoda.ki -= this.cost(id);
    this.walked[id] = { ...this.walked[id], step: this.step(id) + 1 };
    return true;
  }

  now(id) { return PATHS[id].at(this.step(id)); }

  // Lets every path walked so far answer a moment in the battle.
  tell(moment, battle, detail) {
    for (const [id, own] of Object.entries(this.walked)) PATHS[id][moment](battle, this.now(id), own, detail);
  }

  boost(battle) {
    return Object.keys(this.walked).reduce((total, id) => total * PATHS[id].boost(battle, this.now(id)), 1);
  }
}
