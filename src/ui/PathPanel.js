import { PATH_LIMIT } from '../data.js';
import { PATHS } from '../battle/Path.js';
import { pathSvg } from './pathArt.js';
import { fmt } from './format.js';

const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The Paths tab, open during a run. Paths are bought with ki like any other upgrade.
export class PathPanel {
  constructor(game) {
    this.game = game;
    this.group = document.createElement('div');
    this.group.className = 'group';
    this.group.id = 'pathGroup';
    this.group.dataset.tab = 'paths';
    this.group.innerHTML = `<h3>Paths</h3><p id="pathHint"></p>${Object.values(PATHS).map(p => `<button id="path-${p.id}" data-path="${p.id}">${pathSvg(p.id)}
      <span class="name">${p.name}<span class="pips" role="img">${p.steps.map(() => '<i></i>').join('')}</span></span><span class="cost"></span><span class="does"></span></button>`).join('')}`;
    this.group.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.purchase(b); });
    $('list').querySelector('[data-tab=attack]').after(this.group); // wide screens show every group, basics first
  }

  purchase(button) {
    const { battle, sound } = this.game;
    if (!battle?.paths.buy(button.dataset.path, battle.pagoda)) return;
    sound.play('gift');
    this.game.save();
    this.game.refresh();
  }

  update() {
    const { battle, panel } = this.game, tab = $('pathTab');
    this.group.hidden = tab.hidden = !battle;
    if (!battle) { if (tab.getAttribute('aria-selected') === 'true') panel.openTab('attack'); return; }
    const { paths, pagoda } = battle, left = PATH_LIMIT - Object.keys(paths.walked).length;
    tab.classList.toggle('news', Object.keys(PATHS).some(id => paths.canBuy(id, pagoda)));
    $('pathHint').hidden = !left;
    setText($('pathHint'), left === PATH_LIMIT ? `Each path changes how the pagoda fights. Pick ${left} for this run.` : `You can pick ${left} more for this run.`);
    for (const b of this.group.querySelectorAll('button')) {
      const { path: id } = b.dataset, step = paths.step(id), { steps, suits } = PATHS[id], maxed = paths.maxed(id);
      b.hidden = paths.closed(id);
      b.disabled = !paths.canBuy(id, pagoda);
      const pips = b.querySelector('.pips');
      [...pips.children].forEach((pip, i) => pip.classList.toggle('on', i < step));
      pips.setAttribute('aria-label', `step ${step} of ${steps.length}`);
      setText(b.querySelector('.cost'), maxed ? 'Complete' : `${fmt(paths.cost(id))} ki`);
      setText(b.querySelector('.does'), maxed ? `Good for ${suits}.` : step ? `Next: ${steps[step].does}.` : `${steps[0].does}. Good for ${suits}.`);
    }
  }
}
