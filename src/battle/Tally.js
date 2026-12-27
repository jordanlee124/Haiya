const add = (counts, key, n) => { if (n > 0) counts[key] = (counts[key] || 0) + n; };
const counts = data => Object.fromEntries(Object.entries(data ?? {}).filter(([, n]) => Number.isFinite(n) && n > 0));

// Keeps count, during a run, of what hurt the yokai and what hurt the pagoda. It only listens:
// nothing in the battle depends on it. The recap after the run reads it.
export class Tally {
  // Leaves out anything that is not a count, since save codes can come from anyone.
  static fromJSON(data) {
    const tally = new Tally();
    for (const key of ['dealt', 'blows', 'before', 'held', 'ki']) tally[key] = counts(data?.[key]);
    if (typeof data?.last === 'string') tally.last = data.last;
    return tally;
  }

  constructor() {
    this.dealt = {};  // health taken from yokai, by source
    this.blows = {};  // health lost in this wave, by kind of yokai
    this.before = {}; // the same for the wave before
    this.held = {};   // damage that never told, by what took care of it
    this.ki = {};     // ki earned, by where it came from
    this.last = null; // the kind that struck last
  }

  hit(source, amount) { add(this.dealt, source, amount); }
  hold(what, amount) { add(this.held, what, amount); }
  earn(from, ki) { add(this.ki, from, ki); }

  // raw: the strength of the blow. lost: what it cost the pagoda.
  struck(kind, raw, lost, fell) {
    add(this.blows, kind, lost);
    if (!fell) this.hold('armour', raw - lost); // the last blow is cut short by the fall, not by walls
    this.last = kind;
  }

  nextWave() { this.before = this.blows; this.blows = {}; }

  // Who did most of the harm in the last two waves, and how much of it.
  get culprit() {
    const recent = { ...this.before };
    for (const [kind, n] of Object.entries(this.blows)) add(recent, kind, n);
    const [top] = Object.entries(recent).sort((a, b) => b[1] - a[1]);
    if (!top) return null;
    return { kind: top[0], share: top[1] / Object.values(recent).reduce((sum, n) => sum + n, 0) };
  }
}
