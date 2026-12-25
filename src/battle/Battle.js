import { SPAWN_RADIUS, NOVA_COOLDOWN, waveEmbers, isDraftWave } from '../data.js';
import { Rng } from './Rng.js';
import { Spire } from './Spire.js';
import { RuneRing } from './RuneRing.js';
import { Waves } from './Waves.js';
import { Enemy } from './Enemy.js';
import { Bolt } from './Bolt.js';
import { Draft } from './Draft.js';
import { ELEMENTS } from './Element.js';
import { reactionOf } from './Reaction.js';

export const STEP = 1 / 30;
const revive = (Class, data) => Object.assign(Object.create(Class.prototype), data);

// One run, from the first goblin to the fall of the spire. Knows nothing about the
// screen, so tests and the balance bot can play it headless.
export class Battle {
  constructor(permanent = {}, seed) {
    this.rng = new Rng(seed);
    this.spire = new Spire(permanent);
    this.ring = new RuneRing();
    this.waves = new Waves();
    this.enemies = [];
    this.bolts = [];
    this.draft = null;
    this.over = false;
    this.time = 0;
    this.embers = 0;
    this.nextId = 1;
    this.castIn = 0;
    this.novaIn = 0;
    this.stats = { kills: 0, shatter: 0, overload: 0, stasis: 0 };
    this.events = []; // one-off effects for the renderer, which empties the list
  }

  toJSON() { return { ...this, events: [] }; }

  static fromJSON(data) {
    const b = revive(Battle, data);
    b.rng = revive(Rng, data.rng);
    b.spire = revive(Spire, data.spire);
    b.ring = revive(RuneRing, data.ring);
    b.waves = revive(Waves, data.waves);
    b.enemies = data.enemies.map(e => revive(Enemy, e));
    b.bolts = data.bolts.map(x => revive(Bolt, x));
    b.draft = data.draft && revive(Draft, data.draft);
    return b;
  }

  get wave() { return this.waves.number; }
  emit(event) { this.events.push(event); }

  foe(id) { return this.enemies.find(e => e.id === id && e.alive); }
  foesNear(x, y, r) { return this.enemies.filter(e => e.alive && (e.x - x) ** 2 + (e.y - y) ** 2 < r * r); }
  closestTo(x, y, r) {
    let best = null, bestD = r;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (e.alive && d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  step(dt = STEP) {
    if (this.over || this.draft) return;
    this.time += dt;
    if (this.waves.tick(dt)) this.nextWave();
    if (this.draft) return;
    for (const kind of this.waves.due()) this.spawn(kind);
    this.spire.mend(dt);
    this.novaIn = Math.max(0, this.novaIn - dt);
    this.moveEnemies(dt);
    this.cast(dt);
    this.moveBolts(dt);
    this.enemies = this.enemies.filter(e => e.alive);
    if (this.spire.fallen) { this.over = true; this.emit({ t: 'fall' }); }
  }

  nextWave() {
    if (this.wave > 0) {
      this.spire.mana += this.spire.stat('tribute');
      this.earnEmbers(waveEmbers(this.wave));
      if (isDraftWave(this.wave)) this.draft = Draft.deal(this.ring, this.rng);
    }
    this.waves.begin(this.rng);
    this.emit({ t: 'wave', wave: this.wave });
  }

  earnEmbers(n) { this.embers += n * this.spire.stat('tithe'); }

  spawn(kind) {
    const a = this.rng.next() * Math.PI * 2;
    this.enemies.push(Enemy.spawn(this.nextId++, kind, this.wave, Math.cos(a) * SPAWN_RADIUS, Math.sin(a) * SPAWN_RADIUS));
  }

  moveEnemies(dt) {
    const thorns = this.spire.stat('thorns');
    for (const e of this.enemies) {
      if (e.burnT > 0) {
        this.damage(e, e.burn * dt, 'burn');
        e.burnT -= dt;
        if (e.burnT <= 0) e.burn = 0;
      }
      if (!e.alive || !e.advance(dt)) continue;
      this.spire.takeHit(e.dmg);
      this.emit({ t: 'struck', x: e.x, y: e.y, ranged: e.type.reach > 0 });
      if (thorns) this.damage(e, e.max * thorns * (e.isBoss ? 0.3 : 1), 'bolt');
    }
  }

  cast(dt) {
    this.castIn -= dt;
    if (this.castIn > 0) return;
    const target = this.closestTo(0, 0, this.spire.stat('range'));
    if (!target) { this.castIn = 0; return; }
    this.bolts.push(new Bolt(this.ring.draw(), target.id));
    this.castIn += 1 / this.spire.stat('speed');
  }

  moveBolts(dt) {
    for (const bolt of this.bolts) {
      const foe = bolt.fly(this, dt);
      if (foe) this.land(bolt, foe);
    }
    this.bolts = this.bolts.filter(b => !b.done);
  }

  land(bolt, foe) {
    const crit = this.rng.next() < this.spire.stat('crit');
    const damage = this.spire.stat('damage') * (crit ? this.spire.stat('critPow') : 1);
    const element = ELEMENTS[bolt.element];
    this.damage(foe, damage, crit ? 'crit' : 'bolt');
    element.strike(this, foe, damage, this.ring.strength(element.id));
    this.mark(foe, element, damage);
  }

  // Leaves an element's mark on a foe, or sets off a reaction with the mark already there.
  mark(foe, element, damage) {
    const held = foe.mark, reaction = held && reactionOf(held, element.id);
    if (!reaction) { foe.setMark(element.id); return; }
    foe.setMark(null);
    this.stats[reaction.id]++;
    this.emit({ t: 'react', x: foe.x, y: foe.y, id: reaction.id });
    reaction.trigger(this, foe, damage, this.ring.strength(held) + this.ring.strength(element.id) - 1);
  }

  damage(foe, amount, how) {
    if (!foe.alive) return;
    const dealt = foe.hurt(amount);
    if (how !== 'burn') this.emit({ t: 'hit', x: foe.x, y: foe.y, n: dealt, how });
    if (foe.alive) return;
    this.stats.kills++;
    this.spire.mana += foe.type.mana * this.spire.stat('bounty');
    if (foe.isBoss) this.earnEmbers(waveEmbers(this.wave) * 1.5);
    this.emit({ t: 'die', x: foe.x, y: foe.y, kind: foe.kind });
  }

  castNova() {
    if (this.novaIn > 0 || this.over || this.draft) return false;
    this.novaIn = NOVA_COOLDOWN;
    const r = this.spire.stat('range');
    this.emit({ t: 'nova', r });
    for (const e of this.foesNear(0, 0, r)) {
      this.damage(e, this.spire.stat('damage') * 4, 'react');
      e.push(e.isBoss ? 15 : 60);
    }
    return true;
  }

  chooseDraft(index) {
    if (!this.draft?.options[index]) return;
    this.draft.apply(index, this);
    this.draft = null;
  }

  autoDraft() { this.chooseDraft(this.draft.suggest(this.ring)); }
}
