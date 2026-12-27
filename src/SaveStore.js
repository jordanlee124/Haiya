const KEY = 'haiya-save-2';
const BACKUP = 'haiya-save-backup'; // what a loaded save code or another device replaced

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
  constructor() {
    this.closed = false; // set once this page's progress has been replaced
    globalThis.addEventListener?.('storage', e => {
      // Another tab swapped in a different save. Without this, this tab would soon save over it.
      if (e.key === BACKUP) { this.closed = true; location.reload(); }
    });
  }

  load() {
    try {
      const old = localStorage.getItem(KEY_V1);
      return JSON.parse(localStorage.getItem(KEY) ?? (old && upgradeV1(old))) ?? {};
    } catch { return {}; }
  }

  backup() {
    try { return JSON.parse(localStorage.getItem(BACKUP)); } catch { return null; }
  }

  // Keeps a save that is about to be replaced, so that it can be undone.
  keep(data) {
    if (this.closed) return false;
    try { localStorage.setItem(BACKUP, JSON.stringify(data)); return true; } catch { return false; }
  }

  save(data) {
    if (this.closed) return false;
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  }
}
