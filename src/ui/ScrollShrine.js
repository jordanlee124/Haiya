import { RESEARCH, SCRIBES } from '../data.js';
import { scribeSvg } from './scribe.js';
import { fmt, fmtTime, showStat } from './format.js';

const SURE_FOR = 3000; // milliseconds a Stop button waits for its second tap
const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The screen where scribes study scrolls. Opens over the game, in a run or between runs.
export class ScrollShrine {
  constructor(game) {
    this.game = game;
    this.dialog = $('scrolls');
    this.doors = [$('homeScrolls'), $('runScrolls')];
    this.sureUntil = 0;

    $('desks').innerHTML = SCRIBES.map((wave, i) =>
      `<div class="desk">${scribeSvg(i)}<b></b><span></span><button>Stop</button></div>`).join('');
    $('scrollList').innerHTML = Object.entries(RESEARCH).map(([id, r]) =>
      `<button id="study-${id}" data-id="${id}"><b>${r.name}</b><span class="lvl"></span><span class="gain"></span><span class="price"></span></button>`).join('');

    for (const door of this.doors) door.addEventListener('click', () => this.open());
    $('scrollsClose').addEventListener('click', () => this.dialog.close());
    $('scrollList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.start(b.dataset.id); });
    $('desks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.stop(b.dataset.id); });
    $('carryOn').addEventListener('change', e => { game.research.setCarryOn(e.target.checked); game.save(); this.update(); });
    this.dialog.addEventListener('keydown', e => e.stopPropagation()); // Escape and Space are not for the battle now
    this.dialog.addEventListener('close', () => { game.research.news = []; game.save(); this.update(); });
  }

  open() {
    this.dialog.showModal();
    $('shelf').scrollTop = 0;
    this.update();
  }

  start(id) {
    const { game } = this;
    if (!game.research.start(id, game.shrine, Date.now())) return;
    game.research.news = [];
    game.sound.play('gift');
    game.save();
    game.refresh();
  }

  // The first tap asks, the second stops.
  stop(id) {
    const { game } = this;
    if (!game.research.study(id)?.waiting && (this.sureId !== id || Date.now() > this.sureUntil)) {
      this.sureId = id;
      this.sureUntil = Date.now() + SURE_FOR;
      this.update();
      return;
    }
    this.sureId = null;
    game.research.stop(id, game.shrine);
    game.save();
    game.refresh();
  }

  update() {
    const { research, shrine, battle, sound } = this.game, now = Date.now();
    if (research.settle(now, shrine).length) { sound.play('gift'); this.game.save(); }
    this.updateDoors(research, shrine, battle, now);
    if (!this.dialog.open) return;
    $('carryOn').checked = research.carryOn;
    setText($('scrollsJade'), `${fmt(shrine.jade)} jade`);
    setText($('scrollsText'), this.advice(research, shrine, battle));
    this.updateDesks(research, shrine, now);
    this.updateShelf(research, shrine);
  }

  updateDoors(research, shrine, battle, now) {
    const [home, run] = this.doors, free = research.hasFreeScribe(shrine), { next } = research;
    const done = research.news.length && free; // a scribe who carries on needs nothing from the player
    home.hidden = run.hidden = !shrine.runs;
    if (!battle) run.hidden = true;
    const wait = next ? fmtTime(next.until - now) : '';
    setText(home.lastElementChild, done ? `${this.names(research.news)} finished` : free ? 'A scribe is free' : wait ? `Next scroll in ${wait}` : 'Waiting for jade');
    setText(run.lastElementChild, done ? 'Done' : wait || (free ? 'Free' : 'No jade'));
    for (const door of this.doors) door.classList.toggle('news', !!done);
  }

  names(ids) { return ids.length > 1 ? `${ids.length} scrolls` : RESEARCH[ids[0]].name; }

  advice(research, shrine, battle) {
    const { news } = research;
    if (news.length) return `${news.map(id => RESEARCH[id].name).join(', ')} finished.${battle ? ' Pagoda effects start with your next run.' : ''}`;
    if (!research.hasFreeScribe(shrine)) return 'Every scribe is busy. They keep working while the game is closed.';
    return 'Choose a scroll to study. Scribes keep working while the game is closed.';
  }

  updateDesks(research, shrine, now) {
    const scribes = research.scribes(shrine);
    [...$('desks').children].forEach((desk, i) => {
      const study = research.studies[i], [, name, note, stop] = desk.children;
      desk.dataset.state = study?.waiting ? 'waiting' : study ? 'busy' : i < scribes ? 'free' : 'away';
      setText(name, study ? RESEARCH[study.id].name : i < scribes ? 'Free' : 'Not here yet');
      setText(note, study?.waiting ? `Needs ${fmt(research.cost(study.id))} jade` : study ? fmtTime(study.until - now) : i < scribes ? 'Resting' : `Reach wave ${SCRIBES[i]}`);
      if (!study) return;
      stop.dataset.id = study.id;
      desk.style.setProperty('--left', Math.min(1, Math.max(0, (study.until - now) / (study.until - study.from) || 0)));
      const sure = this.sureId === study.id && now < this.sureUntil;
      setText(stop, sure ? 'Lose progress?' : 'Stop');
      stop.setAttribute('aria-label', sure ? `Tap again to stop ${RESEARCH[study.id].name}. Jade is returned, progress is lost.` : `Stop ${RESEARCH[study.id].name}`);
    });
  }

  updateShelf(research, shrine) {
    for (const b of $('scrollList').children) {
      const { id } = b.dataset, r = RESEARCH[id], level = research.level(id), show = showStat[r.show];
      const maxed = research.maxed(id), busy = !!research.study(id);
      setText(b.children[1], `${level}/${r.max}`);
      setText(b.children[2], `${r.does} ${show(r.value(level))}${maxed ? '' : ` → ${show(r.value(level + 1))}`}`);
      setText(b.children[3], maxed ? 'Mastered' : busy ? (research.study(id).waiting ? 'Waiting for jade' : 'Being studied') : `${fmt(research.cost(id))} jade, ${fmtTime(research.duration(id))}`);
      b.setAttribute('aria-disabled', !research.canStart(id, shrine)); // not disabled, so a tapped scroll keeps the focus
      b.classList.toggle('busy', busy);
    }
  }
}
