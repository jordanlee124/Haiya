import { Battle, STEP } from './battle/Battle.js';
import { SpiritCircle } from './battle/SpiritCircle.js';
import { Shrine } from './Shrine.js';
import { SpiritGrove } from './SpiritGrove.js';
import { SaveStore } from './SaveStore.js';
import { Renderer } from './ui/Renderer.js';
import { Sound } from './ui/Sound.js';
import { Hud } from './ui/Hud.js';
import { Panel } from './ui/Panel.js';
import { SpiritHud } from './ui/SpiritHud.js';
import { SpiritPanel } from './ui/SpiritPanel.js';
import { fmt } from './ui/format.js';

const SPEEDS = [1, 2, 3];
const SAVE_EVERY = 5;       // seconds
const AWAY_AFTER = 60;      // seconds away before the vigil pays out

// Ties the rules to the screen: owns the clock, the save, and moving between runs.
export class Game {
  constructor(canvas) {
    this.store = new SaveStore();
    const saved = this.store.load();
    this.shrine = new Shrine(saved.shrine);
    this.grove = new SpiritGrove(this.shrine, saved.spirits);
    this.battle = null;
    try { if (saved.battle) this.battle = Battle.fromJSON(saved.battle); } catch { /* a damaged run is dropped, progress is kept */ }
    this.speed = SPEEDS.includes(saved.speed) ? saved.speed : 1;
    this.autoDraft = !!saved.autoDraft;
    this.paused = !!this.battle;
    this.owed = 0;       // simulated seconds not yet stepped
    this.sinceSave = 0;
    this.sinceUi = 0;

    this.sound = new Sound(!!saved.muted);
    this.renderer = new Renderer(canvas);
    this.hud = new Hud(this);
    this.panel = new Panel(this);
    this.spiritHud = new SpiritHud(this);
    this.spiritPanel = new SpiritPanel(this);
    this.hud.showHome(null, this.shrine);
    this.returnFrom(saved.at);
    this.refresh();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.leftAt = Date.now(); this.save(); this.sound.sleep(); }
      else { this.returnFrom(this.leftAt); this.last = undefined; if (this.sound.audio) this.sound.wake(); }
    });
    for (const type of ['click', 'keydown']) addEventListener(type, () => this.sound.wake(), true);
    addEventListener('pagehide', () => this.save());
    requestAnimationFrame(t => this.frame(t));
  }

  frame(now) {
    const dt = Math.min(0.1, (now - (this.last ?? now)) / 1000);
    this.last = now;
    this.advance(dt);
    if (this.battle && !this.paused) { this.sound.hear(this.battle.events); this.sound.music(); }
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
      if (this.grove.auto) this.battle.spirits.autoSummon(this.battle);
      if (this.battle.over) { this.endRun(); return; }
    }
  }

  refresh() { for (const part of [this.hud, this.panel, this.spiritHud, this.spiritPanel]) part.update(); }

  begin() {
    this.battle = new Battle(this.shrine.levels, undefined, this.shrine.relics);
    this.battle.spirits = new SpiritCircle(this.grove.levels);
    this.paused = false;
    this.owed = 0;
    this.save();
    this.refresh();
  }

  endRun() {
    this.sound.play('fall');
    const result = this.shrine.bank(this.battle);
    this.battle = null;
    this.paused = false;
    this.hud.showHome(result, this.shrine);
    this.save();
    this.refresh();
  }

  returnFrom(time) {
    const seconds = (Date.now() - time) / 1000;
    if (!(seconds > AWAY_AFTER)) return;
    const jade = this.shrine.keepVigil(seconds);
    if (jade) { this.hud.toast(`The pagoda gathered ${fmt(jade)} jade while you were away.`); this.save(); }
  }

  setPaused(paused) { if (this.battle) { this.paused = paused; this.refresh(); } }
  cycleSpeed() { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; this.refresh(); }
  setAutoDraft(on) {
    this.autoDraft = on;
    if (on && this.battle?.draft && !this.paused) this.battle.autoDraft();
    this.refresh();
  }
  chooseDraft(i) { if (!this.paused) { this.battle?.chooseDraft(i); this.sound.play('gift'); this.refresh(); } }
  bell() { if (!this.paused) { this.battle?.castBell(); this.refresh(); } }

  summon(id) {
    const came = !this.paused && !!this.battle?.spirits.summon(id, this.battle);
    if (came) this.refresh();
    return came;
  }
  setAutoSpirits(on) { this.grove.auto = on; this.save(); this.refresh(); }

  toggleSound() { this.sound.setMuted(!this.sound.muted); this.save(); this.refresh(); }

  save() {
    this.sinceSave = 0;
    const { shrine, battle, speed, autoDraft } = this;
    this.store.save({ shrine, battle, speed, autoDraft, spirits: this.grove, muted: this.sound.muted, at: Date.now() });
  }
}
