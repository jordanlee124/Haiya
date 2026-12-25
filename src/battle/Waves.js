import { ENEMIES, WAVE_SECONDS, SPAWN_SECONDS, BOSS_EVERY, enemyCount } from '../data.js';

// Decides what arrives and when. Waves run on a clock, whether or not the last one is dead.
export class Waves {
  constructor() { this.number = 0; this.clock = WAVE_SECONDS; this.queue = []; }

  get progress() { return Math.min(1, this.clock / WAVE_SECONDS); }

  get bossNext() { return (this.number + 1) % BOSS_EVERY === 0; }

  // Returns true when it is time for the next wave.
  tick(dt) { this.clock += dt; return this.clock >= WAVE_SECONDS; }

  begin(rng) {
    this.number++;
    this.clock = 0;
    const kinds = Object.keys(ENEMIES).filter(k => k !== 'boss' && ENEMIES[k].from <= this.number);
    const n = enemyCount(this.number);
    for (let i = 0; i < n; i++) {
      this.queue.push({ at: (i / n) * SPAWN_SECONDS, kind: rng.next() < 0.45 ? 'kappa' : rng.pick(kinds) });
    }
    if (this.number % BOSS_EVERY === 0) this.queue.push({ at: SPAWN_SECONDS, kind: 'boss' });
  }

  due() {
    const out = [];
    while (this.queue.length && this.queue[0].at <= this.clock) out.push(this.queue.shift().kind);
    return out;
  }
}
