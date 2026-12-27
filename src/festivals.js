// The daily trials: what each festival changes, and what they pay. After changing any, run `npm run trials`.

export const TRIAL_GOALS = [10, 20, 30];  // reaching each of these waves lights a lantern
export const TRIAL_AFTER = 10;            // the wave whose boss must fall once before trials open
export const TRIAL_JADE_MINUTES = 5;      // each lantern pays this many minutes of the best run's jade
export const TRIAL_JADE_LEAST = 15;

// Everyone plays a trial with this same pagoda, so it is as hard on the first day as on the hundredth.
export const TRIAL_PAGODA = {
  damage: 16, speed: 10, crit: 17, critPow: 6, range: 10, health: 18, regen: 10, armour: 8, bounty: 4, tribute: 4,
};

// says: the rule, for the player. scene: the realm it looks like, which does not make it harder.
// stats: multiply the pagoda's. closed: upgrades that cannot be bought. ki: extra at the start.
// spirits: guardians that come along. foes: the first wave each yokai appears in, most common first.
// many: how many come. hp, dmg and pace multiply theirs. rises: share of health every one gets up with, once.
// burst: share of its health a slain yokai deals to those around it. boss, bossEvery: who leads, and how often.
export const FESTIVALS = {
  setsubun: {
    name: 'Setsubun', kanji: '節分', scene: 'snow',
    says: 'Only big yokai come. Each one slain pays double ki.',
    foes: { oni: 1, nurikabe: 8 }, many: 0.9, hp: 2.7, dmg: 2.3, stats: { bounty: 2 },
  },
  hina: {
    name: 'Hinamatsuri', kanji: '雛祭', scene: 'vale',
    says: 'All four guardians come along, but every yokai has far more health.',
    spirits: { byakko: 5, suzaku: 5, genbu: 5, seiryu: 5 }, hp: 2.5,
  },
  kodomo: {
    name: "Children's Day", kanji: '端午', scene: 'vale',
    says: 'Twice as many yokai, all small and quick.',
    foes: { kitsune: 1, kappa: 1, karakasa: 4 }, many: 2, hp: 1.4, dmg: 1.2, pace: 1.3,
  },
  tanabata: {
    name: 'Tanabata', kanji: '七夕', scene: 'bamboo',
    says: 'Critical hits are two and a half times as likely. The pagoda has half its health.',
    dmg: 1.5, hp: 1.5, stats: { crit: 2.5, health: 0.5 },
  },
  gion: {
    name: 'Gion Matsuri', kanji: '祇園', scene: 'vale',
    says: 'A boss leads every third wave. Fewer yokai follow.',
    bossEvery: 3, many: 0.6, hp: 1.8, dmg: 1.4,
  },
  obon: {
    name: 'Obon', kanji: 'お盆', scene: 'yomi',
    says: 'Every fallen yokai gets up once more, with half its health.',
    foes: { hone: 1, lantern: 3, kitsune: 5, oni: 8 }, rises: 0.5,
  },
  hanabi: {
    name: 'Fireworks night', kanji: '花火', scene: 'bamboo',
    says: 'Slain yokai burst and hurt those around them. Far more of them come.',
    many: 1.8, burst: 0.5, hp: 2, dmg: 1.6,
  },
  tsukimi: {
    name: 'Moon viewing', kanji: '月見', scene: 'bamboo',
    says: 'The pagoda sees only half as far, but casts twice as fast.',
    foes: { kappa: 1, kitsune: 3, oni: 5, karakasa: 8, tengu: 16 }, hp: 2.2, dmg: 2, stats: { range: 0.5, speed: 2 },
  },
  ebisu: {
    name: 'Toka Ebisu', kanji: '恵比寿', scene: 'snow',
    says: 'You begin with a fortune in ki, but slain yokai pay none.',
    ki: 1500, stats: { bounty: 0 },
  },
  hadaka: {
    name: 'Hadaka Matsuri', kanji: '裸祭', scene: 'snow',
    says: 'Defence upgrades are closed. Bolts hit twice as hard.',
    closed: ['health', 'regen', 'armour', 'thorns'], hp: 3, dmg: 1.6, stats: { damage: 2 },
  },
};

// Decorations for the clearing, for good. They change nothing else. lanterns: how many in all bring it.
export const KEEPSAKES = {
  strings:   { name: 'Paper lanterns',    lanterns: 3,  does: 'Strings of lights around the pagoda' },
  carp:      { name: 'Carp streamers',    lanterns: 8,  does: 'Three carp that swim in the wind' },
  fireworks: { name: 'Fireworks',         lanterns: 15, does: 'Light the sky when a boss falls' },
  wishes:    { name: 'Wishing bamboo',    lanterns: 24, does: 'Paper wishes tied to its branches' },
  tanuki:    { name: 'Dancing tanuki',    lanterns: 36, does: 'Three of them, by the stepping stones' },
  gold:      { name: 'Golden phoenix',    lanterns: 50, does: 'Stands on the very top of the pagoda' },
};
