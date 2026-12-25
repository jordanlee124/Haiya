import { SPIRIT_ART, dragonHead } from './spiritArt.js';
import { dot, line } from './art.js';

const TAU = Math.PI * 2;
const COIL = 26; // pieces in the dragon's body

// Draws the guardians that are on the field. Belongs to the Renderer, in world units.
export class SpiritView {
  constructor() { this.shown = {}; } // guardian id: { fade, x, y, side, age }

  // Call once per frame before drawing.
  update(battle, dt, calm) {
    this.calm = calm;
    if (!battle) { this.shown = {}; return; }
    for (const id of Object.keys(battle.spirits.visits)) this.shown[id] ??= { fade: 0, x: 0, y: 0, side: 1, age: 0 };
    for (const [id, s] of Object.entries(this.shown)) {
      const visit = battle.spirits.visits[id];
      s.age += dt;
      s.fade = Math.max(0, Math.min(1, s.fade + (visit ? dt : -dt) * 4));
      if (!visit && !s.fade) delete this.shown[id];
      if (visit?.x === undefined) continue;
      if (Math.abs(visit.x - s.x) > 2) s.side = visit.x < s.x ? 1 : -1;
      const ease = calm ? 1 : Math.min(1, dt * 12);
      s.x += (visit.x - s.x) * ease; s.y += (visit.y - s.y) * ease;
    }
  }

  // The pagoda stands between the two halves of the scene, so each half is drawn separately.
  draw(c, behind) {
    for (const [id, s] of Object.entries(this.shown)) {
      c.save();
      c.globalAlpha = s.fade;
      this[id](c, s, behind);
      c.restore();
    }
  }

  figure(c, id, x, y, scale, side = 1) {
    c.save(); c.translate(x, y); c.scale(scale * side, scale); SPIRIT_ART[id](c); c.restore();
  }

  byakko(c, s, behind) {
    if (behind !== s.y < 0) return;
    dot(c, '#2a3f4455', s.x, s.y + 8, 34, 10);
    this.figure(c, 'byakko', s.x + 18 * s.side, s.y + 8, 1.4, s.side);
  }

  suzaku(c, s, behind) {
    const a = this.calm ? 0.6 : s.age * 2.2, x = Math.cos(a) * 105, y = Math.sin(a) * 80;
    if (behind !== y < 0) return;
    dot(c, '#ff9a4d44', x, y - 30, 58, 46);
    this.figure(c, 'suzaku', x, y, 1.35);
  }

  genbu(c, s, behind) {
    const pulse = this.calm ? 0 : Math.sin(s.age * 4) * 2;
    c.beginPath(); c.arc(0, -22, 88 + pulse, behind ? Math.PI : 0, behind ? TAU : Math.PI);
    c.fillStyle = '#7fe0d033'; c.fill();
    c.strokeStyle = '#c8fff2'; c.lineWidth = 4; c.stroke();
    if (behind) return;
    this.figure(c, 'genbu', 0, 62, 1.25);
  }

  seiryu(c, s, behind) {
    const lead = this.calm ? 2.5 : s.age * 1.8;
    const at = i => { // i pieces back from the head
      const a = lead - i * 0.19;
      return [Math.cos(a) * 88, Math.sin(a) * 52 - 12 + (this.calm ? 0 : Math.sin(a * 3 + s.age * 3) * 6), Math.sin(a) < 0];
    };
    for (let i = COIL; i > 0; i--) {
      const [x, y, far] = at(i), [x2, y2] = at(i - 1), size = 9 * Math.sqrt(1 - i / (COIL + 2)) + 2;
      if (far !== behind) continue;
      line(c, '#2c86b8', size * 2, `M${x} ${y}L${x2} ${y2}`);
      line(c, '#8fe0e6', size * 0.7, `M${x} ${y + size * 0.45}L${x2} ${y2 + size * 0.45}`);
      if (i % 2) dot(c, '#e8f7ff', x, y - size, 3.5, 4.5);
    }
    const [x, y, far] = at(0);
    if (far !== behind) return;
    c.translate(x, y + 26); c.scale(-Math.sin(lead) < 0 ? 1.1 : -1.1, 1.1);
    dragonHead(c);
  }
}
