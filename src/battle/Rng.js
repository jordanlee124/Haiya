// Seeded random numbers (mulberry32), so the same seed replays the same run.
export class Rng {
  constructor(seed = (Math.random() * 2 ** 32) >>> 0) { this.seed = seed; }

  next() {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  }

  pick(list) { return list[Math.floor(this.next() * list.length)]; }
}
