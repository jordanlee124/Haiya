import { OMAMORI, OMAMORI_COPIES, OMAMORI_SLOTS, OFFERING_COINS, NEW_BOSS_COINS, relicsFor } from './data.js';

export const OMAMORI_MAX = OMAMORI_COPIES.length;
const whole = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);

// The lucky omamori the player has collected and which ones are worn, kept between runs.
// Bosses leave five-yen coins, and each offering of coins brings one omamori.
export class OmamoriCase {
  constructor(shrine, saved) {
    const data = saved ?? {};
    this.shrine = shrine;
    // Players from before omamori get the coins for the bosses they have already beaten.
    this.coins = whole(data.coins ?? NEW_BOSS_COINS * shrine.relics);
    this.copies = Object.fromEntries(Object.keys(OMAMORI).map(id => [id, whole(data.copies?.[id])]).filter(([, n]) => n));
    this.worn = [...new Set(Array.isArray(data.worn) ? data.worn : [])].filter(id => this.level(id)).slice(0, this.slots);
  }

  toJSON() { return { coins: this.coins, copies: this.copies, worn: this.worn }; }

  level(id) { return OMAMORI_COPIES.filter(n => (this.copies[id] || 0) >= n).length; }
  maxed(id) { return this.level(id) >= OMAMORI_MAX; }
  // How many more copies reach the next level.
  toNext(id) { return this.maxed(id) ? 0 : OMAMORI_COPIES[this.level(id)] - (this.copies[id] || 0); }

  get found() { return Object.keys(this.copies); }
  get slots() { return OMAMORI_SLOTS.filter(wave => this.shrine.bestWave >= wave).length; }
  get wornLevels() { return Object.fromEntries(this.worn.map(id => [id, this.level(id)])); }

  // Coins from a finished run: one for every boss passed, and more for a boss never passed before.
  bank(wave, newBosses) {
    const coins = relicsFor(wave) + (NEW_BOSS_COINS - 1) * newBosses;
    this.coins += coins;
    return coins;
  }

  // Until every slot could be filled, an offering always brings one the player does not have yet.
  get sureNew() { return this.found.length < OMAMORI_SLOTS.length; }
  // What the next offering can bring, all equally likely.
  get pool() { return Object.keys(OMAMORI).filter(id => (this.sureNew ? !this.level(id) : !this.maxed(id))); }
  get offerings() { return this.pool.length ? Math.floor(this.coins / OFFERING_COINS) : 0; }

  // Returns what came, or null without enough coins.
  offer(random = Math.random) {
    if (!this.offerings) return null;
    const { pool } = this, id = pool[Math.floor(random() * pool.length)], before = this.level(id);
    this.coins -= OFFERING_COINS;
    this.copies[id] = (this.copies[id] || 0) + 1;
    if (!before && this.worn.length < this.slots) this.worn.push(id);
    return { id, isNew: !before, levelled: this.level(id) > before };
  }

  // Puts one on, or takes it off. With no slot free, the one worn longest makes room and is returned.
  toggle(id) {
    if (!this.level(id) || !this.slots) return null;
    if (this.worn.includes(id)) { this.worn = this.worn.filter(x => x !== id); return null; }
    const out = this.worn.length >= this.slots ? this.worn.shift() : null;
    this.worn.push(id);
    return out;
  }
}
