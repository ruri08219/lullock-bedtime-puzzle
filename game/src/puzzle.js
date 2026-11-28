// The puzzle itself: three rings around the moon. Each ring carries one bright star
// and four dim dots; the bright star must be turned into the ring's moonbeam. Turn a
// ring slowly, by dragging it or with the arrow keys. When the star sits inside the
// beam the ring settles on its own — no button, no hurry — and the night dims a step.
// There is no wrong move: a ring that is not aligned simply keeps turning.

import {
  ALIGN_TOLERANCE,
  CENTRE,
  DRAG_TURN_MAX,
  GRAB_BAND,
  KEY_TURN_SPEED,
  MARKERS_PER_RING,
  RINGS,
} from './config.js';

/** The smallest signed angle from `from` to `to`, in (-PI, PI]. */
export function angleDifference(from, to) {
  let delta = (to - from) % (2 * Math.PI);
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta <= -Math.PI) delta += 2 * Math.PI;
  return delta;
}

function angleOf(x, y) {
  return Math.atan2(y - CENTRE.y, x - CENTRE.x);
}

/** A fresh puzzle: rings scattered, nothing settled, the night at full brightness. */
export function createPuzzle(random) {
  const rings = RINGS.map((ring, index) => {
    // The bright star starts well away from its beam, a different offset per ring.
    const startOffset = [2.4, -1.9, 1.2][index] ?? 1.5;
    const markers = [];
    for (let k = 0; k < MARKERS_PER_RING; k += 1) {
      // Dim dots sit evenly around the ring; the bright star is the first of them.
      const offset = (k * 2 * Math.PI) / MARKERS_PER_RING + (random() - 0.5) * 0.12;
      markers.push({ offset, bright: k === 0 });
    }
    return {
      radius: ring.radius,
      beam: ring.beam,
      label: ring.label,
      angle: ring.beam + startOffset,
      markers,
      settled: false,
      settleGlow: 0,
    };
  });
  return { rings, settledCount: 0, time: 0 };
}

/** Put every ring back to its scattered start. */
export function resetPuzzle(puzzle, random) {
  const fresh = createPuzzle(random);
  puzzle.rings = fresh.rings;
  puzzle.settledCount = 0;
  puzzle.time = 0;
}

/** Turn ring `index` by `delta` radians, capped so even a fast drag stays gentle. */
export function rotateRing(puzzle, index, delta) {
  const ring = puzzle.rings[index];
  if (!ring || ring.settled) return;
  const capped = Math.max(-DRAG_TURN_MAX / 60, Math.min(DRAG_TURN_MAX / 60, delta));
  ring.angle += capped;
}

/** Turn the selected ring with the arrow keys, at the slow keyboard pace. */
export function turnRingWithKeys(puzzle, index, direction, dt) {
  const ring = puzzle.rings[index];
  if (!ring || ring.settled) return;
  ring.angle += direction * KEY_TURN_SPEED * dt;
}

/** Which ring, if any, sits under the pointer — the nearest ring within the grab band. */
export function ringAt(puzzle, x, y) {
  const distance = Math.hypot(x - CENTRE.x, y - CENTRE.y);
  let best = -1;
  let bestGap = Infinity;
  for (let index = 0; index < puzzle.rings.length; index += 1) {
    const gap = Math.abs(distance - puzzle.rings[index].radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  }
  return bestGap <= GRAB_BAND ? best : -1;
}

/** The pointer angle around the moon, for drag turning. */
export function pointerAngle(x, y) {
  return angleOf(x, y);
}

/**
 * Advance the puzzle one fixed step. Returns 'settled' with the ring's index when a
 * ring just aligned with its beam, else null. Settled rings ease into their glow.
 */
export function stepPuzzle(puzzle, dt) {
  puzzle.time += dt;
  for (let index = 0; index < puzzle.rings.length; index += 1) {
    const ring = puzzle.rings[index];
    if (!ring.settled) {
      const bright = ring.markers[0];
      const starAngle = ring.angle + bright.offset;
      if (Math.abs(angleDifference(starAngle, ring.beam)) <= ALIGN_TOLERANCE) {
        ring.settled = true;
        ring.angle = ring.beam - bright.offset;
        ring.settleGlow = 0;
        puzzle.settledCount += 1;
        return { event: 'settled', index };
      }
    } else if (ring.settleGlow < 1) {
      ring.settleGlow = Math.min(1, ring.settleGlow + dt * 0.8);
    }
  }
  return null;
}

/** True once every ring has settled and the breathing cue may begin. */
export function allSettled(puzzle) {
  return puzzle.settledCount >= puzzle.rings.length;
}
