import { ENEMIES, SPAWN_RADIUS, RING_SLOTS } from '../data.js';
import { Rng } from '../battle/Rng.js';
import { SPIRITS } from '../battle/Spirit.js';
import { LINK_NAMES } from '../battle/Link.js';
import { COLOURS, LINK_COLOURS, SPRITES, drawCharm, drawPagoda, drawPond, drawStoneLantern, drawTorii, drawTree } from './art.js';
import { drawPathBolt, drawPathGround } from './pathArt.js';
import { REALM_POOLS, REALM_SPRITES, REALM_TREES, SCENES } from './realmArt.js';
import { DISPLAY_SECONDS, drawBurst, drawDisplay, drawKeepsakes } from './keepsakeArt.js';
import { SpiritView } from './SpiritView.js';
import { fmt } from './format.js';

const VIEW = 285; // world units from the pagoda to the nearest screen edge
const MAX_EFFECTS = 90;
const PETALS = 22;
const TAU = Math.PI * 2;
const STONE_LANTERNS = [[-104, 60], [-52, 112], [118, -62]];

// Draws a Battle. Reads its state and empties its event list, and never changes the rules.
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.effects = [];
    this.keepsakes = []; // festival decorations to show
    this.scene = SCENES.vale;
    this.spirits = new SpiritView();
    this.shake = 0;
    this.time = 0;
    this.petals = Array.from({ length: PETALS }, () => ({ x: Math.random(), y: Math.random(), speed: 0.03 + Math.random() * 0.04, sway: Math.random() * TAU }));
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(canvas);
    this.resize();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = w; this.h = h;
    this.canvas.width = w * this.dpr;
    this.canvas.height = h * this.dpr;
    this.scale = Math.min(w, h * 0.95) / (VIEW * 2);
    this.cx = w / 2;
    this.cy = h / 2 + Math.min(26, h * 0.05);
    this.ground = this.paintGround();
    this.sprites = this.paintSprites();
  }

  // Shows another realm. Does nothing if it is already on screen.
  enter(realm) {
    if (this.scene === SCENES[realm]) return;
    this.scene = SCENES[realm];
    if (this.ground) this.ground = this.paintGround();
  }

  layer(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w); canvas.height = Math.ceil(h);
    return [canvas, canvas.getContext('2d')];
  }

  toWorld(c) {
    const k = this.scale * this.dpr;
    c.setTransform(k, 0, 0, k, this.cx * this.dpr, this.cy * this.dpr);
  }

  paintGround() {
    const [canvas, c] = this.layer(this.canvas.width, this.canvas.height), rng = new Rng(11), { scene } = this;
    c.fillStyle = scene.around;
    c.fillRect(0, 0, canvas.width, canvas.height);
    this.toWorld(c);
    const disc = (r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
    disc(318, scene.rim);
    const meadow = c.createLinearGradient(-200, -250, 200, 260);
    meadow.addColorStop(0, scene.meadow[0]); meadow.addColorStop(1, scene.meadow[1]);
    disc(300, meadow);
    this.paintGarden(c, disc);
    const scatter = (n, near, far, draw) => {
      for (let i = 0; i < n; i++) {
        const a = rng.next() * TAU, r = near + (far - near) * Math.sqrt(rng.next());
        draw(Math.cos(a) * r, Math.sin(a) * r);
      }
    };
    c.lineWidth = 1.8; c.lineCap = 'round';
    scatter(120, 90, 290, (x, y) => {
      c.strokeStyle = scene.grass[rng.next() < 0.5 ? 0 : 1];
      c.beginPath(); c.moveTo(x - 3, y - 5); c.lineTo(x, y); c.lineTo(x + 3, y - 6); c.stroke();
    });
    scatter(90, 95, 296, (x, y) => {
      c.fillStyle = rng.pick(scene.flecks);
      c.beginPath(); c.ellipse(x, y, 3, 1.8, rng.next() * TAU, 0, TAU); c.fill();
    });
    scatter(12, 90, 280, (x, y) => {
      c.fillStyle = '#2a3f4455'; c.beginPath(); c.ellipse(x + 3, y + 3, 11, 5, 0, 0, TAU); c.fill();
      c.fillStyle = '#a9aca0'; c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, TAU); c.fill();
      c.fillStyle = '#d3d4c4'; c.beginPath(); c.ellipse(x - 2, y - 2, 5, 3, 0, 0, TAU); c.fill();
    });
    this.paintProps(c);
    const trees = [], reach = Math.hypot(this.w, this.h) / 2 / this.scale + 60;
    for (let r = 312; r < reach; r += 30) {
      const n = Math.floor((TAU * r) / 36);
      for (let i = 0; i < n; i++) {
        const a = ((i + rng.next() * 0.7) / n) * TAU, d = r + rng.next() * 16;
        trees.push([Math.cos(a) * d, Math.sin(a) * d + 14, 0.8 + rng.next() * 0.5, rng.pick(r < 330 ? scene.near : scene.far)]);
      }
    }
    for (const [x, y, size, kind] of trees.sort((a, b) => a[1] - b[1])) {
      c.save(); c.translate(x, y); c.scale(size, size); if (REALM_TREES[kind]) REALM_TREES[kind](c); else drawTree(c, kind); c.restore();
    }
    return canvas;
  }

  // Raked gravel around the pagoda, and stepping stones out to the gate.
  paintGarden(c, disc) {
    const [edge, gravel, rake] = this.scene.garden;
    disc(84, edge); disc(80, gravel);
    c.strokeStyle = rake; c.lineWidth = 1.6;
    for (let r = 44; r < 80; r += 7) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
    for (let i = 0; i < 9; i++) {
      const d = 92 + i * 16, x = -d * 0.72 + (i % 2) * 7, y = d * 0.69 + (i % 2) * 5;
      c.fillStyle = '#2a3f4444'; c.beginPath(); c.ellipse(x + 2, y + 3, 11, 7, 0, 0, TAU); c.fill();
      c.fillStyle = '#c9c7bd'; c.beginPath(); c.ellipse(x, y, 10, 6.5, 0, 0, TAU); c.fill();
    }
  }

  paintProps(c) {
    const put = (draw, x, y, size) => { c.save(); c.translate(x, y); c.scale(size, size); draw(c); c.restore(); };
    put(REALM_POOLS[this.scene.pool] ?? drawPond, 188, -92, 0.95);
    put(drawTorii, -176, 172, 1.05);
    for (const [x, y] of STONE_LANTERNS) put(drawStoneLantern, x, y, 1);
  }

  // Each foe is drawn once in normal colours and once in white, for the hit flash.
  paintSprites() {
    const out = {}, k = this.scale * this.dpr;
    for (const [kind, draw] of Object.entries({ ...SPRITES, ...REALM_SPRITES })) {
      const zoom = (ENEMIES[kind].size / 14) * k, side = 100 * zoom;
      out[kind] = [false, true].map(white => {
        const [canvas, c] = this.layer(side, side);
        c.setTransform(zoom, 0, 0, zoom, side / 2, side * 0.75);
        draw(c);
        if (white) {
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, side, side);
        }
        return canvas;
      });
    }
    return out;
  }

  add(effect) { if (this.effects.length < MAX_EFFECTS) this.effects.push({ age: 0, ...effect }); }

  absorb(events) {
    for (const e of events) {
      if (e.t === 'hit') this.add({ ...e, life: 0.6, dx: Math.random() * 16 - 8 });
      if (e.t === 'die') this.add({ ...e, life: 0.45 });
      if (e.t === 'die' && ENEMIES[e.kind].boss && this.keepsakes.includes('fireworks')) this.effects.push({ t: 'display', age: 0, life: DISPLAY_SECONDS });
      if (e.t === 'firework') this.add({ ...e, life: 0.6, paint: ['#ff8a5c', '#ffe05c', '#ffc4d3', '#7fd4f7'][this.effects.length % 4] });
      if (e.t === 'arc') this.add({ ...e, life: 0.16 });
      if (e.t === 'react') this.add({ ...e, life: 0.7 });
      if (e.t === 'pounce') this.add({ ...e, life: 0.35 });
      if (e.t === 'wingbeat') this.add({ ...e, life: 0.6 });
      if (e.t === 'tie') this.add({ ...e, life: 0.25 });
      if (e.t === 'spared') { this.add({ ...e, life: 1.6 }); this.shake = 9; }
      if (e.t === 'blocked') this.add({ ...e, life: 0.25 });
      if (e.t === 'summon') { this.add({ ...e, life: 1.3, row: this.effects.filter(f => f.t === 'summon').length }); this.shake = 6; }
      if (e.t === 'bell') { this.add({ ...e, life: 0.6 }); this.shake = 7; }
      if (e.t === 'call' || e.t === 'rise') this.add({ ...e, life: 0.5 });
      if (e.t === 'struck') { this.add({ ...e, life: 0.2 }); this.shake = Math.max(this.shake, 2.5); }
      if (e.t === 'fall') { this.effects = []; this.shake = 12; }
    }
    events.length = 0;
  }

  // battle is null between runs, when only the scene is shown.
  draw(battle, dt) {
    if (!this.ground) return;
    const c = this.c;
    this.time += dt;
    if (battle) this.absorb(battle.events); else this.effects = [];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.ground, 0, 0);
    this.drawSky(battle?.wave ?? 1, dt);
    this.toWorld(c);
    if (this.night > 0.3) this.drawGlow();
    this.shake = Math.max(0, this.shake - dt * 25);
    if (this.shake && !this.calm.matches) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    if (battle) { this.drawRange(battle.pagoda.stat('range'), battle.chill < 1); drawPathGround(c, battle); }

    const foes = battle ? [...battle.enemies].sort((a, b) => a.y - b.y) : [];
    for (const e of foes) if (e.y < 0) this.drawEnemy(e);
    this.spirits.update(battle, dt, this.calm.matches);
    this.spirits.draw(c, true);
    drawKeepsakes(c, this.keepsakes, this.calm.matches ? 0 : this.time, true);
    c.save(); c.scale(0.95, 0.95); drawPagoda(c, this.roof); c.restore();
    drawKeepsakes(c, this.keepsakes, this.calm.matches ? 0 : this.time, false);
    this.drawRing(battle);
    for (const e of foes) if (e.y >= 0) this.drawEnemy(e);
    this.spirits.draw(c, false);
    if (battle) for (const b of battle.bolts) this.drawBolt(b);
    this.drawEffects(dt);
    if (!this.calm.matches) this.drawPetals(dt);
  }

  drawPetals(dt) {
    const c = this.c, { drift, round, rises } = this.scene, way = rises ? -1 : 1;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = drift;
    for (const p of this.petals) {
      p.y += p.speed * dt * way; p.x += p.speed * 0.6 * dt; p.sway += dt * 2;
      if (p.y > 1.05 || p.y < -0.05) { p.y = rises ? 1.05 : -0.05; p.x = Math.random() * 1.1 - 0.2; }
      c.beginPath(); c.ellipse(p.x * this.w + Math.sin(p.sway) * 9, p.y * this.h, round ? 2.6 : 4.5, round ? 2.6 : 2.5, p.sway, 0, TAU); c.fill();
    }
  }

  drawSky(wave, dt) {
    const c = this.c, [colour, strength] = this.scene.skies[Math.floor(Math.max(0, wave - 1) / 15) % this.scene.skies.length];
    if (colour !== this.sky) { this.sky = colour; this.night = 0; }
    this.night += (strength - this.night) * Math.min(1, dt);
    if (this.night < 0.01) return;
    c.globalAlpha = this.night; c.fillStyle = colour;
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.globalAlpha = 1;
  }

  drawGlow() {
    const c = this.c;
    c.fillStyle = '#ffd98a2e';
    for (const [x, y] of [...STONE_LANTERNS, [0, 0]]) for (const r of x ? [16, 32] : [75, 105]) {
      c.beginPath(); c.arc(x, y - (x ? 22 : 14), r, 0, TAU); c.fill();
    }
  }

  drawRange(r, chilled) {
    const c = this.c;
    c.strokeStyle = chilled ? '#7fd4f7' : '#ffffffb0'; c.lineWidth = chilled ? 4 : 2; c.setLineDash([9, 9]); c.lineDashOffset = this.calm.matches ? 0 : -this.time * 6;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.setLineDash([]);
  }

  drawRing(battle) {
    if (!battle) return;
    const c = this.c, turn = this.calm.matches ? 0 : this.time * 0.35;
    battle.ring.slots.forEach((id, i) => {
      if (!id) return;
      const a = turn + (i / RING_SLOTS) * TAU, x = Math.cos(a) * 56, y = -14 + Math.sin(a) * 30;
      const next = i === battle.ring.nextSlot;
      drawCharm(c, id, x, y, next ? 27 : 20);
    });
  }

  drawEnemy(e) {
    const c = this.c, size = e.type.size, stride = e.frozen || this.calm.matches ? 0 : Math.sin(this.time * (4 + e.type.speed / 8) + e.id);
    const flash = this.effects.some(f => f.t === 'hit' && f.age < 0.06 && Math.abs(f.x - e.x) + Math.abs(f.y - e.y) < 6);
    const sprite = this.sprites[e.kind][flash ? 1 : 0], side = (100 * size) / 14;
    c.fillStyle = '#2a3f4455';
    c.beginPath(); c.ellipse(e.x + 3, e.y + size * 0.8, size, size * 0.4, 0, 0, TAU); c.fill();
    c.save();
    c.translate(e.x, e.y + size * 0.8 - (e.type.hops && !this.calm.matches ? Math.sin(e.hop * Math.PI) * 16 : Math.abs(stride) * 2));
    c.scale(e.x < 0 ? -1 : 1, 1);
    c.rotate(stride * 0.06);
    c.drawImage(sprite, -side / 2, -side * 0.75, side, side);
    c.restore();
    if (e.frozen) {
      c.fillStyle = '#c9f1ffaa'; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(e.x - size * 1.1, e.y - size * 1.9, size * 2.2, size * 2.8, 5); c.fill(); c.stroke();
    }
    const top = e.y - size * (e.isBoss ? 4 : 2.3);
    for (let i = 0; i < (e.guard ?? 0); i++) { // hits it will still shrug off
      c.fillStyle = '#fff'; c.strokeStyle = '#1d2147'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(e.x + (i - (e.guard - 1) / 2) * 9, e.y - size * 3.5, 3.2, 0, TAU); c.fill(); c.stroke();
    }
    if (e.isBoss) {
      c.font = '900 14px "Zen Kaku Gothic New", sans-serif'; c.textAlign = 'center';
      c.fillStyle = '#fff'; c.strokeStyle = '#1d2147'; c.lineWidth = 3.5; c.lineJoin = 'round';
      c.strokeText(e.type.name, e.x, top - 5); c.fillText(e.type.name, e.x, top - 5);
    }
    if (e.hp < e.max) {
      const w = Math.max(20, size * 1.8);
      c.fillStyle = '#1d2147aa'; c.fillRect(e.x - w / 2, top, w, 3.5);
      c.fillStyle = e.isBoss ? '#b7a4ff' : '#e5452f'; c.fillRect(e.x - w / 2, top, w * Math.max(0, e.hp / e.max), 3.5);
    }
  }

  drawBolt(b) {
    const c = this.c;
    if (b.look) { drawPathBolt(c, b); return; }
    c.fillStyle = b.link ? LINK_COLOURS[b.link] : COLOURS[b.element] + '66'; c.beginPath(); c.arc(b.x, b.y, b.link ? 7 : 8, 0, TAU); c.fill();
    c.fillStyle = COLOURS[b.element]; c.beginPath(); c.arc(b.x, b.y, 4.5, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 2, 0, TAU); c.fill();
  }

  drawEffects(dt) {
    const c = this.c;
    c.textAlign = 'center';
    for (const f of this.effects) {
      f.age += dt;
      const p = Math.min(1, f.age / f.life);
      c.globalAlpha = 1 - p * p;
      this[`fx_${f.t}`]?.(c, f, p);
    }
    c.globalAlpha = 1;
    this.effects = this.effects.filter(f => f.age < f.life);
  }

  fx_hit(c, f, p) {
    if (!f.n) return;
    c.font = `900 ${f.how === 'crit' ? 17 : 12}px "Zen Kaku Gothic New", sans-serif`;
    c.fillStyle = f.how === 'crit' ? '#ffe05c' : '#fff';
    c.strokeStyle = '#1d2147'; c.lineWidth = 3; c.lineJoin = 'round';
    const x = f.x + f.dx, y = f.y - 22 - p * 18;
    c.strokeText(fmt(f.n), x, y); c.fillText(fmt(f.n), x, y);
  }

  fx_die(c, f, p) {
    c.fillStyle = '#fff6ec';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, d = ENEMIES[f.kind].size * (0.4 + p * 1.4);
      c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.7, 5 * (1 - p), 0, TAU); c.fill();
    }
  }

  fx_firework(c, f, p) { drawBurst(c, f.x, f.y, f.r, p, f.paint); }
  fx_display(c, f) { c.globalAlpha = 1; drawDisplay(c, f.age); }

  fx_arc(c, f) {
    c.strokeStyle = COLOURS.storm; c.lineWidth = 3;
    const mx = (f.x + f.x2) / 2, my = (f.y + f.y2) / 2;
    c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(mx + 7, my - 7); c.lineTo(mx - 6, my + 5); c.lineTo(f.x2, f.y2); c.stroke();
  }

  fx_react(c, f, p) {
    const r = f.id === 'overload' ? 65 : 26;
    c.strokeStyle = LINK_COLOURS[f.id]; c.lineWidth = 5 * (1 - p) + 1;
    c.beginPath(); c.arc(f.x, f.y, r * Math.min(1, p * 2.5), 0, TAU); c.stroke();
    c.font = '900 14px "Zen Kaku Gothic New", sans-serif';
    c.fillStyle = LINK_COLOURS[f.id]; c.strokeStyle = '#1d2147'; c.lineWidth = 3.5; c.lineJoin = 'round';
    const name = LINK_NAMES[f.id];
    c.strokeText(name, f.x, f.y - 36 - p * 14); c.fillText(name, f.x, f.y - 36 - p * 14);
  }

  fx_bell(c, f, p) {
    c.strokeStyle = '#ffe9b8'; c.lineWidth = 16 * (1 - p) + 2;
    c.beginPath(); c.arc(0, 0, f.r * p, 0, TAU); c.stroke();
  }

  fx_pounce(c, f, p) {
    c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - p) + 1; c.lineCap = 'round';
    for (const k of [-11, 0, 11]) { c.beginPath(); c.moveTo(f.x + k + 14, f.y - 34); c.quadraticCurveTo(f.x + k + 6, f.y - 8, f.x + k - 14, f.y + 14); c.stroke(); }
  }

  fx_wingbeat(c, f, p) {
    c.strokeStyle = '#ff7a3a'; c.lineWidth = 22 * (1 - p) + 2;
    c.beginPath(); c.arc(0, 0, 40 + (f.r - 40) * p, 0, TAU); c.stroke();
    c.strokeStyle = '#ffd36a'; c.lineWidth = 6 * (1 - p) + 1; c.stroke();
  }

  fx_blocked(c, f) {
    const a = Math.atan2(f.y + 22, f.x);
    c.strokeStyle = '#fff'; c.lineWidth = 7;
    c.beginPath(); c.arc(0, -22, 88, a - 0.2, a + 0.2); c.stroke();
  }

  // The red thread of en-musubi, between two foes tied to one fate.
  fx_tie(c, { from, to }) {
    c.strokeStyle = '#ff5d86'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(from.x, from.y - 12); c.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + 16, to.x, to.y - 12); c.stroke();
  }

  fx_spared(c, f, p) {
    c.strokeStyle = '#ffd23f'; c.lineWidth = 20 * (1 - p) + 2;
    c.beginPath(); c.arc(0, 0, f.r * Math.min(1, p * 2), 0, TAU); c.stroke();
    c.font = '400 28px "Potta One", serif';
    c.fillStyle = '#fff8f0'; c.strokeStyle = '#8f2016'; c.lineWidth = 7; c.lineJoin = 'round';
    c.strokeText('Evil averted', 0, -110 - p * 14); c.fillText('Evil averted', 0, -110 - p * 14);
  }

  fx_summon(c, f, p) {
    c.font = '400 34px "Potta One", serif';
    c.fillStyle = '#fff8f0'; c.strokeStyle = '#1b2350'; c.lineWidth = 7; c.lineJoin = 'round';
    const y = -125 - f.row * 36 - p * 12;
    c.strokeText(SPIRITS[f.id].name, 0, y); c.fillText(SPIRITS[f.id].name, 0, y);
  }

  fx_call(c, f, p) {
    c.strokeStyle = '#ffc857'; c.lineWidth = 6 * (1 - p) + 1;
    c.beginPath(); c.arc(f.x, f.y, 20 + p * 45, 0, TAU); c.stroke();
  }

  fx_rise(c, f, p) {
    c.fillStyle = '#7dffb0';
    for (const x of [-10, -3, 4, 11]) c.fillRect(f.x + x - 1.5, f.y + 8 - p * 34, 3, 16 * (1 - p));
  }

  fx_struck(c, f) {
    if (!f.ranged) return;
    c.strokeStyle = '#ff8a4d'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(f.x, f.y - 14); c.lineTo(0, -20); c.stroke();
  }
}
