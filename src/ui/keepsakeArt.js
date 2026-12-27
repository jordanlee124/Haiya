// Festival keepsakes: decorations that stand in the clearing and never touch the rules.
import { shape, line, dot } from './art.js';

const TAU = Math.PI * 2;
const LIGHTS = ['#ff8a5c', '#ffd98a', '#ffc4d3'];
const at = (c, x, y, size, draw) => { c.save(); c.translate(x, y); c.scale(size, size); draw(); c.restore(); };

export function drawLantern(c, x, y, fill, size = 1) {
  at(c, x, y, size, () => {
    dot(c, `${fill}44`, 0, 6, 10, 11);
    shape(c, '#2c3040', 'M-3-1H3V1H-3zM-3 11H3V13H-3z'); dot(c, fill, 0, 6, 5.5, 5.5); line(c, '#8f201666', 0.8, 'M-5 4H5M-5 8H5');
  });
}

// Lights strung from the lowest roof out to two poles.
function strings(c, time) {
  for (const side of [-1, 1]) {
    line(c, '#6b4a2b', 3.5, `M${side * 92} 34V-34`); dot(c, '#4a5a4a55', side * 92 + 4, 35, 9, 3.5);
    line(c, '#2c3040', 1.4, `M${side * 32}-24Q${side * 64} 6 ${side * 92}-33`);
    [0.2, 0.42, 0.64, 0.86].forEach((t, i) => {
      const x = side * ((1 - t) ** 2 * 32 + 2 * t * (1 - t) * 64 + t * t * 92), y = (1 - t) ** 2 * -24 + 2 * t * (1 - t) * 6 + t * t * -33;
      c.save(); c.translate(x, y); c.rotate(Math.sin(time * 1.4 + i + side) * 0.12); drawLantern(c, 0, 0, LIGHTS[i % 3], 0.95); c.restore();
    });
  }
}

function carp(c, time) {
  dot(c, '#4a5a4a55', -112, 1, 10, 4); line(c, '#8c6538', 3.5, 'M-116 0V-96'); dot(c, '#ffc857', -116, -99, 4.5);
  [['#1d2147', '#4a5a96', 1.15], ['#b52f25', '#ff6b45', 0.95], ['#1f7fb8', '#7fd4f7', 0.75]].forEach(([dark, light, size], i) => {
    at(c, -116, -84 + i * 21, size, () => {
      const wave = x => Math.sin(time * 3 + i - x / 9) * (x / 14), top = [], under = [];
      for (let x = 0; x <= 48; x += 6) { const r = 7.5 - x / 11; top.push(`${x} ${wave(x) - r}`); under.unshift(`${x} ${wave(x) + r}`); }
      const end = wave(54);
      shape(c, dark, `M${top.join('L')}L60 ${end - 8}L54 ${end}L60 ${end + 8}L${under.join('L')}z`);
      for (const x of [16, 24, 32, 40]) { c.strokeStyle = light; c.lineWidth = 2; c.beginPath(); c.arc(x - 3, wave(x), 5.5 - x / 14, -1.2, 1.2); c.stroke(); }
      dot(c, '#fff', 7, wave(7) - 1.5, 3.6); dot(c, '#1d1a2b', 6.4, wave(7) - 1.5, 1.7); dot(c, '#fff', 0, 0, 1.6, 6);
    });
  });
}

function wishes(c, time) {
  dot(c, '#4a5a4a55', 108, 68, 15, 5);
  const sway = Math.sin(time * 0.9) * 3, tip = [122 + sway * 2, -26];
  line(c, '#2f7d4a', 4.5, `M106 67Q104 14 ${tip}`); line(c, '#7fc267', 1.6, `M105 64Q103 14 ${tip[0] - 1} ${tip[1]}`);
  [[105, 42, -1], [106, 26, 1], [107, 10, -1], [112, -6, 1], [117, -18, -1]].forEach(([x, y, side], i) => {
    const px = x + sway * (i / 4), ex = px + side * 23, ey = y - 5;
    line(c, '#2f7d4a', 1.8, `M${px} ${y}Q${px + side * 12} ${y - 11} ${ex} ${ey}`);
    for (const [dx, dy, a] of [[0, 0, 0.5], [-7, -4, -0.1], [-13, -5, 0.8]]) { c.fillStyle = i % 2 ? '#57b06c' : '#3f9a58'; c.beginPath(); c.ellipse(ex + side * dx, ey + dy, 7.5, 2.4, side * a, 0, TAU); c.fill(); }
    c.save(); c.translate(ex - side * 6, ey - 2); c.rotate(Math.sin(time * 2 + i) * 0.22);
    line(c, '#fff8f0', 0.8, 'M0 0V4'); shape(c, ['#ffc4d3', '#7fd4f7', '#ffe05c', '#fff8f0', '#c3b1ff'][i], 'M-3 4H3V20H-3z'); line(c, '#1b235099', 1, 'M0 7V16'); c.restore();
  });
}

