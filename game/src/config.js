// Lullock — configuration: one place for every number that sets the mood.
// Warm night palette on purpose: amber, cream, deep teal, bark brown.
// No purple anywhere; low contrast on purpose so the screen never glares.

export const PALETTE = {
  skyTop: '#0e1a20',
  skyMid: '#1b2a26',
  skyLow: '#2c382c',
  hillFar: '#182420',
  hillNear: '#111c17',
  moon: '#f3e3b8',
  moonHalo: 'rgba(243, 227, 184, 0.22)',
  lantern: '#f6c177',
  lanternGlow: 'rgba(246, 193, 119, 0.55)',
  lanternCool: '#cfe3b8',
  ringLine: 'rgba(233, 220, 195, 0.30)',
  ringLineSelected: 'rgba(246, 193, 119, 0.75)',
  homeMark: 'rgba(246, 193, 119, 0.85)',
  text: '#e9dcc3',
  textMuted: '#a89a7e',
  textFaint: '#7d7261',
  star: '#e8dcc0',
};

// Three nights, one session. Each scene is one dial of three rings.
// The dial stays the same shape so the hands never have to re-learn it;
// only the sky, the ground and the colour of the lights change.
export const SCENES = [
  {
    id: 'meadow',
    name: 'The Meadow',
    line: 'Guide the fireflies home.',
    light: '#f6c177',
    glow: 'rgba(246, 193, 119, 0.55)',
    ground: 'grass',
  },
  {
    id: 'pond',
    name: 'The Pond',
    line: 'Settle the lanterns on the water.',
    light: '#d8e6a8',
    glow: 'rgba(216, 230, 168, 0.50)',
    ground: 'reeds',
  },
  {
    id: 'window',
    name: 'The Window',
    line: 'Tuck the last stars into place.',
    light: '#f3e3b8',
    glow: 'rgba(243, 227, 184, 0.50)',
    ground: 'sill',
  },
];

export const RING_COUNT = 3;
export const LIGHTS_PER_RING = 3;
// A light counts as home inside this many degrees of its mark.
export const HOME_TOLERANCE_DEG = 7;
// Rings never spin fast: the dial eases toward its target at this pace.
export const EASE_DEG_PER_SEC = 22;
// One keyboard nudge turns the chosen ring this far.
export const KEY_NUDGE_DEG = 3;
// How far a held arrow key keeps turning, degrees per second.
export const KEY_HOLD_DEG_PER_SEC = 14;

// The session dims from full light to this fraction of it.
export const DIM_END = 0.42;
// The night sound quiets from this gain to this gain across the session.
export const AUDIO_GAIN_START = 0.16;
export const AUDIO_GAIN_END = 0.045;

// The closing breathing cue: three slow breaths, seconds each.
export const BREATH = {
  rounds: 3,
  inhaleSec: 4,
  holdSec: 2,
  exhaleSec: 6,
};

// Pause after a scene settles before the next night fades in.
export const BETWEEN_SCENES_SEC = 2.6;
// Pause after the last scene settles before the breathing cue begins.
export const BEFORE_BREATH_SEC = 2.2;

// Screenshot shots (?shot=start|play|end) jump straight to a moment
// of the session so the maker can photograph it without playing through.
export const SHOTS = {
  start: { phase: 'title' },
  play: { phase: 'playing', scene: 1, settledLights: 4 },
  end: { phase: 'breathing', breathRound: 0, breathPhase: 'inhale', breathT: 0.55 },
};
