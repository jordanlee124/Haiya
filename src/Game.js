import { PLANS } from './data.js';
import { Battle, STEP } from './battle/Battle.js';
import { Shrine } from './Shrine.js';
import { Research } from './Research.js';
import { SpiritGrove } from './SpiritGrove.js';
import { OmamoriCase } from './OmamoriCase.js';
import { YokaiBook } from './YokaiBook.js';
import { Festival } from './Festival.js';
import { SaveStore } from './SaveStore.js';
import { Sync } from './Sync.js';
import { Renderer } from './ui/Renderer.js';
import { Sound } from './ui/Sound.js';
import { Hud } from './ui/Hud.js';
import { Panel } from './ui/Panel.js';
import { AwayDialog } from './ui/AwayDialog.js';
import { SaveDialog } from './ui/SaveDialog.js';
import { SyncView } from './ui/SyncView.js';
import { ScrollShrine } from './ui/ScrollShrine.js';
import { RealmPicker } from './ui/RealmPicker.js';
import { SpiritHud } from './ui/SpiritHud.js';
import { PathPanel } from './ui/PathPanel.js';
import { SpiritPanel } from './ui/SpiritPanel.js';
import { OmamoriShelf } from './ui/OmamoriShelf.js';
import { BookView } from './ui/BookView.js';
import { RecapView } from './ui/RecapView.js';
import { FestivalStall } from './ui/FestivalStall.js';
import { fmt } from './ui/format.js';

export const SPEEDS = [1, 2, 3, 5, 10];
const SAVE_EVERY = 5;       // seconds
const AWAY_AFTER = 60;      // seconds away before the vigil pays out
const WELCOME_AFTER = 600;  // seconds away before it is worth a dialog instead of a line

