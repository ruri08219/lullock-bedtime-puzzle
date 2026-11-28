// The screenshot scenes behind ?shot=start|play|end. Each one stages a real puzzle
// state — the same seed, the same rings, the same frame every time — so a screenshot
// is what a short session really looks like, not a mock-up: the puzzle near its start,
// the scene dimmed after two rings settle, and the closing breathing cue.

import { SHOT_SEED } from './config.js';
import { createRandom } from './random.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `puzzle` to the named scene and return what to draw over it. Any other name
 * is the start scene. The play scene settles the first two rings by turning their
 * bright stars into their beams, exactly as a player would; the end scene settles
 * all three and opens the breathing cue halfway through its first slow inhale.
 */
export function stageShot(name, puzzle) {
  const random = createRandom(SHOT_SEED);
  if (name === 'play') {
    puzzle.rings[0].settled = true;
    puzzle.rings[0].angle = puzzle.rings[0].beam - puzzle.rings[0].markers[0].offset;
    puzzle.rings[0].settleGlow = 1;
    puzzle.rings[1].settled = true;
    puzzle.rings[1].angle = puzzle.rings[1].beam - puzzle.rings[1].markers[0].offset;
    puzzle.rings[1].settleGlow = 1;
    puzzle.rings[2].angle = puzzle.rings[2].beam - puzzle.rings[2].markers[0].offset + 0.55;
    puzzle.settledCount = 2;
    puzzle.time = 12;
    return {
      screen: SCREEN_PLAY,
      breath: null,
      selected: 2,
      dim: 0.64,
      random,
    };
  }
  if (name === 'end') {
    for (const ring of puzzle.rings) {
      ring.settled = true;
      ring.angle = ring.beam - ring.markers[0].offset;
      ring.settleGlow = 1;
    }
    puzzle.settledCount = 3;
    puzzle.time = 30;
    return {
      screen: SCREEN_BREATH,
      breath: { phase: 'in', progress: 0.5, index: 0 },
      selected: -1,
      dim: 0.46,
      random,
    };
  }
  puzzle.rings[0].angle = puzzle.rings[0].beam - puzzle.rings[0].markers[0].offset + 0.6;
  puzzle.time = 2;
  return {
    screen: SCREEN_TITLE,
    breath: null,
    selected: 0,
    dim: 1.0,
    random,
  };
}
