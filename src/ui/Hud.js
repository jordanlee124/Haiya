import { BOONS, NOVA_COOLDOWN } from '../data.js';
import { ELEMENTS } from '../battle/Element.js';
import { REACTIONS } from '../battle/Reaction.js';
import { runeSvg } from './art.js';
import { fmt } from './format.js';

const $ = id => document.getElementById(id);

// Everything laid over the battlefield: bars, speed, nova, and the full-stage dialogs.
export class Hud {
  constructor(game) {
    this.game = game;
    this.shownDraft = null;
    $('begin').addEventListener('click', () => game.begin());
    $('speed').addEventListener('click', () => game.cycleSpeed());
    $('pause').addEventListener('click', () => game.setPaused(true));
    $('resume').addEventListener('click', () => game.setPaused(false));
    $('retreat').addEventListener('click', () => game.endRun());
    $('nova').addEventListener('click', () => game.nova());
    $('options').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) game.chooseDraft(Number(b.dataset.i));
    });
    for (const id of ['auto', 'auto2']) $(id).addEventListener('change', e => game.setAutoDraft(e.target.checked));
    addEventListener('keydown', e => this.key(e));
  }

  key(e) {
    const { game } = this;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !game.battle) return;
    if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); game.nova(); }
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
  showHome(last, sanctum) {
    $('homeText').textContent = last
      ? `The spire stood until wave ${last.wave}${last.record && sanctum.runs > 1 ? ', your best yet' : ''}. You gathered ${fmt(last.embers)} embers. Spend them on upgrades that last.`
      : sanctum.runs
        ? `Your best is wave ${sanctum.bestWave}. Spend embers on upgrades that last, then try again.`
        : 'Hold the spire against endless waves. When it falls, the embers you gathered make the next one stronger.';
  }

  describe({ kind, id }, ring) {
    if (kind === 'boon') return { icon: '', name: BOONS[id].name, does: BOONS[id].does };
    const el = ELEMENTS[id];
    if (kind === 'empower') return { icon: runeSvg(id), name: `Stronger ${id}`, does: `+30% to ${id} effects and its reactions` };
    const fresh = REACTIONS.find(r => r.pair.includes(id) && r.pair.some(p => p !== id && ring.count(p)));
    return { icon: runeSvg(id), name: `${el.name} rune`, does: ring.count(id) || !fresh ? el.does : `${el.does}. ${fresh.name} with ${fresh.pair.find(p => p !== id)}` };
  }

  update() {
    const { battle, paused, speed, autoDraft } = this.game;
    $('home').hidden = !!battle;
    $('top').hidden = $('nova').hidden = !battle;
    $('paused').hidden = !battle || !paused;
    $('draft').hidden = !battle?.draft || paused;
    $('auto').checked = $('auto2').checked = autoDraft;
    if (!battle) { this.shownDraft = null; return; }

    const max = battle.spire.stat('health');
    $('wave').textContent = `Wave ${Math.max(1, battle.wave)}`;
    $('waveBar').style.transform = `scaleX(${battle.waves.progress})`;
    $('hpBar').style.transform = `scaleX(${Math.max(0, battle.spire.hp / max)})`;
    $('hpText').textContent = `${fmt(Math.ceil(battle.spire.hp))} / ${fmt(Math.ceil(max))}`;
    $('speed').textContent = `${speed}×`;
    $('novaFill').style.transform = `scaleY(${1 - battle.novaIn / NOVA_COOLDOWN})`;
    $('novaText').textContent = battle.novaIn > 0 ? Math.ceil(battle.novaIn) : 'Nova';
    $('nova').disabled = battle.novaIn > 0;

    if (battle.draft !== this.shownDraft) {
      this.shownDraft = battle.draft;
      if (battle.draft) $('options').innerHTML = battle.draft.options.map((o, i) => {
        const { icon, name, does } = this.describe(o, battle.ring);
        return `<button id="option-${i}" data-i="${i}">${icon}<b>${name}</b><span>${does}</span></button>`;
      }).join('');
    }
  }
}
