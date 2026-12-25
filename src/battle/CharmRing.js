import { RING_SLOTS } from '../data.js';
import { ELEMENTS } from './Element.js';
import { linkOf } from './Link.js';

// Bolts take their element from the ring, one slot after another. Each charm is also
// linked to the one before it, and that link decides what else its bolt does.
export class CharmRing {
  constructor() {
    this.slots = Array(RING_SLOTS).fill(null);
    this.slots[0] = 'fire';
    this.cursor = 0;
    this.power = { fire: 0, frost: 0, storm: 0 };
  }

  get isValid() {
    return this.slots.length === RING_SLOTS && this.slots.some(Boolean) && this.slots.every(s => s === null || Object.hasOwn(this.power, s))
      && Object.entries(this.power).every(([id, n]) => Object.hasOwn(ELEMENTS, id) && Number.isFinite(n));
  }

  get hasSpace() { return this.slots.includes(null); }
  count(element) { return this.slots.filter(s => s === element).length; }
  strength(element) { return 1 + 0.3 * this.power[element]; }

  add(element) { this.slots[this.slots.indexOf(null)] = element; }
  empower(element) { this.power[element]++; }
  swap(a, b) { [this.slots[a], this.slots[b]] = [this.slots[b], this.slots[a]]; }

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
