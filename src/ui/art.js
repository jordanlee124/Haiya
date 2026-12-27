// Every picture in the game, drawn in code. Light always comes from the top left.

export const COLOURS = { fire: '#ff6b45', frost: '#7fd4f7', storm: '#ffe05c' };
const INK = { fire: '#d93a26', frost: '#1f7fb8', storm: '#a87400' }; // the same elements, inked on paper
const PAPER = 'M3 0h18v32H3z', BAND = 'M3 0h18v4H3zM3 29h18v3H3z';
const GLYPHS = { // on a 24 by 24 grid
  fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 2.5-6 .5 1.5 1 2 2 2.5C10 7 11 4.5 12 2z',
  frost: 'M11 2h2v5l3-2 1 1.7-4 2.6v1.7l1.5-.9.3-4.6 2 .1-.2 3.5L21 6.5l1 1.7-4.3 2.5 3 1.6-.9 1.7-4.2-2.200L14 12l1.6.9 4.2-2.2.9 1.7-3 1.600L22 16.500l-1 1.7-4.4-2.6.2 3.5-2 .1-.3-4.600L13 13.700v1.700l4 2.6-1 1.7-3-2V22h-2v-4.300l-3 2L7 18l4-2.600v-1.700l-1.5.9-.3 4.6-2-.1.2-3.500L3 18.200l-1-1.700L6.3 14l-3-1.6.9-1.7 4.2 2.200L10 12l-1.6-.9-4.2 2.2-.9-1.7 3-1.600L2 7.500l1-1.7 4.4 2.6-.2-3.5 2-.1.3 4.6 1.5.9V8.600L7 6l1-1.7 3 2z',
  storm: 'M14 1 4 14h6l-2 9L20 9h-7z',
};

// A charm is an ofuda: a paper strip with the element inked on it.
export const charmSvg = id => `<svg class="charm" viewBox="0 0 24 32" aria-hidden="true"><path fill="#fdf3de" d="${PAPER}"/><path fill="${INK[id]}" d="${BAND}"/><path fill="${INK[id]}" transform="translate(3.6 8) scale(.7)" d="${GLYPHS[id]}"/></svg>`;

export function drawCharm(c, id, x, y, height) {
  c.save();
  c.translate(x, y);
  c.scale(height / 32, height / 32);
  c.translate(-12, -16);
  c.fillStyle = '#fdf3de'; c.fill(new Path2D(PAPER));
  c.fillStyle = INK[id]; c.fill(new Path2D(BAND));
  c.translate(3.6, 8); c.scale(0.7, 0.7);
  c.fill(new Path2D(GLYPHS[id]));
  c.restore();
}

export const LINK_COLOURS = { focus: '#ffffff', shatter: '#8fe3ff', overload: '#ff9a4d', stasis: '#c3b1ff' };

export const shape = (c, fill, d) => { c.fillStyle = fill; c.fill(new Path2D(d)); };
export const line = (c, stroke, width, d) => { c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.stroke(new Path2D(d)); };
export const dot = (c, fill, x, y, rx, ry = rx) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };

