import { ENEMIES, REALMS } from '../data.js';
import { YOKAI, VOWS, ROOFS } from '../yokai.js';
import { PAGES, TOP_STAMPS } from '../YokaiBook.js';
import { SPRITES, drawPagoda } from './art.js';
import { REALM_SPRITES } from './realmArt.js';

const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const PORTRAIT = 80; // CSS pixels
const TABS = { attack: 'Attack', defence: 'Defence', fortune: 'Fortune' };
const stampRow = '<i class="stamp"></i>'.repeat(TOP_STAMPS);
const exact = n => n.toLocaleString('en');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function paint(canvas, width, height, draw, scale, foot, shadow) {
  const k = Math.min(2, devicePixelRatio || 1), c = canvas.getContext('2d');
  canvas.width = width * k; canvas.height = height * k;
  c.setTransform(scale * k, 0, 0, scale * k, canvas.width / 2, foot * k);
  draw(c);
  if (!shadow) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = shadow; c.fillRect(0, 0, canvas.width, canvas.height);
}

// The yokai book: its door on the home screen, and the screen itself. During a run it only
// writes, and says so in a line, so there is nothing to tap.
export class BookView {
  constructor(game) {
    this.game = game;
    this.dialog = $('book');
    this.painted = {};
    $('bookDoor').addEventListener('click', () => this.open());
    $('bookClose').addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('keydown', e => e.stopPropagation()); // Escape closes this, and nothing behind it
    this.dialog.addEventListener('close', () => this.update());
    $('roofs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.wear(b.dataset.id); });
    $('pages').innerHTML = PAGES.map(page => `
      <section data-page="${page}"><h3>${REALMS[page].name}</h3><p class="whole"></p>
        <div class="entries">${game.book.kinds(page).map(kind => `
          <article data-kind="${kind}"><canvas aria-hidden="true"></canvas><h4><span></span> <small lang="ja"></small></h4><span class="stamps" role="img">${stampRow}</span>
            <p class="lore"></p><p class="trait"></p><p class="tally"></p></article>`).join('')}
          <article class="vow" data-vow="${page}"><h4>${VOWS[page].name}</h4><span class="stamps" role="img"><i class="stamp"></i></span>
            <p class="lore">Reach wave ${VOWS[page].wave} here without buying ${TABS[VOWS[page].without]} upgrades during the run. The ones that last are fine.</p><p class="tally"></p></article>
        </div></section>`).join('');
    $('roofs').innerHTML = Object.keys(ROOFS).map(id => `<button data-id="${id}"><canvas aria-hidden="true"></canvas><b>${ROOFS[id].name}</b><span></span></button>`).join('');
    this.show();
  }

  // Puts the chosen roof on the pagoda.
  show() { this.game.renderer.roof = ROOFS[this.game.book.roof].colours; }

  open() {
    const { game } = this;
    game.book.unseen = 0;
    game.save();
    this.dialog.showModal();
    $('bookBody').scrollTop = 0;
    this.update();
  }

  wear(id) {
    const { game } = this;
    if (!game.book.hasRoof(id)) return;
    game.book.wear(id);
    game.sound.play('swap');
    game.save();
    this.show();
    this.update();
  }

  // Says what is worth interrupting for. Plain stamps wait on the home screen.
  announce({ met, vows, roofs }) {
    const { hud } = this.game;
    if (roofs.length) hud.toast(`Yokai book: ${ROOFS[roofs.at(-1)].name} for your pagoda`);
    else if (vows.length) hud.toast(`Yokai book: you kept the ${VOWS[vows[0]].name}`);
    else if (met.length) hud.toast(`New in the yokai book: ${met.map(kind => YOKAI[kind].name).join(', ')}`);
  }

  update() {
    const { book, battle, shrine } = this.game, door = $('bookDoor');
    if (battle) { this.announce(book.record(battle)); return; }
    door.hidden = !shrine.runs;
    door.classList.toggle('news', book.unseen > 0);
    setText(door.lastElementChild, book.unseen ? plural(book.unseen, 'new stamp') : `${book.total} of ${book.most} stamps`);
    if (!this.dialog.open) return;
    setText($('bookCount'), `${book.total} of ${book.most} stamps`);
    this.updateGoals(book);
    for (const page of $('pages').children) this.updatePage(page, book);
    for (const roof of $('roofs').children) this.updateRoof(roof, book);
  }

  updateGoals(book) {
    const goals = book.goals();
    $('goals').hidden = !goals.length;
    $('goalList').innerHTML = goals.map(({ kind, have, need }) =>
      `<li><b>${YOKAI[kind].name}</b><span>${exact(have)} of ${exact(need)} beaten</span><i class="bar"><i style="transform:scaleX(${have / need})"></i></i></li>`).join('');
  }

  updatePage(section, book) {
    const { page } = section.dataset, { done, of } = book.progress(page), roof = Object.values(ROOFS).find(r => r.page === page);
    setText(section.querySelector('.whole'), done === of ? `Page complete. ${roof.name} are yours.` : `${done} of ${of} towards ${roof.name}: two stamps on each yokai, and the vow.`);
    for (const entry of section.querySelectorAll('[data-kind]')) this.updateEntry(entry, book);
    const vow = section.querySelector('.vow'), kept = book.kept(page);
    this.fill(vow, kept ? 1 : 0);
    vow.classList.toggle('unmet', !this.game.shrine.isOpen(page));
    setText(vow.querySelector('.tally'), kept ? 'Kept' : `Best wave here: ${this.game.shrine.best(page) || 'none yet'}`);
  }

  updateEntry(entry, book) {
    const { kind } = entry.dataset, about = YOKAI[kind], n = book.count(kind), stamps = book.stampsOf(kind), next = book.needs(kind)[stamps];
    const part = name => entry.querySelector(name);
    entry.classList.toggle('unmet', !n);
    setText(part('h4 span'), n ? about.name : 'Not met yet');
    setText(part('h4 small'), n ? about.kanji : '');
    setText(part('.lore'), n ? about.lore : this.whereabouts(kind));
    setText(part('.trait'), n ? `${about.trait}.` : '');
    setText(part('.tally'), !n ? '' : next ? `Beaten ${exact(n)}, next stamp at ${exact(next)}` : `Beaten ${exact(n)}`);
    this.fill(entry, stamps);
    if (this.painted[kind] === !!n) return;
    this.painted[kind] = !!n;
    const draw = SPRITES[kind] ?? REALM_SPRITES[kind], size = ENEMIES[kind].boss ? 0.92 : 1.15;
    paint(part('canvas'), PORTRAIT, PORTRAIT, draw, size, PORTRAIT - 8, n ? null : '#1b2350');
  }

  // Where a yokai not met yet can be found first.
  whereabouts(kind) {
    for (const { name, foes, boss } of Object.values(REALMS)) {
      if (boss === kind) return `The boss of ${name}, every ten waves.`;
      if (foes[kind]) return `Comes to ${name} from wave ${foes[kind]}.`;
    }
    return '';
  }

  fill(entry, stamps) {
    const row = entry.querySelector('.stamps');
    [...row.children].forEach((stamp, i) => stamp.classList.toggle('on', i < stamps));
    row.setAttribute('aria-label', plural(stamps, 'stamp'));
  }

  updateRoof(button, book) {
    const { id } = button.dataset, { page, colours } = ROOFS[id], has = book.hasRoof(id), worn = book.roof === id;
    button.setAttribute('aria-disabled', !has);
    button.setAttribute('aria-pressed', worn);
    setText(button.lastElementChild, worn ? 'On the pagoda' : has ? 'Use this' : page === 'all' ? 'Every stamp in the book' : `Finish ${REALMS[page].name}`);
    if (this.painted[id]) return;
    this.painted[id] = true;
    paint(button.firstElementChild, 96, 112, c => drawPagoda(c, colours), 0.9, 98);
  }
}
