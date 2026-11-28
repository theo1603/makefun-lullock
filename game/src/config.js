// config.js — every tunable number of a Lullock session, in one place.
// The whole session is slow on purpose: nothing here moves fast.

export const CONFIG = {
  // How many sleeping stars one session settles before the breathing cue.
  starCount: 6,
  // Star slots around the dial: 8 places, the puzzle picks 6 of them in order.
  slotCount: 8,
  // The crescent turns at most this fast, radians per second — a gentle pace.
  maxTurnSpeed: 0.45,
  // How far the notch may sit from its star and still settle (radians).
  settleTolerance: 0.16,
  // The notch must linger inside tolerance this long (seconds) to settle.
  settleHoldSeconds: 0.5,
  // How long the soft settle glow lasts after a star lights (seconds).
  settleGlowSeconds: 1.4,
  // Dimming: 0 is the bright opening, 1 is the darkest the room ever gets.
  dimPerStar: 0.11,
  dimAtBreathing: 0.82,
  dimMax: 0.86,
  // The breathing cue: seconds per slow breath in and out, and how many.
  breathInSeconds: 4.5,
  breathOutSeconds: 6.5,
  breathCount: 3,
  // Sound starts at this master volume and fades with the light.
  volumeStart: 0.16,
  volumeAtDarkest: 0.03,
  // Palette: a calm, low-contrast dusk — soft cream, muted lavender, warm amber.
  palette: {
    skyTop: '#2e3554',
    skyBottom: '#191f38',
    moon: '#f0e3c2',
    moonShadow: '#d9c69a',
    dialRing: '#8d86b3',
    starLit: '#f2d98c',
    starTarget: '#e9d9a8',
    starDim: '#6f6a94',
    text: '#e8e2d2',
    textSoft: '#b9b4c6',
    breathRing: '#cbb98e',
  },
  // Deterministic starfield seed, so screenshots of the same state match.
  starfieldSeed: 20261129,
};
