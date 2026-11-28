// breathing.js — the short breathing cue that closes the session.
//
// Three slow breaths: in for 4.5 seconds, out for 6.5. A soft ring grows as
// the player breathes in and shrinks as they breathe out, with the words
// "breathe in" and "breathe out" beside it. Nothing counts, nothing is
// scored; when the last breath ends, the session rests on a quiet goodnight.

import { CONFIG } from './config.js';

export class Breathing {
  constructor() {
    this.active = false;
    this.elapsed = 0; // seconds since the cue began
    this.finished = false;
  }

  get totalSeconds() {
    return (CONFIG.breathInSeconds + CONFIG.breathOutSeconds) * CONFIG.breathCount;
  }

  start() {
    this.active = true;
    this.elapsed = 0;
    this.finished = false;
  }

  reset() {
    this.active = false;
    this.elapsed = 0;
    this.finished = false;
  }

  update(dt) {
    if (!this.active || this.finished) return;
    this.elapsed += dt;
    if (this.elapsed >= this.totalSeconds) {
      this.elapsed = this.totalSeconds;
      this.finished = true;
    }
  }

  // Which breath we are in (1-based), and whether this moment is an inhale.
  breathState() {
    const cycle = CONFIG.breathInSeconds + CONFIG.breathOutSeconds;
    const into = this.elapsed % cycle;
    const breath = Math.min(CONFIG.breathCount, Math.floor(this.elapsed / cycle) + 1);
    if (into < CONFIG.breathInSeconds) {
      return { breath, phase: 'in', t: into / CONFIG.breathInSeconds };
    }
    return {
      breath,
      phase: 'out',
      t: (into - CONFIG.breathInSeconds) / CONFIG.breathOutSeconds,
    };
  }

  // The ring's radius factor, 0.55 (empty lungs) to 1 (full lungs). It eases
  // in and out so the motion never snaps at the turn of a breath.
  radiusFactor() {
    const { phase, t } = this.breathState();
    const eased = t * t * (3 - 2 * t); // smoothstep
    return phase === 'in' ? 0.55 + 0.45 * eased : 1 - 0.45 * eased;
  }

  cueText() {
    if (this.finished) return 'goodnight';
    const { phase } = this.breathState();
    return phase === 'in' ? 'breathe in' : 'breathe out';
  }

  // For the deterministic screenshot states: pose mid-breath.
  pose(elapsed) {
    this.active = true;
    this.elapsed = elapsed;
    this.finished = false;
  }
}
