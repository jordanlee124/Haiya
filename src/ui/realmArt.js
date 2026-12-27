// How each realm looks: its yokai and bosses, its trees, and the colours of its ground.
import { shape, line, dot } from './art.js';

// Same rules as SPRITES in art.js: facing left, standing on y = 0, light from the top left.
export const REALM_SPRITES = {
  // Karakasa: an old paper umbrella that hops on one leg.
  karakasa(c) {
    line(c, '#f0c9a0', 5, 'M1-14V-3'); shape(c, '#6b4a2b', 'M-8 1H7V-3H-8zM-6 4h3V0h-3zM2 4h3V0H2z');
    line(c, '#f0c9a0', 3, 'M-11-22Q-19-22-19-15M12-22Q20-24 21-30');
    shape(c, '#7a4fa8', 'M0-56Q-14-34-17-13L-10-16-5-12 1-16 7-12 12-16 18-13Q15-34 0-56z');
    shape(c, '#9b6fd0', 'M0-56Q-14-34-17-13L-10-16Q-9-36 0-56zM0-56Q-3-34-5-12L1-16Q3-36 0-56z');
    line(c, '#e8d9f7', 1.2, 'M0-56Q-9-36-10-16M0-56Q-1-34 1-16M0-56Q10-36 12-16'); line(c, '#6b4a2b', 3, 'M0-55V-60');
    dot(c, '#fff', -5, -33, 7, 6.5); dot(c, '#d63a26', -7, -33, 3.5); dot(c, '#1d1a2b', -7.5, -33, 1.8);
    shape(c, '#1d1a2b', 'M-13-23Q-4-20 6-23 2-15-5-16-11-17-13-23z'); shape(c, '#ef5a78', 'M-8-19Q-3-19 0-18-1-6-5-5-9-7-8-19z');
  },
  // Kumo: a small spider with a face on its back. Comes in threes.
  kumo(c) {
    line(c, '#2b2338', 2.5, 'M-6-12-18-22-23-4M-5-10-13-15-15 0M5-12 17-24 24-4M5-10 14-16 17 0M-6-9-9 1M7-9 10 1');
    dot(c, '#2b2338', 6, -15, 13, 11); dot(c, '#54406e', 4, -17, 10, 8);
    shape(c, '#ffc857', 'M-2-20 4-17-1-14zM12-20 6-17 11-14zM0-11H9L4.5-8z');
    dot(c, '#3b2f4d', -9, -11, 7.5, 6.5); dot(c, '#ff5a3c', -13, -13, 1.8); dot(c, '#ff5a3c', -8, -14, 1.8); dot(c, '#ff5a3c', -11, -10, 1.2);
    line(c, '#fff', 1.5, 'M-14-7V-4M-10-6V-3');
  },
  // Yukidaruma: a round snow spirit. Its packed snow takes the first few hits.
  yukidaruma(c) {
    dot(c, '#a9c6dd', 2, -13, 18, 14); dot(c, '#f4fbff', 0, -14, 16, 13);
    dot(c, '#a9c6dd', 1, -34, 14, 13); dot(c, '#f4fbff', -1, -35, 12, 11.5);
    shape(c, '#d63a26', 'M-13-27Q0-20 14-27L15-22Q0-15-14-22zM6-23 14-10 7-9 2-21z');
    line(c, '#5b4030', 2.5, 'M14-20 27-30M23-27 24-34M-14-18-26-24M-22-22-27-18');
    line(c, '#1d1a2b', 2.4, 'M-12-41-5-38M9-41 3-38'); dot(c, '#1d1a2b', -7, -36, 2.2); dot(c, '#1d1a2b', 4, -36, 2.2);
    line(c, '#1d1a2b', 2, 'M-7-28-2-30 4-28'); shape(c, '#c98a3c', 'M-14-45 0-57 13-45Q0-41-14-45z'); shape(c, '#e8b566', 'M-14-45 0-57 3-44Q-6-43-14-45z');
  },
  // Okuri-inu: a wolf of the mountain pass. Cold means nothing to it.
  okuri(c) {
    shape(c, '#6d86ad', 'M12-18Q27-22 31-36 37-18 20-9z'); shape(c, '#5b7196', 'M-7 1h5l1-13h-7zM9 1h5l2-13H8z');
    shape(c, '#a9bfdd', 'M-13 1h5l2-14h-8zM14 1h5L18-13H11z');
    shape(c, '#c9daf0', 'M-16-12Q-14-25 0-23 18-24 20-12 14-6-6-7z'); shape(c, '#eef6ff', 'M-15-22-8-29 0-24 5-28 8-22 0-15-10-12z');
    shape(c, '#a9bfdd', 'M-9-26-7-37-14-31-20-37-20-27-32-18-29-13-17-13-7-18z'); shape(c, '#eef6ff', 'M-20-24-32-18-29-13-18-13z');
    shape(c, '#1d1a2b', 'M-34-19-29-21-29-16z'); shape(c, '#39d0ff', 'M-22-24-16-26-17-22z'); line(c, '#fff', 1.8, 'M-27-13V-10M-23-13V-9');
  },
  // Hone: a fallen warrior's bones. Gets up once after it is beaten.
  hone(c) {
    line(c, '#cfc3b2', 4, 'M-5-12-8 0M5-12 8 0M-8 0H-12M8 0H4'); line(c, '#f7eedd', 3, 'M0-30V-12M-8-26Q0-30 8-26M-7-21Q0-24 7-21M-6-16Q0-18 6-16');
    shape(c, '#7a2436', 'M-10-15H10L12-6 6-9 0-5-6-9-12-6z'); shape(c, '#a83248', 'M-10-15H2L0-5-6-9-12-6z');
    line(c, '#f7eedd', 3, 'M8-26 16-20 9-14M-8-26-17-22-21-27'); line(c, '#8f9ab5', 3, 'M-20-24-29-52'); line(c, '#e8eefc', 1.2, 'M-21-25-30-51'); line(c, '#ffc857', 3, 'M-24-26-17-28');
    dot(c, '#f7eedd', -1, -39, 9.5, 9); shape(c, '#f7eedd', 'M-8-33H5L4-28H-7z'); dot(c, '#2a1622', -5, -39, 3); dot(c, '#2a1622', 3, -39, 2.8); dot(c, '#7dffb0', -5, -39, 1.4); dot(c, '#7dffb0', 3, -39, 1.4);
    shape(c, '#2c3040', 'M-13-42Q-10-54 0-53 11-53 11-41L14-36 8-40Q0-46-13-42z'); shape(c, '#ffc857', 'M-10-46-17-58-5-50zM0-50 8-62 4-49z');
  },
  // Wanyudo: a burning cartwheel with a face. Crashes into the pagoda once and is gone.
  wanyudo(c) {
    shape(c, '#ff6b2b', 'M-19-10Q-28-28-14-40-16-50-8-56-4-46 4-48 8-60 14-66 14-50 22-46 32-34 26-20 32-14 30-6 22-8 16 4 0 3-14 3-19-10z');
    shape(c, '#ffc857', 'M-16-12Q-22-28-10-38-4-44 6-42 12-48 14-54 14-44 19-38 26-24 18-10 8 0-6-2z');
    dot(c, '#3b2430', 0, -20, 19, 19); dot(c, '#8a5a3a', 0, -20, 16.5, 16.5); dot(c, '#3b2430', 0, -20, 12.5);
    line(c, '#8a5a3a', 3, 'M0-36V-4M-16-20H16M-11-31 11-9M11-31-11-9'); dot(c, '#e98a6a', -1, -20, 9.5); dot(c, '#c9634a', 2, -18, 6);
    line(c, '#1d1a2b', 2.2, 'M-9-26-3-23M7-26 2-23'); dot(c, '#fff', -5, -21, 2.3); dot(c, '#fff', 3, -21, 2.3); dot(c, '#1d1a2b', -5.5, -21, 1.1); dot(c, '#1d1a2b', 2.5, -21, 1.1);
    shape(c, '#1d1a2b', 'M-7-16H5L3-12H-5z'); line(c, '#fff', 1.5, 'M-5-15H3');
  },

  // Jorogumo: a spider in the shape of a noblewoman. Calls her brood while she lives.
  jorogumo(c) {
    dot(c, '#ffc85733', 0, -28, 36, 36);
    line(c, '#2b2338', 4, 'M-8-16-30-38-40-4M-6-13-23-24-27 2M10-16 32-42 42-6M10-13 25-25 31 2');
    line(c, '#ffc857', 4, 'M-27-35-32-30M29-38 34-32M-22-22-24-15M24-23 27-15');
    dot(c, '#2b2338', 11, -17, 21, 16); dot(c, '#463358', 8, -20, 17, 12); shape(c, '#ffc857', 'M2-29 26-28 24-24 4-24zM0-19 29-18 27-14 2-14z'); dot(c, '#d63a26', 14, -9, 4);
    shape(c, '#b52f45', 'M-19-10-14-36Q-6-41 3-36L8-8Q-6-2-19-10z'); shape(c, '#e4526a', 'M-19-10-14-36Q-9-39-5-39L-7-6Q-14-6-19-10z');
    shape(c, '#ffc857', 'M-16-24H5.500L6.5-17H-17z'); shape(c, '#fff3e8', 'M-11-38-5-29 0-38z');
    shape(c, '#e4526a', 'M-14-34-29-27-31-17-22-19-13-25zM2-34 13-30 14-19 6-23z'); dot(c, '#fff3e8', -29, -20, 2.8);
    shape(c, '#1d1a2b', 'M-18-30Q-20-60-5-62 11-61 8-30L2-34H-12z'); dot(c, '#fff3e8', -6, -46, 9, 10); shape(c, '#1d1a2b', 'M-16-46Q-14-58-5-58 5-57 4-46L0-52H-9z');
    dot(c, '#1d1a2b', -5, -64, 7, 5); line(c, '#ffc857', 2, 'M-17-66 6-61M8-66-9-61');
    dot(c, '#d63a26', -10, -46, 1.8); dot(c, '#d63a26', -3, -46, 1.8); dot(c, '#d63a26', -8.5, -50, 1); dot(c, '#d63a26', -4.5, -50, 1); shape(c, '#d63a26', 'M-9-40H-4L-6.5-38z');
  },
  // Yuki-onna: the snow woman. Casting slows while she is near.
  yukionna(c) {
    dot(c, '#d9f4ff33', 0, -30, 37, 38); dot(c, '#d9f4ff44', 0, -30, 28, 31);
    shape(c, '#26375f', 'M-9-62Q12-68 14-44 16-20 27-8 12-10 7-22L-8-30z');
    shape(c, '#b9d6ee', 'M-15-34Q-2-42 11-34 14-16 26 0 12-3 8 3 1-3-6 3-12-3-21 1-14-16-15-34z'); shape(c, '#f6fcff', 'M-15-34Q-6-40 1-38-1-16 1-1L-6 3Q-12-3-21 1-14-16-15-34z');
    shape(c, '#7fb2dc', 'M-15-25Q-2-21 12-25L13-18Q-2-14-15-18z'); line(c, '#7fb2dc', 1.4, 'M-12-9V-3M-9-6H-15M9-10V-4M6-7H12');
    shape(c, '#f6fcff', 'M-13-34-32-36-38-20-27-24-13-25z'); shape(c, '#b9d6ee', 'M-32-36-38-20-34-21.5-29-35zM9-34 24-28 27-14 17-19 10-25z'); dot(c, '#e4f2fb', -36, -30, 3);
    shape(c, '#26375f', 'M-18-30Q-20-60-4-62 12-60 9-32L3-38H-12z'); dot(c, '#eef8ff', -5, -46, 9, 10.5); shape(c, '#26375f', 'M-15-46Q-13-59-4-59 6-58 5-46L-3-54z');
    shape(c, '#39a8ff', 'M-12-46-7-47-8-43.500zM1-46-4-47-3-43.500z'); line(c, '#8a3d5e', 1.8, 'M-7-39H-4');
    for (const [x, y, r] of [[-34, -50, 3], [28, -46, 3.5], [-28, -8, 2.5], [33, -24, 2.5], [20, -60, 2.5]]) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line(c, '#fff', 1.4, `M${x - Math.cos(a) * r} ${y - Math.sin(a) * r}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`); }
  },
  // Orochi: the many-headed serpent. Grows fiercer as it weakens.
  orochi(c) {
    dot(c, '#ff5a3c2e', 0, -28, 38, 36);
    shape(c, '#2f5a45', 'M12-6Q34-4 38-18 46-2 30 4 14 8 4 2z');
    const neck = (d, x, y, flip, shade) => {
      line(c, '#1f4034', 11, d); line(c, shade, 8, d); line(c, '#e9dc9a', 2, d);
      c.save(); c.translate(x, y); c.scale(flip, 1);
      shape(c, '#1f4034', 'M8-7 3-13 1-8Q-8-8-15-1L-14 3-6 5 5 5Q10 0 8-7z'); shape(c, shade, 'M6-6 1-7Q-7-7-14-1L-6 1 5 2z');
      shape(c, '#b52f25', 'M-14 2-5 3 0 5-10 6z'); shape(c, '#fff', 'M-12 1.500l1 3 1.5-3zM-7 2l1 3 1.5-3z'); dot(c, '#ffd23c', -3, -3, 2.2); dot(c, '#1d1a2b', -3.5, -3, 1);
      c.restore();
    };
    neck('M6-10Q22-22 26-42', 27, -46, -1, '#3f7a5c'); neck('M2-12Q14-34 10-54', 10, -58, -1, '#3f7a5c');
    neck('M-4-10Q-22-22-28-40', -29, -44, 1, '#4f9470'); neck('M-2-12Q-12-34-8-54', -9, -59, 1, '#4f9470');
    dot(c, '#1f4034', 1, -9, 23, 13); dot(c, '#4f9470', -1, -11, 20, 10); shape(c, '#e9dc9a', 'M-17-8Q-2 2 14-5 6 4-6 3-14 1-17-8z'); line(c, '#b52f25', 2.5, 'M-12-18Q0-23 14-17');
    neck('M-2-8Q-20-10-18-22', -22, -25, 1, '#63ad85');
  },
};

