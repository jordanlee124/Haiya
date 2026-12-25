import { SPIRITS } from '../battle/Spirit.js';
import { ELEMENTS } from '../battle/Element.js';
import { LINK_NAMES } from '../battle/Link.js';
import { LINK_COLOURS } from './art.js';
import { portrait } from './spiritArt.js';

const $ = id => document.getElementById(id);
const element = id => ELEMENTS[id].name.toLowerCase();

// How to charge a guardian, in terms of the ring.
export const howToCharge = ({ pair }) => (pair ? `${element(pair[0])} next to ${element(pair[1])}` : 'two the same in a row');

// The summoning buttons on the battlefield. Each wears the colour of the link that charges it.
export class SpiritHud {
  constructor(game) {
    this.game = game;
    this.key = '';
    $('spirits').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.tap(b.dataset.spirit); });
    $('autoSpirits').addEventListener('change', e => game.setAutoSpirits(e.target.checked));
  }

  tap(id) {
    const { game } = this, spirit = SPIRITS[id];
    if (!spirit || !game.battle || game.summon(id) || game.paused || game.battle.spirits.here(id)) return;
    game.hud.toast(`${spirit.name} charges when your ring makes ${LINK_NAMES[spirit.link]}: ${howToCharge(spirit)}.`);
  }

  update() {
    const { battle, grove } = this.game, awake = battle?.spirits.awake ?? [];
    $('spirits').hidden = !awake.length;
    $('autoSpiritsBox').hidden = !awake.length;
    $('autoSpirits').checked = grove.auto;
    if (awake.join() !== this.key) {
      this.key = awake.join();
      $('spirits').replaceChildren(...awake.map(id => this.button(id)));
    }
    const links = battle?.ring.links.map(l => l?.id) ?? [];
    for (const b of $('spirits').children) {
      const { spirit: id } = b.dataset, ready = battle.spirits.ready(id), here = battle.spirits.here(id), filled = battle.spirits.filled(id);
      b.classList.toggle('ready', ready);
      b.classList.toggle('here', here);
      b.classList.toggle('unlinked', !ready && !here && !links.includes(SPIRITS[id].link));
      b.style.setProperty('--filled', `${(here ? 1 : filled) * 100}%`);
      b.setAttribute('aria-label', `${SPIRITS[id].name}, ${here ? 'here now' : ready ? 'ready to summon' : `${Math.floor(filled * 100)}% charged`}`);
    }
  }

  button(id) {
    const b = document.createElement('button');
    b.id = `summon-${id}`;
    b.dataset.spirit = id;
    b.title = `${SPIRITS[id].name}: ${SPIRITS[id].does}`;
    b.style.setProperty('--link', LINK_COLOURS[SPIRITS[id].link]);
    b.append(portrait(id));
    return b;
  }
}
