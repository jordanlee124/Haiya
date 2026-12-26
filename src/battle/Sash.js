import { OMAMORI, TIE_REACH, LUCKY_KI, THROW_BACK, SPAWN_RADIUS } from '../data.js';

// The omamori worn on this run, and what they have left to give. Battle asks it at the moments
// where luck can step in. Every answer is "nothing happens" for an omamori that is not worn.
export class Sash {
  static fromJSON(data = {}) { return Object.assign(new Sash(), data); }

  // levels: { omamori id: level }, for the worn ones only.
  constructor(levels = {}) {
    this.levels = { ...levels };
    this.wards = 0;      // blows it will still stop in this wave
    this.spared = false; // whether it has already saved the pagoda in this run
  }

  value(id) { return this.levels[id] ? OMAMORI[id].value(this.levels[id]) : 0; }
  // Rolls only when worn, so a run without omamori plays out as it always did.
  lucky(id, rng) { return !!this.levels[id] && rng.next() < this.value(id); }

  greetWave(pagoda) {
    this.wards = this.value('home');
    if (this.levels.healing) pagoda.mendShare(this.value('healing'));
  }

  // Whether a blow is stopped at the door.
  stopsBlow() {
    if (this.wards < 1) return false;
    this.wards--;
    return true;
  }

  // Whether a fallen pagoda gets up again. Once in a run.
  sparesFall(battle) {
    if (!this.levels.evil || this.spared) return false;
    this.spared = true;
    battle.pagoda.mendShare(this.value('evil'));
    for (const foe of battle.enemies) foe.push(Math.max(0, Math.min(THROW_BACK, SPAWN_RADIUS - foe.distance)));
    battle.emit({ t: 'spared', r: battle.pagoda.stat('range') });
    return true;
  }

  // A bolt that lands may also strike the nearest other foe.
  tieFates(battle, foe, damage) {
    if (!this.lucky('ties', battle.rng)) return;
    const [other] = battle.foesNear(foe.x, foe.y, TIE_REACH).filter(e => e !== foe)
      .sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y));
    if (!other) return;
    battle.emit({ t: 'tie', from: { x: foe.x, y: foe.y }, to: { x: other.x, y: other.y } });
    battle.damage(other, damage, 'bolt');
  }

  get pace() { return 1 - this.value('travel'); }
  get bossJade() { return 1 + this.value('wealth'); }
  force(foe) { return foe.type.big ? 1 + this.value('victory') : 1; }
  killKi(rng) { return this.lucky('fortune', rng) ? LUCKY_KI : 1; }
}
