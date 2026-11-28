// The sound of the night, made from nothing but oscillators: a low hum that quiets as
// rings settle, a soft chime when a ring settles, and a low swell under the breathing
// cue. No audio files, no network. Everything is guarded: a headless browser or a
// muted tab simply plays nothing instead of throwing.

import { HUM_LEVELS } from './config.js';

/** Build the audio graph lazily, on the first gesture — browsers need a gesture first. */
export function createAudio() {
  let context = null;
  let humGain = null;
  let humNodes = null;
  let started = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      humGain = context.createGain();
      humGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const first = context.createOscillator();
      first.type = 'sine';
      first.frequency.value = 110;
      const second = context.createOscillator();
      second.type = 'sine';
      second.frequency.value = 164.81;
      const secondGain = context.createGain();
      secondGain.gain.value = 0.5;
      first.connect(humGain);
      second.connect(secondGain);
      secondGain.connect(humGain);
      humGain.connect(filter);
      filter.connect(context.destination);
      first.start();
      second.start();
      humNodes = { first, second };
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function resume() {
    if (!ensure()) return;
    try {
      if (context.state === 'suspended') void context.resume();
    } catch {
      // A suspended context in a background tab stays silent; the game plays on.
    }
  }

  /** Start the hum at the level for `settled` rings (0..3). Called on first gesture. */
  function startHum(settled) {
    if (!ensure()) return;
    resume();
    if (started) return;
    started = true;
    try {
      humGain.gain.setTargetAtTime(HUM_LEVELS[settled] ?? HUM_LEVELS[0], context.currentTime, 1.2);
    } catch {
      // The hum is decoration; a failure here never stops the puzzle.
    }
  }

  /** Let the hum fall to the level for `settled` rings, slowly, never in a jump. */
  function quietHum(settled) {
    if (!context || !started) return;
    try {
      humGain.gain.setTargetAtTime(HUM_LEVELS[settled] ?? HUM_LEVELS[0], context.currentTime, 1.5);
    } catch {
      // See above.
    }
  }

  /** One soft chime: three high sines fading out over two seconds. */
  function softChime() {
    if (!ensure()) return;
    resume();
    try {
      const now = context.currentTime;
      [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const gain = context.createGain();
        const start = now + index * 0.12;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.0);
        voice.connect(gain);
        gain.connect(context.destination);
        voice.start(start);
        voice.stop(start + 2.1);
      });
    } catch {
      // See above.
    }
  }

  /** A low swell that follows one breath: louder while breathing in, softer out. */
  function breathSwell(intensity) {
    if (!ensure()) return;
    resume();
    try {
      const now = context.currentTime;
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = 220;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.03 * intensity, now + 0.6);
      gain.gain.linearRampToValueAtTime(0.008, now + 2.4);
      voice.connect(gain);
      gain.connect(context.destination);
      voice.start(now);
      voice.stop(now + 2.6);
    } catch {
      // See above.
    }
  }

  return { startHum, quietHum, softChime, breathSwell };
}
