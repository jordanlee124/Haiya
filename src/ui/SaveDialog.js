import { encodeSave, decodeSave } from '../SaveCode.js';
import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);

const describe = ({ shrine, battle, at }) => {
  const parts = [`best wave ${shrine.bestWave ?? 0}`, `${fmt(shrine.jade ?? 0)} jade`];
  if (battle) parts.push(`a run at wave ${Math.max(1, battle.wave ?? battle.waves.number)}`);
  const age = (Date.now() - at) / 1000;
  if (age > 60) parts.push(`saved ${fmtTime(age)} ago`);
  return parts.join(', ');
};

// Moves a save between devices as a code to copy and paste.
export class SaveDialog {
  constructor(game) {
    this.game = game;
    this.incoming = null;
    for (const id of ['move', 'move2']) $(id).addEventListener('click', () => this.open());
    $('savesClose').addEventListener('click', () => $('saves').close());
    $('copyCode').addEventListener('click', () => this.copy());
    $('codeOut').addEventListener('focus', () => $('codeOut').select());
    $('codeIn').addEventListener('input', () => this.read());
    $('loadCode').addEventListener('click', () => this.replace(this.incoming));
    $('undoLoad').addEventListener('click', () => this.replace(this.game.store.backup()));
  }

  async open() {
    const { game } = this, now = game.snapshot(), backup = game.store.backup();
    $('saveHere').textContent = `On this device: ${describe(now)}.`;
    $('undoBox').hidden = !backup;
    if (backup) $('undoText').textContent = `Before the last load: ${describe(backup)}.`;
    $('codeIn').value = $('codeOut').value = $('copyNote').textContent = '';
    $('copyCode').disabled = true;
    this.read();
    $('saves').showModal();
    // Made ahead of the tap, because Safari only allows copying straight from one.
    try { $('codeOut').value = await encodeSave(now); $('copyCode').disabled = false; }
    catch { $('copyNote').textContent = 'This browser is too old to make a save code.'; }
  }

  async copy() {
    try {
      await navigator.clipboard.writeText($('codeOut').value);
      $('copyNote').textContent = 'Copied. Send it to your other device and paste it there.';
    } catch {
      $('codeOut').focus();
      $('copyNote').textContent = 'The code is selected. Copy it by hand.';
    }
  }

  async read() {
    const text = $('codeIn').value;
    this.incoming = null;
    let note = '';
    if (text.trim()) {
      try {
        const save = await decodeSave(text);
        if (text !== $('codeIn').value) return; // changed while this was being read
        this.incoming = save;
        note = `Found: ${describe(save)}.`;
      } catch (error) { note = error.message; }
    }
    if (text !== $('codeIn').value) return;
    $('codeNote').textContent = note;
    $('loadCode').disabled = !this.incoming;
  }

  replace(save) {
    if (!save) return;
    // Starting afresh lets every part of the game read the new save for itself.
    if (this.game.store.replace(save, this.game.snapshot())) location.reload();
    else $('codeNote').textContent = 'This browser is not letting the game save, so nothing was changed.';
  }
}