// Sprites face left, stand on y = 0, and are about 40 units tall.
export const SPRITES = {
  // River imp with a turtle shell and a dish of water on its head.
  kappa(c) {
    dot(c, '#6b4a2b', 6, -14, 12, 13); dot(c, '#8c6538', 5, -16, 9, 10);
    line(c, '#6b4a2b', 1.5, 'M0-20 14-10M1-9 13-22');
    shape(c, '#3f8f5a', 'M-8 1h7l1-8h-7zM2 1h7L8-7H2z');
    dot(c, '#57b06c', -3, -13, 9, 11); dot(c, '#e9dc9a', -5, -12, 6, 8);
    shape(c, '#3f8f5a', 'M-10-17-18-8-14-6-6-12z');
    dot(c, '#57b06c', -3, -28, 11, 9.5); shape(c, '#3f8f5a', 'M2-37Q10-34 8-26 6-19-1-19 6-26 2-37z');
    shape(c, '#1f3d33', 'M-15-31-12-38-7-34-3-39 2-34 7-38 9-30Q-3-35-15-31z');
    dot(c, '#bfeaf5', -3, -37, 6, 2.5); dot(c, '#fff', -5, -37.5, 2, 0.8);
    dot(c, '#fff', -8, -29, 3); dot(c, '#fff', 0, -29, 3); dot(c, '#1d1a2b', -9, -29, 1.5); dot(c, '#1d1a2b', -1, -29, 1.5);
    shape(c, '#f2b33d', 'M-17-23Q-9-28-2-24-8-18-17-23z');
  },
  // White fox spirit with three tails.
  kitsune(c) {
    shape(c, '#e9dff0', 'M8-12Q20-16 20-34 30-22 14-7zM8-11Q26-10 32-24 34-6 12-5zM8-12Q12-24 8-38 22-26 14-9z');
    shape(c, '#e5533b', 'M20-34Q25-28 23-21L18-24zM32-24Q34-16 28-10L25-15zM8-38Q15-32 16-25L10-26z');
    shape(c, '#d3c4e0', 'M-9 0h4l2-12h-6zM7 0h4l1-12H5z');
    shape(c, '#fffaf5', 'M-14-10Q-10-20 4-18 15-17 13-8 6-4-12-6z');
    shape(c, '#fffaf5', 'M-9-23-7-34-13-28-18-34-18-24-29-15-25-12-14-12-6-16z');
    shape(c, '#e5533b', 'M-7-34-8-27-12-28zM-18-34-17-27-14-28zM-16-18-9-20-10-17z');
    shape(c, '#e5533b', 'M-13-13-5-17-3-11-10-8z'); dot(c, '#ffe05c', -7, -10, 2);
    line(c, '#1d1a2b', 1.5, 'M-20-19-16-21'); dot(c, '#1d1a2b', -28, -15, 1.7);
  },
  // Horned ogre with a tiger-skin wrap and an iron club.
  oni(c) {
    shape(c, '#a82c2c', 'M-12 0h9l1-10h-11zM4 0h9l1-10H3z');
    shape(c, '#e04a3f', 'M-17-8Q-20-31 0-33 20-31 17-8 0-3-17-8z');
    shape(c, '#b8332f', 'M5-33Q20-29 17-8L6-5Q14-20 5-33z');
    shape(c, '#f5b63d', 'M-17-14Q0-8 17-14L18-4 10-6 5-1 0-6-6-1-10-6-18-4z');
    line(c, '#1d1a2b', 2, 'M-12-11-10-7M-4-9-3-5M5-9 4-5M12-11 11-7');
    dot(c, '#1d1a2b', -2, -40, 12, 8); dot(c, '#e04a3f', -3, -36, 11, 9);
    shape(c, '#fff3d6', 'M-12-42-13-53-6-44zM1-44 7-53 7-42z');
    dot(c, '#fff', -8, -37, 2.6); dot(c, '#fff', 1, -37, 2.6); dot(c, '#1d1a2b', -9, -37, 1.3); dot(c, '#1d1a2b', 0, -37, 1.3);
    line(c, '#1d1a2b', 1.8, 'M-12-42-6-40M4-42-1-40');
    shape(c, '#fff', 'M-10-31l1.5-5 2 5zM0-31l1.5-5 2 5z');
    shape(c, '#e04a3f', 'M14-27Q24-21 21-7L15-8Q17-17 11-21z');
    shape(c, '#3b3f5c', 'M17-6 23-40Q30-45 33-37L23-3z'); for (const [x, y] of [[26, -36], [29, -30], [24, -27], [27, -20]]) dot(c, '#aab0cf', x, y, 1.5);
  },
  // Haunted paper lantern. It floats, and spits fire from a distance.
  lantern(c) {
    dot(c, '#ffb35c55', 0, -22, 20, 22);
    shape(c, '#1d1a2b', 'M-7-42H7v4H-7zM-6-8H6v4H-6z'); line(c, '#1d1a2b', 1.5, 'M0-42V-47');
    dot(c, '#ffcf70', 0, -23, 13, 16); shape(c, '#f2914a', 'M4-38Q13-34 13-23 13-12 4-8 10-22 4-38z');
    line(c, '#c9572f', 1.2, 'M-9-34Q0-31 9-34M-12-28Q0-25 12-28M-12-17Q0-14 12-17');
    dot(c, '#fff', -3, -26, 6, 5.5); dot(c, '#d93a26', -5, -26, 3); dot(c, '#1d1a2b', -5.5, -26, 1.5);
    shape(c, '#1d1a2b', 'M-11-18Q-2-14 8-18 4-9-3-10-9-11-11-18z');
    shape(c, '#ef5a78', 'M-6-14Q0-14 2-13 2-3-3 1-8 0-6-14z');
  },
  // Crow-winged mountain spirit. It flies over ice.
  tengu(c) {
    shape(c, '#2b2f52', 'M4-22Q18-44 34-40 30-34 32-30 26-28 26-22 20-22 18-15 10-14 4-12zM-4-24Q-12-42-26-42-22-34-22-30-15-28-13-18z');
    shape(c, '#454b7d', 'M4-22Q16-40 30-38 18-30 6-16z');
    shape(c, '#1d1a2b', 'M-7 0h4l1-7h-5zM3 0h4L6-7H2z');
    shape(c, '#fff6ec', 'M-10-6Q-11-22 0-23 11-22 10-6 0-2-10-6z'); shape(c, '#6a4fa0', 'M-10-12Q0-8 10-12V-5Q0-1-10-5z');
    dot(c, '#e04a3f', -2, -29, 9, 8.5); shape(c, '#c23a30', 'M-8-30-25-32-24-28-8-25z');
    dot(c, '#fff', -6, -32, 2.2); dot(c, '#1d1a2b', -7, -32, 1.1); line(c, '#fff', 2, 'M-9-36-3-35M-5-22 3-22');
    shape(c, '#1d1a2b', 'M-7-37H2L0-43H-5z');
  },
  // Nurikabe: a walking wall.
  nurikabe(c) {
    shape(c, '#6f6a66', 'M-13 0h9v-7h-9zM4 0h9v-7H4z');
    shape(c, '#a8a29b', 'M-20-5-19-42Q0-47 19-42L20-5Q0-1-20-5z'); shape(c, '#857f79', 'M9-44Q15-43 19-42L20-5 8-3z');
    line(c, '#857f79', 1.5, 'M-19-15H8M-19-33H9M-8-15V-4M0-44V-33'); shape(c, '#7fae5c', 'M-19-42Q-8-46-2-45-6-39-9-41-13-36-19-37z');
    dot(c, '#fff', -9, -26, 3.5); dot(c, '#fff', 3, -26, 3.5); dot(c, '#1d1a2b', -10, -26, 1.7); dot(c, '#1d1a2b', 2, -26, 1.7);
    line(c, '#1d1a2b', 2, 'M-9-19H2');
  },
  // Gashadokuro: a giant skeleton that rises from the ground.
  boss(c) {
    dot(c, '#6a5acd44', 0, -24, 33, 32);
    line(c, '#cfc3b2', 5, 'M-15-24Q-30-20-27-4M15-24Q30-20 27-4'); line(c, '#cfc3b2', 2.5, 'M-27-4-32 1M-27-4-27 2M-27-4-22 1M27-4 32 1M27-4 27 2M27-4 22 1');
    shape(c, '#cfc3b2', 'M-2-28H3V0H-2z');
    line(c, '#f7eedd', 3.5, 'M0-22Q-16-24-16-14M0-15Q-14-17-14-8M0-8Q-11-10-10-2M1-22Q17-24 17-14M1-15Q15-17 15-8M1-8Q12-10 11-2');
    line(c, '#f7eedd', 5, 'M-15-25Q0-29 15-25');
    dot(c, '#f7eedd', 0, -43, 17, 15); shape(c, '#cfc3b2', 'M7-57Q18-52 17-42 16-33 8-30 14-43 7-57z');
    shape(c, '#f7eedd', 'M-11-35H10L8-25H-9z'); line(c, '#2a2350', 1.4, 'M-10-30H9M-6-33V-26M-2-33V-26M2-33V-26M6-33V-26');
    dot(c, '#2a2350', -7, -43, 5.5, 5); dot(c, '#2a2350', 6, -43, 5, 5); dot(c, '#ff5a3c', -8, -43, 2.2); dot(c, '#ff5a3c', 5, -43, 2.2);
    shape(c, '#2a2350', 'M-2-35 0-39 2-35z');
  },
};

