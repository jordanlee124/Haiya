const KEY = 'haiya-save-2';

// Version 1 was the wizard's spire theme. It holds the same data under these older names.
const KEY_V1 = 'haiya-save-1';
const RENAMED = {
  sanctum: 'shrine', embers: 'jade', spire: 'pagoda', mana: 'ki', novaIn: 'bellIn', rune: 'charm',
  goblin: 'kappa', wolf: 'kitsune', troll: 'oni', hexer: 'lantern',
  stoneblood: 'stonelantern', quickhand: 'swiftbrush', farsight: 'tengueye',
};

export const upgradeV1 = text => text.replace(/"(\w+)"/g, (whole, word) => (Object.hasOwn(RENAMED, word) ? `"${RENAMED[word]}"` : whole));

// Keeps the save in this browser. Does nothing where storage is blocked.
export class SaveStore {
  load() {
    try {
      const old = localStorage.getItem(KEY_V1);
      return JSON.parse(localStorage.getItem(KEY) ?? (old && upgradeV1(old))) ?? {};
    } catch { return {}; }
  }

  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  }
}
