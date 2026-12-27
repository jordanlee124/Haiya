// All tunable numbers live here. After changing any, run `npm run balance`.

export const RING_SLOTS = 5;
export const WAVE_SECONDS = 24;
export const SPAWN_SECONDS = 18;
export const SPAWN_RADIUS = 300;
export const TOWER_RADIUS = 26;
export const BOSS_EVERY = 10;
export const BELL_COOLDOWN = 40;
export const BELL_CROWD = 7; // foes in sight that make the bell ring

export const CALL_EVERY = 6;  // seconds between broods called by a boss
export const CALL_LIMIT = 12; // no more are called while this many are about

// value(level): level is permanent levels plus levels bought in this run.
// ki: first cost inside a run. jade: first cost between runs.
// Repairs and Warding are shares of full health, the pagoda's and the foe's. So they keep up with
// both however high the waves go, and every point of health is worth more with them.
export const UPGRADES = {
  damage:  { tab: 'attack',  name: 'Bolt damage',     ki: 10, jade: 6,  value: l => 6 * 1.07 ** l + 1.5 * l, show: 'num' },
  speed:   { tab: 'attack',  name: 'Casting speed',   ki: 14, jade: 8,  max: 60, value: l => 1 + 0.05 * l, show: 'rate' },
  crit:    { tab: 'attack',  name: 'Critical chance', ki: 16, jade: 9, max: 60, value: l => 0.03 + 0.01 * l, show: 'pct' },
  critPow: { tab: 'attack',  name: 'Critical power',  ki: 14, jade: 9, value: l => 1.8 + 0.08 * l, show: 'mult' },
  range:   { tab: 'attack',  name: 'Sight',           ki: 18, jade: 10, max: 40, value: l => 130 + 3 * l, show: 'num' },
  health:  { tab: 'defence', name: 'Pagoda health',   ki: 10, jade: 6,  value: l => 50 * 1.07 ** l + 18 * l, show: 'num' },
  regen:   { tab: 'defence', name: 'Repairs',         ki: 12, jade: 7,  value: l => 0.01 * l ** 0.35, show: 'persec' },
  armour:  { tab: 'defence', name: 'Thick walls',     ki: 16, jade: 9,  max: 150, value: l => l / (l + 12), show: 'pct' },
  thorns:  { tab: 'defence', name: 'Warding',         ki: 15, jade: 9,  max: 100, value: l => 0.12 * l ** 0.35, show: 'pct' },
  bounty:  { tab: 'fortune', name: 'Ki per kill',     ki: 15, jade: 8,  value: l => 1 + 0.08 * l, show: 'mult' },
  tribute: { tab: 'fortune', name: 'Ki per wave',     ki: 12, jade: 7,  value: l => 12 + 8 * l, show: 'num' },
  tithe:   { tab: 'fortune', name: 'Jade earned',     ki: 40, jade: 14, max: 60, value: l => 1 + 0.04 * l, show: 'mult' },
};
export const BOSS_WARDING = 0.5; // the share of Warding that hurts a boss
export const KI_GROWTH = 1.13;
export const JADE_GROWTH = 1.16;
export const PATH_COSTS = [40, 90, 200, 500, 1300]; // ki for each step of a path
export const PATH_LIMIT = 2; // paths that one run can walk

export const BOONS = {
  stonelantern: { name: 'Stone lantern', stat: 'health', each: 0.2,  does: '+20% pagoda health' },
  swiftbrush:   { name: 'Swift brush',   stat: 'speed',  each: 0.12, does: '+12% casting speed' },
  tengueye:     { name: 'Tengu eye',     stat: 'range',  each: 0.1,  does: '+10% sight' },
  harvest:      { name: 'Moon viewing',  stat: 'bounty', each: 0.25, does: '+25% ki from kills' },
  tithe:        { name: 'Lucky cat',     stat: 'tithe',  each: 0.2,  does: '+20% jade this run' },
};

// Each boss passed for the first time leaves a relic that multiplies these for good.
export const RELIC = { damage: 1.2, health: 1.2, tithe: 1.15 };
export const relicsFor = bestWave => Math.max(0, Math.floor((bestWave - 1) / BOSS_EVERY));

