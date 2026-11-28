// Hands on the rings: drag a ring to turn it, arrow keys to turn the selected ring
// slowly, Tab to pick another ring, any key or click to confirm. The pointer is mapped
// from the window back into the 1280x720 field, so the game plays at any window size.

import { FIELD } from './config.js';
import { pointerAngle, ringAt, rotateRing } from './puzzle.js';

export const ACTION_CONFIRM = 1;
export const ACTION_NEXT_RING = 2;

/** Wire the canvas and the keyboard; returns the frame's input for the loop. */
export function createInput(canvas, puzzle) {
  let actions = 0;
  const keys = new Set();
  let selected = 0;
  let dragging = -1;
  let lastAngle = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event);
    const ring = ringAt(puzzle, point.x, point.y);
    if (ring >= 0) {
      dragging = ring;
      selected = ring;
      lastAngle = pointerAngle(point.x, point.y);
    } else {
      actions |= ACTION_CONFIRM;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging < 0) return;
    const point = toField(event);
    const angle = pointerAngle(point.x, point.y);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    rotateRing(puzzle, dragging, delta);
    lastAngle = angle;
  });

  function endDrag() {
    dragging = -1;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      selected = (selected + 1) % puzzle.rings.length;
      actions |= ACTION_NEXT_RING;
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    keys.add(event.key);
    if (event.key.startsWith('Arrow')) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
  });

  /** The held arrow direction: -1 left, 1 right, 0 still. */
  function keyDirection() {
    const left = keys.has('ArrowLeft') ? 1 : 0;
    const right = keys.has('ArrowRight') ? 1 : 0;
    return right - left;
  }

  /** Take and clear this frame's one-shot actions. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return {
    takeActions,
    keyDirection,
    get selected() {
      return selected;
    },
    get dragging() {
      return dragging;
    },
  };
}
