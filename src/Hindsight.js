import { UPGRADES, KI_GROWTH, WAVE_SECONDS } from './data.js';
import { Battle } from './battle/Battle.js';

const LOOK_BACK = 4;  // waves replayed, counting the one the pagoda fell in
const MORE_KI = 0.25; // how much more is spent, as a share of all that went into upgrades
const LONGEST = 8;    // waves after which a replay counts as held for good
const SEEDS = 3;

const worth = bought => Object.entries(bought).reduce((sum, [id, levels]) => {
  for (let i = 0; i < levels; i++) sum += UPGRADES[id].ki * KI_GROWTH ** i;
  return sum;
}, 0);

// Finds out what would have helped, by playing the last waves again. Each replay puts the same
// extra ki into one upgrade. It asks the real rules, so it stays right when the numbers change.
export class Hindsight {
  constructor() { this.forget(); }

  forget() {
    this.waves = []; // the battle as it stood when each of the last waves began
    this.wave = 0;
    this.tests = [];
  }

  // Called after every step of a run.
  watch(battle) {
    if (battle.wave === this.wave) return;
    this.wave = battle.wave;
    this.waves.push(JSON.stringify(battle));
    if (this.waves.length > LOOK_BACK) this.waves.shift();
  }

  // Sets up the replays. think() then plays them, a little at a time.
  ask() {
    const [start] = this.waves;
    this.tests = [];
    if (!start) return;
    const { pagoda } = Battle.fromJSON(JSON.parse(start)), ki = Math.max(100, worth(pagoda.bought) * MORE_KI);
    const helps = id => UPGRADES[id].tab !== 'fortune' && !pagoda.isClosed?.(id) && !pagoda.maxed(id);
    for (const id of [null, ...Object.keys(UPGRADES).filter(helps)]) {
      for (let seed = 0; seed < SEEDS; seed++) this.tests.push({ id, seed, ki, start, battle: null, held: null });
    }
  }

  get done() { return this.tests.every(test => test.held !== null); }

  // Plays on for about so many milliseconds.
  think(ms) {
    const until = performance.now() + ms;
    for (const test of this.tests) {
      while (test.held === null) {
        this.play(test);
        if (performance.now() > until) return;
      }
    }
  }

  play(test) {
    test.battle ??= this.stage(test);
    const { battle } = test;
    for (let i = 0; i < 60 && !battle.over; i++) {
      battle.step();
      if (battle.draft) battle.autoDraft();
    }
    battle.events.length = 0;
    const waves = (battle.time - test.from) / WAVE_SECONDS;
    if (battle.over || waves >= LONGEST) { test.held = Math.min(LONGEST, waves); test.battle = null; }
  }

  stage(test) {
    const battle = Battle.fromJSON(JSON.parse(test.start)), { pagoda } = battle, { ki, freeEvery } = pagoda;
    test.from = battle.time;
    battle.rng.seed = (battle.rng.seed + test.seed * 7919) >>> 0;
    Object.assign(pagoda, { ki: test.ki, freeEvery: 0 });
    while (test.id && pagoda.buy(test.id));
    Object.assign(pagoda, { ki, freeEvery });
    return battle;
  }

  // What would have held longest, best first: { id, waves } with how many waves longer.
  get answer() {
    const mean = id => this.tests.filter(t => t.id === id).reduce((sum, t) => sum + t.held, 0) / SEEDS;
    const without = mean(null);
    return [...new Set(this.tests.map(t => t.id))].filter(Boolean)
      .map(id => ({ id, waves: mean(id) - without }))
      .filter(({ waves }) => waves >= 0.1).sort((a, b) => b.waves - a.waves);
  }
}
