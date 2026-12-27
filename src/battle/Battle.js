import { ENEMIES, REALMS, SPAWN_RADIUS, CALL_EVERY, CALL_LIMIT, BELL_CROWD, waveJade, isDraftWave } from '../data.js';
import { Rng } from './Rng.js';
import { Pagoda } from './Pagoda.js';
import { CharmRing } from './CharmRing.js';
import { Waves } from './Waves.js';
import { Trial, TrialWaves } from './Trial.js';
import { Enemy } from './Enemy.js';
import { Bolt } from './Bolt.js';
import { Draft } from './Draft.js';
import { ELEMENTS } from './Element.js';
import { PathBook } from './PathBook.js';
import { SpiritCircle } from './SpiritCircle.js';
import { Sash } from './Sash.js';
import { Tally } from './Tally.js';
import { REACTIONS, linkOf } from './Link.js';

export const STEP = 1 / 30;
const revive = (Class, data) => Object.assign(Object.create(Class.prototype), data);

// One run, from the first kappa to the fall of the pagoda. Knows nothing about the
// screen, so tests and the balance bot can play it headless.
export class Battle {
  // What the player brings to a run beyond permanent upgrades goes in the last argument, with where it is.
  constructor(permanent = {}, seed, { relics = 0, plan, research = {}, spirits, omamori, realm = 'vale', trial = null } = {}) {
    this.realm = realm;
    this.rng = new Rng(seed);
    this.pagoda = new Pagoda(permanent, relics, research);
    this.ring = new CharmRing(plan);
    this.waves = trial ? new TrialWaves(trial.id) : new Waves(realm);
    this.paths = new PathBook();
    this.spirits = new SpiritCircle(spirits);
    this.sash = new Sash(omamori);
    this.pagoda.freeEvery = this.sash.value('trade');
    this.trial = trial; // the special rules of a festival day, if any
    trial?.prepare(this.pagoda);
    this.enemies = [];
    this.bolts = [];
    this.draft = null;
    this.over = false;
    this.time = 0;
    this.jade = 0;
    this.nextId = 1;
    this.castIn = 0;
    this.bellIn = 0;
    this.stats = { kills: 0, focus: 0, shatter: 0, overload: 0, stasis: 0 };
    this.felled = {}; // how many of each yokai, until the yokai book writes them down
    this.tally = new Tally();
    this.events = []; // one-off effects for the renderer, which empties the list
  }

  toJSON() { return { ...this, events: [] }; }

  static fromJSON(data) {
    const b = revive(Battle, data);
    b.realm ??= 'vale'; // runs saved before there were realms
    b.felled ??= {};
    b.rng = revive(Rng, data.rng);
    b.pagoda = revive(Pagoda, data.pagoda);
    b.ring = revive(CharmRing, data.ring);
    b.trial = data.trial ? Trial.fromJSON(data.trial) : null;
    b.waves = b.trial ? Object.assign(new TrialWaves(b.trial.id), data.waves, { festival: b.trial.id }) : revive(Waves, data.waves);
    b.paths = PathBook.fromJSON(data.paths);
    b.spirits = SpiritCircle.fromJSON(data.spirits);
    b.sash = Sash.fromJSON(data.sash);
    b.tally = Tally.fromJSON(data.tally);
    b.enemies = data.enemies.map(e => revive(Enemy, e));
    b.bolts = data.bolts.map(x => revive(Bolt, x));
    b.draft = data.draft && revive(Draft, data.draft);
    return b;
  }