export const REALM_TREES = {
  bamboo(c) {
    dot(c, '#10243066', 5, 3, 18, 6);
    for (const [x, lean, h, fill, lit] of [[-9, -3, 58, '#2f6b56', '#5fa67c'], [8, 4, 52, '#2b5f50', '#4f9470'], [0, 1, 70, '#3a7d62', '#7cc295']]) {
      line(c, fill, 5, `M${x} 1L${x + lean} ${-h}`); line(c, lit, 1.6, `M${x - 1.2} 0L${x + lean - 1.2} ${-h}`);
      for (let k = 1; k < 5; k++) line(c, '#1b4038', 1.4, `M${x + lean * k / 5 - 2.6} ${-h * k / 5}h5.2`);
      for (const [dx, dy] of [[-15, 4], [-13, -7], [14, 3], [12, -8]]) shape(c, dx < 0 ? lit : fill, `M${x + lean} ${-h + 4}q${dx * 0.5} ${dy - 5} ${dx} ${dy + 3}q${-dx * 0.4} 1 ${-dx} ${-dy - 3}z`);
    }
  },
  snowpine(c) {
    dot(c, '#4a648866', 6, 3, 22, 8); shape(c, '#4a3a4a', 'M-3 2h7L2-20h-4z');
    for (const [y, w] of [[-8, 24], [-24, 18], [-40, 12]]) {
      shape(c, '#2c5a70', `M${-w} ${y}Q${-w * 0.4} ${y - 8} 0 ${y - 24} ${w * 0.4} ${y - 8} ${w} ${y} 0 ${y + 5} ${-w} ${y}z`);
      shape(c, '#f4fbff', `M${-w * 0.9} ${y - 2}Q${-w * 0.4} ${y - 9} 0 ${y - 24} ${w * 0.35} ${y - 10} ${w * 0.6} ${y - 5} ${w * 0.2} ${y - 9} ${-w * 0.1} ${y - 4} ${-w * 0.4} ${y - 7} ${-w * 0.9} ${y - 2}z`);
    }
  },
  dead(c) {
    dot(c, '#12081855', 6, 3, 18, 6);
    line(c, '#2a1828', 6, 'M0 1Q-3-16 1-30'); line(c, '#2a1828', 3.5, 'M0-20Q-12-26-14-40M1-28Q10-34 13-50M1-30Q-2-42-5-54'); line(c, '#2a1828', 2, 'M-10-31-20-36M8-38 18-40M-3-44 3-52');
    line(c, '#6b4258', 1.5, 'M-1.5 0Q-4-16-0.5-29-3-42-6-52M-2-20Q-12-27-15-39');
  },
};

