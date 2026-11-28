// shots.js — deterministic states for the entry's screenshots.
//
// The screenshots must show the session as it goes: the puzzle near its
// start, the scene dimmed later on, and the closing breathing cue. Opening
// the page with ?shot=start, ?shot=dim or ?shot=breathe puts the game in
// that exact state at once, so a headless render of the app's own code is
// the screenshot. A normal visit (no query) starts a fresh session.

import { CONFIG } from './config.js';

export function applyShotState(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;

  if (shot === 'start') {
    // The bright opening: nothing settled, the first star glowing.
    game.puzzle.poseAsSettled(0, -Math.PI / 2);
    game.dimming.setLevel(0);
    return true;
  }
  if (shot === 'dim') {
    // Mid-session: four stars settled, the room well on its way to dark,
    // the crescent resting near its next star.
    game.puzzle.poseAsSettled(4, game.puzzle.slotAngle(4) - 0.35);
    game.dimming.setLevel(4 * CONFIG.dimPerStar);
    return true;
  }
  if (shot === 'breathe') {
    // The closing cue: every star settled, the room dark, mid-inhale on the
    // second of three slow breaths.
    game.puzzle.poseAsSettled(CONFIG.starCount, 0);
    game.dimming.setLevel(CONFIG.dimAtBreathing);
    game.breathing.pose(
      (CONFIG.breathInSeconds + CONFIG.breathOutSeconds) +
      CONFIG.breathInSeconds * 0.55,
    );
    return true;
  }
  return false;
}
