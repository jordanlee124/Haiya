import { UPGRADES } from '../data.js';
import { isMaxed } from '../battle/Spire.js';
import { ELEMENTS } from '../battle/Element.js';
import { REACTIONS } from '../battle/Reaction.js';
import { runeSvg } from './art.js';
import { fmt, showStat } from './format.js';

const AMOUNTS = [1, 5, Infinity];
const GROUPS = { attack: 'Attack', defence: 'Defence', fortune: 'Fortune' };
const $ = id => document.getElementById(id);

// The upgrade list and rune ring. In a run it spends mana; between runs, embers.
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
    $('list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.purchase(b); });
    $('ring').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.tapRune(Number(b.dataset.slot)); });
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

  get shop() { return this.game.battle?.spire ?? this.game.sanctum; }

  purchase(button) {
    let bought = 0;
    while (bought < AMOUNTS[this.amount] && this.shop.buy(button.dataset.id)) bought++;
    if (!bought) return;
    button.classList.remove('bought'); void button.offsetWidth; button.classList.add('bought');
    if (!this.game.battle) this.game.save();
    this.update();
  }

  tapRune(slot) {
    const { battle } = this.game;
    if (!battle) return;
    if (this.held === null) { if (battle.ring.slots[slot]) this.held = slot; }
    else { battle.ring.swap(this.held, slot); this.held = null; }
    this.update();
  }

  update() {
    const { battle, sanctum } = this.game, { shop } = this;
    $('money').textContent = battle ? `${fmt(Math.floor(battle.spire.mana))} mana` : '';
    $('emberMoney').textContent = battle ? `${fmt(Math.floor(battle.embers))} embers this run` : `${fmt(sanctum.embers)} embers`;
    for (const b of $('list').querySelectorAll('button')) {
      const { id } = b.dataset, u = UPGRADES[id], level = battle ? battle.spire.level(id) : sanctum.levels[id] || 0;
      const maxed = isMaxed(id, level), show = showStat[u.show];
      b.children[1].textContent = show(battle ? battle.spire.stat(id) : u.value(level));
      b.children[2].textContent = maxed ? 'Max' : `${fmt(shop.cost(id))} ${battle ? 'mana' : 'embers'}`;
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
        const b = $('ring').children[i], name = id ? `${ELEMENTS[id].name} rune` : 'Empty slot';
        b.innerHTML = id ? runeSvg(id) : '';
        b.setAttribute('aria-label', `Slot ${i + 1}: ${name}`);
      });
    }
    [...$('ring').children].forEach((b, i) => {
      b.classList.toggle('next', i === ring.nextSlot);
      b.classList.toggle('held', i === this.held);
    });
    $('ringText').textContent = this.held !== null ? 'Now tap the slot to swap it with.' : this.ringHint(ring);
  }

  ringHint(ring) {
    const have = id => ring.count(id) > 0;
    const known = REACTIONS.filter(r => r.pair.every(have));
    if (!known.length) return 'Bolts fire in this order. Two different elements on one foe set off a reaction.';
    if (known.length === 1) return `${known[0].pair.map(p => ELEMENTS[p].name).join(' + ')}: ${known[0].does}. Tap two runes to swap them.`;
    return `Reactions: ${known.map(r => r.name).join(', ')}. Tap two runes to swap them.`;
  }
}
