import { ENEMIES, REALMS, SPAWN_RADIUS, CALL_EVERY, CALL_LIMIT, BELL_CROWD, waveJade, isDraftWave } from '../data.js';
import { Rng } from './Rng.js';
import { Pagoda } from './Pagoda.js';
import { CharmRing } from './CharmRing.js';
import { Waves } from './Waves.js';
import { Enemy } from './Enemy.js';
import { Bolt } from './Bolt.js';
import { Draft } from './Draft.js';
import { ELEMENTS } from './Element.js';
import { SpiritCircle } from './SpiritCircle.js';
import { REACTIONS, linkOf } from './Link.js';

export const STEP = 1 / 30;
const revive = (Class, data) => Object.assign(Object.create(Class.prototype), data);

// One run, from the first kappa to the fall of the pagoda. Knows nothing about the
// screen, so tests and the balance bot can play it headless.
export class Battle {
  // What the player brings to a run beyond permanent upgrades goes in the last argument, with where it is.
  constructor(permanent = {}, seed, { relics = 0, plan, research = {}, spirits, realm = 'vale' } = {}) {
    this.realm = realm;
    this.rng = new Rng(seed);
    this.pagoda = new Pagoda(permanent, relics, research);
    this.ring = new CharmRing(plan);
    this.waves = new Waves(realm);
    this.spirits = new SpiritCircle(spirits);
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
    this.events = []; // one-off effects for the renderer, which empties the list
  }

  toJSON() { return { ...this, events: [] }; }

  static fromJSON(data) {
    const b = revive(Battle, data);
    b.realm ??= 'vale'; // runs saved before there were realms
    b.rng = revive(Rng, data.rng);
    b.pagoda = revive(Pagoda, data.pagoda);
    b.ring = revive(CharmRing, data.ring);
    b.waves = revive(Waves, data.waves);
    b.spirits = SpiritCircle.fromJSON(data.spirits);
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
    this.pagoda.mend(dt);
    this.bellIn = Math.max(0, this.bellIn - dt);
    if (this.bellNeeded) this.castBell();
    this.spirits.tick(this, dt);
    this.moveEnemies(dt);
    this.cast(dt);
    this.moveBolts(dt);
    this.enemies = this.enemies.filter(e => e.alive);
    if (this.pagoda.fallen) { this.over = true; this.emit({ t: 'fall' }); }
  }

  nextWave() {
    if (this.wave > 0) {
      this.pagoda.ki += this.pagoda.stat('tribute');
      this.earnJade(waveJade(this.wave));
      if (isDraftWave(this.wave)) this.draft = Draft.deal(this.ring, this.rng);
    }
    this.waves.begin(this.rng);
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
      this.enemies.push(Enemy.spawn(this.nextId++, kind, this.wave, x - (y / d) * side, y + (x / d) * side, this.realm));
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
      if (!e.alive || !e.advance(dt)) continue;
      const blocked = this.spirits.here('genbu');
      if (!blocked) this.pagoda.takeHit(e.dmg);
      this.emit({ t: blocked ? 'blocked' : 'struck', x: e.x, y: e.y, ranged: e.type.reach > 0 });
      if (thorns) this.damage(e, e.max * thorns * (e.isBoss ? 0.3 : 1), 'bolt');
      if (e.type.crash && e.alive) { e.hp = 0; this.emit({ t: 'die', x: e.x, y: e.y, kind: e.kind }); }
    }
  }

  cast(dt) {
    this.castIn -= dt;
    if (this.castIn > 0) return;
    const target = this.closestTo(0, 0, this.pagoda.stat('range'));
    if (!target) { this.castIn = 0; return; }
    this.bolts.push(new Bolt(this.ring.draw(), target.id));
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
      if (foe) this.land(bolt, foe);
    }
    this.bolts = this.bolts.filter(b => !b.done);
  }

  land(bolt, foe) {
    const crit = this.rng.next() < this.pagoda.stat('crit');
    const link = bolt.link ? this.linkFor(bolt) : null, force = link ? this.ring.force(link) * this.pagoda.lore('seals') : 1;
    const base = this.pagoda.stat('damage') * (crit ? this.pagoda.stat('critPow') : 1);
    const damage = base * (link?.boost(force) ?? 1);
    this.damage(foe, damage, crit ? 'crit' : 'bolt');
    ELEMENTS[bolt.element].strike(this, foe, damage, this.ring.strength(bolt.element));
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

  damage(foe, amount, how) {
    if (!foe.alive) return;
    const dealt = foe.hurt(amount, how);
    if (how !== 'burn') this.emit({ t: 'hit', x: foe.x, y: foe.y, n: dealt, how });
    if (foe.rise()) this.emit({ t: 'rise', x: foe.x, y: foe.y });
    if (foe.alive) return;
    this.stats.kills++;
    this.pagoda.ki += foe.type.ki * this.pagoda.stat('bounty');
    if (foe.isBoss) this.earnJade(waveJade(this.wave) * 1.5);
    this.emit({ t: 'die', x: foe.x, y: foe.y, kind: foe.kind });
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
    const r = this.pagoda.stat('range');
    this.emit({ t: 'bell', r });
    for (const e of this.foesNear(0, 0, r)) {
      this.damage(e, this.pagoda.stat('damage') * 4, 'react');
      e.push(e.isBoss ? 15 : 60);
    }
    return true;
  }

  chooseDraft(index) {
    const gift = this.draft?.options[index];
    if (!gift) return null;
    this.draft.apply(index, this);
    this.draft = null;
    return gift;
  }

  autoDraft() { return this.chooseDraft(this.draft.suggest(this.ring)); }
}
