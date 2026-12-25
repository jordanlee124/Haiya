import { RESEARCH, SCRIBES } from './data.js';

const MINUTE = 60000;

// Long studies that run on the real clock, so they carry on while the game is closed.
// Times are in milliseconds since 1970. Every method that needs the time is given it.
export class Research {
  constructor(data = {}) {
    this.levels = { ...data.levels };
    this.studies = (data.studies ?? []).filter(s => RESEARCH[s.id] && s.until >= s.from);
    this.news = (data.news ?? []).filter(id => RESEARCH[id]); // finished, not yet seen by the player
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
    const paid = this.cost(id);
    shrine.jade -= paid;
    this.studies.push({ id, paid, from: now, until: now + this.duration(id) });
    return true;
  }

  // Gives the jade back. The time already spent is lost.
  stop(id, shrine) {
    const study = this.study(id);
    if (!study) return false;
    shrine.jade += study.paid ?? 0;
    this.studies = this.studies.filter(s => s !== study);
    return true;
  }

  // Finishes every study whose time has come. Returns their ids.
  settle(now) {
    for (const s of this.studies) {
      if (now >= s.from) continue;
      // The device clock was set back. Start the wait again rather than make it longer.
      s.until += now - s.from;
      s.from = now;
    }
    const done = this.studies.filter(s => now >= s.until).map(s => s.id);
    if (!done.length) return done;
    this.studies = this.studies.filter(s => now < s.until);
    for (const id of done) this.levels[id] = this.level(id) + 1;
    this.news.push(...done);
    return done;
  }

  // Milliseconds until the next study finishes, or null.
  nextIn(now) { return this.studies.length ? Math.min(...this.studies.map(s => s.until)) - now : null; }
}
