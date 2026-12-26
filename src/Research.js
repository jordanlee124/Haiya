import { RESEARCH, SCRIBES } from './data.js';

const MINUTE = 60000;

// Long studies that run on the real clock, so they carry on while the game is closed.
// Times are in milliseconds since 1970. Every method that needs the time is given it.
export class Research {
  constructor(data = {}) {
    this.levels = { ...data.levels };
    this.studies = (data.studies ?? []).filter(s => RESEARCH[s.id] && (s.waiting || s.until >= s.from));
    this.news = (data.news ?? []).filter(id => RESEARCH[id]); // finished, not yet seen by the player
    this.carryOn = data.carryOn ?? true; // a scribe goes on to the next level, or waits for the jade
  }

  level(id) { return this.levels[id] || 0; }
  value(id) { return RESEARCH[id].value(this.level(id)); }
  maxed(id) { return this.level(id) >= RESEARCH[id].max; }
  cost(id) { return Math.ceil(RESEARCH[id].jade * RESEARCH[id].jadeGrowth ** this.level(id)); }
  duration(id) { return Math.round(RESEARCH[id].minutes * RESEARCH[id].timeGrowth ** this.level(id) * this.value('lamps') * MINUTE); }

  study(id) { return this.studies.find(s => s.id === id); }
  scribes(shrine) { return SCRIBES.filter(wave => shrine.bestWave >= wave).length; }
  hasFreeScribe(shrine) { return this.studies.length < this.scribes(shrine); }
  canStart(id, shrine) {
    return !this.maxed(id) && !this.study(id) && this.hasFreeScribe(shrine) && shrine.jade >= this.cost(id);
  }

  start(id, shrine, now) {
    if (!this.canStart(id, shrine)) return false;
    this.studies.push(this.pay(id, shrine, now));
    return true;
  }

  pay(id, shrine, now) {
    const paid = this.cost(id);
    shrine.jade -= paid;
    return { id, paid, from: now, until: now + this.duration(id) };
  }

  setCarryOn(on) {
    this.carryOn = on;
    if (!on) this.studies = this.studies.filter(s => !s.waiting);
  }

  // Gives the jade back. The time already spent is lost.
  stop(id, shrine) {
    const study = this.study(id);
    if (!study) return false;
    shrine.jade += study.paid ?? 0;
    this.studies = this.studies.filter(s => s !== study);
    return true;
  }

  // Finishes every study whose time has come, in the order they ended, and lets each scribe
  // carry on from that moment. Returns the finished ids; an id can come more than once.
  settle(now, shrine) {
    for (const s of this.running) {
      if (now >= s.from) continue;
      // The device clock was set back. Start the wait again rather than make it longer.
      s.until += now - s.from;
      s.from = now;
    }
    const finished = [];
    for (let s = this.next; s && s.until <= now; s = this.next) {
      this.levels[s.id] = this.level(s.id) + 1;
      finished.push(s.id);
      this.replace(s, this.carryOn && !this.maxed(s.id) ? this.follow(s.id, shrine, s.until) : null);
    }
    for (const s of this.studies) if (s.waiting) this.replace(s, this.follow(s.id, shrine, now));
    this.news = [...new Set([...this.news, ...finished])];
    return finished;
  }

  follow(id, shrine, at) { return shrine.jade >= this.cost(id) ? this.pay(id, shrine, at) : { id, waiting: true }; }
  replace(study, by) { this.studies = this.studies.flatMap(s => (s !== study ? [s] : by ? [by] : [])); }

  get running() { return this.studies.filter(s => !s.waiting); }
  get next() { return this.running.sort((a, b) => a.until - b.until)[0]; } // the next to finish, if any
}
