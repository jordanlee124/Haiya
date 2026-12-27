import { encodeSave, decodeSave } from './SaveCode.js';
import { CloudSave } from './CloudSave.js';

const FORMAT = 1;
const EVERY = 20;         // seconds between uploads while playing
const SOON = 5;            // seconds until the next try when another device is saving
const SLOWEST = 320;      // seconds between tries while the cloud cannot be reached
const HOLD_MS = 5000;     // how long a run waits to hear whether another device went further
const SMALL = 60;         // seconds of play that may give way to another device without asking
const SENT_KEPT = 8;
const TERMINAL = ['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'];

const waves = ({ shrine, battle: any }) => {
  const battle = any?.trial ? null : any; // a festival trial is no progress in a realm
  const bests = { ...(shrine.bests ?? { vale: shrine.bestWave ?? 0 }) }, realm = battle?.realm ?? 'vale';
  if (battle) bests[realm] = Math.max(bests[realm] ?? 0, battle.wave ?? battle.waves.number);
  return Object.values(bests).reduce((sum, wave) => sum + wave, 0);
};
const runs = ({ shrine }) => shrine.runs ?? 0;
const lanterns = ({ festival }) => festival?.lanterns ?? 0;
const runWave = ({ battle }) => (battle ? battle.wave ?? battle.waves.number : -1);
// Whether a went at least as far as b. In the same run count, the run still going matters too.
const reached = (a, b) => waves(a) >= waves(b) && lanterns(a) >= lanterns(b) && (runs(a) > runs(b) || (runs(a) === runs(b) && runWave(a) >= runWave(b)));
// Which of two saves is ahead: 1 for the first, -1 for the second, 0 when it is not clear.
export const compare = (a, b) => reached(a, b) - reached(b, a);

const started = ({ shrine, battle }) => !!(battle || shrine?.runs || Object.keys(shrine?.levels ?? {}).length);

// Keeps one save going across a player's devices. Each upload gets a random name (rev), and a
// device remembers the last one it shares with the cloud. When the cloud holds another, this
// device takes it if nothing was played here since, and otherwise asks the player.
//
// Only what the player does counts as played. Jade gathered while away and finished studies do
// not: any device works those out again from the save's own time.
export class Sync {
  constructor(game, saved, open = CloudSave.open) {
    const { rev = null, sent = [], dirty, played = 0 } = saved.sync ?? {};
    this.game = game;
    this.rev = rev;
    this.sent = sent;       // uploads that may have arrived although no answer came back
    this.dirty = dirty ?? started(saved);
    // A save from before syncing may hold weeks of play.
    this.played = saved.sync ? played : this.dirty ? SMALL : 0;
    this.edits = 0;
    this.later = false;     // the player put that choice off
    this.other = null;      // another device's save that the player has to weigh against this one
    this.cloud = null;
    this.state = globalThis.claude?.use || open !== CloudSave.open ? 'connecting' : 'off';
    this.wait = 0;
    this.pause = EVERY;
    this.waiting = null;
    this.hold();
    this.opened = this.state === 'off' ? Promise.resolve() : this.connect(open);
  }

  async connect(open) {
    try { this.cloud = await open(); } catch { /* the same as having none */ }
    if (!this.cloud) return this.stop();
    try {
      this.unwatch = this.cloud.watch(record => { if ((record?.rev ?? null) !== this.rev) this.run(); }, () => this.stop());
    } catch { /* checked before each upload anyway */ }
    await this.run();
  }

  stop() {
    this.unwatch?.();
    this.cloud = null;
    this.state = 'off';
    this.release();
  }

  // What the save in this browser has to remember.
  toJSON() { return { rev: this.rev, sent: this.sent, dirty: this.dirty, played: this.played }; }

  // A run and "Begin" wait briefly for the cloud, so that nobody plays on from an old save.
  hold() { this.holdUntil = this.state === 'off' ? 0 : Date.now() + HOLD_MS; }
  get holding() { return Date.now() < this.holdUntil; }
  release() {
    this.holdUntil = 0;
    const next = this.waiting;
    this.waiting = null;
    next?.();
  }

