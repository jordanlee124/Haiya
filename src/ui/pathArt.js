import { COLOURS, LINK_COLOURS, dot, line, shape } from './art.js';

const TAU = Math.PI * 2;

// Icons on a 24 by 24 grid: [fill, outline] pairs, painted in order.
const ICONS = {
  cranes: [['#fff8f0', 'M1 6 10 11 13 2 16 11 23 8 17 15 13 21 9 15z'], ['#c9cdec', 'M10 11 13 21 16 11z'], ['#e5452f', 'M23 8 18.500 9.700 18 12z']],
  star: [['#ff9a4d', 'M2 2 13 8 8 13z'], ['#ffe05c', 'M15 7 17 12.500 23 13 18.500 16.500 20 22 15 19 10 22 11.500 16.500 7 13 13 12.500z']],
  brambles: [['#4f9a5b', 'M3 21C1 11 8 3 19 3L18 6C10 6 5 12 6 21zM12 22C11 15 15 11 22 11L21 14C17 14 14 17 15 22z'], ['#9ad08a', 'M4 12 0 9 5 8zM9 6 7 1 12 4zM15 14 12 11 17 11z'], ['#ff7f9f', 'M17 2h5v5h-5z']],
  bell: [['#c98a3a', 'M10 1h4v3h-4zM5 19C7 14 5 4 12 4s5 10 7 15z'], ['#f0c06a', 'M7 17C9 12 7 6 11 5 9 9 11 13 10 17z'], ['#8a5a22', 'M4 18h16v3H4zM10.500 21h3v2h-3z']],
  treasure: [['#fff8f0', 'M6 3Q18 4 18 13H6z'], ['#e5452f', 'M6 6.500Q12 7 17 8.500L17.700 11Q12 10 6 10z'], ['#8a5a22', 'M1 14h22l-4 7H6z'], ['#ffd257', 'M8 14a4 3 0 0 1 8 0z']],
  souls: [['#7fd4f7', 'M12 1C13 7 20 9 20 15a8 8 0 0 1-16 0C4 11 8 11 7 6 10 7 11 5 12 1z'], ['#e8f9ff', 'M12 9c1 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-3 4-7z']],
};

export const pathSvg = id => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('')}</svg>`;

const icon = (c, id, x, y, size, turn = 0) => {
  c.save();
  c.translate(x, y); c.rotate(turn); c.scale(size / 24, size / 24); c.translate(-12, -12);
  for (const [fill, d] of ICONS[id]) shape(c, fill, d);
  c.restore();
};

export function drawPathBolt(c, bolt) {
  const { x, y, look } = bolt, out = Math.atan2(y + 34, x); // these fly away from the pagoda
  if (look === 'crane') {
    if (bolt.link) dot(c, LINK_COLOURS[bolt.link] + '88', x, y, 9);
    icon(c, 'cranes', x, y, 19, Math.cos(out) < 0 ? out + Math.PI : out);
  }
  if (look === 'star') {
    line(c, COLOURS[bolt.element] + 'aa', 9, `M${x} ${y}L${x - Math.cos(out) * 34} ${y - Math.sin(out) * 34}`);
    dot(c, '#fff3b0aa', x, y, 14);
    icon(c, 'star', x, y, 26);
  }
  if (look === 'soul') { dot(c, '#7fd4f766', x, y, 11); icon(c, 'souls', x, y - 2, 17); }
}

// What a path leaves lying around the pagoda, under the foes.
export function drawPathGround(c, { paths, pagoda }) {
  if (paths.step('brambles')) c.drawImage(briar(paths.now('brambles').reach), -150, -150, 300, 300);
  if (paths.step('treasure')) coins(c, Math.min(15, Math.ceil(Math.log2(1 + pagoda.ki / 50) * 2)));
}

function coins(c, n) {
  for (let i = 0, row = 5, left = n, y = 52; left > 0 && row > 0; row--, y -= 7) {
    for (let k = 0; k < Math.min(row, left); k++, i++) {
      const x = -74 + k * 13 + (5 - row) * 6.5;
      dot(c, '#a8701c', x, y + 2, 7.5, 5); dot(c, '#ffd257', x, y, 7.5, 5); dot(c, '#fff0b0', x - 2, y - 1, 2.5, 1.5);
    }
    left -= row;
  }
}

// The ring of thorns is painted once for each size.
const briars = {};
function briar(reach) {
  if (briars[reach]) return briars[reach];
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = canvas.height = 900;
  c.setTransform(3, 0, 0, 3, 450, 450);
  for (let r = reach - 6, ring = 0; r > 52; r -= 20, ring++) {
    const n = Math.round(r / 5), at = (i, d) => { const a = (i / n) * TAU + ring; return [Math.cos(a) * (r + d), Math.sin(a) * (r + d)]; };
    for (const [colour, width] of [['#2f6b46', 5], ['#4f9a5b', 2.5]]) {
      let d = '';
      for (let i = 0; i <= n * 4; i++) d += `${i ? 'L' : 'M'}${at(i / 4, Math.sin(i * 1.57) * 5).map(v => v.toFixed(1)).join(' ')}`;
      line(c, colour, width, d);
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i, 0), [x2, y2] = at(i + 0.15, i % 2 ? 12 : -12);
      line(c, '#2f6b46', 2.5, `M${x} ${y}L${x2} ${y2}`);
      if (i % 4 === 1) { dot(c, '#d9486e', x, y, 5); dot(c, '#ff9db5', x - 1, y - 1, 2.5); }
    }
  }
  return (briars[reach] = canvas);
}
