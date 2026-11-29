// Lullock — the closing breathing cue.
// Three slow breaths: in, hold, out. The circle grows as the chest fills
// and shrinks as it empties. Nothing to win, nothing to count down to —
// the cue simply ends, and the room is quiet.

import { BREATH } from './config.js';

export const BREATH_PHASES = [
  { id: 'inhale', label: 'breathe in', seconds: BREATH.inhaleSec },
  { id: 'hold', label: 'hold, softly', seconds: BREATH.holdSec },
  { id: 'exhale', label: 'breathe out', seconds: BREATH.exhaleSec },
];

export class BreathCue {
  constructor() {
    this.round = 0; // 0-based breath number
    this.phaseIndex = 0;
    this.phaseT = 0; // seconds inside the current phase
    this.done = false;
  }

  get phase() {
    return BREATH_PHASES[this.phaseIndex];
  }

  get label() {
    if (this.done) return 'goodnight';
    return this.phase.label;
  }

  // 0..1 through the whole cue, for the dimming and the progress moons.
  get progress() {
    if (this.done) return 1;
    const total = BREATH.rounds * (BREATH.inhaleSec + BREATH.holdSec + BREATH.exhaleSec);
    const elapsed =
      this.round * (BREATH.inhaleSec + BREATH.holdSec + BREATH.exhaleSec) +
      BREATH_PHASES.slice(0, this.phaseIndex).reduce((n, p) => n + p.seconds, 0) +
      this.phaseT;
    return Math.min(1, elapsed / total);
  }

  // Circle radius as a fraction of its full size: grows on the inhale,
  // rests on the hold, shrinks on the exhale.
  get radiusFraction() {
    if (this.done) return 0.35;
    const p = this.phase;
    const t = Math.min(1, this.phaseT / p.seconds);
    if (p.id === 'inhale') return 0.35 + 0.65 * easeInOut(t);
    if (p.id === 'hold') return 1;
    return 1 - 0.65 * easeInOut(t);
  }

  get roundLabel() {
    if (this.done) return '';
    return `breath ${this.round + 1} of ${BREATH.rounds}`;
  }

  step(dtSeconds) {
    if (this.done) return;
    this.phaseT += dtSeconds;
    const p = this.phase;
    if (this.phaseT >= p.seconds) {
      this.phaseT = 0;
      this.phaseIndex++;
      if (this.phaseIndex >= BREATH_PHASES.length) {
        this.phaseIndex = 0;
        this.round++;
        if (this.round >= BREATH.rounds) this.done = true;
      }
    }
  }

  // For the end screenshot: place the cue part-way through a breath.
  jumpTo(round, phaseId, fraction) {
    this.round = round;
    this.phaseIndex = BREATH_PHASES.findIndex((p) => p.id === phaseId);
    if (this.phaseIndex < 0) this.phaseIndex = 0;
    this.phaseT = this.phase.seconds * fraction;
    this.done = false;
  }
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}