// Pools that take the place of the carp pond.
export const REALM_POOLS = {
  ice(c) {
    dot(c, '#8fa9c4', 0, 2, 56, 32); dot(c, '#9fd4ec', 0, 0, 51, 27); dot(c, '#d3f1fb', -6, -4, 40, 18);
    line(c, '#fff', 1.8, 'M-34-4-12 2 6-6 30 4M-12 2-18 14M6-6 10-16M14-3 20 12');
    for (const [x, y, r] of [[-50, 8, 9], [-38, 22, 10], [44, 18, 10], [51, -4, 8], [22, -25, 9]]) { dot(c, '#a9c6dd', x, y + 1, r, r * 0.65); dot(c, '#f4fbff', x - 1, y - 1, r * 0.85, r * 0.5); }
  },
  blood(c) {
    dot(c, '#1d0f1c', 0, 2, 56, 32); dot(c, '#8f1f2c', 0, 0, 51, 27); dot(c, '#c93a35', -6, -4, 40, 18); dot(c, '#ff8a4d66', -8, -6, 24, 9);
    line(c, '#ffb35c', 1.5, 'M-30-8Q-20-12-10-8M6-12Q14-15 22-12M0 10Q8 7 16 10');
    for (const [x, y, r] of [[-50, 8, 8], [-38, 22, 9], [44, 18, 9], [51, -4, 7], [22, -25, 8]]) { dot(c, '#2a1828', x, y + 1, r, r * 0.65); dot(c, '#5a3648', x - 1, y - 1, r * 0.8, r * 0.45); }
  },
};