// roof: the shade, the light and the trim of the tiles.
export function drawPagoda(c, [shade, light, trim] = ['#2c3767', '#4a5a96', '#ffc857']) {
  dot(c, '#4a5a4a77', 14, 10, 46, 17);
  shape(c, '#a9a49c', 'M-34 2H34L38 12Q0 22-38 12z'); shape(c, '#cdc7bb', 'M-34 2Q0-6 34 2 0 10-34 2z');
  const storey = (y, w, h) => {
    shape(c, '#fdf3e3', `M${-w} ${y}V${y - h}H${w}V${y}z`); shape(c, '#dccbbd', `M${w * 0.35} ${y}V${y - h}H${w}V${y}z`);
    for (const k of [-1, -0.36, 0.36, 1]) shape(c, k < 0.5 ? '#e5452f' : '#b52f25', `M${w * k - 1.8} ${y}V${y - h}h3.6V${y}z`);
    shape(c, '#b52f25', `M${-w - 3} ${y - 3}H${w + 3}v3H${-w - 3}z`);
  };
  const roof = (y, w, top) => {
    shape(c, shade, `M${-w - 5} ${y - 7}Q${-w * 0.7} ${y - 2} ${-top} ${y - 15}H${top}Q${w * 0.7} ${y - 2} ${w + 5} ${y - 7}Q${w * 0.8} ${y + 3} 0 ${y + 3} ${-w * 0.8} ${y + 3} ${-w - 5} ${y - 7}z`);
    shape(c, light, `M${-w - 5} ${y - 7}Q${-w * 0.7} ${y - 2} ${-top} ${y - 15}H${top * 0.2}Q0 ${y - 4} ${-w * 0.2} ${y} ${-w * 0.8} ${y + 1} ${-w - 5} ${y - 7}z`);
    line(c, trim, 1.6, `M${-w * 0.86} ${y - 0.5}Q0 ${y + 5} ${w * 0.86} ${y - 0.5}`);
  };
  storey(3, 21, 20); shape(c, '#3a2030', 'M-5 3V-11H5V3z'); line(c, '#ffc857', 1.4, 'M0-10V2');
  roof(-17, 31, 17);
  storey(-31, 16, 14); dot(c, '#ffd98a', 0, -38, 3.5); roof(-45, 25, 13);
  storey(-59, 12, 12); dot(c, '#ffd98a', 0, -65, 3); roof(-71, 20, 3);
  line(c, '#e0a52e', 2.5, 'M0-85V-108'); for (const y of [-90, -94, -98]) line(c, '#ffc857', 2, `M-4 ${y}H4`); dot(c, '#ffc857', 0, -108, 2.8);
}

