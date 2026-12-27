import { REALMS, WAVE_SECONDS, SPAWN_SECONDS, BOSS_EVERY, enemyCount } from '../data.js';

// Decides what arrives and when. Waves run on a clock, whether or not the last one is dead.
export class Waves {
  constructor(realm = 'vale') { this.realm = realm; this.number = 0; this.clock = WAVE_SECONDS; this.queue = []; }

  get progress() { return Math.min(1, this.clock / WAVE_SECONDS); }

  // Returns true when it is time for the next wave.
  tick(dt) { this.clock += dt; return this.clock >= WAVE_SECONDS; }

  begin(rng) {
    this.number++;
    this.clock = 0;
    const { foes, boss } = REALMS[this.realm ?? 'vale'];
    const all = Object.keys(foes), kinds = all.filter(k => foes[k] <= this.number);
    const n = enemyCount(this.number);
    for (let i = 0; i < n; i++) {
      this.queue.push({ at: (i / n) * SPAWN_SECONDS, kind: rng.next() < 0.45 ? all[0] : rng.pick(kinds) });
    }
    if (this.number % BOSS_EVERY === 0) this.queue.push({ at: SPAWN_SECONDS, kind: boss });
  }

  due() {
    const out = [];
    while (this.queue.length && this.queue[0].at <= this.clock) out.push(this.queue.shift().kind);
    return out;
  }
}
