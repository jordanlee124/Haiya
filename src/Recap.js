import { UPGRADES } from './data.js';
import { SPIRITS } from './battle/Spirit.js';
import { PATHS } from './battle/Path.js';

// Everything a Tally can hold as a source of damage, and what the player gets it from.
export const SOURCES = {
  bolt:     { name: 'Bolts',          from: 'attack upgrades' },
  burn:     { name: 'Burning',        from: 'fire charms' },
  storm:    { name: 'Storm arcs',     from: 'storm charms' },
  shatter:  { name: 'Shatter',        from: 'fire and frost' },
  overload: { name: 'Overload',       from: 'fire and storm' },
  react:    { name: 'Temple bell',    from: 'rings by itself' },
  thorns:   { name: 'Warding',        from: 'defence upgrade' },
  crane:    { name: PATHS.cranes.name,   from: 'path' },
  star:     { name: PATHS.star.name,     from: 'path' },
  bramble:  { name: PATHS.brambles.name, from: 'path' },
  soul:     { name: PATHS.souls.name,    from: 'path' },
  ties:     { name: 'Tied fates',     from: 'omamori' },
  burst:    { name: 'Fireworks',      from: 'festival' },
  ...Object.fromEntries(Object.values(SPIRITS).map(s => [s.id, { name: s.name, from: 'guardian' }])),
};
const MOST = 5; // rows of damage; the rest share the last one

// What there is to say about a finished run, as plain data.
export class Recap {
  constructor(battle) {
    const { pagoda, tally } = battle;
    this.wave = battle.wave;
    this.seconds = battle.time;
    this.jade = battle.trial ? 0 : Math.floor(battle.jade);
    this.trial = !!battle.trial;
    this.fell = battle.over;
    this.culprit = this.fell ? tally.culprit : null;
    this.damage = this.rank(tally.dealt);
    this.gains = this.gather(pagoda);
    this.held = { ...tally.held };
    this.ki = { ...tally.ki };
  }

  get empty() { return !this.damage.length; }

  // The largest sources first, each with its share of all damage.
  rank(dealt) {
    const known = Object.entries(dealt).filter(([id]) => Object.hasOwn(SOURCES, id)).sort((a, b) => b[1] - a[1]);
    const total = known.reduce((sum, [, n]) => sum + n, 0);
    const rows = known.map(([id, n]) => ({ id, ...SOURCES[id], share: n / total })).filter(row => row.share >= 0.005);
    if (rows.length <= MOST) return rows;
    const rest = rows.splice(MOST - 1);
    return [...rows, { id: 'rest', name: 'Everything else', from: `${rest.length} more`, share: rest.reduce((sum, row) => sum + row.share, 0) }];
  }

  // How many times stronger the levels of an upgrade made the pagoda, permanent ones included.
  gather(pagoda) {
    const { damage, speed, crit, critPow, health } = UPGRADES;
    const times = (upgrade, id) => upgrade.value(pagoda.level(id)) / upgrade.value(0);
    const luck = (chance, power) => 1 + crit.value(chance) * (critPow.value(power) - 1);
    return {
      damage: times(damage, 'damage'), speed: times(speed, 'speed'), health: times(health, 'health'),
      crit: luck(pagoda.level('crit'), pagoda.level('critPow')) / luck(0, 0),
    };
  }
}
