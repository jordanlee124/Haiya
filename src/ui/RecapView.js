import { ENEMIES, UPGRADES } from '../data.js';
import { YOKAI } from '../yokai.js';
import { Recap } from '../Recap.js';
import { Hindsight } from '../Hindsight.js';
import { SPRITES } from './art.js';
import { REALM_SPRITES } from './realmArt.js';
import { paint } from './BookView.js';
import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);
const PORTRAIT = 92;      // CSS pixels
const SETTLE = 600;       // milliseconds before the buttons answer, so a tap meant for an upgrade starts nothing
const THINK = 8;          // milliseconds of replaying in each frame
const HELPERS = 3;        // upgrades named as the ones that would have helped
const percent = share => `${Math.max(1, Math.round(share * 100))}%`;
const times = n => `×${n < 10 ? n.toFixed(1) : fmt(n)}`;
const row = (name, from, share, value) => `<li><span><b>${name}</b> <small>${from}</small></span><strong>${value}</strong><i class="bar"><i style="transform:scaleX(${share})"></i></i></li>`;

// The screen after a run: what beat the player, what would have helped, and what did the work.
export class RecapView {
  constructor(game) {
    this.game = game;
    this.dialog = $('recap');
    this.hindsight = new Hindsight();
    this.told = true; // whether the replays are done and shown

    $('recapOpen').addEventListener('click', () => this.show());
    $('recapClose').addEventListener('click', () => { if (this.settled) this.dialog.close(); });
    $('recapAgain').addEventListener('click', () => { if (this.settled) { this.dialog.close(); game.begin(); } });
    this.dialog.addEventListener('keydown', e => e.stopPropagation()); // Escape closes this, and nothing behind it
  }

  get settled() { return performance.now() - this.shownAt > SETTLE; }

  watch(battle) { this.hindsight.watch(battle); }

  // A new run, or another save: what was seen of the last one no longer counts.
  forget() {
    this.hindsight.forget();
    this.told = true;
    $('recapOpen').hidden = true;
    this.dialog.close();
  }

  // Called with the battle that just ended, before it is let go.
  tell(battle) {
    const recap = new Recap(battle);
    if (recap.empty) return;
    this.told = !recap.fell;
    if (recap.fell) this.hindsight.ask();
    $('recapHelp').hidden = !recap.fell;
    $('recapHelpList').innerHTML = '';
    $('recapHelpText').textContent = 'Playing your last waves again…';
    this.writeHead(recap);
    $('recapDamage').innerHTML = recap.damage.map(d => row(d.name, d.from, d.share, percent(d.share))).join('');
    this.writeUpgrades(recap);
    $('recapAgain').hidden = recap.trial;
    $('recapOpen').hidden = false;
    this.show();
  }

  show() {
    this.shownAt = performance.now();
    if (!this.dialog.open) this.dialog.showModal();
    $('recapBody').scrollTop = 0;
  }

  writeHead({ culprit, wave, seconds, jade, trial }) {
    const about = culprit && YOKAI[culprit.kind], face = $('recapFace');
    face.hidden = !about;
    if (about) paint(face, PORTRAIT, PORTRAIT, SPRITES[culprit.kind] ?? REALM_SPRITES[culprit.kind], ENEMIES[culprit.kind].boss ? 1 : 1.4, PORTRAIT - 10);
    $('recapTitle').textContent = about ? `${about.name} broke through` : `You held until wave ${wave}`;
    $('recapFacts').textContent = [`Wave ${wave}`, fmtTime(seconds * 1000), !trial && `${fmt(jade)} jade`].filter(Boolean).join(', ');
    $('recapWhy').textContent = about ? `Did ${percent(culprit.share)} of the damage in your last two waves. ${about.trait}.` : '';
  }

  writeUpgrades({ gains, held, ki }) {
    const lines = {
      Attack: [`bolt damage ${times(gains.damage)}`, `casting speed ${times(gains.speed)}`, `critical hits ${times(gains.crit)}`],
      Defence: [`health ${times(gains.health)}`, `walls stopped ${fmt(held.armour ?? 0)} damage`, `repairs mended ${fmt(held.regen ?? 0)}`],
      Fortune: [`${fmt(ki.bounty ?? 0)} ki from kills`, `${fmt(ki.tribute ?? 0)} from waves`],
    };
    $('recapUpgrades').innerHTML = Object.entries(lines).map(([tab, facts]) => `<dt>${tab}</dt><dd>${facts.join(', ')}</dd>`).join('');
  }

  // Called every frame. Works on the replays while nothing else is going on.
  think() {
    if (this.told || this.game.battle) return;
    this.hindsight.think(THINK);
    if (!this.hindsight.done) return;
    this.told = true;
    const best = this.hindsight.answer.slice(0, HELPERS);
    $('recapHelpList').innerHTML = best.map(({ id, waves }) =>
      row(UPGRADES[id].name, UPGRADES[id].tab, waves / best[0].waves, `+${waves.toFixed(1)} waves`)).join('');
    $('recapHelpText').textContent = best.length
      ? 'Your last waves played again, with a quarter more ki in that one upgrade.'
      : 'No single upgrade would have held them off much longer.';
  }
}
