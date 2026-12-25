// All tunable numbers live here. After changing any, run `npm run balance`.

export const RING_SLOTS = 5;
export const WAVE_SECONDS = 24;
export const SPAWN_SECONDS = 18;
export const SPAWN_RADIUS = 300;
export const TOWER_RADIUS = 26;
export const BOSS_EVERY = 10;
export const NOVA_COOLDOWN = 40;

// value(level): level is permanent levels plus levels bought in this run.
// mana: first cost inside a run. embers: first cost between runs.
export const UPGRADES = {
  damage:  { tab: 'attack',  name: 'Bolt damage',   mana: 10, embers: 6,  value: l => 6 * 1.07 ** l + 1.5 * l, show: 'num' },
  speed:   { tab: 'attack',  name: 'Casting speed', mana: 14, embers: 8,  max: 60, value: l => 1 + 0.05 * l, show: 'rate' },
  crit:    { tab: 'attack',  name: 'Critical chance', mana: 16, embers: 9, max: 60, value: l => 0.03 + 0.01 * l, show: 'pct' },
  critPow: { tab: 'attack',  name: 'Critical power', mana: 14, embers: 9, value: l => 1.8 + 0.08 * l, show: 'mult' },
  range:   { tab: 'attack',  name: 'Sight',         mana: 18, embers: 10, max: 40, value: l => 130 + 3 * l, show: 'num' },
  health:  { tab: 'defence', name: 'Spire health',  mana: 10, embers: 6,  value: l => 60 * 1.07 ** l + 12 * l, show: 'num' },
  regen:   { tab: 'defence', name: 'Mending',       mana: 12, embers: 7,  value: l => 0.4 * 1.06 ** l + 0.35 * l, show: 'persec' },
  armour:  { tab: 'defence', name: 'Stone skin',    mana: 16, embers: 9,  max: 80, value: l => l / (l + 60), show: 'pct' },
  thorns:  { tab: 'defence', name: 'Briars',        mana: 15, embers: 9,  max: 30, value: l => 0.01 * l, show: 'pct' },
  bounty:  { tab: 'fortune', name: 'Mana per kill', mana: 15, embers: 8,  value: l => 1 + 0.08 * l, show: 'mult' },
  tribute: { tab: 'fortune', name: 'Mana per wave', mana: 12, embers: 7,  value: l => 12 + 8 * l, show: 'num' },
  tithe:   { tab: 'fortune', name: 'Embers earned', mana: 40, embers: 14, max: 60, value: l => 1 + 0.04 * l, show: 'mult' },
};
export const MANA_GROWTH = 1.13;
export const EMBER_GROWTH = 1.16;

export const BOONS = {
  stoneblood: { name: 'Stoneblood',   stat: 'health', each: 0.2,  does: '+20% spire health' },
  quickhand:  { name: 'Quick hand',   stat: 'speed',  each: 0.12, does: '+12% casting speed' },
  farsight:   { name: 'Far sight',    stat: 'range',  each: 0.1,  does: '+10% sight' },
  harvest:    { name: 'Harvest moon', stat: 'bounty', each: 0.25, does: '+25% mana from kills' },
  tithe:      { name: 'Ember tithe',  stat: 'tithe',  each: 0.2,  does: '+20% embers this run' },
};

export const ENEMIES = {
  goblin: { hp: 1,    dmg: 1,   speed: 26, size: 11, mana: 2.2, reach: 0,  from: 1 },
  wolf:   { hp: 0.6,  dmg: 0.8, speed: 52, size: 12, mana: 2.4, reach: 0,  from: 3 },
  troll:  { hp: 4.5,  dmg: 2.5, speed: 15, size: 18, mana: 6,   reach: 0,  from: 5 },
  hexer:  { hp: 1.2,  dmg: 1.2, speed: 24, size: 12, mana: 4,   reach: 85, from: 7 },
  boss:   { hp: 22,   dmg: 6,   speed: 12, size: 30, mana: 40,  reach: 0,  from: 10 },
};
export const enemyHp = w => 9 * 1.115 ** (w - 1) * (1 + 0.06 * (w - 1));
export const enemyDmg = w => 3 * 1.085 ** (w - 1) * (1 + 0.04 * (w - 1));
export const enemyCount = w => Math.min(34, Math.floor(8 + w * 0.8));
export const waveEmbers = w => 2 + 0.55 * w ** 1.15;
export const isDraftWave = w => w % 4 === 2; // a choice after waves 2, 6, 10...
