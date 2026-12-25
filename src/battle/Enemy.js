import { ENEMIES, TOWER_RADIUS, enemyHp, enemyDmg } from '../data.js';

const MARK_SECONDS = 4;

// One class for every foe. What makes a kappa a kappa is its row in ENEMIES.
export class Enemy {
  static spawn(id, kind, wave, x, y) {
    const hp = enemyHp(wave) * ENEMIES[kind].hp;
    return Object.assign(new Enemy(), {
      id, kind, x, y, hp, max: hp, dmg: enemyDmg(wave) * ENEMIES[kind].dmg, hitIn: 0.5,
      element: null, markT: 0, burn: 0, burnT: 0, slowT: 0, frozenT: 0,
    });
  }

  get type() { return ENEMIES[this.kind]; }
  get isBoss() { return this.kind === 'boss'; }
  get alive() { return this.hp > 0; }
  get distance() { return Math.hypot(this.x, this.y); }
  get frozen() { return this.frozenT > 0; }
  get slowed() { return this.slowT > 0; }
  get mark() { return this.markT > 0 ? this.element : null; }

  setMark(element) { this.element = element; this.markT = element ? MARK_SECONDS : 0; }
  ignite(perSecond, seconds) { this.burn = Math.max(this.burn, perSecond); this.burnT = seconds; }
  slow(seconds) { this.slowT = Math.max(this.slowT, seconds); }
  freeze(seconds) { this.frozenT = Math.max(this.frozenT, seconds); }

  // Returns the damage dealt.
  hurt(amount) {
    const dealt = this.frozen ? amount * 1.3 : amount;
    this.hp -= dealt;
    return dealt;
  }

  push(distance) {
    const d = this.distance || 1;
    this.x += (this.x / d) * distance;
    this.y += (this.y / d) * distance;
  }

  // Walks towards the pagoda. Returns true on the ticks when it lands a blow.
  advance(dt) {
    this.markT -= dt;
    this.slowT -= dt;
    if (this.frozen) { this.frozenT -= dt; return false; }
    const gap = this.distance - (TOWER_RADIUS + this.type.size + this.type.reach);
    if (gap > 0) {
      this.push(-Math.min(gap, this.type.speed * (this.slowed ? 0.65 : 1) * dt));
      return false;
    }
    this.hitIn -= dt;
    if (this.hitIn > 0) return false;
    this.hitIn = 1;
    return true;
  }
}
