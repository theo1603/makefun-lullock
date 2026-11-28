// input.js — pointer and keyboard, both slow by design.
//
// Dragging around the dial turns the crescent; the puzzle itself caps the
// speed, so a hurried hand still turns the moon gently. Arrow keys turn it
// the same way. M toggles the sound. The first gesture also starts the
// audio, which browsers require a gesture for. Clicking the mute text in the
// corner toggles sound without turning the moon.

import { CONFIG } from './config.js';

export class Input {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks; // { onTurn(delta, dt), onFirstGesture(), onToggleMute(), onRestart() }
    this.dragging = false;
    this.lastAngle = 0;
    this.keys = new Set();
    this.bound = false;
  }

  angleOf(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - (rect.height / 2 - 45);
    return Math.atan2(y, x);
  }

  attach() {
    if (this.bound) return;
    this.bound = true;
    const canvas = this.canvas;

    canvas.addEventListener('pointerdown', (event) => {
      this.hooks.onFirstGesture();
      // The mute label lives in the top-right corner: a tap there toggles
      // sound instead of grabbing the moon.
      if (event.clientX > window.innerWidth - 190 && event.clientY < 48) {
        this.hooks.onToggleMute();
        return;
      }
      this.dragging = true;
      this.lastAngle = this.angleOf(event);
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const angle = this.angleOf(event);
      let delta = angle - this.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      this.lastAngle = angle;
      // The drag only asks; the puzzle caps the turn to its gentle pace.
      this.hooks.onTurn(delta);
    });

    const endDrag = () => {
      this.dragging = false;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'm' || event.key === 'M') {
        this.hooks.onToggleMute();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        this.hooks.onRestart();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.hooks.onFirstGesture();
        this.keys.add(event.key);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
  }

  // Called every frame: held arrow keys keep turning, slowly.
  update(dt) {
    if (this.keys.has('ArrowLeft')) this.hooks.onTurnKeys(-1, dt);
    if (this.keys.has('ArrowRight')) this.hooks.onTurnKeys(1, dt);
  }
}