  get scene() { return this.trial?.rule.scene ?? this.realm; } // which realm it looks like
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
    const { hp } = this.pagoda;
    this.pagoda.mend(dt);
    this.tally.hold('regen', this.pagoda.hp - hp);
    this.bellIn = Math.max(0, this.bellIn - dt);
    if (this.bellNeeded) this.castBell();
    this.paths.tell('tick', this, dt);
    this.spirits.tick(this, dt);
    this.moveEnemies(dt);
    this.cast(dt);
    this.moveBolts(dt);
    this.enemies = this.enemies.filter(e => e.alive);
    if (this.pagoda.fallen && !this.sash.sparesFall(this)) { this.over = true; this.emit({ t: 'fall' }); }
  }

  nextWave() {
    if (this.wave > 0) {
      this.paths.tell('wave', this);
      this.pagoda.ki += this.pagoda.stat('tribute');
      this.tally.earn('tribute', this.pagoda.stat('tribute'));
      this.earnJade(waveJade(this.wave));
      if (isDraftWave(this.wave)) this.draft = Draft.deal(this.ring, this.rng, this.pagoda.closed);
    }
    this.waves.begin(this.rng);
    this.tally.nextWave();
    this.sash.greetWave(this.pagoda);
    this.emit({ t: 'wave', wave: this.wave });
  }

  earnJade(n) { this.jade += n * this.pagoda.stat('tithe') * REALMS[this.realm].jade; }

  spawn(kind) {
    const a = this.rng.next() * Math.PI * 2;
    this.arrive(kind, Math.cos(a) * SPAWN_RADIUS, Math.sin(a) * SPAWN_RADIUS);
  }

  // Puts a foe on the field, or a pack of them side by side.
  arrive(kind, x, y) {
    const d = Math.hypot(x, y) || 1, { pack = 1 } = ENEMIES[kind];
    for (let i = 0; i < pack; i++) {
      const side = (i - (pack - 1) / 2) * 24;
      const foe = Enemy.spawn(this.nextId++, kind, this.wave, x - (y / d) * side, y + (x / d) * side, this.realm);
      this.trial?.greet(foe);
      this.enemies.push(foe);
    }
  }

  // A boss with a brood calls more of it for as long as it lives.
  callBrood(boss, dt) {
    boss.callIn -= dt;
    if (boss.callIn > 0 || this.enemies.filter(e => e.kind === boss.type.calls).length > CALL_LIMIT) return;
    boss.callIn = CALL_EVERY;
    this.arrive(boss.type.calls, boss.x, boss.y);
    this.emit({ t: 'call', x: boss.x, y: boss.y });
  }

  moveEnemies(dt) {
    const thorns = this.pagoda.stat('thorns');
    for (const e of [...this.enemies]) {
      if (e.type.calls && e.alive) this.callBrood(e, dt);
      if (e.burnT > 0) {
        this.damage(e, e.burn * dt, 'burn');
        e.burnT -= dt;
        if (e.burnT <= 0) e.burn = 0;
      }
      if (!e.alive || !e.advance(dt, this.sash.pace)) continue;
      const blocked = this.spirits.here('genbu') || this.sash.stopsBlow();
      if (blocked) this.tally.hold('blocked', e.dmg);
      else this.takeBlow(e);
      this.emit({ t: blocked ? 'blocked' : 'struck', x: e.x, y: e.y, ranged: e.type.reach > 0 });
      if (thorns) this.damage(e, e.max * thorns * (e.isBoss ? 0.3 : 1), 'bolt', 'thorns');
      if (e.type.crash && e.alive) { e.hp = 0; this.emit({ t: 'die', x: e.x, y: e.y, kind: e.kind }); }
    }
  }

  takeBlow(foe) {
    const { hp } = this.pagoda;
    this.pagoda.takeHit(foe.dmg);
    this.tally.struck(foe.kind, foe.dmg, hp - this.pagoda.hp, this.pagoda.fallen);
  }

  cast(dt) {
    this.castIn -= dt;
    if (this.castIn > 0) return;
    const target = this.closestTo(0, 0, this.pagoda.stat('range'));
    if (!target) { this.castIn = 0; return; }
    const bolt = new Bolt(this.ring.draw(), target.id);
    this.bolts.push(bolt);
    this.paths.tell('cast', this, bolt);
    this.castIn += 1 / (this.pagoda.stat('speed') * this.chill * (this.spirits.here('seiryu') ? 2 : 1));
  }

  // Below 1 while a chilling boss is in sight.
  get chill() {
    const boss = this.enemies.find(e => e.type.chill && e.alive);
    return boss && boss.distance < this.pagoda.stat('range') ? boss.type.chill : 1;
  }

  moveBolts(dt) {
    for (const bolt of this.bolts) {
      const foe = bolt.fly(this, dt);
      if (foe && bolt.flat) this.burst(bolt, foe);
      else if (foe) this.land(bolt, foe);
    }
    this.bolts = this.bolts.filter(b => !b.done);
  }

  // A bolt with flat damage carries no charm: it hits once, or everyone around if it bursts.
  burst(bolt, foe) {
    for (const f of bolt.burst ? this.foesNear(foe.x, foe.y, bolt.burst) : [foe]) this.damage(f, bolt.flat, 'bolt', bolt.look);
  }

  land(bolt, foe) {
    const crit = this.rng.next() < this.pagoda.stat('crit') || !!bolt.sure;
    const link = bolt.link ? this.linkFor(bolt) : null, force = link ? this.ring.force(link) * this.pagoda.lore('seals') : 1;
    const base = this.pagoda.stat('damage') * (crit ? this.pagoda.stat('critPow') : 1) * (bolt.share ?? 1) * this.paths.boost(this);
    const damage = base * (link?.boost(force) ?? 1);
    this.damage(foe, damage, crit ? 'crit' : 'bolt', bolt.look ?? 'bolt');
    ELEMENTS[bolt.element].strike(this, foe, damage, this.ring.strength(bolt.element));
    this.sash.tieFates(this, foe, damage);
    if (!link) return;
    this.stats[link.id] = (this.stats[link.id] || 0) + 1;
    this.spirits.charge(link.id, 1 / this.pagoda.stat('speed'));
    if (link.id !== 'focus') this.emit({ t: 'react', x: foe.x, y: foe.y, id: link.id });
    link.trigger(this, foe, damage, force);
  }

  linkFor({ element, link }) {
    if (link === 'focus') return linkOf(element, element);
    return REACTIONS.find(r => r.id === link);
  }

  // how: what it looks like. source: what the recap calls it, unless a guardian is behind it.
  damage(foe, amount, how, source = how) {
    if (!foe.alive) return;
    const { hp } = foe;
    const dealt = foe.hurt(amount * this.sash.force(foe), how);
    this.tally.hit(this.spirits.acting ?? source, hp - Math.max(0, foe.hp));
    if (how !== 'burn' && how !== 'bramble') this.emit({ t: 'hit', x: foe.x, y: foe.y, n: dealt, how });
    if (foe.rise()) this.emit({ t: 'rise', x: foe.x, y: foe.y });
    if (foe.alive) return;
    this.stats.kills++;
    this.felled[foe.kind] = (this.felled[foe.kind] || 0) + 1;
    const ki = foe.type.ki * this.pagoda.stat('bounty') * this.sash.killKi(this.rng);
    this.pagoda.ki += ki;
    this.tally.earn('bounty', ki);
    if (foe.isBoss) this.earnJade(waveJade(this.wave) * 1.5 * this.sash.bossJade);
    this.emit({ t: 'die', x: foe.x, y: foe.y, kind: foe.kind });
    this.paths.tell('kill', this, foe);
    this.trial?.slain(this, foe);
  }

  // The bell rings itself when a crowd is close, or when the pagoda is in trouble.
  get bellNeeded() {
    if (this.bellIn > 0) return false;
    const close = this.foesNear(0, 0, this.pagoda.stat('range')).length;
    return close >= BELL_CROWD || (close > 0 && this.pagoda.hp < this.pagoda.stat('health') / 2);
  }

  castBell() {
    if (this.bellIn > 0 || this.over || this.draft) return false;
    this.bellIn = this.pagoda.lore('bell');
    this.ringBell();
    return true;
  }

  ringBell() {
    const r = this.pagoda.stat('range'), foes = this.foesNear(0, 0, r);
    this.emit({ t: 'bell', r });
    for (const e of foes) {
      this.damage(e, this.pagoda.stat('damage') * 4, 'react');
      e.push(e.isBoss ? 15 : 60);
    }
    this.paths.tell('bell', this, foes);
  }

  chooseDraft(index) {
    const gift = this.draft?.options[index];
    if (!gift) return null;
    this.draft.apply(index, this);
    // A second charm needs a free slot in the ring.
    if ((gift.kind !== 'charm' || this.ring.hasSpace) && this.sash.lucky('exams', this.rng)) this.draft.apply(index, this);
    this.draft = null;
    return gift;
  }

  autoDraft() { return this.chooseDraft(this.draft.suggest(this.ring)); }
}
