const $ = id => document.getElementById(id);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// One line for each feature on the day it opens, and where on the home screen it is.
const HINTS = {
  omamori: { at: 'omamoriDoor', says: 'New: omamori. Bosses leave coins, and three coins bring a lucky pouch to wear.' },
  spirits: { at: 'spiritTab', says: 'New: guardian spirits. Awaken one with jade and it comes to help by itself.' },
  scrolls: { at: 'homeScrolls', says: 'New: scroll shrine. Scribes study for you, even while the game is closed.' },
  plans: { at: 'planBox', says: 'New: you can choose what your charms favour. They still arrange themselves.' },
  realms: { at: 'realms', says: 'New: realms. Harder ones open as you beat bosses, and pay more jade.' },
  book: { at: 'bookDoor', says: 'New: yokai book. It fills itself in, and full pages bring new pagoda roofs.' },
  festival: { at: 'festivalDoor', says: 'New: festivals. One special run a day, with a rule of its own.' },
};

// The home screen as a whole: what a first-time player reads, and the line about what just opened.
export class HomeView {
  constructor(game) {
    this.game = game;
    for (const [id, { at }] of Object.entries(HINTS)) $(at).addEventListener('click', () => { game.guide.visit(id); this.update(); });
  }

  update() {
    const { battle, guide, shrine } = this.game, first = !shrine.runs;
    $('panel').classList.toggle('first', !battle && first);
    $('firstSteps').hidden = !!battle || !first;
    if (battle) return;
    $('homeHint').hidden = !guide.fresh;
    if (guide.fresh) setText($('homeHint'), HINTS[guide.fresh].says);
    for (const [id, { at }] of Object.entries(HINTS)) $(at).classList.toggle('fresh', guide.fresh === id);
  }
}