// Studies in the scroll shrine. They take real time, and finished ones help from the next run.
// minutes and jade are for the first level. stat: the pagoda stat that value multiplies, if any.
export const RESEARCH = {
  offering:  { name: 'Offering bowl',  does: 'Ki at the start', max: 15, minutes: 2,  timeGrowth: 1.6, jade: 20,  jadeGrowth: 1.6, value: l => 30 + 25 * l, show: 'num' },
  ink:       { name: 'Black ink',      does: 'Bolt damage',     max: 20, minutes: 5,  timeGrowth: 1.4, jade: 30,  jadeGrowth: 1.5, value: l => 1 + 0.06 * l, show: 'mult', stat: 'damage' },
  cedar:     { name: 'Cedar beams',    does: 'Pagoda health',   max: 20, minutes: 5,  timeGrowth: 1.4, jade: 30,  jadeGrowth: 1.5, value: l => 1 + 0.06 * l, show: 'mult', stat: 'health' },
  seals:     { name: 'Joined seals',   does: 'Charm links',     max: 15, minutes: 8,  timeGrowth: 1.5, jade: 45,  jadeGrowth: 1.6, value: l => 1 + 0.05 * l, show: 'mult' },
  bell:      { name: 'Bell casting',   does: 'Bell ready in',   max: 12, minutes: 10, timeGrowth: 1.6, jade: 40,  jadeGrowth: 1.7, value: l => BELL_COOLDOWN - 1.5 * l, show: 'secs' },
  coins:     { name: 'Shrine ledger',  does: 'Jade earned',     max: 15, minutes: 15, timeGrowth: 1.5, jade: 60,  jadeGrowth: 1.6, value: l => 1 + 0.04 * l, show: 'mult', stat: 'tithe' },
  lamps:     { name: 'Night lamps',    does: 'Study time',      max: 10, minutes: 20, timeGrowth: 1.7, jade: 80,  jadeGrowth: 1.8, value: l => 0.96 ** l, show: 'pct' },
};
export const SCRIBES = [0, 25, 60]; // best wave needed for each scribe; one study each

// How the charm ring arranges itself: what each kind of link is worth to a plan.
export const PLANS = {
  balanced: { name: 'Balanced', worth: { shatter: 1.2, overload: 1.1, focus: 0.9, stasis: 0.6 } },
  bosses:   { name: 'Bosses',   worth: { shatter: 3, focus: 1.2, overload: 1, stasis: 0.5 } },
  crowds:   { name: 'Crowds',   worth: { overload: 3, shatter: 1, stasis: 0.8, focus: 0.6 } },
};

// big: Shatter hits it twice as hard. hide: share of other damage it ignores.
// free: cannot be slowed or frozen. pack: how many arrive together. hops: moves in jumps.
// guard: hits it shrugs off first. rises: share of health it gets up with, once.
// crash: strikes once and is gone. Bosses only: calls: who it summons. chill: casting speed
// while it is in sight. rage: how much faster it moves and strikes as its health runs out.
export const ENEMIES = {
  kappa:    { hp: 1,    dmg: 1,   speed: 26, size: 11, ki: 2.2, reach: 0 },
  kitsune:  { hp: 0.6,  dmg: 0.8, speed: 52, size: 12, ki: 2.4, reach: 0 },
  oni:      { hp: 4.5,  dmg: 2.5, speed: 15, size: 18, ki: 6,   reach: 0, big: true },
  lantern:  { hp: 1.2,  dmg: 1.2, speed: 24, size: 12, ki: 4,   reach: 85 },
  tengu:    { hp: 1.6,  dmg: 1.6, speed: 40, size: 14, ki: 5,   reach: 0, free: true },
  nurikabe: { hp: 4,    dmg: 3,   speed: 11, size: 20, ki: 9,   reach: 0, big: true, hide: 0.5 },
  boss:     { hp: 22,   dmg: 6,   speed: 12, size: 30, ki: 40,  reach: 0, big: true, boss: true, name: 'Gashadokuro' },

  karakasa:   { hp: 0.9,  dmg: 1.1, speed: 34, size: 12, ki: 2.6, reach: 0, hops: true },
  kumo:       { hp: 0.3,  dmg: 0.4, speed: 44, size: 9,  ki: 0.9, reach: 0, pack: 3 },
  jorogumo:   { hp: 20,   dmg: 5,   speed: 11, size: 30, ki: 45,  reach: 0, big: true, boss: true, name: 'Jorogumo', calls: 'kumo' },

  yukidaruma: { hp: 1.8,  dmg: 1.6, speed: 20, size: 14, ki: 4,   reach: 0, guard: 3 },
  okuri:      { hp: 0.8,  dmg: 1.1, speed: 58, size: 13, ki: 3,   reach: 0, free: true },
  yukionna:   { hp: 20,   dmg: 5,   speed: 13, size: 28, ki: 50,  reach: 60, big: true, boss: true, name: 'Yuki-onna', free: true, chill: 0.65 },

  hone:       { hp: 1.3,  dmg: 1.6, speed: 24, size: 13, ki: 3.4, reach: 0, rises: 0.5 },
  wanyudo:    { hp: 1.4,  dmg: 5,   speed: 62, size: 14, ki: 4.5, reach: 0, crash: true },
  orochi:     { hp: 26,   dmg: 6,   speed: 11, size: 34, ki: 60,  reach: 0, big: true, boss: true, name: 'Orochi', rage: 1.5 },
};

