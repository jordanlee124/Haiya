import { BOONS, REALMS } from '../data.js';
import { ELEMENTS } from '../battle/Element.js';
import { REACTIONS } from '../battle/Link.js';
import { charmSvg } from './art.js';
import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);

// Everything laid over the battlefield: bars, speed, and the full-stage dialogs.
export class Hud {
  constructor(game) {
    this.game = game;
    this.shownDraft = null;
    $('begin').addEventListener('click', () => game.begin());
    $('speed').addEventListener('click', () => this.openSpeeds($('speeds').hidden));
    $('speeds').addEventListener('click', e => { if (e.target.dataset.speed) { game.setSpeed(Number(e.target.dataset.speed)); this.openSpeeds(false); } });
    $('field').addEventListener('click', () => this.openSpeeds(false));
    $('pause').addEventListener('click', () => game.setPaused(true));
    $('resume').addEventListener('click', () => game.setPaused(false));
    $('retreat').addEventListener('click', () => game.endRun());
    $('sound').addEventListener('click', () => game.toggleSound());
    $('options').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) game.chooseDraft(Number(b.dataset.i));
    });
    $('pick').addEventListener('change', e => game.setAutoDraft(!e.target.checked));
    addEventListener('keydown', e => this.key(e));
  }

  key(e) {
    const { game } = this;
    if (document.querySelector('dialog[open]')) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !game.battle) return;
    if (e.key === 'p' || e.key === 'Escape') game.setPaused(!game.paused);
    if (game.battle.draft && '123'.includes(e.key)) game.chooseDraft(Number(e.key) - 1);
  }

  openSpeeds(open) { $('speeds').hidden = !open; $('speed').setAttribute('aria-expanded', open); }

  giftText({ kind, id }) {
    const { name, does } = this.describe({ kind, id }, this.game.battle.ring);
    return kind === 'charm' ? `Gift: ${name}` : `Gift: ${name}, ${does}`;
  }

  toast(text) {
    $('toast').textContent = text;
    $('toast').classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4000);
  }

  // last: the result of the run that just ended, if any.
  showHome(last, shrine) {
    $('homeText').textContent = last?.text ? last.text : last
      ? `The pagoda stood until wave ${last.wave}${last.record && shrine.runs > 1 ? ', your best yet' : ''}. You gathered ${fmt(last.jade)} jade.${last.relics ? ` The fallen boss left ${last.relics === 1 ? 'a relic' : `${last.relics} relics`}: +20% damage and health for good.` : ' Spend it on upgrades that last.'}${last.coins ? ` Bosses left ${last.coins} coin${last.coins === 1 ? '' : 's'} for omamori.` : ''}${last.opened ? ` The way to ${REALMS[last.opened].name} is open.` : ''}`
      : shrine.runs
        ? 'Spend jade on upgrades that last, then try again.'
        : 'Hold the pagoda against endless waves. When it falls, the jade you gathered makes the next one stronger.';
    const perHour = Math.floor(shrine.vigilPerHour);
    $('vigilText').textContent = perHour ? `While you are away it gathers ${fmt(perHour)} jade an hour, for up to ${fmtTime(shrine.vigilSeconds * 1000)}.` : '';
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
    $('top').hidden = !battle;
    $('paused').hidden = !battle || !paused;
    $('draft').hidden = !battle?.draft || paused;
    $('sound').classList.toggle('off', sound.muted);
    $('sound').setAttribute('aria-pressed', !sound.muted);
    $('pick').checked = !autoDraft;
    if (!battle) { this.shownDraft = null; return; }

    const max = battle.pagoda.stat('health');
    $('wave').textContent = `Wave ${Math.max(1, battle.wave)}`;
    $('waveBar').style.transform = `scaleX(${battle.waves.progress})`;
    $('hpBar').style.transform = `scaleX(${Math.max(0, battle.pagoda.hp / max)})`;
    $('hpText').textContent = `${fmt(Math.ceil(battle.pagoda.hp))} / ${fmt(Math.ceil(max))}`;
    $('speed').textContent = `${speed}×`;
    for (const b of $('speeds').children) b.setAttribute('aria-pressed', Number(b.dataset.speed) === speed);

    if (battle.draft !== this.shownDraft) {
      this.shownDraft = battle.draft;
      if (battle.draft) $('options').innerHTML = battle.draft.options.map((o, i) => {
        const { icon, name, does } = this.describe(o, battle.ring);
        return `<button id="option-${i}" data-i="${i}">${icon}<b>${name}</b><span>${does}</span></button>`;
      }).join('');
    }
  }
}
