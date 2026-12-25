import { RING_SLOTS } from '../data.js';

// Bolts take their element from the ring, one slot after another, so the order
// of the charms decides which reactions happen.
export class CharmRing {
  constructor() {
    this.slots = Array(RING_SLOTS).fill(null);
    this.slots[0] = 'fire';
    this.cursor = 0;
    this.power = { fire: 0, frost: 0, storm: 0 };
  }

  get hasSpace() { return this.slots.includes(null); }
  count(element) { return this.slots.filter(s => s === element).length; }
  strength(element) { return 1 + 0.3 * this.power[element]; }

  add(element) { this.slots[this.slots.indexOf(null)] = element; }
  empower(element) { this.power[element]++; }
  swap(a, b) { [this.slots[a], this.slots[b]] = [this.slots[b], this.slots[a]]; }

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
    return this.slots[slot];
  }
}
