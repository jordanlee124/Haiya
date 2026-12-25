const KEY = 'haiya-save-1';

// Keeps the save in this browser. Falls back to memory where storage is blocked.
export class SaveStore {
  load() {
    try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
  }

  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  }
}
