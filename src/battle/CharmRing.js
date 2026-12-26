import { RING_SLOTS, PLANS } from '../data.js';
import { ELEMENTS } from './Element.js';
import { linkOf } from './Link.js';

// Bolts take their element from the ring, one slot after another. Each charm is also
// linked to the one before it, and that link decides what else its bolt does.
// The ring puts itself in the best order for its plan whenever a charm is added.
export class CharmRing {
  constructor(plan = 'balanced') {
    this.plan = plan;
    this.slots = Array(RING_SLOTS).fill(null);
    this.slots[0] = 'fire';
    this.cursor = 0;
    this.power = { fire: 0, frost: 0, storm: 0 };
  }

  get isValid() {
    return (this.plan === undefined || Object.hasOwn(PLANS, this.plan)) // runs from before plans have none
      && this.slots.length === RING_SLOTS && this.slots.some(Boolean) && this.slots.every(s => s === null || Object.hasOwn(this.power, s))
      && Object.entries(this.power).every(([id, n]) => Object.hasOwn(ELEMENTS, id) && Number.isFinite(n));
  }

  get hasSpace() { return this.slots.includes(null); }
  count(element) { return this.slots.filter(s => s === element).length; }
  strength(element) { return 1 + 0.3 * this.power[element]; }

  add(element) { this.arrange([...this.slots.filter(Boolean), element]); }
  empower(element) { this.power[element]++; }

  arrange(charms) { this.slots = this.bestOrder(charms).slots; }

  // Tries every order. Five charms have few enough that this is instant.
  bestOrder(charms) {
    const worth = (PLANS[this.plan] ?? PLANS.balanced).worth;
    let best = { slots: this.slots, score: -1 };
    const place = (order, left) => {
      if (left.length) {
        for (const el of new Set(left)) { const rest = [...left]; rest.splice(rest.indexOf(el), 1); place([...order, el], rest); }
        return;
      }
      const score = order.length < 2 ? 0 : order.reduce((sum, el, i) => sum + worth[linkOf(order.at(i - 1), el).id], 0);
      if (score > best.score) best = { slots: [...order, ...Array(RING_SLOTS - order.length).fill(null)], score };
    };
    place([], charms);
    return best;
  }

  // What this ring would be worth to its plan with one more charm.
  worthWith(element) { return this.bestOrder([...this.slots.filter(Boolean), element]).score; }

  // The nearest filled slot before this one, going round the ring and skipping gaps.
  before(slot) {
    for (let i = 1; i < RING_SLOTS; i++) {
      const j = (slot - i + RING_SLOTS) % RING_SLOTS;
      if (this.slots[j]) return j;
    }
    return null; // a lone charm has nothing to link to
  }

  // The link into this slot, or null.
  link(slot) {
    const from = this.slots[slot] && this.before(slot);
    return from === null ? null : linkOf(this.slots[from], this.slots[slot]);
  }

  get links() { return this.slots.map((_, i) => this.link(i)); }

  // How strong a link's effect is, from the power of the elements in it.
  force(link) { return 1 + link.pair.reduce((sum, el) => sum + 0.3 * this.power[el], 0); }

  // The slot that will fire next, skipping empty ones.
  get nextSlot() {
    for (let i = 0; i < RING_SLOTS; i++) {
      const slot = (this.cursor + i) % RING_SLOTS;
      if (this.slots[slot]) return slot;
    }
    return 0;
  }

  draw() {
    const slot = this.nextSlot;
    this.cursor = (slot + 1) % RING_SLOTS;
    return { element: this.slots[slot], link: this.link(slot)?.id ?? null };
  }
}
