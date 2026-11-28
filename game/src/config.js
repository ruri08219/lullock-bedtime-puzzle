// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The whole session is one slow puzzle: three rings around one moon, each settled ring
// dims the night a step and quiets the hum a step, and then a breathing cue ends it.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon sits in the middle of the field; the rings turn around it. */
export const CENTRE = { x: 640, y: 360 };
export const MOON_RADIUS = 86;

/** One ring: its radius, the beam angle its bright star must meet, and its dim step. */
export const RINGS = [
  { radius: 152, beam: -Math.PI / 2, label: 'first' },
  { radius: 214, beam: Math.PI / 6, label: 'second' },
  { radius: 276, beam: (5 * Math.PI) / 6, label: 'third' },
];

/** Markers per ring: one bright star to align, the rest dim dots for texture. */
export const MARKERS_PER_RING = 5;

/** How close, in radians, the bright star must sit to its beam before the ring settles. */
export const ALIGN_TOLERANCE = 0.075;

/** Keyboard turning: radians per second, slow on purpose — nothing here hurries. */
export const KEY_TURN_SPEED = 0.38;
/** Drag turning is capped too, so a fast flick still turns the ring gently. */
export const DRAG_TURN_MAX = 0.55;

/** How far a pointer may be from a ring's circle and still grab it, in pixels. */
export const GRAB_BAND = 30;

/** Brightness (1 = opening night) and hum gain after 0, 1, 2, 3 rings settle. */
export const DIM_LEVELS = [1.0, 0.82, 0.64, 0.46];
export const HUM_LEVELS = [0.05, 0.036, 0.024, 0.012];

/** The closing breathing cue: inhale, hold, exhale, in seconds; then how many breaths. */
export const BREATH = { inhale: 4, hold: 1, exhale: 6, count: 3 };

/** Stars in the sky, fireflies drifting low, and how slowly they move. */
export const STARS = 110;
export const FIREFLIES = 14;

export const PALETTE = {
  skyTop: '#252a52',
  skyBottom: '#12142e',
  moon: '#f2d492',
  moonCore: '#fbf0cd',
  beam: '#e8c98a',
  ring: '#6f76a8',
  ringSettled: '#c9a86a',
  marker: '#cfd4ff',
  starBright: '#ffe9a8',
  firefly: '#d8e6a0',
  text: '#e9e4d6',
  muted: '#9a94b8',
  dimVeil: '#0a0a1a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The seed the screenshot scenes use, so every shot is the same frame every time. */
export const SHOT_SEED = 1;
