import { SPIRIT_CHARGE, SPIRIT_TRICKLE } from '../data.js';
import { SPIRITS } from './Spirit.js';

// The guardians that came along on this run: how charged each one is, and who is here now.
export class SpiritCircle {
  static fromJSON(data = {}) { return Object.assign(new SpiritCircle(), data); }

  // levels: { guardian id: level }, for the awakened ones only.
  constructor(levels = {}) {
    this.levels = { ...levels };
    this.charges = {};
    this.visits = {};
    this.acting = null; // the guardian behind the damage being dealt right now
  }

  get awake() { return Object.keys(SPIRITS).filter(id => this.levels[id]); }
  here(id) { return !!this.visits[id]; }
  filled(id) { return Math.min(1, (this.charges[id] || 0) / SPIRIT_CHARGE); }
  ready(id) { return !!this.levels[id] && !this.here(id) && this.filled(id) >= 1; }

  // The guardian of the link takes it in full, and the others a little.
  // A guardian gathers no charge while it is out.
  charge(link, amount) {
    for (const id of this.awake) {
      if (this.here(id)) continue;
      const share = SPIRITS[id].link === link ? amount : amount * SPIRIT_TRICKLE;
      this.charges[id] = Math.min(SPIRIT_CHARGE, (this.charges[id] || 0) + share);
    }
  }

  summon(id, battle) {
    if (!this.ready(id) || battle.over || battle.draft) return false;
    const visit = { left: SPIRITS[id].stay(this.levels[id]), actIn: 0 };
    this.charges[id] = 0;
    this.visits[id] = visit;
    battle.emit({ t: 'summon', id });
    SPIRITS[id].arrive(battle, visit, this.levels[id]);
    return true;
  }

  // Guardians come by themselves, as soon as they are charged and would be of use.
  tick(battle, dt) {
    for (const id of this.awake) if (this.ready(id) && SPIRITS[id].wanted(battle)) this.summon(id, battle);
    for (const [id, visit] of Object.entries(this.visits)) {
      const spirit = SPIRITS[id];
      visit.actIn -= dt;
      if (spirit.every && visit.actIn <= 0) { visit.actIn += spirit.every; this.acting = id; spirit.act(battle, visit, this.levels[id]); this.acting = null; }
      visit.left -= dt;
      if (visit.left <= 1e-6) delete this.visits[id];
    }
  }
}
