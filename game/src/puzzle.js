// puzzle.js — the one slow rotating puzzle.
//
// A crescent moon turns on a dial. Around the dial sit star slots; one star
// at a time is the target, softly lit. The player turns the crescent — by
// dragging around the dial or with the arrow keys — until its notch rests on
// the target star. When the notch lingers there, the star settles: it lights
// for good, a soft chime sounds, the room dims a little, and the next star
// becomes the target. There is no score, no timer and no fail state; a star
// can only settle, never be lost.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

function wrapAngle(angle) {
  let a = angle % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
}

// The order the stars are settled in: a slow drift around the dial, never
// jumping across it. With 8 slots and 6 stars, two slots stay empty.
const TARGET_ORDER = [0, 3, 6, 1, 4, 7];

export class Puzzle {
  constructor(onSettle) {
    this.onSettle = onSettle; // called with the settled star's slot index
    this.angle = -Math.PI / 2; // the notch starts at the top
    this.targetAngle = this.slotAngle(TARGET_ORDER[0]);
    this.settled = new Set(); // slot indexes of stars that have settled
    this.settleIndex = 0; // how far through TARGET_ORDER we are
    this.holdTime = 0; // seconds the notch has lingered inside tolerance
    this.settling = false; // easing into the exact target after a settle
    this.settleGlow = 0; // 1 just after a settle, fading to 0
    this.complete = false;
  }

  slotAngle(slot) {
    return -Math.PI / 2 + (slot / CONFIG.slotCount) * TAU;
  }

  currentTargetSlot() {
    return TARGET_ORDER[this.settleIndex];
  }

  // The player asks the crescent to turn by delta radians; the puzzle caps
  // the speed so the turn is always gentle, however fast the hand moves.
  // While the crescent is easing onto a star after a settle, a turn that
  // would pull it away cancels the settle; a turn toward the star is simply
  // let through by the easing, never fought.
  turn(delta, dt) {
    if (this.complete) return;
    const maxStep = CONFIG.maxTurnSpeed * dt;
    const step = Math.max(-maxStep, Math.min(maxStep, delta));
    if (this.settling) {
      const before = Math.abs(wrapAngle(this.targetAngle - this.angle));
      const after = Math.abs(wrapAngle(this.targetAngle - wrapAngle(this.angle + step)));
      if (after > before + 0.02) this.settling = false;
      else return; // the easing is finishing the turn; leave it alone
    }
    this.angle = wrapAngle(this.angle + step);
  }

  // Arrow keys turn at the same gentle pace as a drag.
  turnKeys(direction, dt) {
    this.turn(direction * CONFIG.maxTurnSpeed * dt, dt);
  }

  // Called every frame: eases a settling crescent home, watches the notch
  // linger on its star, and fades the settle glow.
  update(dt) {
    if (this.settleGlow > 0) {
      this.settleGlow = Math.max(0, this.settleGlow - dt / CONFIG.settleGlowSeconds);
    }
    if (this.complete) return;
    if (this.settling) {
      // Ease the notch onto the star exactly, then light it.
      const diff = wrapAngle(this.targetAngle - this.angle);
      this.angle = wrapAngle(this.angle + diff * Math.min(1, dt * 4));
      if (Math.abs(diff) < 0.005) {
        this.angle = this.targetAngle;
        this.settling = false;
        this.lightStar();
      }
      return;
    }
    const diff = Math.abs(wrapAngle(this.targetAngle - this.angle));
    if (diff < CONFIG.settleTolerance) {
      this.holdTime += dt;
      if (this.holdTime >= CONFIG.settleHoldSeconds) {
        this.settling = true;
        this.holdTime = 0;
      }
    } else {
      this.holdTime = 0;
    }
  }

  lightStar() {
    const slot = this.currentTargetSlot();
    this.settled.add(slot);
    this.settleGlow = 1;
    this.settleIndex += 1;
    if (typeof this.onSettle === 'function') this.onSettle(slot);
    if (this.settleIndex >= CONFIG.starCount) {
      this.complete = true;
    } else {
      this.targetAngle = this.slotAngle(this.currentTargetSlot());
    }
  }

  // How settled the puzzle is, 0 to 1 — the dimming and quieting follow it.
  progress() {
    return this.settled.size / CONFIG.starCount;
  }

  // For the deterministic screenshot states: put the puzzle in a mid-session
  // pose without playing it.
  poseAsSettled(count, angle) {
    this.settled = new Set(TARGET_ORDER.slice(0, count));
    this.settleIndex = count;
    this.angle = angle;
    this.complete = count >= CONFIG.starCount;
    this.targetAngle = this.complete
      ? this.angle
      : this.slotAngle(TARGET_ORDER[count]);
    this.holdTime = 0;
    this.settling = false;
    this.settleGlow = count > 0 ? 0.4 : 0;
  }
}
