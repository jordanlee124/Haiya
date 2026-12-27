import { FESTIVALS, KEEPSAKES, TRIAL_GOALS } from '../festivals.js';
import { dayOf, festivalOn, untilTomorrow } from '../Festival.js';
import { keepsakePicture } from './keepsakeArt.js';
import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const lanterns = n => `${n} lantern${n === 1 ? '' : 's'}`;
const lamp = '<svg viewBox="0 0 24 32" aria-hidden="true"><path class="cap" d="M8 3h8v4H8zM8 25h8v4H8z"/><ellipse class="paper" cx="12" cy="16" rx="10" ry="10"/><path class="ribs" d="M3 12h18M2 16h20M3 20h18"/></svg>';
const lamps = () => TRIAL_GOALS.map(goal => `<span class="lamp" data-goal="${goal}">${lamp}<b>${goal}</b></span>`).join('');
const light = (box, reached) => { for (const el of box.children) el.classList.toggle('lit', reached(Number(el.dataset.goal))); };

// The festival screen between runs, and the row of goals above a trial.
export class FestivalStall {
  constructor(game) {
    this.game = game;
    this.dialog = $('festival');
    this.seen = null; // lanterns lit so far in this trial
    $('festivalDoor').addEventListener('click', () => this.open());
    $('festivalClose').addEventListener('click', () => this.dialog.close());
    $('festivalBegin').addEventListener('click', () => { this.dialog.close(); game.beginTrial(); });
    $('festivalGoals').innerHTML = lamps();
    $('trialGoals').innerHTML = lamps();
    for (const [id, k] of Object.entries(KEEPSAKES)) {
      const b = document.createElement('button');
      b.id = `keepsake-${id}`;
      b.dataset.id = id;
      b.innerHTML = `<b>${k.name}</b><span>${k.does}</span><i></i>`;
      b.prepend(keepsakePicture(id));
      $('keepsakes').append(b);
    }
    $('keepsakes').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) this.toggle(b.dataset.id); });
    this.dialog.addEventListener('keydown', e => e.stopPropagation()); // Escape closes this, and nothing behind it
  }

  open() { this.dialog.showModal(); $('festivalBody').scrollTop = 0; this.update(); }

  toggle(id) {
    const { game } = this;
    if (!game.festival.keepsakes.includes(id)) return;
    game.festival.toggle(id);
    game.sound.play('swap');
    game.save();
    this.update();
  }

  // What the home screen says after a trial.
  report({ trial, wave, lit, jade, record, brought }) {
    const won = lit ? `You lit ${lanterns(lit)} and got ${fmt(jade)} jade.` : `Reach wave ${TRIAL_GOALS[0]} to light the first lantern.`;
    const fresh = brought.length ? ` New keepsake: ${brought.map(id => KEEPSAKES[id].name.toLowerCase()).join(', ')}.` : '';
    return `${FESTIVALS[trial].name}: wave ${wave}${record ? ', your best there' : ''}. ${won}${fresh}`;
  }

  // Says so when a lantern lights up.
  cheer(wave) {
    const lit = TRIAL_GOALS.filter(goal => wave >= goal).length;
    if (lit > (this.seen ?? lit)) { this.game.hud.toast(`Wave ${TRIAL_GOALS[lit - 1]}: a lantern is lit`); this.game.sound.play('gift'); }
    this.seen = lit;
  }

  update() {
    const { festival, battle } = this.game, day = dayOf(), today = festivalOn(day), ready = festival.isReady(day), trial = battle?.trial;
    $('trialBar').hidden = !trial;
    if (trial) {
      setText($('trialName'), FESTIVALS[trial.id].name);
      light($('trialGoals'), goal => battle.wave >= goal);
      this.cheer(battle.wave);
    } else this.seen = null;
    setText($('retreat'), trial ? "End today's trial" : 'Retreat and keep jade');
    const door = $('festivalDoor');
    door.hidden = !festival.isOpen;
    door.classList.toggle('news', ready);
    setText(door.lastElementChild, ready ? FESTIVALS[today].name : `Next in ${fmtTime(untilTomorrow())}`);
    if (battle || !this.dialog.open) return;

    const rule = FESTIVALS[today];
    setText($('festivalKanji'), rule.kanji);
    setText($('festivalName'), rule.name);
    setText($('festivalRule'), rule.says);
    setText($('festivalPay'), ready
      ? `One try today, with a pagoda lent by the shrine. Each lantern also brings ${fmt(festival.jadePerLantern)} jade.`
      : `Done for today. Tomorrow: ${FESTIVALS[festivalOn(day + 1)].name}, in ${fmtTime(untilTomorrow())}.`);
    light($('festivalGoals'), goal => !ready && TRIAL_GOALS.indexOf(goal) < festival.lit);
    const best = festival.bests[today];
    setText($('festivalBest'), best ? `Best at this festival: wave ${best}` : '');
    $('festivalBegin').hidden = !ready;
    setText($('festivalLanterns'), lanterns(festival.lanterns));
    for (const b of $('keepsakes').children) {
      const { id } = b.dataset, own = festival.keepsakes.includes(id), out = festival.shown.includes(id);
      b.classList.toggle('missing', !own);
      b.classList.toggle('out', out);
      b.setAttribute('aria-disabled', !own);
      b.setAttribute('aria-pressed', out);
      setText(b.lastElementChild, own ? (out ? 'Shown' : 'Hidden') : `${festival.lanterns} of ${KEEPSAKES[id].lanterns} lanterns`);
    }
  }
}