  // Returns false if `then` has to wait. It is called later, once the cloud has answered.
  clear(then) {
    if (!this.holding) return true;
    this.waiting = then;
    return false;
  }

  touch() { this.dirty = true; this.edits++; }

  // Called each frame.
  tick(dt, playing) {
    if (this.waiting && !this.holding) this.release();
    if (playing) { this.touch(); this.played += dt; }
    this.wait += dt;
    if (this.cloud && this.dirty && !this.other && this.wait >= this.pause) this.run();
  }

  // The page came back into view, maybe after hours on another device.
  returned() {
    if (!this.cloud) return;
    this.later = false;
    this.hold();
    this.run();
  }

  // Uploads what was played here, or looks for what was played elsewhere. One at a time.
  async run() {
    if (!this.cloud) return;
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = (async () => {
      do { this.again = false; await this.exchange(); } while (this.again && this.cloud);
    })();
    try { await this.busy; } finally { this.busy = null; }
  }

  async exchange() {
    this.wait = 0;
    try {
      if (this.dirty && !this.other) await this.upload();
      else await this.receive(await this.cloud.read());
      this.pause = EVERY;
      this.release();
    } catch (error) {
      if (TERMINAL.includes(error?.code)) return this.stop();
      this.state = 'waiting';
      this.pause = error?.busy ? SOON : Math.min(Math.max(this.pause, EVERY) * 2, SLOWEST);
      this.release();
    }
  }

  async upload() {
    const { game, edits, played } = this, save = game.snapshot(), rev = crypto.randomUUID();
    const record = { format: FORMAT, rev, code: await encodeSave(save) };
    const known = [this.rev, ...this.sent];
    this.sent = [...this.sent, rev].slice(-SENT_KEPT);
    game.save();
    const unseen = await this.cloud.write(record, known);
    if (unseen) return this.receive(unseen);
    this.settle(rev);
    this.dirty = this.edits !== edits;
    this.played -= played;
    game.save();
  }

  // This device and the cloud now share this version.
  settle(rev) {
    this.rev = rev;
    this.sent = [];
    this.other = null;
    this.later = false;
    this.state = 'synced';
    this.at = Date.now();
  }

  async receive(record) {
    if (!record) {
      // Nothing is stored yet, or it was cleared.
      if (this.rev) { this.rev = null; this.touch(); this.again = true; }
      this.state = 'synced';
      return;
    }
    if (this.sent.includes(record.rev)) this.settle(record.rev);
    if (record.rev === this.rev) { this.state = 'synced'; this.at = Date.now(); return; }

    let save;
    try {
      if (record.format !== FORMAT) throw new Error('This was saved by a newer game');
      save = await decodeSave(record.code);
    } catch { this.other = null; this.state = 'unread'; return; }

    if (record.rev === this.rev) return; // the player chose while this was being read

    const { game } = this;
    if (!this.dirty) this.take(save, record.rev);
    else if (this.played < SMALL && reached(save, game.snapshot()) && game.store.keep(game.snapshot())) {
      this.take(save, record.rev);
    } else {
      this.other = { save, rev: record.rev };
      this.state = 'choose';
      if (!this.later) game.syncView.ask();
    }
  }

  take(save, rev) {
    this.settle(rev);
    this.dirty = false;
    this.played = 0;
    this.game.adopt(save);
    this.game.hud.toast('Carried on from your other device.');
  }

  // The player chose. The other save is kept on this device, so it can be undone.
  // Returns false if this browser cannot keep it, and then nothing changes.
  choose(mine) {
    const { other, game } = this;
    if (!other || !game.store.keep(mine ? other.save : game.snapshot())) return false;
    if (mine) {
      this.settle(other.rev);
      this.touch();
      game.save();
      this.run();
    } else this.take(other.save, other.rev);
    return true;
  }

  // A save was loaded over this one by hand, so it goes to the other devices next.
  loaded() {
    this.touch();
    this.played = SMALL;
    this.game.save();
    this.run();
  }
}
