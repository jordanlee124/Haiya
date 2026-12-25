import { UPGRADES, EMBER_GROWTH } from './data.js';
import { isMaxed } from './battle/Spire.js';

const VIGIL_CAP_HOURS = 8;
const VIGIL_SHARE = 0.2;

// Everything that outlives a run: embers, permanent upgrades and records.
export class Sanctum {
  constructor(data = {}) {
    this.embers = data.embers ?? 0;
    this.levels = { ...data.levels };
    this.bestWave = data.bestWave ?? 0;
    this.bestRate = data.bestRate ?? 0; // embers per minute in the best run so far
    this.runs = data.runs ?? 0;
  }

  cost(id) { return Math.ceil(UPGRADES[id].embers * EMBER_GROWTH ** (this.levels[id] || 0)); }
  canBuy(id) { return this.embers >= this.cost(id) && !isMaxed(id, this.levels[id] || 0); }

  buy(id) {
    if (!this.canBuy(id)) return false;
    this.embers -= this.cost(id);
    this.levels[id] = (this.levels[id] || 0) + 1;
    return true;
  }

  // Banks a finished run. Returns what to show the player.
  bank(battle) {
    const embers = Math.floor(battle.embers), record = battle.wave > this.bestWave;
    this.embers += embers;
    this.runs++;
    this.bestWave = Math.max(this.bestWave, battle.wave);
    if (battle.time > 60) this.bestRate = Math.max(this.bestRate, embers / (battle.time / 60));
    return { embers, record, wave: battle.wave };
  }

  // Embers gathered while the game was closed. Returns how many.
  keepVigil(seconds) {
    if (!(seconds > 0)) return 0;
    const minutes = Math.min(seconds / 60, VIGIL_CAP_HOURS * 60);
    const embers = Math.floor(minutes * this.bestRate * VIGIL_SHARE);
    this.embers += embers;
    return embers;
  }
}
