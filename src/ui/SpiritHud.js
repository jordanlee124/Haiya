import { SPIRITS } from '../battle/Spirit.js';
import { ELEMENTS } from '../battle/Element.js';
import { LINK_COLOURS } from './art.js';
import { portrait } from './spiritArt.js';

const $ = id => document.getElementById(id);
const element = id => ELEMENTS[id].name.toLowerCase();

// How to charge a guardian, in terms of the ring.
export const howToCharge = ({ pair }) => (pair ? `${element(pair[0])} next to ${element(pair[1])}` : 'two the same in a row');

// Shows how charged each guardian is. There is nothing to tap: they come by themselves.
// Each wears the colour of the link that charges it.
export class SpiritHud {
  constructor(game) {
    this.game = game;
    this.key = '';
  }

  update() {
    const { battle } = this.game, awake = battle?.spirits.awake ?? [];
    $('spirits').hidden = !awake.length;
    if (awake.join() !== this.key) {
      this.key = awake.join();
      $('spirits').replaceChildren(...awake.map(id => this.badge(id)));
    }
    const links = battle?.ring.links.map(l => l?.id) ?? [];
    for (const b of $('spirits').children) {
      const { spirit: id } = b.dataset, here = battle.spirits.here(id), filled = battle.spirits.filled(id);
      b.classList.toggle('here', here);
      b.classList.toggle('unlinked', !here && filled < 1 && !links.includes(SPIRITS[id].link));
      b.style.setProperty('--filled', `${(here ? 1 : filled) * 100}%`);
      b.setAttribute('aria-label', `${SPIRITS[id].name}, ${here ? 'here now' : `${Math.floor(filled * 100)}% charged`}`);
    }
  }

  badge(id) {
    const b = document.createElement('span');
    b.dataset.spirit = id;
    b.setAttribute('role', 'img');
    b.style.setProperty('--link', LINK_COLOURS[SPIRITS[id].link]);
    b.append(portrait(id, 40));
    return b;
  }
}