export function drawTree(c, kind) {
  dot(c, '#2a3f4466', 6, 3, 22, 8);
  if (kind === 'pine') {
    shape(c, '#4a3440', 'M-3 2h7L2-20h-4z');
    shape(c, '#1f4a4a', 'M-24-8Q-10-20-15-22-8-36-9-38 0-50 0-60 1-50 10-38 9-36 16-22 11-20 24-8 0 0-24-8z');
    shape(c, '#2f6660', 'M-21-9Q-9-20-13-22-6-36-7-38 0-50 0-60 1-44 2-34 3-16 6-5-8-4-21-9z');
    return;
  }
  line(c, '#4a3440', 5, 'M0 1Q-3-10 1-20M0-13-10-25M1-14 11-26');
  const [shade, mid, light] = kind === 'pale' ? ['#e79ab4', '#f9c3d2', '#fff0f3'] : ['#cf6d93', '#f093b0', '#fcc4d3'];
  for (const [x, y, r] of [[-13, -27, 13], [12, -26, 14], [2, -40, 15], [0, -24, 13]]) dot(c, shade, x + 2, y + 3, r, r * 0.88);
  for (const [x, y, r] of [[-14, -29, 12], [11, -29, 12], [0, -42, 13], [-1, -28, 11]]) dot(c, mid, x, y, r, r * 0.86);
  for (const [x, y, r] of [[-18, -33, 5], [-4, -47, 6.5], [7, -34, 4.5]]) dot(c, light, x, y, r, r * 0.75);
}

