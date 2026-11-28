// dimming.js — the room getting darker, smoothly and slowly.
//
// The dim level runs from 0 (the bright opening) to 1 (the darkest the room
// ever gets). It follows the puzzle's progress during play, then eases a
// little further for the breathing cue. The displayed level chases its
// target at a fixed slow rate, so the light never jumps — it only ever
// drifts down, a little at a time, like evening settling in.

import { CONFIG } from './config.js';

export class Dimming {
  constructor() {
    this.level = 0; // what the screen shows right now
    this.target = 0; // where it is drifting toward
    this.rate = 0.12; // level per second at most — slow enough to miss
  }

  // The puzzle just settled a star: one step darker.
  onStarSettled(progress) {
    this.target = Math.min(
      CONFIG.dimMax,
      progress * CONFIG.starCount * CONFIG.dimPerStar,
    );
  }

  // The session is closing: drift toward the breathing-cue darkness.
  beginBreathing() {
    this.target = CONFIG.dimAtBreathing;
  }

  // The player asked to start over: let the light come back, just as slowly.
  reset() {
    this.target = 0;
  }

  // For the deterministic screenshot states.
  setLevel(level) {
    this.level = level;
    this.target = level;
  }

  // Called every frame: the displayed level glides toward its target.
  update(dt) {
    if (this.level === this.target) return;
    const step = this.rate * dt;
    if (this.level < this.target) {
      this.level = Math.min(this.target, this.level + step);
    } else {
      this.level = Math.max(this.target, this.level - step);
    }
  }

  // The overlay alpha the renderer paints over the scene. It grows a
  // little faster than the level itself, so the dimming is plain to see in
  // the screenshots — the bright opening against the dark end — while the
  // level still glides slowly underneath it.
  overlayAlpha() {
    return 0.55 * this.level + 0.25 * this.level * this.level;
  }
}
