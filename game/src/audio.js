// audio.js — the sound of the room getting quieter.
//
// Everything is synthesized with the Web Audio API: a low, slow pad of two
// detuned sine voices, and a single soft bell when a star settles. No audio
// files, no network. The master gain follows the dimming: as the scene
// darkens the pad fades with it, so the quieting is heard as well as seen.
// The context is created on the first gesture (browsers require one) and
// every call is guarded, so a silent environment simply stays silent.

import { CONFIG } from './config.js';

export class LullockAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.padOscillators = [];
    this.muted = false;
    this.started = false;
  }

  // Called from the first pointer or key gesture; safe to call repeatedly.
  ensureStarted() {
    if (this.started) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.context.destination);
      this.startPad();
      this.started = true;
      this.setDim(0);
    } catch {
      this.context = null; // No sound here; the game plays on silently.
    }
  }

  // The pad: two low sines a fifth apart, one breathing very slowly.
  startPad() {
    const ctx = this.context;
    const voices = [
      { freq: 110.0, gain: 0.5 }, // A2, the floor of the room
      { freq: 164.81, gain: 0.28 }, // E3, a fifth above, barely there
      { freq: 220.0, gain: 0.12 }, // A3, a faint shimmer on top
    ];
    for (const voice of voices) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = voice.freq;
      osc.detune.value = (Math.random() - 0.5) * 4; // a hair out of tune, warm
      const gain = ctx.createGain();
      gain.gain.value = voice.gain;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07; // one slow swell every ~14 seconds
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = voice.gain * 0.35;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      lfo.start();
      this.padOscillators.push(osc, lfo);
    }
  }

  // dim is 0 (bright opening) to 1 (darkest). The pad fades smoothly toward
  // its target so there is never a sudden jump in volume.
  setDim(dim) {
    if (!this.context || !this.master) return;
    LullockAudio.lastDim = dim;
    const target = this.muted
      ? 0
      : CONFIG.volumeStart +
        (CONFIG.volumeAtDarkest - CONFIG.volumeStart) * dim;
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(target, now, 1.2);
  }

  // One soft bell when a star settles: a high sine that fades over two seconds.
  chime() {
    if (!this.context || !this.master || this.muted) return;
    try {
      const ctx = this.context;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 2.4);
    } catch {
      // A missed chime is nothing; the star still settles.
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this.setDim(LullockAudio.lastDim ?? 0);
    return this.muted;
  }
}

// The audio module remembers the last dim level so mute/unmute can restore it.
LullockAudio.lastDim = 0;