// Where a run takes place. foes: the first wave each yokai appears in; the first one listed is
// the most common. hp, dmg and jade multiply those of the first realm. For a realm just
// as hard, more hp and less dmg favours defence upgrades, and the reverse favours attack.
// after: the realm whose boss at the given wave must fall to open this one.
export const REALMS = {
  vale: {
    name: 'Blossom vale', boss: 'boss', hp: 1, dmg: 1, jade: 1,
    foes: { kappa: 1, kitsune: 3, oni: 5, lantern: 7, tengu: 16, nurikabe: 26 },
  },
  bamboo: {
    name: 'Moonlit bamboo', boss: 'jorogumo', hp: 12, dmg: 12, jade: 2.5, after: { realm: 'vale', wave: 30 },
    foes: { karakasa: 1, kumo: 2, kitsune: 4, lantern: 6, oni: 10, tengu: 18 },
  },
  snow: {
    name: 'Snow pass', boss: 'yukionna', hp: 600, dmg: 200, jade: 5, after: { realm: 'bamboo', wave: 50 },
    foes: { yukidaruma: 1, okuri: 2, oni: 6, karakasa: 8, nurikabe: 14, tengu: 20 },
  },
  yomi: {
    name: 'Gates of Yomi', boss: 'orochi', hp: 50000, dmg: 7500, jade: 10, after: { realm: 'snow', wave: 70 },
    foes: { hone: 1, wanyudo: 3, lantern: 5, oni: 8, kumo: 10, nurikabe: 16, tengu: 22 },
  },
};
export const enemyHp = w => 14 * 1.125 ** (w - 1) * (1 + 0.08 * (w - 1));
export const enemyDmg = w => 1.9 * 1.1 ** (w - 1) * (1 + 0.04 * (w - 1));
export const enemyCount = w => Math.min(34, Math.floor(8 + w * 0.8));
export const waveJade = w => (2 + 0.55 * w ** 1.15) * 1.02 ** Math.max(0, w - 20);
export const isDraftWave = w => w % 4 === 2; // a choice after waves 2, 6, 10...

// Guardian spirits. Every linked bolt adds one shot's worth of casting time to its guardian's
// charge, so a faster pagoda does not summon more often, but a ring full of one link does.
export const SPIRIT_CHARGE = 10;
export const SPIRIT_TRICKLE = 0.2; // share of each charge that reaches the other guardians, so none is ever useless
export const SPIRIT_MAX = 10;
export const AWAKEN_JADE = [40, 250, 2000, 15000]; // for the first guardian, the second...
export const spiritJade = level => Math.ceil(60 * 2.2 ** (level - 1)); // to raise it from this level

// Omamori: lucky pouches worn on a run. value(level) runs from level 1 to 5.
// Each does something no upgrade, gift or relic does. says: the effect, given the shown value.
export const OMAMORI = {
  evil:    { name: 'Yakuyoke',      meaning: 'Warding off evil', kanji: '厄除', value: l => 0.25 + 0.15 * l, show: 'pct', says: v => `Once a run, a fatal blow instead restores ${v} of full health and throws every yokai back` },
  home:    { name: 'Kanai anzen',   meaning: 'Safe home',        kanji: '家内', value: l => 1 + 2 * l,       show: 'num', says: v => `Stops the first ${v} blows of every wave` },
  travel:  { name: 'Kotsu anzen',   meaning: 'Safe travels',     kanji: '交通', value: l => 0.06 + 0.04 * l, show: 'pct', says: v => `Every yokai walks ${v} slower, even tengu` },
  healing: { name: 'Byoki heiyu',   meaning: 'Healing',          kanji: '平癒', value: l => 0.1 + 0.08 * l, show: 'pct', says: v => `Mends ${v} of full health when a wave begins` },
  victory: { name: 'Katsumori',     meaning: 'Victory',          kanji: '勝守', value: l => 0.15 + 0.15 * l, show: 'pct', says: v => `Bosses, oni and stone walls take ${v} more damage` },
  ties:    { name: 'En-musubi',     meaning: 'Tied fates',       kanji: '縁結', value: l => 0.15 + 0.09 * l, show: 'pct', says: v => `${v} of bolts also strike the nearest other yokai` },
  trade:   { name: 'Shobai hanjo',  meaning: 'Thriving trade',   kanji: '商売', value: l => 22 - 2 * l,      show: 'num', says: v => `Every ${v}th upgrade in a run is free, whichever you pick` },
  fortune: { name: 'Kaiun',         meaning: 'Better fortune',   kanji: '開運', value: l => 0.03 + 0.02 * l, show: 'pct', says: v => `${v} of slain yokai drop five times the ki` },
  exams:   { name: 'Gokaku kigan',  meaning: 'Passing exams',    kanji: '合格', value: l => 0.1 + 0.08 * l,  show: 'pct', says: v => `${v} of gifts are given twice` },
  wealth:  { name: 'Kin-un',        meaning: 'Money luck',       kanji: '金運', value: l => 0.25 + 0.35 * l, show: 'pct', says: v => `Bosses leave ${v} more jade` },
};
export const OMAMORI_COPIES = [1, 3, 6, 10, 15]; // copies needed in all for level 1, 2...
export const OMAMORI_SLOTS = [1, 25, 50, 80];    // best wave needed for each slot
export const OFFERING_COINS = 3;
export const NEW_BOSS_COINS = 3; // for passing a boss for the first time; after that it leaves 1
export const LUCKY_KI = 5;
export const THROW_BACK = 150; // how far a warded fall pushes yokai
export const TIE_REACH = 130;
