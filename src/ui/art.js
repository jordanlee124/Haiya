// Every picture in the game, drawn in code. Light always comes from the top left.

export const COLOURS = { fire: '#ff7d52', frost: '#8fdcf5', storm: '#ffe169' };
const GLYPHS = { // on a 24 by 24 grid
  fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C10 7 11 4.500 12 2z',
  frost: 'M11 2h2v5l3-2 1 1.700-4 2.600v1.700l1.500-.9.300-4.600 2 .1-.2 3.500L21 6.500l1 1.700-4.300 2.500 3 1.600-.9 1.700-4.200-2.200L14 12l1.600.9 4.200-2.200.9 1.700-3 1.600L22 16.500l-1 1.700-4.400-2.600.2 3.500-2 .1-.3-4.600L13 13.700v1.700l4 2.600-1 1.700-3-2V22h-2v-4.300l-3 2L7 18l4-2.600v-1.700l-1.500.9-.3 4.600-2-.1.200-3.500L3 18.200l-1-1.700L6.300 14l-3-1.600.9-1.700 4.200 2.200L10 12l-1.600-.9-4.200 2.200-.9-1.700 3-1.600L2 7.500l1-1.700 4.400 2.600-.2-3.500 2-.1.300 4.600 1.500.9V8.600L7 6l1-1.700 3 2z',
  storm: 'M14 1 4 14h6l-2 9L20 9h-7z',
};

export const runeSvg = id => `<svg class="rune" viewBox="0 0 24 24" aria-hidden="true"><path fill="${COLOURS[id]}" d="${GLYPHS[id]}"/></svg>`;

export function drawRune(c, id, x, y, size) {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 24, size / 24);
  c.fillStyle = COLOURS[id];
  c.fill(new Path2D(GLYPHS[id]));
  c.restore();
}

const shape = (c, fill, d) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
const dot = (c, fill, x, y, rx, ry = rx) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };

// Sprites face left, stand on y = 0, and are about 40 units tall.
export const SPRITES = {
  goblin(c) {
    shape(c, '#4a2f22', 'M-7 0h6l1-8h-6zM2 0h6l-1-8H1z');
    shape(c, '#a04a2c', 'M-9-6Q-10-20 0-21 10-20 9-6 0-3-9-6z');
    shape(c, '#7d3521', 'M3-21Q10-19 9-6L3-5z');
    shape(c, '#c9d65a', 'M-11-26-22-31-11-19zM11-26 21-31 11-19z');
    dot(c, '#c9d65a', 0, -25, 11, 9.500);
    shape(c, '#a4b43e', 'M4-34Q12-31 11-24 10-17 3-16 9-24 4-34z');
    dot(c, '#fff6d8', -5, -26, 3); dot(c, '#fff6d8', 3, -26, 3); dot(c, '#2a1420', -6, -26, 1.500); dot(c, '#2a1420', 2, -26, 1.500);
    shape(c, '#2a1420', 'M-6-20Q-1-17 4-20L3-18Q-1-15-5-18z');
    shape(c, '#e4e2d5', 'M-14-4-19-20-13-17-10-5z'); shape(c, '#4a2f22', 'M-15-5-9-7-10-1-13-1z');
  },
  wolf(c) {
    shape(c, '#3d3a4f', 'M-10 0h4l2-12h-7zM9 0h4l1-12H7z');
    shape(c, '#6a6784', 'M-15-10Q-12-22 4-21 16-22 24-32 25-20 17-12 14-5 6-7L-8-6z');
    shape(c, '#53506b', 'M-10-8Q4-10 18-14 14-5 6-7L-8-6z');
    shape(c, '#6a6784', 'M-9-24-7-33-13-28-18-33-18-24-29-16-26-12-14-12-7-17z');
    shape(c, '#8e8baa', 'M-18-24-29-16-22-17-13-23z');
    dot(c, '#ffd35c', -17, -21, 1.700); dot(c, '#201628', -28, -16, 2);
    shape(c, '#fff6d8', 'M-25-12l2 4 2-4z');
  },
  troll(c) {
    shape(c, '#3f5a60', 'M-12 0h9l1-10h-11zM4 0h9l1-10H3z');
    shape(c, '#6f9298', 'M-17-8Q-20-32 0-34 20-32 17-8 0-3-17-8z');
    shape(c, '#55767d', 'M5-34Q20-30 17-8L6-5Q14-20 5-34z');
    shape(c, '#6b4630', 'M-17-13Q0-7 17-13L17-5Q0 0-17-5z');
    dot(c, '#6f9298', -3, -36, 11, 9); dot(c, '#8fb0b4', -6, -39, 5, 3);
    shape(c, '#fff6d8', 'M-11-32l2-6 2 6zM1-32l2-6 2 6z');
    dot(c, '#ffd35c', -8, -38, 2); dot(c, '#ffd35c', 1, -38, 2);
    shape(c, '#6f9298', 'M14-28Q24-22 21-8L15-9Q17-18 11-22z');
    shape(c, '#7a4e2e', 'M18-6 24-38Q30-42 31-34L23-4z');
  },
  hexer(c) {
    shape(c, '#7a3b83', 'M-11 0Q-9-22 0-27 10-22 12 0 0-4-11 0z');
    shape(c, '#5b2966', 'M0-27Q10-22 12 0L4-2Q7-16 0-27z');
    dot(c, '#e8b98f', -1, -27, 7, 6.500);
    shape(c, '#43204d', 'M-14-29Q0-24 13-29L6-32 8-46-6-32z');
    dot(c, '#d9ff8a', -4, -26, 1.500); dot(c, '#d9ff8a', 2, -26, 1.500);
    shape(c, '#6b4630', 'M-14 0h-3l1-30h2z'); dot(c, '#d9ff8a', -15.500, -32, 4); dot(c, '#fff', -16.500, -33, 1.500);
  },
  boss(c) {
    shape(c, '#4d2a20', 'M-13 0h10l1-10h-12zM4 0h10l1-10H3z');
    shape(c, '#c9705a', 'M-19-8Q-23-31 0-33 23-31 19-8 0-1-19-8z');
    shape(c, '#a65244', 'M8-32Q23-28 19-8L9-5Q17-18 8-32z');
    shape(c, '#e59a7c', 'M-13-10Q-14-24-3-25 8-24 7-9-3-5-13-10z');
    shape(c, '#3c2430', 'M-20-13Q0-5 20-13L19-5Q0 2-19-5z'); dot(c, '#ffd35c', -2, -6, 4, 3.500);
    dot(c, '#c9705a', -2, -35, 11, 9.500);
    shape(c, '#fff6d8', 'M-10-30l1-6 3 5zM2-31l3-5 1 6z');
    dot(c, '#fff', -6, -37, 2.500); dot(c, '#fff', 3, -37, 2.500); dot(c, '#2a1420', -7, -37, 1.300); dot(c, '#2a1420', 2, -37, 1.300);
    shape(c, '#ffd35c', 'M-13-41-15-52-8-46-2-54 4-46 11-52 9-41Q-2-38-13-41z');
    shape(c, '#8a8794', 'M-26-2-30-34-38-38-33-48-20-46-19-35-26-33-22-3z');
  },
};

