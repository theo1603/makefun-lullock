// main.js — the session: one slow puzzle, then a breathing cue.
//
// The game runs in three phases. First the puzzle: turn the crescent, settle
// the six sleeping stars, and the room dims and quiets a little with each
// one. Then a short pause while the last star's glow fades. Then the
// breathing cue: three slow breaths, and the session rests on goodnight.
// There is no score, no timer and no fail state anywhere in it.

import { CONFIG } from './config.js';
import { LullockAudio } from './audio.js';
import { Puzzle } from './puzzle.js';
import { Dimming } from './dimming.js';
import { Breathing } from './breathing.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { applyShotState } from './shots.js';

export class LullockGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.audio = new LullockAudio();
    this.puzzle = new Puzzle((slot) => this.onStarSettled(slot));
    this.dimming = new Dimming();
    this.breathing = new Breathing();
    this.renderer = new Renderer(canvas);
    this.phase = 'puzzle'; // puzzle -> settling -> breathing -> rest
    this.phaseTime = 0;
    this.muted = false;
    this.lastDimLevel = 0;
    this.lastTick = performance.now();
    this.input = new Input(canvas, {
      onTurn: (delta) => this.turnCrescent(delta),
      onTurnKeys: (direction, dt) => this.puzzle.turnKeys(direction, dt),
      onFirstGesture: () => this.audio.ensureStarted(),
      onToggleMute: () => this.toggleMute(),
      onRestart: () => this.restart(),
    });
    this.input.attach();
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());
    applyShotState(this);
    if (this.breathing.active) this.phase = 'breathing';
    requestAnimationFrame((t) => this.tick(t));
  }

  turnCrescent(delta) {
    if (this.phase !== 'puzzle') return;
    // The drag hands the puzzle a raw delta; the puzzle caps the pace.
    this.puzzle.turn(delta, 1 / 60);
  }

  onStarSettled(slot) {
    this.audio.chime();
    this.dimming.onStarSettled(this.puzzle.progress());
    this.audio.setDim(this.dimming.target);
    if (this.puzzle.complete) {
      this.phase = 'settling';
      this.phaseTime = 0;
    }
  }

  toggleMute() {
    this.audio.ensureStarted();
    this.muted = this.audio.toggleMute();
    this.audio.setDim(this.dimming.level);
  }

  restart() {
    this.puzzle = new Puzzle((slot) => this.onStarSettled(slot));
    this.dimming.reset();
    this.breathing.reset();
    this.phase = 'puzzle';
    this.phaseTime = 0;
    this.audio.setDim(0);
  }

  tick(now) {
    const dt = Math.min(0.05, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.input.update(dt);
    this.dimming.update(dt);
    // The pad's volume follows the dim level, but only re-target it while
    // the level is actually moving, so the gain is left to glide in peace.
    if (this.dimming.level !== this.lastDimLevel) {
      this.audio.setDim(this.dimming.level);
      this.lastDimLevel = this.dimming.level;
    }

    if (this.phase === 'puzzle') {
      this.puzzle.update(dt);
    } else if (this.phase === 'settling') {
      // Let the last star's glow fade before the breathing cue begins.
      this.phaseTime += dt;
      this.puzzle.update(dt);
      if (this.phaseTime > 1.6) {
        this.phase = 'breathing';
        this.breathing.start();
        this.dimming.beginBreathing();
      }
    } else if (this.phase === 'breathing') {
      this.breathing.update(dt);
      if (this.breathing.finished) this.phase = 'rest';
    }

    this.renderer.draw({
      puzzle: this.puzzle,
      dimming: this.dimming,
      breathing: this.breathing,
      muted: this.muted,
    });
    requestAnimationFrame((t) => this.tick(t));
  }
}

// Boot: the page holds one canvas; the game fills the window.
const canvas = document.getElementById('game');
const game = new LullockGame(canvas);
// Exposed for play-testing from the console and the screenshot harness.
window.__lullock = game;