// skies: colour and strength of the light laid over the ground, changing every 15 waves.
// flecks: what lies scattered on the ground. drift: what falls through the air (or rises, for embers).
export const SCENES = {
  vale: {
    around: '#24505a', rim: '#5f8f5e', meadow: ['#c5d98a', '#8dba74'], garden: ['#a9a894', '#efe5d0', '#d3c6ad'], grass: ['#74a362', '#dcebab'], flecks: ['#fff0f3', '#f9c3d2', '#f093b0'],
    near: ['deep', 'pale', 'pale'], far: ['pine', 'pine', 'pine', 'deep', 'pale'], drift: '#ffd3df', skies: [['#ff9a4d', 0], ['#ff7a4d', 0.22], ['#1b2350', 0.5]],
  },
  bamboo: {
    around: '#12323c', rim: '#2b5f50', meadow: ['#86b58c', '#3f8270'], garden: ['#5f7f7c', '#c9d6bf', '#9fb39f'], grass: ['#2f6b56', '#b4d9a0'], flecks: ['#d9e8a0', '#a9cf86', '#6fae7c'],
    near: ['bamboo'], far: ['bamboo', 'bamboo', 'bamboo', 'pine'], drift: '#c3e39a', skies: [['#1b2c5e', 0.34], ['#1b2c5e', 0.5], ['#5a3a7a', 0.36]],
  },
  snow: {
    around: '#5b7fa3', rim: '#a9c6dd', meadow: ['#f7fcff', '#c3dbee'], garden: ['#8fa9c4', '#e3edf5', '#b7cbdd'], grass: ['#a3c1da', '#ffffff'], flecks: ['#ffffff', '#ffffff', '#b9d6ee'],
    near: ['snowpine'], far: ['snowpine'], pool: 'ice', drift: '#ffffff', round: true, skies: [['#7fb2dc', 0.12], ['#c98ad0', 0.26], ['#1b2c5e', 0.5]],
  },
  yomi: {
    around: '#24101f', rim: '#3d1f33', meadow: ['#8a5468', '#54304a'], garden: ['#2a1828', '#a08a94', '#7c6673'], grass: ['#3d2036', '#b56a72'], flecks: ['#ff8a4d', '#c93a35', '#e8c9c0'],
    near: ['dead'], far: ['dead'], pool: 'blood', drift: '#ff9a4d', round: true, rises: true, skies: [['#ff5a3c', 0.08], ['#4a1fa0', 0.3], ['#0c0618', 0.45]],
  },
};
