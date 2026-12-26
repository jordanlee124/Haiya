import { SPIRITS } from '../battle/Spirit.js';
import { LINK_NAMES } from '../battle/Link.js';
import { LINK_COLOURS } from './art.js';
import { portrait } from './spiritArt.js';
import { howToCharge } from './SpiritHud.js';
import { fmt } from './format.js';

const $ = id => document.getElementById(id);

// The Spirits tab, where guardians are awakened and raised between runs.
export class SpiritPanel {
  constructor(game) {
    this.game = game;
    this.group = document.createElement('div');
    this.group.className = 'group';
    this.group.id = 'spiritGroup';
    this.group.dataset.tab = 'spirits';
    this.group.innerHTML = `<h3>Guardian spirits</h3>${Object.values(SPIRITS).map(s => `<button id="wake-${s.id}" data-spirit="${s.id}">
      <span class="name">${s.name} <small>${s.kind}</small></span><span class="cost"></span>
      <span class="does">${s.does}. Charged fastest by <b style="color:${LINK_COLOURS[s.link]}">${LINK_NAMES[s.link]}</b> (${howToCharge(s)}). <span class="grows">Each level: ${s.grows}.</span></span></button>`).join('')}`;
    for (const b of this.buttons) b.prepend(portrait(b.dataset.spirit, 52));
    this.group.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.purchase(b); });
    $('list').prepend(this.group);
  }

  get buttons() { return this.group.querySelectorAll('button'); }

  purchase(button) {
    const { game } = this;
    if (!game.grove.buy(button.dataset.spirit)) return;
    game.sound.play('gift');
    game.save();
    game.refresh();
  }

  // New players meet the guardians after their first run, when they have jade to spend.
  update() {
    const { battle, grove, shrine } = this.game, open = !battle && shrine.runs > 0, tab = $('spiritTab');
    this.group.hidden = tab.hidden = !open;
    if (!open) { if (tab.getAttribute('aria-selected') === 'true') this.game.panel.openTab('attack'); return; }
    tab.classList.toggle('news', Object.keys(SPIRITS).some(id => !grove.level(id) && grove.canBuy(id)));
    for (const b of this.buttons) {
      const { spirit: id } = b.dataset, level = grove.level(id);
      b.disabled = !grove.canBuy(id);
      b.classList.toggle('asleep', !level);
      b.querySelector('.cost').textContent = grove.maxed(id) ? 'Max' : `${level ? `Level ${level + 1}` : 'Awaken'}: ${fmt(grove.cost(id))} jade`;
    }
  }
}