// Ties the rules to the screen: owns the clock, the save, and moving between runs.
export class Game {
  constructor(canvas) {
    this.store = new SaveStore();
    const saved = this.store.load();
    this.restore(saved);
    this.sync = new Sync(this, saved);

    this.sound = new Sound(!!saved.muted);
    this.renderer = new Renderer(canvas);
    this.hud = new Hud(this);
    this.panel = new Panel(this);
    this.awayDialog = new AwayDialog(this);
    this.saveDialog = new SaveDialog(this);
    this.syncView = new SyncView(this);
    this.scrolls = new ScrollShrine(this);
    this.realms = new RealmPicker(this);
    this.spiritHud = new SpiritHud(this);
    this.spiritPanel = new SpiritPanel(this);
    this.omamoriShelf = new OmamoriShelf(this);
    this.pathPanel = new PathPanel(this);
    this.bookView = new BookView(this);
    this.recap = new RecapView(this);
    this.stall = new FestivalStall(this);
    this.hud.showHome(null, this.shrine);
    this.returnFrom(saved.at);
    this.refresh();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.leftAt = Date.now(); this.save(); this.sync.run(); this.sound.sleep(); }
      else { this.returnFrom(this.leftAt); this.leftAt = undefined; this.last = undefined; this.sync.returned(); if (this.sound.audio) this.sound.wake(); }
    });
    for (const type of ['click', 'keydown']) addEventListener(type, () => this.sound.wake(), true);
    addEventListener('pagehide', () => this.save());
    requestAnimationFrame(t => this.frame(t));
  }

  // Builds everything a save holds. Anything newly saved is read back here.
  restore(saved) {
    this.shrine = new Shrine(saved.shrine);
    this.research = new Research(saved.research);
    this.grove = new SpiritGrove(this.shrine, saved.spirits);
    this.omamori = new OmamoriCase(this.shrine, saved.omamori);
    this.book = new YokaiBook(this.shrine, saved.book);
    this.festival = new Festival(this.shrine, saved.festival);
    this.battle = null;
    try { if (saved.battle) this.battle = Battle.fromJSON(saved.battle); } catch { /* a damaged run is dropped, progress is kept */ }
    this.speed = SPEEDS.includes(saved.speed) ? saved.speed : 1;
    this.autoDraft = !saved.pickGifts;
    this.plan = Object.hasOwn(PLANS, saved.plan ?? '') ? saved.plan : 'balanced';
    this.realm = this.shrine.openRealms.includes(saved.realm) ? saved.realm : 'vale';
    this.paused = !!this.battle;
    this.owed = 0;       // simulated seconds not yet stepped
    this.sinceSave = 0;
    this.sinceUi = 0;
  }

  // Swaps in another save while the page is open: from another device, or loaded by hand.
  adopt(save) {
    this.awayDialog.dismiss();
    this.recap.forget();
    this.restore(save);
    this.realms.shown = this.realm;
    this.hud.showHome(null, this.shrine);
    this.returnFrom(save.at);
    if (this.leftAt) this.leftAt = Date.now(); // paid up to now, so coming back must not pay it again
    this.save();
    this.refresh();
  }

  frame(now) {
    const dt = Math.min(0.1, (now - (this.last ?? now)) / 1000);
    this.last = now;
    this.advance(dt);
    this.sync.tick(dt, this.running);
    if (this.battle && !this.paused) { this.sound.hear(this.battle.events); this.sound.music(); }
    this.renderer.keepsakes = this.festival.shown;
    this.renderer.enter(this.battle?.scene ?? this.realms.shown);
    this.renderer.draw(this.battle, this.paused ? 0 : dt);
    this.recap.think();
    this.sinceUi += dt;
    if (this.sinceUi > 0.1) { this.sinceUi = 0; this.refresh(); }
    this.sinceSave += dt;
    if (this.sinceSave > SAVE_EVERY) this.save();
    requestAnimationFrame(t => this.frame(t));
  }

  get running() { return !!this.battle && !this.paused && !this.sync.holding; }

  advance(dt) {
    if (!this.running) return;
    this.owed += dt * this.speed;
    while (this.owed >= STEP) {
      this.owed -= STEP;
      this.battle.step();
      this.recap.watch(this.battle);
      if (this.battle.draft && this.autoDraft) this.takeGift();
      if (this.battle.over) { this.endRun(); return; }
    }
  }

  refresh() {
    for (const part of [this.hud, this.syncView, this.panel, this.realms, this.spiritHud, this.spiritPanel, this.pathPanel, this.scrolls, this.omamoriShelf, this.bookView, this.stall]) part.update();
  }

  // Whether a run can start now. If not, `then` starts it once the other devices have been checked.
  ready(then) {
    const clear = this.sync.clear(() => { if (!this.battle && !this.sync.other) then(); });
    if (!clear) this.hud.toast('Checking your other devices…');
    return clear;
  }

  begin() {
    if (!this.realms.ready) return;
    if (!this.ready(() => this.begin())) return;
    this.start(new Battle(this.shrine.levels, undefined, {
      relics: this.shrine.relics, plan: this.plan, research: this.research.levels, spirits: this.grove.levels,
      omamori: this.omamori.wornLevels, realm: this.realm,
    }));
  }

  beginTrial() {
    if (!this.ready(() => this.beginTrial())) return;
    const battle = !this.battle && this.festival.begin(this.plan);
    if (battle) this.start(battle);
  }

  start(battle) {
    this.battle = battle;
    this.recap.forget();
    this.paused = false;
    this.owed = 0;
    this.save();
    this.refresh();
  }

  endRun() {
    this.sound.play('fall');
    this.bookView.update(); // the last moments count too
    const result = this.battle.trial ? { text: this.stall.report(this.festival.bank(this.battle)) } : this.bankRun();
    const ended = this.battle;
    this.battle = null;
    this.paused = false;
    this.hud.showHome(result, this.shrine);
    this.recap.tell(ended);
    this.save();
    this.sync.touch();
    this.sync.run();
    this.refresh();
  }

  bankRun() {
    const result = this.shrine.bank(this.battle);
    result.coins = this.omamori.bank(result.wave, result.relics);
    return result;
  }

  returnFrom(time) {
    const seconds = (Date.now() - time) / 1000;
    if (!(seconds > AWAY_AFTER)) return;
    const jade = this.shrine.keepVigil(seconds);
    if (!jade) return;
    // A run that is still going carries on without a tap, so it only gets a line.
    const running = this.battle && !this.paused;
    if (running || seconds < WELCOME_AFTER || document.querySelector('dialog[open]')) this.hud.toast(`The pagoda gathered ${fmt(jade)} jade while you were away.`);
    else this.awayDialog.show({ seconds, jade, full: seconds >= this.shrine.vigilSeconds }, this.shrine, !!this.battle);
    this.store.save({ ...this.snapshot(), at: Date.now(), sync: this.sync });
  }

  setPaused(paused) { if (this.battle) { this.paused = paused; this.refresh(); } }
  setSpeed(speed) { this.speed = speed; this.save(); this.refresh(); }
  setPlan(plan) { this.plan = plan; this.save(); this.refresh(); }
  setRealm(realm) { this.realm = realm; this.save(); }
  takeGift() { this.hud.toast(this.hud.giftText(this.battle.autoDraft())); this.sound.play('gift'); }
  setAutoDraft(on) {
    this.autoDraft = on;
    if (on && this.battle?.draft && !this.paused) this.takeGift();
    this.refresh();
  }
  chooseDraft(i) { if (!this.paused) { this.battle?.chooseDraft(i); this.sound.play('gift'); this.refresh(); } }

  toggleSound() { this.sound.setMuted(!this.sound.muted); this.save(); this.refresh(); }

  // Everything worth keeping, as plain data. Saves, save codes and syncing all use it.
  snapshot() {
    const { shrine, research, battle, speed, plan, realm, autoDraft } = this;
    // A tab closed while hidden was left when it was hidden, not when it closed.
    const at = this.leftAt ?? Date.now();
    return JSON.parse(JSON.stringify({ shrine, research, spirits: this.grove, omamori: this.omamori, book: this.book, festival: this.festival, battle, speed, plan, realm, pickGifts: !autoDraft, muted: this.sound.muted, at }));
  }

  save() {
    this.sinceSave = 0;
    this.store.save({ ...this.snapshot(), sync: this.sync });
  }
}
