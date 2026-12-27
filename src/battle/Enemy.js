import { ENEMIES, REALMS, TOWER_RADIUS, enemyHp, enemyDmg } from '../data.js';

const HOP_EVERY = 0.9, HOP_LASTS = 0.55; // seconds

// One class for every foe. What makes a kappa a kappa is its row in ENEMIES.
export class Enemy {
  static spawn(id, kind, wave, x, y, realm = 'vale') {
    const type = ENEMIES[kind], land = REALMS[realm], hp = enemyHp(wave) * type.hp * land.hp;
    return Object.assign(new Enemy(), {
      id, kind, x, y, hp, max: hp, dmg: enemyDmg(wave) * type.dmg * land.dmg, hitIn: 0.5,
      burn: 0, burnT: 0, slowT: 0, frozenT: 0,
      ...(type.guard && { guard: type.guard }), ...(type.hops && { hopT: 0 }), ...(type.calls && { callIn: 3 }),
    });
  }

  get type() { return ENEMIES[this.kind]; }
  get isBoss() { return !!this.type.boss; }
  get alive() { return this.hp > 0; }
  get distance() { return Math.hypot(this.x, this.y); }
  get frozen() { return this.frozenT > 0; }
  get slowed() { return this.slowT > 0; }

  // 1 at full health, more as a raging boss weakens.
  get fury() { return 1 + (this.type.rage ?? 0) * (1 - Math.max(0, this.hp) / this.max); }
  // How far through a jump it is, from 0 to 1. It stands still for the rest of the time.
  get hop() { return Math.min(1, ((this.hopT ?? 0) % HOP_EVERY) / HOP_LASTS); }

  ignite(perSecond, seconds) { this.burn = Math.max(this.burn, perSecond); this.burnT = seconds; }
  slow(seconds) { if (!this.type.free) this.slowT = Math.max(this.slowT, seconds); }
  freeze(seconds) { if (!this.type.free) this.frozenT = Math.max(this.frozenT, seconds); }

  // Returns the damage dealt. Only Shatter gets through a stone hide in full.
  hurt(amount, how) {
    if (this.guard > 0 && how !== 'burn') { this.guard--; return 0; }
    let dealt = this.frozen ? amount * 1.3 : amount;
    if (this.type.hide && how !== 'shatter') dealt *= 1 - this.type.hide;
    this.hp -= dealt;
    return dealt;
  }

  // Some fallen foes get up once more. Returns whether this one did.
  rise() {
    const share = this.rises ?? this.type.rises;
    if (this.alive || !share || this.risen) return false;
    this.risen = true;
    this.hp = this.max * share;
    return true;
  }

  push(distance) {
    const d = this.distance || 1;
    this.x += (this.x / d) * distance;
    this.y += (this.y / d) * distance;
  }

  // Walks towards the pagoda. Returns true on the ticks when it lands a blow.
  // pace: a share of its usual walking speed.
  advance(dt, pace = 1) {
    this.slowT -= dt;
    if (this.frozen) { this.frozenT -= dt; return false; }
    const gap = this.distance - (TOWER_RADIUS + this.type.size + this.type.reach);
    if (gap > 0) {
      this.push(-Math.min(gap, this.type.speed * pace * this.pace(dt) * dt));
      return false;
    }
    this.hitIn -= dt;
    if (this.hitIn > 0) return false;
    this.hitIn = 1 / this.fury;
    return true;
  }

  // What multiplies its walking speed at this moment.
  pace(dt) {
    const pace = (this.slowed ? 0.65 : 1) * this.fury * (this.swift ?? 1);
    if (!this.type.hops) return pace;
    this.hopT += dt;
    return this.hop < 1 ? pace * (HOP_EVERY / HOP_LASTS) : 0;
  }
}
