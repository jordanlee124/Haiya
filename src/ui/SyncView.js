import { compare } from '../Sync.js';
import { describe } from './SaveDialog.js';
import { fmtTime } from './format.js';

const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

const SHORT = { off: '', connecting: 'Checking…', synced: 'Synced', waiting: 'Not synced', unread: 'Not synced', choose: 'Choose one' };
const LONG = {
  off: 'Your devices cannot sync by themselves here, so use a code to move your save.',
  connecting: 'Looking for progress from your other devices.',
  waiting: 'The synced save cannot be reached right now. Progress is kept on this device and will sync later.',
  unread: 'The synced save comes from a different version of the game. Refresh the page to sync again. Progress is kept on this device.',
  choose: 'Two devices have different progress. Choose which one to keep.',
};

// Shows how syncing is going, and asks when two devices were both played.
export class SyncView {
  constructor(game) {
    this.game = game;
    $('syncMine').addEventListener('click', () => this.choose(true));
    $('syncTheirs').addEventListener('click', () => this.choose(false));
    $('syncLater').addEventListener('click', () => $('sync').close());
    // "close" also fires for Escape, which puts the choice off too.
    $('sync').addEventListener('close', () => {
      if (game.sync.other) game.sync.later = true;
      if (this.resume) game.setPaused(false);
      this.resume = false;
    });
    $('syncChoose').addEventListener('click', () => { $('saves').close(); this.ask(); });
    this.watchClicks();
  }

  // A tap counts as playing if it changed anything worth keeping. Comparing the whole save means
  // that new features need not report what they change.
  watchClicks() {
    const worth = () => JSON.stringify({ ...this.game.snapshot(), at: 0, speed: 0, muted: 0 });
    document.addEventListener('click', () => {
      if (this.game.running) return; // counted each frame already
      const { sync } = this.game, before = worth(), { rev } = sync;
      setTimeout(() => { if (sync.rev === rev && worth() !== before) sync.touch(); });
    }, true);
  }

  ask() {
    const { game } = this, { other } = game.sync;
    if (!other) return;
    const mine = game.snapshot(), ahead = compare(mine, other.save);
    $('syncMineText').textContent = describe(mine);
    $('syncTheirsText').textContent = describe(other.save);
    $('syncMineAhead').hidden = ahead <= 0;
    $('syncTheirsAhead').hidden = ahead >= 0;
    $('syncNote').textContent = '';
    if ($('sync').open) return;
    this.resume = !!game.battle && !game.paused;
    game.setPaused(true);
    $('sync').showModal();
  }

  choose(mine) {
    if (!this.game.sync.choose(mine)) {
      $('syncNote').textContent = 'This browser is not letting the game keep the other save, so nothing was changed.';
      return;
    }
    if (!mine) this.resume = false; // the run that was going belongs to the save that was put aside
    $('sync').close();
    this.game.hud.toast('Done. The other save is kept under Move save.');
  }

  update() {
    const { state, at } = this.game.sync;
    setText($('moveState'), SHORT[state]);
    $('move').classList.toggle('choose', state === 'choose');
    $('syncChoose').hidden = state !== 'choose';
    const age = Date.now() - at;
    setText($('syncText'), LONG[state] ?? `Your devices share this save by themselves.${age > 60000 ? ` Last checked ${fmtTime(age)} ago.` : ''}`);
  }
}
