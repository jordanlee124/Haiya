// What a new player is shown, in order. `reached` is when a feature has something to offer,
// and `now` marks the moment it can no longer wait for its turn.
const STEPS = [
  { id: 'omamori', reached: ({ omamori }) => omamori.found.length > 0 || omamori.offerings > 0 },
  { id: 'spirits', reached: ({ shrine }) => shrine.runs > 0 },
  { id: 'scrolls', reached: ({ shrine }) => shrine.runs > 0 },
  { id: 'plans', reached: ({ shrine }) => shrine.runs > 0 },
  { id: 'realms', reached: ({ shrine }) => shrine.runs > 0, now: ({ shrine }) => shrine.openRealms.length > 1 },
  { id: 'book', reached: ({ shrine }) => shrine.runs > 0 },
  { id: 'festival', reached: ({ festival }) => festival.isOpen },
];
export const FEATURES = STEPS.map(step => step.id);

// Opens the features between runs one at a time, so that the home screen starts out simple.
// Whatever has opened stays open.
export class Guide {
  // progress: the parts of the game that the steps look at.
  constructor(progress, saved) {
    this.progress = progress;
    // Players from before the guide keep everything they could already use.
    this.open = new Set(Array.isArray(saved?.open) ? FEATURES.filter(id => saved.open.includes(id)) : this.waiting.map(step => step.id));
    this.fresh = this.has(saved?.fresh) ? saved.fresh : null; // opened by the last run, and not looked at yet
  }

  toJSON() { return { open: [...this.open], fresh: this.fresh }; }

  has(id) { return this.open.has(id); }
  // Reached, but not opened yet.
  get waiting() { return STEPS.filter(step => !this.open?.has(step.id) && step.reached(this.progress)); }

  // Called when a run has been banked. Opens one more feature, if any is waiting.
  advance() {
    const { waiting } = this, step = waiting.find(s => s.now?.(this.progress)) ?? waiting[0];
    if (step) this.open.add(step.id);
    this.fresh = step?.id ?? null;
  }

  visit(id) { if (this.fresh === id) this.fresh = null; }
}
