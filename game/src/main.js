// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s
// steps, and the renderer paints what is there. The session moves between four screens:
// title, play, breathing cue, goodnight. There is no pause screen and no game over —
// a tired player can leave and come back, and nothing has been lost.
//
// ?seed=N fixes the sky and the rings. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BREATH, DIM_LEVELS, SHOT_SEED, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { allSettled, createPuzzle, stepPuzzle, turnRingWithKeys } from './puzzle.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import {
  SCREEN_BREATH,
  SCREEN_GOODNIGHT,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How fast the visible dim eases toward its target: slow, never a jump in light. */
const DIM_EASE = 0.25;
/** Seconds of quiet after the last ring settles before the breathing cue begins. */
const BREATH_DELAY = 1.4;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SHOT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const renderer = createRenderer(canvas, createRandom(seed));
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, scene.screen, { dim: scene.dim, breath: scene.breath, selected: scene.selected });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, puzzle);
  let screen = SCREEN_TITLE;
  let dimShown = DIM_LEVELS[0];
  let breath = null;
  let breathWait = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    audio.startHum(puzzle.settledCount);
    screen = SCREEN_PLAY;
    announce('Playing. Turn each bright star into its moonbeam. Three rings, then breathe.');
  }

  function beginBreath() {
    screen = SCREEN_BREATH;
    breath = { phase: 'in', progress: 0, index: 0, t: 0 };
    audio.breathSwell(1);
    announce('All three rings settled. Breathe in…');
  }

  function stepBreath(dt) {
    if (!breath) return;
    breath.t += dt;
    const length = breath.phase === 'in' ? BREATH.inhale : breath.phase === 'hold' ? BREATH.hold : BREATH.exhale;
    breath.progress = Math.min(1, breath.t / length);
    if (breath.t < length) return;
    breath.t = 0;
    if (breath.phase === 'in') {
      breath.phase = 'hold';
      announce('Hold…');
    } else if (breath.phase === 'hold') {
      breath.phase = 'out';
      announce('Breathe out…');
    } else if (breath.index + 1 < BREATH.count) {
      breath.index += 1;
      breath.phase = 'in';
      audio.breathSwell(0.8);
      announce(`Breathe in… breath ${breath.index + 1} of ${BREATH.count}.`);
    } else {
      screen = SCREEN_GOODNIGHT;
      announce('Goodnight. Lullock is asleep.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startSession();
      else if (screen === SCREEN_GOODNIGHT) {
        puzzle.rings.forEach((ring) => {
          ring.settled = false;
          ring.settleGlow = 0;
        });
        const fresh = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
        puzzle.rings = fresh.rings;
        puzzle.settledCount = 0;
        puzzle.time = 0;
        dimShown = DIM_LEVELS[0];
        breath = null;
        screen = SCREEN_TITLE;
        announce('Lullock. Press any key or click to begin.');
      }
    }
  }

  function step(dt) {
    if (screen === SCREEN_PLAY) {
      const direction = input.keyDirection();
      if (direction !== 0) turnRingWithKeys(puzzle, input.selected, direction, dt);
      const result = stepPuzzle(puzzle, dt);
      if (result && result.event === 'settled') {
        audio.softChime();
        audio.quietHum(puzzle.settledCount);
        const settled = puzzle.rings[result.index];
        announce(`The ${settled.label} ring settled. ${puzzle.settledCount} of 3 rings settled.`);
        if (allSettled(puzzle)) breathWait = BREATH_DELAY;
      }
      if (breathWait > 0) {
        breathWait -= dt;
        if (breathWait <= 0) beginBreath();
      }
    } else if (screen === SCREEN_BREATH) {
      stepBreath(dt);
    }
    const target = DIM_LEVELS[puzzle.settledCount];
    dimShown += (target - dimShown) * Math.min(1, DIM_EASE * dt * 4);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(puzzle, screen, { dim: dimShown, breath, selected: input.selected });
  }

  announce('Lullock. Press any key or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
