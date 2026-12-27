// All sound is made in code: a slow koto tune, and short effects for battle events.
import { ENEMIES } from '../data.js';

const TUNE = [146.8, 155.6, 196, 220, 233.1, 293.7, 311.1, 392, 440]; // the In scale, on D
const GAP = 0.07; // seconds before the same effect may sound again, so crowds don't roar

export class Sound {
  constructor(muted) {
    this.muted = muted;
    this.last = {};
    this.nextNote = 0;
    this.degree = 4;
  }

  // Browsers only allow sound to start from a tap or key press.
  wake() {
    try {
      if (!this.audio) this.build(new (window.AudioContext || window.webkitAudioContext)());
      if (this.audio.state !== 'running' && !document.hidden) this.audio.resume().catch(() => {});
    } catch { /* no audio here: the game plays on in silence */ }
  }

  build(audio) {
    this.out = audio.createGain();
    this.out.gain.value = this.muted ? 0 : 0.5;
    const limiter = audio.createDynamicsCompressor();
    this.out.connect(limiter).connect(audio.destination);
    this.hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.audio = audio;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.audio) this.out.gain.setTargetAtTime(muted ? 0 : 0.5, this.audio.currentTime, 0.03);
  }

  sleep() { this.audio?.suspend().catch(() => {}); }
  get ready() { return !this.muted && this.audio?.state === 'running'; }

  tone(freq, { type = 'triangle', gain = 0.2, length = 0.4, to = freq, at = this.audio.currentTime } = {}) {
    const osc = this.audio.createOscillator(), vol = this.audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    this.fade(vol, gain, length, at);
    osc.connect(vol).connect(this.out);
    osc.start(at); osc.stop(at + length);
  }

  noise(cutoff, gain, length) {
    const at = this.audio.currentTime, src = this.audio.createBufferSource(), low = this.audio.createBiquadFilter(), vol = this.audio.createGain();
    src.buffer = this.hiss;
    low.type = 'lowpass'; low.frequency.value = cutoff;
    this.fade(vol, gain, length, at);
    src.connect(low).connect(vol).connect(this.out);
    src.start(at, Math.random() * 0.5, length);
  }

  fade(vol, gain, length, at) {
    vol.gain.setValueAtTime(0.0001, at);
    vol.gain.exponentialRampToValueAtTime(gain, at + 0.006);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + length);
  }

  play(name) {
    if (!this.ready) return;
    const now = this.audio.currentTime;
    if (now - (this.last[name] ?? -1) < GAP) return;
    this.last[name] = now;
    this[`on_${name}`]?.();
  }

  hear(events) {
    if (!this.ready) return;
    for (const e of events) {
      if (e.t === 'hit') this.play(e.how === 'crit' ? 'crit' : 'hit');
      else if (e.t === 'react') this.play(e.id);
      else if (e.t === 'die') this.play(ENEMIES[e.kind].boss ? 'bossDown' : 'die');
      else this.play(e.t);
    }
  }

  on_hit() { this.tone(700, { gain: 0.03, length: 0.05, to: 400 }); }
  on_crit() { this.tone(1100, { gain: 0.07, length: 0.12, to: 600 }); }
  on_die() { this.noise(1200, 0.07, 0.12); }
  on_struck() { this.tone(110, { type: 'sine', gain: 0.2, length: 0.15, to: 60 }); }
  on_shatter() { this.tone(2100, { type: 'sine', gain: 0.07, length: 0.25 }); this.tone(2800, { type: 'sine', gain: 0.05, length: 0.35 }); }
  on_overload() { this.noise(420, 0.3, 0.3); this.tone(95, { type: 'sine', gain: 0.22, length: 0.25, to: 45 }); }
  on_stasis() { this.tone(900, { type: 'sine', gain: 0.07, length: 0.35, to: 1500 }); }
  on_call() { this.tone(330, { gain: 0.08, length: 0.3, to: 200 }); }
  on_rise() { this.tone(160, { gain: 0.08, length: 0.25, to: 320 }); }
  on_wave() { this.drum(); this.drum(0.22); }
  on_bossDown() { this.on_bell(); this.drum(); }
  on_buy() { this.tone(587, { gain: 0.1, length: 0.18 }); }
  on_swap() { this.tone(392, { gain: 0.12, length: 0.2 }); this.tone(587, { gain: 0.1, length: 0.3, at: this.audio.currentTime + 0.07 }); }
  on_gift() { [0, 2, 3, 5].forEach((d, i) => this.tone(TUNE[d] * 2, { gain: 0.12, length: 0.7, at: this.audio.currentTime + i * 0.09 })); }
  on_fall() { [5, 4, 3, 1, 0].forEach((d, i) => this.tone(TUNE[d], { gain: 0.2, length: 1.2, at: this.audio.currentTime + i * 0.22 })); }
  on_bell() { for (const [f, g, l] of [[98, 0.35, 3], [196, 0.16, 2.2], [271, 0.12, 1.6], [530, 0.05, 0.9]]) this.tone(f, { type: 'sine', gain: g, length: l }); }

  on_summon() { this.on_bell(); this.on_gift(); }
  on_pounce() { this.noise(900, 0.3, 0.18); this.tone(160, { type: 'sawtooth', gain: 0.09, length: 0.25, to: 70 }); }
  on_wingbeat() { this.noise(600, 0.3, 0.5); }
  on_spared() { this.on_bell(); this.on_gift(); }
  on_blocked() { this.tone(520, { type: 'sine', gain: 0.07, length: 0.2, to: 480 }); }

  drum(delay = 0) { this.tone(130, { type: 'sine', gain: 0.32, length: 0.32, to: 52, at: this.audio.currentTime + delay }); }

  // Call every frame while the tune should play. It wanders up and down the scale.
  music() {
    if (!this.ready || this.audio.currentTime < this.nextNote) return;
    const at = this.audio.currentTime + 0.05, move = Math.floor(Math.random() * 5) - 2;
    this.degree = Math.max(0, Math.min(TUNE.length - 1, this.degree + move));
    this.tone(TUNE[this.degree], { gain: 0.09, length: 1.8, at });
    if (Math.random() < 0.25) this.tone(TUNE[this.degree] / 2, { gain: 0.07, length: 2.4, at });
    this.nextNote = at + [0.45, 0.45, 0.9, 0.9, 1.8][Math.floor(Math.random() * 5)];
  }
}