export function drawTorii(c) {
  dot(c, '#4a5a4a55', 10, 4, 44, 8);
  shape(c, '#e5452f', 'M-28 3-24-48h7L-20 3zM20 3 17-48h7L28 3z'); shape(c, '#b52f25', 'M-23 3-19-48h2L-20 3zM25 3 22-48h2L28 3z');
  shape(c, '#2c3040', 'M-30-3h12v7h-12zM18-3h12v7H18z');
  shape(c, '#e5452f', 'M-31-40H31v6H-31z'); shape(c, '#b52f25', 'M-3-50H3v10H-3z');
  shape(c, '#e5452f', 'M-40-60Q0-50 40-60L37-49Q0-44-37-49z'); shape(c, '#2c3040', 'M-43-65Q0-54 43-65L40-58Q0-49-40-58z');
}

export function drawStoneLantern(c) {
  dot(c, '#4a5a4a55', 4, 2, 13, 5);
  shape(c, '#a9a8a4', 'M-8 2H8L5-3H3v-13H-3v13h-2zM-8-16H8v-3H-8z'); shape(c, '#c9c7c0', 'M-6-19H6v-9H-6z'); shape(c, '#ffd98a', 'M-3-20H3v-7H-3z');
  shape(c, '#8d8c8b', 'M-13-27Q-5-31-2-38H2Q5-31 13-27z'); dot(c, '#a9a8a4', 0, -39, 2.5);
}

export function drawPond(c) {
  dot(c, '#8f9a80', 0, 2, 56, 32); dot(c, '#3f8ea6', 0, 0, 51, 27); dot(c, '#62b3c4', -6, -4, 40, 18);
  line(c, '#d9f3f5', 1.5, 'M-30-8Q-20-12-10-8M2-14Q10-17 18-14');
  for (const [x, y, fill, turn] of [[-14, 5, '#ff7448', 0.4], [14, 1, '#fff6ea', -0.5], [4, 13, '#ff7448', 2.8]]) {
    c.save(); c.translate(x, y); c.rotate(turn); shape(c, fill, 'M-9 0Q-2-5 6-1L11-4 10 4 6 1Q-2 5-9 0z'); c.restore();
  }
  for (const [x, y] of [[33, 7], [27, 14], [-36, 6]]) dot(c, '#7fae5c', x, y, 6, 3.6);
  for (const [x, y, r] of [[-50, 8, 8], [-38, 22, 9], [44, 18, 9], [51, -4, 7], [22, -25, 8]]) { dot(c, '#8d8f8d', x, y + 1, r, r * 0.65); dot(c, '#c4c4bd', x - 1, y - 1, r * 0.8, r * 0.45); }
}
