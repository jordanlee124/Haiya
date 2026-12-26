import { UPGRADES, JADE_GROWTH, REALMS, relicsFor } from './data.js';
import { isMaxed } from './battle/Pagoda.js';

// The vigil gathers a share of the best run's jade rate. Its length grows with the best wave,
// so that one night never pays more than about five of the player's best runs.
const VIGIL_SHARE = 0.2;
const VIGIL_MINUTES_PER_WAVE = 10;
const VIGIL_CAP_HOURS = 8;

// Everything that outlives a run: jade, permanent upgrades and records.
export class Shrine {
  constructor(data = {}) {
    this.jade = data.jade ?? 0;
    this.levels = { ...data.levels };
    this.bestWave = data.bestWave ?? 0; // in any realm
    this.bests = data.bests ? { ...data.bests } : { vale: this.bestWave };
    this.bestRate = data.bestRate ?? 0; // jade per minute in the best run so far
    this.runs = data.runs ?? 0;
  }

  cost(id) { return Math.ceil(UPGRADES[id].jade * JADE_GROWTH ** (this.levels[id] || 0)); }
  maxed(id) { return isMaxed(id, this.levels[id] || 0); }
  canBuy(id) { return this.jade >= this.cost(id) && !this.maxed(id); }

  buy(id) {
    if (!this.canBuy(id)) return false;
    this.jade -= this.cost(id);
    this.levels[id] = (this.levels[id] || 0) + 1;
    return true;
  }

  best(realm) { return this.bests[realm] ?? 0; }
  // Every realm's bosses leave relics of their own.
  get relics() { return Object.keys(REALMS).reduce((sum, realm) => sum + relicsFor(this.best(realm)), 0); }

  isOpen(realm) {
    const { after } = REALMS[realm];
    return !after || this.best(after.realm) > after.wave;
  }
  get openRealms() { return Object.keys(REALMS).filter(realm => this.isOpen(realm)); }

  // Banks a finished run. Returns what to show the player.
  bank(battle) {
    const jade = Math.floor(battle.jade), { realm } = battle, record = battle.wave > this.best(realm);
    const relics = this.relics, open = this.openRealms;
    this.jade += jade;
    this.runs++;
    this.bests[realm] = Math.max(this.best(realm), battle.wave);
    this.bestWave = Math.max(this.bestWave, battle.wave);
    if (battle.time > 60) this.bestRate = Math.max(this.bestRate, jade / (battle.time / 60));
    return { jade, record, wave: battle.wave, realm, relics: this.relics - relics, opened: this.openRealms.find(r => !open.includes(r)) };
  }

  get vigilSeconds() { return Math.min(this.bestWave * VIGIL_MINUTES_PER_WAVE, VIGIL_CAP_HOURS * 60) * 60; }
  get vigilGrows() { return this.vigilSeconds < VIGIL_CAP_HOURS * 3600; }
  get vigilPerHour() { return this.bestRate * VIGIL_SHARE * 60; }

  // Adds the jade gathered while the game was closed, and returns how much.
  keepVigil(seconds) {
    if (!(seconds > 0)) return 0;
    const jade = Math.floor(Math.min(seconds, this.vigilSeconds) / 3600 * this.vigilPerHour);
    this.jade += jade;
    return jade;
  }
}
