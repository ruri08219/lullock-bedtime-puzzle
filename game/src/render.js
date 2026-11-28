// Everything the eye sees, painted on one canvas: the night sky, the moon, the three
// rings with their stars, the moonbeams, and the screens — title, play, breathing cue,
// goodnight. The scene dims as rings settle: the veil thickens, the stars fade, the
// palette stays readable all the way to the dim end. All drawing is plain canvas 2D.

import {
  BREATH,
  CENTRE,
  DIM_LEVELS,
  FIELD,
  FIREFLIES,
  FONT,
  MOON_RADIUS,
  PALETTE,
  STARS,
} from './config.js';
import { range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_GOODNIGHT = 'goodnight';

/** Build the renderer: the star field and fireflies are fixed once, from the seed. */
export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  const stars = [];
  for (let i = 0; i < STARS; i += 1) {
    stars.push({
      x: range(random, 20, FIELD.width - 20),
      y: range(random, 20, FIELD.height - 20),
      radius: range(random, 0.8, 2.2),
      twinkle: range(random, 0.4, 1.4),
      phase: range(random, 0, Math.PI * 2),
    });
  }
  const fireflies = [];
  for (let i = 0; i < FIREFLIES; i += 1) {
    fireflies.push({
      x: range(random, 60, FIELD.width - 60),
      y: range(random, FIELD.height - 220, FIELD.height - 40),
      drift: range(random, 6, 18),
      speed: range(random, 0.15, 0.4),
      phase: range(random, 0, Math.PI * 2),
    });
  }

  function drawSky(dim, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const alpha = (0.35 + 0.65 * Math.abs(Math.sin(time * star.twinkle + star.phase))) * dim;
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const fly of fireflies) {
      const x = fly.x + Math.sin(time * fly.speed + fly.phase) * fly.drift;
      const y = fly.y + Math.cos(time * fly.speed * 0.7 + fly.phase) * 8;
      ctx.globalAlpha = (0.25 + 0.55 * Math.abs(Math.sin(time * 0.5 + fly.phase))) * dim;
      ctx.fillStyle = PALETTE.firefly;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(dim) {
    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, MOON_RADIUS * 0.4, CENTRE.x, CENTRE.y, MOON_RADIUS * 2.4);
    glow.addColorStop(0, 'rgba(242, 212, 146, 0.28)');
    glow.addColorStop(1, 'rgba(242, 212, 146, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - MOON_RADIUS * 2.6, CENTRE.y - MOON_RADIUS * 2.6, MOON_RADIUS * 5.2, MOON_RADIUS * 5.2);
    ctx.fillStyle = PALETTE.moonCore;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, MOON_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    // Two quiet craters, so the moon is a face of the night and not a flat disc.
    ctx.fillStyle = 'rgba(214, 178, 110, 0.5)';
    ctx.beginPath();
    ctx.arc(CENTRE.x - 28, CENTRE.y - 18, 16, 0, Math.PI * 2);
    ctx.arc(CENTRE.x + 24, CENTRE.y + 26, 11, 0, Math.PI * 2);
    ctx.fill();
    void dim;
  }

  /** A soft wedge of moonlight at `angle`, from the moon's edge out past the rings. */
  function drawBeam(angle, strength) {
    ctx.save();
    ctx.translate(CENTRE.x, CENTRE.y);
    ctx.rotate(angle);
    const wedge = ctx.createLinearGradient(MOON_RADIUS, 0, 320, 0);
    wedge.addColorStop(0, `rgba(232, 201, 138, ${0.34 * strength})`);
    wedge.addColorStop(1, 'rgba(232, 201, 138, 0)');
    ctx.fillStyle = wedge;
    ctx.beginPath();
    ctx.moveTo(MOON_RADIUS, 0);
    ctx.lineTo(320, -16);
    ctx.lineTo(320, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRings(puzzle, selected) {
    for (let index = 0; index < puzzle.rings.length; index += 1) {
      const ring = puzzle.rings[index];
      const settled = ring.settled;
      ctx.strokeStyle = settled ? PALETTE.ringSettled : PALETTE.ring;
      ctx.globalAlpha = settled ? 0.95 : 0.75;
      ctx.lineWidth = selected === index && !settled ? 3 : 2;
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      for (const marker of ring.markers) {
        const angle = ring.angle + marker.offset;
        const x = CENTRE.x + Math.cos(angle) * ring.radius;
        const y = CENTRE.y + Math.sin(angle) * ring.radius;
        if (marker.bright) {
          const glow = 10 + 8 * ring.settleGlow;
          ctx.globalAlpha = 1;
          ctx.fillStyle = settled ? PALETTE.starBright : PALETTE.marker;
          ctx.beginPath();
          ctx.arc(x, y, 7 + glow * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(x, y, 13 + glow * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = settled ? 0.7 : 0.5;
          ctx.fillStyle = PALETTE.marker;
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawHud(puzzle, screen) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText('Lullock', 48, 62);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText('turn the moon to sleep', 48, 90);
    // Progress: three small moons, filled as rings settle.
    for (let i = 0; i < puzzle.rings.length; i += 1) {
      const x = FIELD.width - 150 + i * 34;
      ctx.beginPath();
      ctx.arc(x, 56, 10, 0, Math.PI * 2);
      if (i < puzzle.settledCount) {
        ctx.fillStyle = PALETTE.beam;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${puzzle.settledCount} of 3 rings settled`, FIELD.width - 48, 90);
    ctx.textAlign = 'center';
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `400 19px ${FONT}`;
      ctx.fillText('drag a ring to turn it  ·  arrow keys turn slowly  ·  settle each bright star into its moonbeam', FIELD.width / 2, FIELD.height - 28);
    }
  }

  function drawTitle() {
    // A soft dark scrim behind the title, so the words stay readable where the
    // outer ring and the top moonbeam cross behind them.
    ctx.fillStyle = 'rgba(16, 18, 40, 0.62)';
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 300, 62, 600, 150, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 72px ${FONT}`;
    ctx.fillText('Lullock', FIELD.width / 2, 140);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText('three rings · one moon · one slow breath', FIELD.width / 2, 182);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 21px ${FONT}`;
    ctx.fillText('click or press any key to begin', FIELD.width / 2, FIELD.height - 64);
  }

  /** The closing cue: a moon that breathes — wide on the inhale, small on the exhale. */
  function drawBreath(breath) {
    const { phase, progress, index } = breath;
    let radius = 96;
    if (phase === 'in') radius = 96 + 96 * progress;
    else if (phase === 'hold') radius = 192;
    else radius = 192 - 96 * progress;
    const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, radius * 0.3, CENTRE.x, CENTRE.y, radius * 1.6);
    glow.addColorStop(0, 'rgba(242, 212, 146, 0.22)');
    glow.addColorStop(1, 'rgba(242, 212, 146, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE.x - radius * 1.7, CENTRE.y - radius * 1.7, radius * 3.4, radius * 3.4);
    ctx.strokeStyle = PALETTE.moon;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 34px ${FONT}`;
    const words = { in: 'breathe in…', hold: 'hold…', out: 'breathe out…' };
    ctx.fillText(words[phase] ?? 'breathe…', FIELD.width / 2, FIELD.height - 120);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 19px ${FONT}`;
    ctx.fillText(`breath ${index + 1} of ${BREATH.count}`, FIELD.width / 2, FIELD.height - 88);
  }

  function drawGoodnight() {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 56px ${FONT}`;
    ctx.fillText('Goodnight.', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText('Lullock is asleep.', FIELD.width / 2, FIELD.height / 2 + 36);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText('press any key to begin again', FIELD.width / 2, FIELD.height - 64);
  }

  /**
   * Paint one frame. `view` carries the eased dim (1 = opening night), the breath
   * state for the cue screen, and the clock for twinkles and fireflies.
   */
  function draw(puzzle, screen, view) {
    const dim = DIM_LEVELS[puzzle.settledCount];
    const shown = view.dim;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(shown, puzzle.time);
    if (screen === SCREEN_BREATH) {
      drawMoon(shown);
      drawBreath(view.breath);
    } else if (screen === SCREEN_GOODNIGHT) {
      drawMoon(shown);
      drawGoodnight();
    } else {
      for (const ring of puzzle.rings) drawBeam(ring.beam, ring.settled ? 1 : 0.75);
      drawMoon(shown);
      drawRings(puzzle, view.selected);
      drawHud(puzzle, screen);
      if (screen === SCREEN_TITLE) drawTitle();
    }
    // The veil: the night itself darkens as rings settle, smoothly, never in a jump.
    // Strong enough that the opening, the dimmed middle and the dim end read apart.
    const veil = (1 - shown) * 0.7;
    if (veil > 0.001) {
      ctx.fillStyle = PALETTE.dimVeil;
      ctx.globalAlpha = veil;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }
    void dim;
  }

  return { draw };
}
