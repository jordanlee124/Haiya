import { UPGRADES } from '../data.js';
import { isMaxed } from '../battle/Pagoda.js';
import { ELEMENTS } from '../battle/Element.js';
import { LINK_NAMES, REACTIONS } from '../battle/Link.js';
import { LINK_COLOURS, charmSvg } from './art.js';
import { fmt, showStat } from './format.js';

const AMOUNTS = [1, 5, Infinity];
const GROUPS = { attack: 'Attack', defence: 'Defence', fortune: 'Fortune' };
const $ = id => document.getElementById(id);

// The upgrade list and charm ring. In a run it spends ki; between runs, jade.
export class Panel {
  constructor(game) {
    this.game = game;
    this.amount = 0;
    this.held = null; // ring slot picked up, waiting for the one to swap with
    this.ringKey = '';

    $('tabs').addEventListener('click', e => { if (e.target.dataset.tab) this.openTab(e.target.dataset.tab); });
    $('amount').addEventListener('click', () => {
      this.amount = (this.amount + 1) % AMOUNTS.length;
      $('amount').textContent = ['Buy 1', 'Buy 5', 'Buy max'][this.amount];
    });
    $('list').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) this.purchase(b); });
    $('ring').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.tapCharm(Number(b.dataset.slot)); });
    $('list').innerHTML = Object.entries(GROUPS).map(([tab, title]) => `<div class="group" data-tab="${tab}"><h3>${title}</h3>${this.buttons(tab)}</div>`).join('');
    this.openTab('attack');
  }

  buttons(tab) {
    return Object.entries(UPGRADES).filter(([, u]) => u.tab === tab).map(([id, u]) =>
      `<button id="buy-${id}" data-id="${id}"><span class="name">${u.name}</span><span class="val"></span><span class="cost"></span></button>`).join('');
  }

  openTab(tab) {
    for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.tab === tab);
    for (const g of $('list').children) g.classList.toggle('on', g.dataset.tab === tab); // wide screens show every group
    $('list').scrollTop = 0;
    this.update();
  }

  get shop() { return this.game.battle?.pagoda ?? this.game.shrine; }

  purchase(button) {
    let bought = 0;
    while (bought < AMOUNTS[this.amount] && this.shop.buy(button.dataset.id)) bought++;
    if (!bought) return;
    this.game.sound.play('buy');
    button.classList.remove('bought'); void button.offsetWidth; button.classList.add('bought');
    if (!this.game.battle) this.game.save();
    this.update();
  }

  tapCharm(slot) {
    const { battle } = this.game;
    if (!battle) return;
    if (this.held === null) { if (battle.ring.slots[slot]) this.held = slot; }
    else { battle.ring.swap(this.held, slot); this.held = null; this.game.sound.play('swap'); }
    this.update();
  }

  update() {
    const { battle, shrine } = this.game, { shop } = this;
    $('money').textContent = battle ? `${fmt(Math.floor(battle.pagoda.ki))} ki` : '';
    $('jadeMoney').textContent = battle ? `${fmt(Math.floor(battle.jade))} jade this run` : `${fmt(shrine.jade)} jade`;
    for (const b of $('list').querySelectorAll('[data-id]')) {
      const { id } = b.dataset, u = UPGRADES[id], level = battle ? battle.pagoda.level(id) : shrine.levels[id] || 0;
      const maxed = isMaxed(id, level), show = showStat[u.show];
      b.children[1].textContent = show(battle ? battle.pagoda.stat(id) : u.value(level));
      b.children[2].textContent = maxed ? 'Max' : `${fmt(shop.cost(id))} ${battle ? 'ki' : 'jade'}`;
      b.disabled = !shop.canBuy(id);
    }
    this.updateRing(battle);
  }

  updateRing(battle) {
    $('ringBox').hidden = !battle;
    if (!battle) { this.held = null; this.ringKey = ''; return; }
    const { ring } = battle, key = JSON.stringify([ring.slots, ring.power]);
    if (key !== this.ringKey) {
      this.ringKey = key;
      if ($('ring').children.length !== ring.slots.length) {
        $('ring').innerHTML = ring.slots.map((_, i) => `<button data-slot="${i}"></button>`).join('');
      }
      ring.slots.forEach((id, i) => {
        const b = $('ring').children[i], name = id ? `${ELEMENTS[id].name} charm` : 'Empty slot';
        const link = ring.link(i);
        b.innerHTML = id ? charmSvg(id) : '';
        b.setAttribute('aria-label', `Slot ${i + 1}: ${name}${link ? `, makes ${link.name}` : ''}`);
        b.style.setProperty('--link', link ? LINK_COLOURS[link.id] : 'transparent');
      });
    }
    [...$('ring').children].forEach((b, i) => {
      b.classList.toggle('next', i === ring.nextSlot);
      b.classList.toggle('held', i === this.held);
    });
    const hint = this.ringHint(ring);
    if (hint !== this.hint) { this.hint = hint; $('ringText').innerHTML = hint; }
  }

  ringHint(ring) {
    if (this.held !== null) return 'Now tap the slot to swap it with.';
    const links = ring.links.filter(Boolean);
    if (!links.length) return 'Each charm links to the one before it. Add another to start.';
    const chip = id => `<b style="color:${LINK_COLOURS[id]}">${LINK_NAMES[id]}</b>`, kinds = [...new Set(links.map(l => l.id))];
    const counts = kinds.map(id => `${chip(id)} ×${links.filter(l => l.id === id).length}`).join(', ');
    const main = kinds.length === 1 && REACTIONS.find(r => r.id === kinds[0]);
    return main ? `${counts}: ${main.does}.` : `${counts}. Tap two charms to swap.`;
  }
}
