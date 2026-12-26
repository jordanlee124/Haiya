import { shape, line, dot } from './art.js';

// The four guardians. Like the foes, they face left, stand on y = 0 and are about 40 units tall.
export const SPIRIT_ART = {
  byakko(c) {
    line(c, '#dfe6f5', 5, 'M20-18Q34-20 32-32 30-40 37-43'); line(c, '#2b2f52', 5, 'M32.5-30L32-33M33.5-40 37-43');
    shape(c, '#c6cfe6', 'M-12 0h8l2-14h-9zM9 0h8l4-14H9z');
    shape(c, '#ffffff', 'M-19 0h9l3-16-11-3zM16 0h9Q24-6 27-14L15-16z');
    shape(c, '#ffffff', 'M-20-20Q-14-34 4-31 26-33 27-18 26-8 12-9 0-6-10-9-19-11-20-20z');
    shape(c, '#c6cfe6', 'M27-18Q26-8 12-9 0-6-10-9-14-10-17-13 4-10 27-18z');
    line(c, '#2b2f52', 2.6, 'M-4-31Q-1-26-3-21M4-31Q7-25 5-19M12-31.500Q15-25 13-19M20-30Q22-25 20-20M-17-7-12-6M19-6 24-5');
    dot(c, '#ffffff', -21, -30, 12.5, 11); dot(c, '#ffffff', -29, -40, 4, 4.5); dot(c, '#ffffff', -13, -40, 4, 4.5);
    dot(c, '#f6a9b8', -29, -40, 2, 2.4); dot(c, '#f6a9b8', -13, -40, 2, 2.4);
    line(c, '#2b2f52', 2, 'M-25-40V-36M-21-41V-36M-17-40V-36M-10-32-14-31M-10-28-14-28');
    dot(c, '#ffffff', -26, -25, 7, 5); shape(c, '#e07a8c', 'M-30-28h6l-3 3z'); line(c, '#2b2f52', 1.4, 'M-27-25V-23M-31-22Q-27-20-23-22');
    dot(c, '#45b6e6', -27, -32, 2.3); dot(c, '#45b6e6', -18, -32, 2.3); dot(c, '#141a33', -27.5, -32, 1.1); dot(c, '#141a33', -18.5, -32, 1.1);
  },
  suzaku(c) {
    for (const [d, fill] of [['M-3-18Q-16-4-18 8-8 2 0-14z', '#ffb43d'], ['M3-18Q16-4 18 8 8 2 0-14z', '#ffb43d'], ['M-4-18Q-6 0 0 12 6 0 4-18z', '#ff7a3a']]) shape(c, fill, d);
    for (const [x, y] of [[-17, 6], [17, 6], [0, 10]]) { dot(c, '#ffe27a', x, y, 3); dot(c, '#d93a26', x, y, 1.5); }
    const wing = 'M-4-28Q-20-48-46-46-40-40-42-36-34-35-35-29-27-29-27-23-18-24-16-17-8-17-3-16z', inner = 'M-5-26Q-20-40-36-41-24-34-24-28-14-28-5-20z';
    for (const side of [1, -1]) { c.save(); c.scale(side, 1); shape(c, '#e5452f', wing); shape(c, '#ff8a3d', inner); line(c, '#ffd36a', 1.5, 'M-8-26Q-20-36-30-38M-8-22Q-16-28-22-29'); c.restore(); }
    dot(c, '#f2573a', 0, -22, 8, 11); dot(c, '#ffc45c', 0, -19, 5, 7);
    dot(c, '#f2573a', 0, -37, 6.5, 6); line(c, '#ffb43d', 2.2, 'M0-42Q-6-48-5-53M0-42V-54M0-42Q6-48 5-53');
    shape(c, '#ffd23f', 'M-3-36H3L0-30z'); dot(c, '#2a1420', -3, -38, 1.3); dot(c, '#2a1420', 3, -38, 1.3);
  },
  genbu(c) {
    line(c, '#3f9b86', 5, 'M14-28Q30-34 27-46 22-54 13-50'); dot(c, '#3f9b86', 11, -50, 5.5, 4); dot(c, '#ffe05c', 9, -51, 1.3); line(c, '#e5452f', 1.3, 'M6-49 1-48');
    shape(c, '#2f5a5e', 'M-18 0h10l1-9h-12zM9 0h10l2-9H8z');
    shape(c, '#4f8a82', 'M-20-14Q-34-18-38-12-40-4-32-3-26-3-18-7z'); dot(c, '#fff', -33, -11, 2.4); dot(c, '#141a33', -33.7, -11, 1.2); line(c, '#24474c', 1.4, 'M-38-6Q-34-4-30-6');
    shape(c, '#24474c', 'M-26-7Q-24-34 1-35 26-34 28-7 1-1-26-7z'); shape(c, '#3a6f78', 'M-22-9Q-19-31 0-32 14-31 19-22 6-12-22-9z');
    line(c, '#9fd8cf', 1.7, 'M-8-29-13-20-6-11H7L13-20 8-29zM-13-20-23-17M13-20 24-17M-6-11-9-6M7-11 10-6');
  },
  // Only the head and neck: on the field its body is drawn coiling round the pagoda.
  seiryu(c) {
    line(c, '#2c86b8', 15, 'M12-4Q20-20 4-24'); line(c, '#8fe0e6', 5, 'M8-3Q14-17 2-20');
    shape(c, '#e8f7ff', 'M8-34Q20-38 26-30 20-30 22-24 16-26 17-18 10-24 6-22z');
    dragonHead(c);
  },
};

export function dragonHead(c) {
  line(c, '#f3d27a', 2.8, 'M4-34Q10-42 18-43M12-41 14-47M-1-35Q1-44 8-49');
  shape(c, '#3aa3d1', 'M8-34Q-4-39-12-32L-27-28Q-32-24-28-20L-10-17Q4-14 9-22z'); shape(c, '#2c86b8', 'M-27-21-10-18Q4-14 9-22L4-13-12-12-25-15z');
  shape(c, '#fff', 'M-24-21l2 4 2-3.500zM-16-19.500l2 4 2-3.500z');
  line(c, '#ffe9b8', 1.5, 'M-27-25Q-38-26-39-36M-26-22Q-36-18-40-9'); dot(c, '#1d5f8a', -27, -26, 1.3);
  dot(c, '#ffe05c', -9, -29, 3); dot(c, '#141a33', -10, -29, 1.4); line(c, '#1d5f8a', 2, 'M-14-33-5-33');
}

// A round portrait for buttons.
export function portrait(id, size = 48) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), k = size * 2 / 100;
  canvas.width = canvas.height = size * 2;
  canvas.className = 'portrait';
  canvas.setAttribute('aria-hidden', 'true');
  const [x, y, zoom] = { byakko: [51, 75, 1.15], suzaku: [50, 71, 0.9], genbu: [54, 76, 1.15], seiryu: [61, 90, 1.4] }[id];
  c.setTransform(k * zoom, 0, 0, k * zoom, x * k, y * k);
  SPIRIT_ART[id](c);
  return canvas;
}
