import { BOONS } from '../data.js';
import { ELEMENTS } from './Element.js';

// The choice of three offered every few waves.
export class Draft {
  static deal(ring, rng) {
    const all = Object.keys(ELEMENTS);
    const missing = all.filter(e => !ring.count(e));
    const draft = new Draft();
    if (ring.hasSpace) {
      if (missing.length) draft.offer('charm', rng.pick(missing));
      draft.offer('charm', rng.pick(all));
    }
    draft.offer('empower', rng.pick(all.filter(e => ring.count(e))));
    while (draft.options.length < 3) draft.offer('boon', rng.pick(Object.keys(BOONS)));
    return draft;
  }

  constructor(options = []) { this.options = options; }

  get isValid() {
    return this.options.length > 0 && this.options.every(({ kind, id }) =>
      (['charm', 'empower'].includes(kind) && Object.hasOwn(ELEMENTS, id)) || (kind === 'boon' && Object.hasOwn(BOONS, id)));
  }

  offer(kind, id) {
    if (!this.options.some(o => o.kind === kind && o.id === id)) this.options.push({ kind, id });
  }

  apply(index, battle) {
    const { kind, id } = this.options[index];
    if (kind === 'charm') battle.ring.add(id);
    if (kind === 'empower') battle.ring.empower(id);
    if (kind === 'boon') battle.pagoda.addBoon(id);
  }

  // The pick made for players who turn on automatic choices: sensible, not optimal.
  suggest(ring) {
    const score = ({ kind, id }) => ({ charm: 10 - ring.count(id), empower: 4 + ring.count(id), boon: 3 })[kind];
    const scores = this.options.map(score);
    return scores.indexOf(Math.max(...scores));
  }
}