export function drawSpire(c) {
  dot(c, '#2f6a4a88', 12, 10, 44, 17);
  dot(c, '#8f8a86', 0, 8, 31, 13); dot(c, '#b9b1a6', -1, 4, 30, 12);
  shape(c, '#efe3cb', 'M-21 4-17-46H17L21 4Q0 14-21 4z');
  shape(c, '#c4ae9b', 'M5-46H17L21 4Q14 9 6 9z');
  shape(c, '#d8c7b0', 'M-16-10h9v5h-9zM-8-28h9v5h-9zM-15-38h7v4h-7zM-3-2h8v5h-8z');
  shape(c, '#5b1b30', 'M-6 9V-4Q0-12 6-4V9Q0 11-6 9z');
  shape(c, '#efe3cb', 'M-23-46h46v-10h-7v5h-8v-5h-8v5h-8v-5h-8v5h-7zM-23-46h46l-5 6h-36z');
  shape(c, '#c4ae9b', 'M8-46h15v-10h-7v5H8zM8-46h15l-5 6H8z');
  shape(c, '#c2364f', 'M-18-51Q-8-66 0-94 8-66 18-51 0-44-18-51z');
  shape(c, '#8f2340', 'M0-94Q8-66 18-51 11-48 5-47 6-68 0-94z');
  dot(c, '#ffd35c', -1, -27, 4.500, 7); dot(c, '#fff3c4', -2, -28, 2, 4);
  shape(c, '#ffd35c', 'M-1-94h2v-15h-2z'); shape(c, '#ffd35c', 'M1-109 17-104 1-98z');
}

export function drawTree(c, tone) {
  const [dark, mid, light] = [['#123a34', '#1c5145', '#2a6852'], ['#17453d', '#256050', '#37795a']][tone];
  dot(c, '#0f332d66', 6, 3, 22, 8);
  shape(c, '#4a3328', 'M-4 2h8l-1-14h-6z');
  shape(c, dark, 'M-24-8Q-8-22 0-58 8-22 24-8 0 0-24-8z');
  shape(c, mid, 'M-20-9Q-8-24 0-58 3-26 10-6-6-3-20-9z');
  shape(c, light, 'M-13-13Q-5-28-1-50-1-28-3-12z');
}
