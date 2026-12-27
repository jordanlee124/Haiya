import { FESTIVALS, KEEPSAKES, TRIAL_AFTER, TRIAL_GOALS, TRIAL_JADE_LEAST, TRIAL_JADE_MINUTES, TRIAL_PAGODA } from './festivals.js';
import { Battle } from './battle/Battle.js';
import { Rng } from './battle/Rng.js';
import { Trial } from './battle/Trial.js';

const count = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

// Days are counted by the player's own calendar, so a new trial comes at their midnight.
export const dayOf = (time = Date.now()) => { const d = new Date(time); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
export const untilTomorrow = (time = Date.now()) => { const d = new Date(time); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d; };

// Every festival comes once in each round, in an order that belongs to the round.
function round(n) {
  const rng = new Rng(n * 7919 + 17), left = Object.keys(FESTIVALS), order = [];
  while (left.length) order.push(...left.splice(Math.floor(rng.next() * left.length), 1));
  return order;
}

// The festival of a day: the same for everyone, and never the same two days running.
export function festivalOn(day) {
  const size = Object.keys(FESTIVALS).length, n = Math.floor(day / size), order = round(n);
  if (order[0] === round(n - 1).at(-1)) [order[0], order[1]] = [order[1], order[0]];
  return order[day - n * size];
}

// What the player has done at festivals: one trial a day, the lanterns lit, and the keepsakes they brought.
export class Festival {
  constructor(shrine, saved) {
    const data = saved ?? {};
    this.shrine = shrine;
    this.lanterns = count(data.lanterns);
    this.day = Number.isInteger(data.day) ? data.day : null; // of the last trial begun
    this.lit = Math.min(TRIAL_GOALS.length, count(data.lit)); // lanterns from that trial
    this.bests = Object.fromEntries(Object.keys(FESTIVALS).map(id => [id, count(data.bests?.[id])]).filter(([, wave]) => wave));
    this.stored = Object.keys(KEEPSAKES).filter(id => Array.isArray(data.stored) && data.stored.includes(id)); // put out of sight
  }

  toJSON() { return { lanterns: this.lanterns, day: this.day, lit: this.lit, bests: this.bests, stored: this.stored }; }

  get isOpen() { return this.shrine.bestWave > TRIAL_AFTER || this.day !== null; }
  isReady(day = dayOf()) { return this.isOpen && this.day !== day; }

  begin(plan, day = dayOf()) {
    if (!this.isReady(day)) return null;
    this.day = day;
    this.lit = 0;
    const trial = new Trial(festivalOn(day), day);
    return new Battle(TRIAL_PAGODA, day, { plan, spirits: trial.rule.spirits, trial });
  }

  get jadePerLantern() { return Math.max(TRIAL_JADE_LEAST, Math.floor(this.shrine.bestRate * TRIAL_JADE_MINUTES)); }

  // Pays out a finished trial. Returns what to show the player.
  bank({ trial, wave }) {
    const lit = TRIAL_GOALS.filter(goal => wave >= goal).length, jade = lit * this.jadePerLantern, had = this.keepsakes;
    this.lanterns += lit;
    this.lit = lit;
    this.shrine.jade += jade;
    const record = wave > (this.bests[trial.id] ?? 0) && !!this.bests[trial.id];
    this.bests[trial.id] = Math.max(wave, this.bests[trial.id] ?? 0);
    return { trial: trial.id, wave, lit, jade, record, brought: this.keepsakes.filter(id => !had.includes(id)) };
  }

  get keepsakes() { return Object.keys(KEEPSAKES).filter(id => this.lanterns >= KEEPSAKES[id].lanterns); }
  get shown() { return this.keepsakes.filter(id => !this.stored.includes(id)); }
  get next() { return Object.keys(KEEPSAKES).find(id => this.lanterns < KEEPSAKES[id].lanterns); }

  toggle(id) {
    if (!this.keepsakes.includes(id)) return;
    this.stored = this.stored.includes(id) ? this.stored.filter(x => x !== id) : [...this.stored, id];
  }
}
