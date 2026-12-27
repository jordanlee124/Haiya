import { ENEMIES, REALMS } from '../data.js';

const $ = id => document.getElementById(id);
const ORDER = Object.keys(REALMS);

// Steps through the realms on the home screen. Closed ones can be looked at, but not begun.
export class RealmPicker {
  constructor(game) {
    this.game = game;
    this.shown = game.realm;
    $('realmBack').addEventListener('click', () => this.turn(-1));
    $('realmNext').addEventListener('click', () => this.turn(1));
  }

  // Whether a run can begin in the realm on screen.
  get ready() { return this.game.shrine.isOpen(this.shown); }

  turn(by) {
    this.shown = ORDER[ORDER.indexOf(this.shown) + by] ?? this.shown;
    if (this.ready) this.game.setRealm(this.shown);
    this.update();
  }

  update() {
    const { game, shown } = this, { shrine } = game, realm = REALMS[shown], i = ORDER.indexOf(shown);
    if (game.battle) return;
    $('realms').hidden = !game.guide.has('realms');
    $('realms').classList.toggle('closed', !this.ready);
    $('realmBack').disabled = i === 0;
    $('realmNext').disabled = i === ORDER.length - 1;
    $('realmName').textContent = realm.name;
    $('realmNote').textContent = this.ready ? this.describe(shown) : this.condition(realm.after);
    $('begin').disabled = !this.ready;
    $('begin').textContent = this.ready ? 'Begin the watch' : 'Closed';
  }

  describe(id) {
    const { jade, boss } = REALMS[id], best = this.game.shrine.best(id);
    return `${jade > 1 ? `${jade}× jade, ` : ''}${best ? `best wave ${best}` : `home of ${ENEMIES[boss].name}`}`;
  }

  condition({ realm, wave }) { return `Beat ${ENEMIES[REALMS[realm].boss].name} at wave ${wave} first`; }
}
