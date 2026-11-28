// render.js — everything the player sees, drawn on one canvas.
//
// A dusk sky with a slow-twinkle starfield, a large moon dial in the middle,
// the crescent that turns on it, a ring of star slots, and — as the session
// closes — the breathing ring. The palette stays low-contrast on purpose:
// soft cream, muted lavender and warm amber on deep blue, readable even as
// the dimming overlay deepens over it. All art is drawn in code; there are
// no image files.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

// A tiny deterministic random, so the starfield is the same every run and
// every screenshot of the same state matches.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.starfield = this.makeStarfield();
    this.time = 0;
  }

  makeStarfield() {
    const rand = mulberry32(CONFIG.starfieldSeed);
    const stars = [];
    for (let i = 0; i < 90; i++) {
      stars.push({
        x: rand(),
        y: rand(),
        r: 0.6 + rand() * 1.4,
        phase: rand() * TAU,
        speed: 0.2 + rand() * 0.5,
      });
    }
    return stars;
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // One frame. `state` carries the puzzle, the dimming, the breathing cue
  // and the audio's mute flag; the renderer only ever draws what it is given.
  draw(state) {
    const { puzzle, dimming, breathing, muted } = state;
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h / 2 - 45;
    const dialR = Math.min(w, h) * 0.28;
    this.time += 1 / 60;

    this.drawSky(ctx, w, h);
    this.drawStarfield(ctx, w, h);
    if (!breathing.active) {
      this.drawDial(ctx, cx, cy, dialR, puzzle, dimming);
      this.drawHint(ctx, w, h, puzzle);
    }
    this.drawProgress(ctx, w, h, puzzle);
    this.drawMuteButton(ctx, w, muted);
    this.drawDimOverlay(ctx, w, h, dimming);
    // The breathing cue is drawn after the dimming overlay: it is a soft
    // glow in a dark room, and its ring and words must stay readable.
    if (breathing.active) {
      this.drawBreathing(ctx, w, h, breathing, dimming);
    }
  }

  drawSky(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, CONFIG.palette.skyTop);
    g.addColorStop(1, CONFIG.palette.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  drawStarfield(ctx, w, h) {
    ctx.save();
    for (const s of this.starfield) {
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.globalAlpha = 0.5 * twinkle;
      ctx.fillStyle = '#d8d2ea';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // The dial: a soft ring, the moon disc, the star slots around it, and the
  // crescent that turns. The target star pulses gently — a suggestion,
  // never an alarm.
  drawDial(ctx, cx, cy, dialR, puzzle, dimming) {
    const pal = CONFIG.palette;
    // Outer ring.
    ctx.save();
    ctx.strokeStyle = pal.dialRing;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, dialR * 1.42, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Moon disc.
    const moon = ctx.createRadialGradient(
      cx - dialR * 0.25, cy - dialR * 0.3, dialR * 0.1,
      cx, cy, dialR,
    );
    moon.addColorStop(0, pal.moon);
    moon.addColorStop(1, pal.moonShadow);
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(cx, cy, dialR, 0, TAU);
    ctx.fill();

    // Faint craters, for a moon that feels handmade, not flat.
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#8a7a55';
    const craters = [[-0.35, -0.2, 0.13], [0.3, 0.25, 0.09], [0.05, -0.45, 0.07], [-0.15, 0.4, 0.08]];
    for (const [dx, dy, r] of craters) {
      ctx.beginPath();
      ctx.arc(cx + dx * dialR, cy + dy * dialR, r * dialR, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    this.drawStarSlots(ctx, cx, cy, dialR, puzzle);
    this.drawCrescent(ctx, cx, cy, dialR, puzzle);
  }

  drawStarSlots(ctx, cx, cy, dialR, puzzle) {
    const pal = CONFIG.palette;
    const slotR = dialR * 1.42;
    for (let slot = 0; slot < CONFIG.slotCount; slot++) {
      const a = puzzle.slotAngle(slot);
      const x = cx + Math.cos(a) * slotR;
      const y = cy + Math.sin(a) * slotR;
      const settled = puzzle.settled.has(slot);
      const isTarget = !puzzle.complete && slot === puzzle.currentTargetSlot();
      const r = dialR * 0.13;
      ctx.save();
      if (settled) {
        // A settled star glows softly and stays lit.
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
        glow.addColorStop(0, 'rgba(242, 217, 140, 0.55)');
        glow.addColorStop(1, 'rgba(242, 217, 140, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = pal.starLit;
      } else if (isTarget) {
        // The target star breathes, slowly, asking to be settled.
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 1.4);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = pal.starTarget;
      } else {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = pal.starDim;
      }
      this.starPath(ctx, x, y, r, 5);
      ctx.fill();
      ctx.restore();
    }
    // A soft glow right after a settle, fading as the room dims.
    if (puzzle.settleGlow > 0) {
      ctx.save();
      ctx.globalAlpha = puzzle.settleGlow * 0.25;
      ctx.fillStyle = pal.starLit;
      ctx.beginPath();
      ctx.arc(cx, cy, dialR * 1.15, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // The crescent: a moon with a bite taken out of it, turned to `angle`.
  // A small notch at its open side is what the player lines up with a star.
  drawCrescent(ctx, cx, cy, dialR, puzzle) {
    const pal = CONFIG.palette;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(puzzle.angle + Math.PI / 2);
    // Crescent body: an outer arc closed by an inner arc.
    ctx.fillStyle = '#fdf6df';
    ctx.beginPath();
    ctx.arc(0, 0, dialR * 0.62, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.arc(dialR * 0.34, 0, dialR * 0.52, Math.PI * 0.58, -Math.PI * 0.58, true);
    ctx.closePath();
    ctx.fill();
    // The notch: a small warm dot at the crescent's open side.
    ctx.fillStyle = pal.starLit;
    ctx.beginPath();
    ctx.arc(0, -dialR * 0.62, dialR * 0.07, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  starPath(ctx, x, y, r, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i / (points * 2)) * TAU - Math.PI / 2;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawHint(ctx, w, h, puzzle) {
    const pal = CONFIG.palette;
    ctx.save();
    ctx.fillStyle = pal.textSoft;
    ctx.font = '300 17px Georgia, serif';
    ctx.textAlign = 'center';
    const remaining = CONFIG.starCount - puzzle.settled.size;
    const line = puzzle.complete
      ? 'the room is ready…'
      : remaining === CONFIG.starCount
        ? 'drag the moon around, or use ← → — no rush'
        : 'settle the glowing star · the room dims as you go';
    ctx.fillText(line, w / 2, h - 64);
    ctx.restore();
  }

  // Six small dots at the bottom: the stars settled so far. Not a score —
  // just a quiet record of how far the evening has come.
  drawProgress(ctx, w, h, puzzle) {
    ctx.save();
    const spacing = 26;
    const total = (CONFIG.starCount - 1) * spacing;
    for (let i = 0; i < CONFIG.starCount; i++) {
      const x = w / 2 - total / 2 + i * spacing;
      const y = h - 34;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      if (i < puzzle.settled.size) {
        ctx.fillStyle = CONFIG.palette.starLit;
        ctx.fill();
      } else {
        ctx.strokeStyle = CONFIG.palette.starDim;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawMuteButton(ctx, w, muted) {
    ctx.save();
    ctx.fillStyle = CONFIG.palette.textSoft;
    ctx.font = '300 14px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(muted ? 'sound off · press M' : 'sound on · press M', w - 20, 30);
    ctx.restore();
  }

  // The breathing cue: a ring that grows and shrinks with the breath, the
  // words beside it, and the count of breaths taken, small and unhurried.
  drawBreathing(ctx, w, h, breathing, dimming) {
    const pal = CONFIG.palette;
    const cx = w / 2;
    const cy = h / 2 - 30;
    const baseR = Math.min(w, h) * 0.22;
    const r = baseR * breathing.radiusFactor();
    const { breath, phase } = breathing.breathState();

    ctx.save();
    // Outer guide ring, faint and steady.
    ctx.strokeStyle = pal.breathRing;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, TAU);
    ctx.stroke();
    // The breathing ring itself.
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = phase === 'in' ? 'rgba(203, 185, 142, 0.28)' : 'rgba(203, 185, 142, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = pal.text;
    ctx.font = '300 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(breathing.cueText(), cx, cy + baseR + 64);
    ctx.fillStyle = pal.textSoft;
    ctx.font = '300 15px Georgia, serif';
    if (breathing.finished) {
      ctx.fillText('three slow breaths · rest well', cx, cy + baseR + 96);
    } else {
      ctx.fillText(`breath ${breath} of ${CONFIG.breathCount} · in slowly, out slower`, cx, cy + baseR + 96);
    }
    ctx.restore();
  }

  // The dimming overlay goes on last, over everything, so the whole room —
  // sky, moon, stars and words — darkens together, smoothly.
  drawDimOverlay(ctx, w, h, dimming) {
    const alpha = dimming.overlayAlpha();
    if (alpha <= 0.001) return;
    ctx.save();
    ctx.fillStyle = `rgba(8, 10, 24, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}
