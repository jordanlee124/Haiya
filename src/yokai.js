// What the yokai book says, and what each page asks for. The fighting numbers are in data.js.

// How many must be beaten for the first, second and third stamp.
export const STAMPS_AT = { foe: [10, 250, 2500], boss: [1, 10, 50] };
// Jade for each stamp, before the multiplier of the realm the page belongs to.
export const STAMP_JADE = [5, 25, 100];
export const VOW_JADE = 50;
// Every yokai on a page needs this many stamps, and the vow must be kept, for the page to be whole.
export const PAGE_STAMPS = 2;

// page: the realm it is listed under, for yokai that live in several.
export const YOKAI = {
  kappa:    { page: 'vale', name: 'Kappa', kanji: '河童', lore: 'A river imp. Its strength is in the water it carries on its head, so it hates to bow.', trait: 'The most common yokai of the vale' },
  kitsune:  { page: 'vale', name: 'Kitsune', kanji: '狐', lore: 'A fox spirit. It grows another tail for every century it has fooled people.', trait: 'Quick, but falls easily' },
  oni:      { page: 'vale', name: 'Oni', kanji: '鬼', lore: 'A horned ogre with an iron club. Roasted beans thrown at the door keep it out.', trait: 'Shatter hits it twice as hard' },
  lantern:  { page: 'vale', name: 'Chochin-obake', kanji: '提灯お化け', lore: 'A paper lantern used for so long that it woke up, and has been licking people since.', trait: 'Spits fire from a distance' },
  tengu:    { page: 'vale', name: 'Tengu', kanji: '天狗', lore: 'A proud mountain spirit. Boastful monks are said to come back as one.', trait: 'Cannot be slowed or frozen' },
  nurikabe: { page: 'vale', name: 'Nurikabe', kanji: '塗壁', lore: 'A wall that blocks the road at night. Tap low with a stick and it lets you by.', trait: 'Takes half damage from all but Shatter' },
  boss:     { page: 'vale', name: 'Gashadokuro', kanji: 'がしゃどくろ', lore: 'The bones of the starved, joined into one giant. You hear its teeth before you see it.', trait: 'Shatter hits it twice as hard' },

  karakasa: { page: 'bamboo', name: 'Karakasa', kanji: '唐傘', lore: 'An umbrella left in a shed for a hundred years. It only wants to be taken outside.', trait: 'Moves in jumps' },
  kumo:     { page: 'bamboo', name: 'Kumo', kanji: '蜘蛛', lore: 'Spiders with a face on their backs. Where there is one, there are more.', trait: 'Comes in threes' },
  jorogumo: { page: 'bamboo', name: 'Jorogumo', kanji: '絡新婦', lore: 'A spider in the shape of a noblewoman. She plays the lute until her guest is wrapped.', trait: 'Calls spiders for as long as she lives' },

  yukidaruma: { page: 'snow', name: 'Yukidaruma', kanji: '雪達磨', lore: 'A snowman that followed the children home, and was hurt when they shut the door.', trait: 'Shrugs off the first three hits' },
  okuri:    { page: 'snow', name: 'Okuri-inu', kanji: '送り犬', lore: 'A wolf that walks behind travellers. It guards those who keep their feet.', trait: 'Very quick, and cannot be slowed or frozen' },
  yukionna: { page: 'snow', name: 'Yuki-onna', kanji: '雪女', lore: 'The snow woman. She once let a traveller live, if he would never speak of her.', trait: 'Slows your casting while she is in sight' },

  hone:     { page: 'yomi', name: 'Hone', kanji: '骨', lore: 'A warrior who did not notice that he had lost. He is still holding the line.', trait: 'Gets up once more after it falls' },
  wanyudo:  { page: 'yomi', name: 'Wanyudo', kanji: '輪入道', lore: 'A burning cartwheel with the face of a cruel lord, who now has to pull it himself.', trait: 'Crashes once. Only those you stop count here' },
  orochi:   { page: 'yomi', name: 'Orochi', kanji: '大蛇', lore: 'The great serpent of the old stories. It was beaten once, with eight vats of sake.', trait: 'Fiercer as it weakens' },
};

// One vow for each page: reach a wave in that realm without buying anything from one tab
// during the run. Upgrades that last do not break it.
export const VOWS = {
  vale:   { wave: 20, without: 'fortune', name: 'Vow of the empty purse' },
  bamboo: { wave: 30, without: 'defence', name: 'Vow of open doors' },
  snow:   { wave: 35, without: 'fortune', name: 'Vow of cold hands' },
  yomi:   { wave: 30, without: 'attack',  name: 'Vow of the silent brush' },
};

// Looks for the pagoda: the shade, the light and the trim of its roofs. They change nothing else.
// page: the page that brings it. The last one needs every stamp in the book.
export const ROOFS = {
  indigo: { name: 'Indigo tiles',   colours: ['#2c3767', '#4a5a96', '#ffc857'] },
  blossom: { name: 'Blossom tiles', colours: ['#a8466c', '#e07f9f', '#fff0f3'], page: 'vale' },
  moss:   { name: 'Bamboo thatch',  colours: ['#2b5f3f', '#5c9a5a', '#e4dd8c'], page: 'bamboo' },
  snow:   { name: 'Fresh snow',     colours: ['#8fb0d0', '#f4fbff', '#39a8ff'], page: 'snow' },
  ember:  { name: 'Yomi embers',    colours: ['#2a1622', '#5c2436', '#ff7a3a'], page: 'yomi' },
  gold:   { name: 'Golden pavilion', colours: ['#b07a1c', '#f2c14a', '#fff3c4'], page: 'all' },
};
