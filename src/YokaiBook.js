import { REALMS, UPGRADES, relicsFor } from './data.js';
import { YOKAI, STAMPS_AT, STAMP_JADE, VOWS, VOW_JADE, ROOFS, PAGE_STAMPS } from './yokai.js';

const whole = n => (Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
export const PAGES = Object.keys(REALMS);
export const TOP_STAMPS = STAMP_JADE.length;
const kindsOn = page => Object.keys(YOKAI).filter(kind => YOKAI[kind].page === page);

// The record of every yokai beaten, kept between runs. It fills itself in while a battle goes on.
// Stamps pay a little jade once, and whole pages bring a new look for the pagoda.
export class YokaiBook {
  constructor(shrine, saved) {
    const data = saved ?? {};
    this.shrine = shrine;
    this.beaten = this.tidy(data.beaten ?? this.remembered(), Infinity);
    this.stamps = this.tidy(data.stamps, TOP_STAMPS);
    this.vows = PAGES.filter(page => Array.isArray(data.vows) && data.vows.includes(page));
    this.unseen = whole(data.unseen); // stamps the player has not looked at yet
    this.roof = this.hasRoof(data.roof) ? data.roof : 'indigo';
  }

  toJSON() {
    const { beaten, stamps, vows, unseen, roof } = this;
    return { beaten, stamps, vows, unseen, roof };
  }

  tidy(counts, max) {
    return Object.fromEntries(Object.keys(YOKAI).map(kind => [kind, Math.min(max, whole(counts?.[kind]))]).filter(([, n]) => n));
  }

  // Players from before the book have met every yokai up to their best wave in each realm.
  remembered() {
    const beaten = {};
    for (const [realm, { foes, boss }] of Object.entries(REALMS)) {
      const best = this.shrine.best(realm);
      for (const [kind, from] of Object.entries(foes)) if (from < best) beaten[kind] = 1;
      beaten[boss] = relicsFor(best);
    }
    return beaten;
  }

  count(kind) { return this.beaten[kind] || 0; }
  stampsOf(kind) { return this.stamps[kind] || 0; }
  needs(kind) { return STAMPS_AT[Object.values(REALMS).some(r => r.boss === kind) ? 'boss' : 'foe']; }
  kept(page) { return this.vows.includes(page); }

  get total() { return Object.values(this.stamps).reduce((a, b) => a + b, 0) + this.vows.length; }
  get most() { return Object.keys(YOKAI).length * TOP_STAMPS + PAGES.length; }

  // What a page has of what it takes to be whole.
  progress(page) {
    const kinds = kindsOn(page);
    return {
      done: kinds.reduce((sum, kind) => sum + Math.min(PAGE_STAMPS, this.stampsOf(kind)), 0) + this.kept(page),
      of: kinds.length * PAGE_STAMPS + 1,
    };
  }

  hasRoof(id) {
    if (!Object.hasOwn(ROOFS, id ?? '')) return false;
    const { page } = ROOFS[id];
    if (!page) return true;
    if (page === 'all') return this.total === this.most;
    const { done, of } = this.progress(page);
    return done === of;
  }
  get roofs() { return Object.keys(ROOFS).filter(id => this.hasRoof(id)); }
  wear(roof) { if (this.hasRoof(roof)) this.roof = roof; }

  // Writes down what has happened in a battle since the last time, and pays for new stamps.
  // Returns what is new.
  record(battle) {
    const news = { met: [], vows: [], roofs: [], stamps: 0, jade: 0 }, roofs = this.roofs;
    if (battle.trial) return news; // a festival trial leaves every record alone
    const pay = (page, jade) => { news.stamps++; news.jade += jade * REALMS[page].jade; };
    for (const [kind, { page }] of Object.entries(YOKAI)) {
      const more = whole(battle.felled?.[kind]);
      if (more) {
        if (!this.count(kind)) news.met.push(kind);
        this.beaten[kind] = this.count(kind) + more;
      }
      while (this.stampsOf(kind) < TOP_STAMPS && this.count(kind) >= this.needs(kind)[this.stampsOf(kind)]) {
        pay(page, STAMP_JADE[this.stampsOf(kind)]);
        this.stamps[kind] = this.stampsOf(kind) + 1;
      }
    }
    battle.felled = {};
    const page = battle.realm;
    if (!this.kept(page) && battle.wave >= VOWS[page].wave && this.keeping(battle)) {
      this.vows.push(page);
      news.vows.push(page);
      pay(page, VOW_JADE);
    }
    this.shrine.jade += Math.floor(news.jade);
    this.unseen += news.stamps;
    if (news.stamps) news.roofs = this.roofs.filter(id => !roofs.includes(id));
    return news;
  }

  // Whether a run has not yet broken the vow of its realm.
  keeping(battle) {
    return !Object.keys(battle.pagoda.bought).some(id => UPGRADES[id]?.tab === VOWS[battle.realm].without);
  }

  // The next stamps for yokai the player can meet now, nearest first.
  goals(most = 3) {
    return Object.keys(YOKAI)
      .filter(kind => this.count(kind) && this.stampsOf(kind) < TOP_STAMPS)
      .map(kind => ({ kind, have: this.count(kind), need: this.needs(kind)[this.stampsOf(kind)] }))
      .sort((a, b) => b.have / b.need - a.have / a.need)
      .slice(0, most);
  }

  // Yokai by page, in the order they are listed.
  kinds(page) { return kindsOn(page); }
}
