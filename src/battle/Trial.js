import { FESTIVALS } from '../festivals.js';
import { Waves } from './Waves.js';

const BURST_REACH = 60;

// The special rules of one festival day, for one run. Battle asks it at the moments they touch.
export class Trial {
  static fromJSON({ id, day }) { return new Trial(id, day); }

  constructor(id, day) {
    if (!Object.hasOwn(FESTIVALS, id)) throw new Error(`No festival called ${id}`);
    this.id = id;
    this.day = day;
  }

  get rule() { return FESTIVALS[this.id]; }

  // Jade earned in a trial is not counted, so upgrades and gifts for it have no place there.
  prepare(pagoda) {
    const { stats = {}, closed = [], ki = 0 } = this.rule;
    pagoda.favour = { ...stats };
    pagoda.closed = [...closed, 'tithe'];
    pagoda.ki += ki;
    pagoda.hp = pagoda.stat('health');
  }

  greet(foe) {
    const { hp = 1, dmg = 1, pace, rises } = this.rule;
    foe.hp = foe.max *= hp;
    foe.dmg *= dmg;
    if (pace) foe.swift = pace;
    if (rises) foe.rises = rises;
  }

  slain(battle, foe) {
    const { burst } = this.rule;
    if (!burst) return;
    battle.emit({ t: 'firework', x: foe.x, y: foe.y, r: BURST_REACH });
    for (const near of battle.foesNear(foe.x, foe.y, BURST_REACH)) battle.damage(near, foe.max * burst, 'burst');
  }
}

export class TrialWaves extends Waves {
  constructor(id) { super(); this.festival = id; }

  get rule() { return FESTIVALS[this.festival]; }
  get land() { const land = super.land; return { foes: this.rule.foes ?? land.foes, boss: land.boss }; }
  get size() { return Math.max(1, Math.round(super.size * (this.rule.many ?? 1))); }
  get led() { return this.number % (this.rule.bossEvery ?? 10) === 0; }
}
