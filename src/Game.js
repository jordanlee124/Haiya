import { Battle, STEP } from './battle/Battle.js';
import { Sanctum } from './Sanctum.js';
import { SaveStore } from './SaveStore.js';
import { Renderer } from './ui/Renderer.js';
import { Hud } from './ui/Hud.js';
import { Panel } from './ui/Panel.js';
import { fmt } from './ui/format.js';

const SPEEDS = [1, 2, 3];
const SAVE_EVERY = 5;       // seconds
const AWAY_AFTER = 60;      // seconds away before the vigil pays out

// Ties the rules to the screen: owns the clock, the save, and moving between runs.
export class Game {
  constructor(canvas) {
    this.store = new SaveStore();
    const saved = this.store.load();
    this.sanctum = new Sanctum(saved.sanctum);
    this.battle = null;
    try { if (saved.battle) this.battle = Battle.fromJSON(saved.battle); } catch { /* a damaged run is dropped, progress is kept */ }
    this.speed = SPEEDS.includes(saved.speed) ? saved.speed : 1;
    this.autoDraft = !!saved.autoDraft;
    this.paused = !!this.battle;
    this.owed = 0;       // simulated seconds not yet stepped
    this.sinceSave = 0;
    this.sinceUi = 0;

    this.renderer = new Renderer(canvas);
    this.hud = new Hud(this);
    this.panel = new Panel(this);
    this.hud.showHome(null, this.sanctum);
    this.returnFrom(saved.at);
    this.refresh();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.leftAt = Date.now(); this.save(); }
      else { this.returnFrom(this.leftAt); this.last = undefined; }
    });
    addEventListener('pagehide', () => this.save());
    requestAnimationFrame(t => this.frame(t));
  }

  frame(now) {
    const dt = Math.min(0.1, (now - (this.last ?? now)) / 1000);
    this.last = now;
    this.advance(dt);
    this.renderer.draw(this.battle, this.paused ? 0 : dt);
    this.sinceUi += dt;
    if (this.sinceUi > 0.1) { this.sinceUi = 0; this.refresh(); }
    this.sinceSave += dt;
    if (this.sinceSave > SAVE_EVERY) this.save();
    requestAnimationFrame(t => this.frame(t));
  }

  advance(dt) {
    if (!this.battle || this.paused) return;
    this.owed += dt * this.speed;
    while (this.owed >= STEP) {
      this.owed -= STEP;
      this.battle.step();
      if (this.battle.draft && this.autoDraft) this.battle.autoDraft();
      if (this.battle.over) { this.endRun(); return; }
    }
  }

  refresh() { this.hud.update(); this.panel.update(); }

  begin() {
    this.battle = new Battle(this.sanctum.levels);
    this.paused = false;
    this.owed = 0;
    this.save();
    this.refresh();
  }

  endRun() {
    const result = this.sanctum.bank(this.battle);
    this.battle = null;
    this.paused = false;
    this.hud.showHome(result, this.sanctum);
    this.save();
    this.refresh();
  }

  returnFrom(time) {
    const seconds = (Date.now() - time) / 1000;
    if (!(seconds > AWAY_AFTER)) return;
    const embers = this.sanctum.keepVigil(seconds);
    if (embers) { this.hud.toast(`The spire gathered ${fmt(embers)} embers while you were away.`); this.save(); }
  }

  setPaused(paused) { if (this.battle) { this.paused = paused; this.refresh(); } }
  cycleSpeed() { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; this.refresh(); }
  setAutoDraft(on) {
    this.autoDraft = on;
    if (on && this.battle?.draft && !this.paused) this.battle.autoDraft();
    this.refresh();
  }
  chooseDraft(i) { if (!this.paused) { this.battle?.chooseDraft(i); this.refresh(); } }
  nova() { if (!this.paused) { this.battle?.castNova(); this.refresh(); } }

  save() {
    this.sinceSave = 0;
    const { sanctum, battle, speed, autoDraft } = this;
    this.store.save({ sanctum, battle, speed, autoDraft, at: Date.now() });
  }
}
