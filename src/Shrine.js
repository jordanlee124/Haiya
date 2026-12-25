import { UPGRADES, JADE_GROWTH, relicsFor } from './data.js';
import { isMaxed } from './battle/Pagoda.js';

const VIGIL_CAP_HOURS = 8;
const VIGIL_SHARE = 0.2;

// Everything that outlives a run: jade, permanent upgrades and records.
export class Shrine {
  constructor(data = {}) {
    this.jade = data.jade ?? 0;
    this.levels = { ...data.levels };
    this.bestWave = data.bestWave ?? 0;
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

  get relics() { return relicsFor(this.bestWave); }

  // Banks a finished run. Returns what to show the player.
  bank(battle) {
    const jade = Math.floor(battle.jade), record = battle.wave > this.bestWave, before = this.relics;
    this.jade += jade;
    this.runs++;
    this.bestWave = Math.max(this.bestWave, battle.wave);
    if (battle.time > 60) this.bestRate = Math.max(this.bestRate, jade / (battle.time / 60));
    return { jade, record, wave: battle.wave, relics: this.relics - before };
  }

  // Jade gathered while the game was closed. Returns how many.
  keepVigil(seconds) {
    if (!(seconds > 0)) return 0;
    const minutes = Math.min(seconds / 60, VIGIL_CAP_HOURS * 60);
    const jade = Math.floor(minutes * this.bestRate * VIGIL_SHARE);
    this.jade += jade;
    return jade;
  }
}
