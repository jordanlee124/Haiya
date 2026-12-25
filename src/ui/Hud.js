import { BOONS, BELL_COOLDOWN } from '../data.js';
import { ELEMENTS } from '../battle/Element.js';
import { REACTIONS } from '../battle/Link.js';
import { charmSvg } from './art.js';
import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);

// Everything laid over the battlefield: bars, speed, bell, and the full-stage dialogs.
export class Hud {
  constructor(game) {
    this.game = game;
    this.shownDraft = null;
    $('begin').addEventListener('click', () => game.begin());
    $('speed').addEventListener('click', () => game.cycleSpeed());
    $('pause').addEventListener('click', () => game.setPaused(true));
    $('resume').addEventListener('click', () => game.setPaused(false));
    $('retreat').addEventListener('click', () => game.endRun());
    $('sound').addEventListener('click', () => game.toggleSound());
    $('bell').addEventListener('click', () => game.bell());
    $('options').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) game.chooseDraft(Number(b.dataset.i));
    });
    for (const id of ['auto', 'auto2']) $(id).addEventListener('change', e => game.setAutoDraft(e.target.checked));
    addEventListener('keydown', e => this.key(e));
  }

  key(e) {
    const { game } = this;
    if (document.querySelector('dialog[open]')) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !game.battle) return;
    if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); game.bell(); }
    if (e.key === 'p' || e.key === 'Escape') game.setPaused(!game.paused);
    if (game.battle.draft && '123'.includes(e.key)) game.chooseDraft(Number(e.key) - 1);
  }

  toast(text) {
    $('toast').textContent = text;
    $('toast').classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4000);
  }

  // last: the result of the run that just ended, if any.
  showHome(last, shrine) {
    $('homeText').textContent = last
      ? `The pagoda stood until wave ${last.wave}${last.record && shrine.runs > 1 ? ', your best yet' : ''}. You gathered ${fmt(last.jade)} jade.${last.relics ? ` The fallen boss left ${last.relics === 1 ? 'a relic' : `${last.relics} relics`}: +20% damage and health for good.` : ' Spend it on upgrades that last.'}`
      : shrine.runs
        ? `Your best is wave ${shrine.bestWave}. Spend jade on upgrades that last, then try again.`
        : 'Hold the pagoda against endless waves. When it falls, the jade you gathered makes the next one stronger.';
    const perHour = Math.floor(shrine.vigilPerHour);
    $('vigilText').textContent = perHour ? `While you are away it gathers ${fmt(perHour)} jade an hour, for up to ${fmtTime(shrine.vigilSeconds)}.` : '';
  }

  describe({ kind, id }, ring) {
    if (kind === 'boon') return { icon: '', name: BOONS[id].name, does: BOONS[id].does };
    const el = ELEMENTS[id];
    if (kind === 'empower') return { icon: charmSvg(id), name: `Stronger ${id}`, does: `+30% to ${id} effects and links` };
    const fresh = REACTIONS.find(r => r.pair.includes(id) && r.pair.some(p => p !== id && ring.count(p)));
    return { icon: charmSvg(id), name: `${el.name} charm`, does: ring.count(id) || !fresh ? el.does : `${el.does}. ${fresh.name} with ${fresh.pair.find(p => p !== id)}` };
  }

  update() {
    const { battle, paused, speed, autoDraft, sound } = this.game;
    $('home').hidden = !!battle;
    $('top').hidden = $('bell').hidden = !battle;
    $('paused').hidden = !battle || !paused;
    $('draft').hidden = !battle?.draft || paused;
    $('sound').classList.toggle('off', sound.muted);
    $('sound').setAttribute('aria-pressed', !sound.muted);
    $('auto').checked = $('auto2').checked = autoDraft;
    if (!battle) { this.shownDraft = null; return; }

    const max = battle.pagoda.stat('health');
    $('wave').textContent = `Wave ${Math.max(1, battle.wave)}`;
    $('bossNext').hidden = !battle.waves.bossNext;
    $('waveBar').style.transform = `scaleX(${battle.waves.progress})`;
    $('hpBar').style.transform = `scaleX(${Math.max(0, battle.pagoda.hp / max)})`;
    $('hpText').textContent = `${fmt(Math.ceil(battle.pagoda.hp))} / ${fmt(Math.ceil(max))}`;
    $('speed').textContent = `${speed}×`;
    $('bellFill').style.transform = `scaleY(${1 - battle.bellIn / BELL_COOLDOWN})`;
    $('bellText').textContent = battle.bellIn > 0 ? Math.ceil(battle.bellIn) : 'Bell';
    $('bell').disabled = battle.bellIn > 0;

    if (battle.draft !== this.shownDraft) {
      this.shownDraft = battle.draft;
      if (battle.draft) $('options').innerHTML = battle.draft.options.map((o, i) => {
        const { icon, name, does } = this.describe(o, battle.ring);
        return `<button id="option-${i}" data-i="${i}">${icon}<b>${name}</b><span>${does}</span></button>`;
      }).join('');
    }
  }
}