function tanuki(c, time) {
  [-1, 0, 1].forEach(i => {
    const beat = time * 4 + i * 2, hop = Math.abs(Math.sin(beat)) * 5, lean = Math.sin(beat) * 0.14;
    dot(c, '#2a3f4455', 34 + i * 32, 121 + Math.abs(i) * -4, 11, 4);
    at(c, 34 + i * 32, 120 - Math.abs(i) * 4 - hop, 0.8, () => {
      c.rotate(lean);
      dot(c, '#6b4a2b', 11, -9, 9, 5.5); line(c, '#4a3020', 4.5, 'M-5-1V-6M5-1V-6');
      line(c, '#8c6538', 5, Math.sin(beat) > 0 ? 'M-9-20-17-31M9-20 17-13' : 'M-9-20-17-13M9-20 17-31');
      dot(c, '#8c6538', 0, -14, 11.5, 12); dot(c, '#f4e2c4', 0, -12, 8, 8.5);
      dot(c, '#6b4a2b', -8, -39, 3.8); dot(c, '#6b4a2b', 8, -39, 3.8); dot(c, '#a87b4a', 0, -31, 11, 9.5);
      dot(c, '#4a3020', -4.8, -31, 4, 3.4); dot(c, '#4a3020', 4.8, -31, 4, 3.4); dot(c, '#fff', -4.6, -31.4, 1.5); dot(c, '#fff', 4.6, -31.4, 1.5);
      dot(c, '#f4e2c4', 0, -26.5, 4, 2.8); dot(c, '#1d1a2b', 0, -28, 1.7, 1.3);
      shape(c, '#e5452f', 'M-11-37Q0-42 11-37L10.500-34Q0-38-10.500-34z');
    });
  });
}

function gold(c, time) {
  at(c, 0, -104, 1.15, () => {
    const beat = Math.sin(time * 1.6) * 2;
    dot(c, '#ffe9a833', 0, -12, 24, 21);
    shape(c, '#c98a1e', 'M4-8Q18-6 21-23 26-10 16-3 25-7 27-14 26 0 8 0z'); shape(c, '#ffc857', 'M3-9Q14-10 17-21 19-9 6-3z');
    line(c, '#c98a1e', 1.8, 'M-1 0V-5M3 0V-5'); dot(c, '#ffc857', 0, -10, 6.5, 6);
    shape(c, '#c98a1e', `M-2-12Q2-24 13 ${-30 - beat} 12-18 5-8z`); shape(c, '#ffe9a8', `M-1-12Q3-21 10 ${-26 - beat} 9-17 4-10z`);
    line(c, '#ffc857', 4, 'M-4-12Q-9-15-7-21'); dot(c, '#ffc857', -7, -23, 3.6); shape(c, '#c98a1e', 'M-10-24-15-21-10-21z'); line(c, '#e5452f', 1.6, 'M-6-26-4-30M-8-26-8-30'); dot(c, '#1d1a2b', -8, -23.5, 0.9);
  });
}

const BURSTS = [[-120, -150, 0], [105, -185, 0.35], [10, -215, 0.7], [165, -110, 1], [-190, -70, 1.3]];
const PAINTS = ['#ff8a5c', '#ffe05c', '#ffc4d3', '#7fd4f7', '#92e6b8'];

// One flower of light. p runs from 0, when it opens, to 1, when it is gone.
export function drawBurst(c, x, y, r, p, paint) {
  const reach = r * (1 - (1 - p) ** 3);
  c.save(); c.globalAlpha *= 1 - p * p; c.lineCap = 'round';
  for (const [ring, n, colour] of [[1, 16, paint], [0.55, 10, '#fff8f0']]) {
    c.strokeStyle = colour; c.lineWidth = 3 * (1 - p) + 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, d = reach * ring, fall = p * p * r * 0.18;
      c.beginPath(); c.moveTo(x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d * 0.7 + fall * 0.6); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + fall); c.stroke();
    }
  }
  c.restore();
}

export const DISPLAY_SECONDS = 2.6;
// The whole display, seconds after a boss fell.
export function drawDisplay(c, seconds) {
  BURSTS.forEach(([x, y, start], i) => { const p = (seconds - start) / 1.2; if (p > 0 && p < 1) drawBurst(c, x, y, 58, p, PAINTS[i]); });
}

// under: behind the pagoda. The rest stands in front of it. Fireworks answer to a boss instead.
export const KEEPSAKE_ART = { carp, strings, gold, wishes, tanuki };
const UNDER = ['carp', 'strings'];

export function drawKeepsakes(c, shown, time, under) {
  for (const [id, draw] of Object.entries(KEEPSAKE_ART)) if (shown.includes(id) && UNDER.includes(id) === under) { c.save(); draw(c, time); c.restore(); }
}

const FRAMES = { strings: [62, -4, 78], carp: [-86, -50, 118], wishes: [108, 18, 104], tanuki: [34, 100, 104], gold: [2, -118, 60], fireworks: [0, 0, 130] }; // centre and width of each picture

export function keepsakePicture(id, size = 64) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), [x, y, width] = FRAMES[id], k = (size * 2) / width;
  canvas.width = canvas.height = size * 2;
  canvas.setAttribute('aria-hidden', 'true');
  c.setTransform(k, 0, 0, k, size - x * k, size - y * k);
  if (id === 'fireworks') { drawBurst(c, -12, 6, 50, 0.5, PAINTS[1]); drawBurst(c, 30, -30, 30, 0.45, PAINTS[2]); }
  else KEEPSAKE_ART[id](c, 0.6);
  return canvas;
}
