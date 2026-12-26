import { OMAMORI, OMAMORI_SLOTS, OMAMORI_COPIES, OFFERING_COINS } from '../data.js';
import { OMAMORI_MAX } from '../OmamoriCase.js';
import { omamoriSvg } from './omamoriArt.js';
import { showStat } from './format.js';

const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const coins = n => `${n} coin${n === 1 ? '' : 's'}`;
const effect = (id, level) => OMAMORI[id].says(showStat[OMAMORI[id].show](OMAMORI[id].value(level)));

// The screen between runs where coins are offered, and omamori are looked at and worn.
export class OmamoriShelf {
  constructor(game) {
    this.game = game;
    this.dialog = $('omamori');
    this.wornKey = null;
    this.note = '';

    $('omamoriDoor').addEventListener('click', () => this.open());
    $('omamoriClose').addEventListener('click', () => this.dialog.close());
    $('offer').addEventListener('click', () => this.offer(1));
    $('offerAll').addEventListener('click', () => this.offer(Infinity));
    $('omamoriList').innerHTML = Object.entries(OMAMORI).map(([id, o]) =>
      `<button id="omamori-${id}" data-id="${id}">${omamoriSvg(id)}<b>${o.meaning}</b><small>${o.name}</small><span class="does"></span><span class="next"></span><span class="tag"></span></button>`).join('');
    for (const list of ['omamoriList', 'sash']) $(list).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) this.toggle(b.dataset.id); });
    this.dialog.addEventListener('keydown', e => e.stopPropagation()); // Escape closes this, and nothing behind it
  }

  open() {
    this.note = '';
    this.dialog.showModal();
    $('omamoriBody').scrollTop = 0;
    this.update();
  }

  offer(times) {
    const { game } = this, { omamori } = game, came = [];
    for (let gift; came.length < times && (gift = omamori.offer());) came.push(gift);
    if (!came.length) return;
    game.sound.play('gift');
    this.note = this.describe(came);
    game.save();
    this.update();
    const ids = new Set(came.map(g => g.id));
    for (const b of $('omamoriList').children) {
      b.classList.remove('came');
      if (ids.has(b.dataset.id)) { void b.offsetWidth; b.classList.add('came'); }
    }
    $(`omamori-${came.at(-1).id}`).scrollIntoView({ block: 'nearest' });
  }

  describe(came) {
    const { omamori } = this.game, name = id => OMAMORI[id].meaning;
    if (came.length > 1) {
      const fresh = came.filter(g => g.isNew).length, up = new Set(came.filter(g => g.levelled && !g.isNew).map(g => g.id)).size;
      const news = [fresh && `${fresh} new`, up && `${up} raised to a higher level`].filter(Boolean).join(', ');
      return `${came.length} omamori came${news ? `: ${news}` : ''}.`;
    }
    const [{ id, isNew, levelled }] = came;
    if (isNew) return `${name(id)} is new${omamori.worn.includes(id) ? ', and you are wearing it' : ''}.`;
    return levelled ? `${name(id)} rose to level ${omamori.level(id)}.` : `Another ${name(id)}. ${omamori.toNext(id)} more for the next level.`;
  }

  toggle(id) {
    const { game } = this, out = game.omamori.toggle(id);
    this.note = out ? `${OMAMORI[id].meaning} took the place of ${OMAMORI[out].meaning}.` : '';
    game.sound.play('swap');
    game.save();
    this.update();
  }

  update() {
    const { omamori, shrine, battle } = this.game, door = $('omamoriDoor');
    // The first boss leaves the first coins, so there is nothing to show before that.
    door.hidden = !omamori.found.length && !omamori.offerings;
    setText(door.lastElementChild, omamori.offerings ? 'Coins to offer' : `Wearing ${omamori.worn.length} of ${omamori.slots}`);
    door.classList.toggle('news', omamori.offerings > 0);
    if (battle || !this.dialog.open) return;

    setText($('omamoriCoins'), coins(omamori.coins));
    setText($('omamoriText'), this.note || this.advice(omamori));
    $('offer').setAttribute('aria-disabled', !omamori.offerings); // not disabled, so it keeps the focus
    $('offerAll').hidden = omamori.offerings < 2;
    setText($('offerAll'), `Offer ${omamori.offerings * OFFERING_COINS}`);
    this.updateSash(omamori, shrine);
    for (const b of $('omamoriList').children) this.updateCard(b, omamori);
  }

  advice(omamori) {
    if (!omamori.pool.length) return 'Every omamori is at its highest level.';
    if (omamori.offerings) return `${coins(OFFERING_COINS)} bring one omamori. ${omamori.sureNew ? 'The next is sure to be new.' : 'Any that can still level is equally likely.'}`;
    return 'Every boss you pass in a run leaves a coin, and three the first time.';
  }

  updateSash(omamori, shrine) {
    const key = JSON.stringify([omamori.worn, omamori.slots]);
    if (key === this.wornKey) return;
    this.wornKey = key;
    $('sash').innerHTML = OMAMORI_SLOTS.map((wave, i) => {
      const id = omamori.worn[i];
      if (id) return `<button data-id="${id}" aria-label="Take off ${OMAMORI[id].meaning}">${omamoriSvg(id)}<span>${OMAMORI[id].meaning}</span></button>`;
      return shrine.bestWave >= wave ? '<div class="empty"><span>Empty</span></div>' : `<div class="shut"><span>Reach wave ${wave}</span></div>`;
    }).join('');
  }

  updateCard(card, omamori) {
    const { id } = card.dataset, level = omamori.level(id), worn = omamori.worn.includes(id);
    const [, , , does, next, tag] = card.children;
    card.classList.toggle('missing', !level);
    card.classList.toggle('worn', worn);
    card.setAttribute('aria-disabled', !level);
    card.setAttribute('aria-pressed', worn);
    setText(does, `${effect(id, level || 1)}.`);
    setText(next, !level ? 'Not found yet' : omamori.maxed(id) ? `Level ${OMAMORI_MAX}, the highest`
      : `Level ${level}, ${omamori.copies[id]} of ${OMAMORI_COPIES[level]} for level ${level + 1} (${showStat[OMAMORI[id].show](OMAMORI[id].value(level + 1))})`);
    setText(tag, worn ? 'Worn' : level ? 'Wear' : '');
  }
}
