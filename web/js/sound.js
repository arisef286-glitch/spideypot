/*
 * SPIDEYPOT — sound.js
 * ------------------------------------------------------------------
 * All sound effects are made with code using the Web Audio API.
 * That means no MP3 files are needed and the game stays tiny.
 *
 * A "tone" is one beep: we choose its pitch (frequency), how long
 * it lasts, its wave shape (timbre) and how loud it is. Chaining a
 * few tones together gives us clicks, catches, breaches and jingles.
 */
(function (root) {
  'use strict';

  let enabled = true;
  let audioContext = null;

  /* Browsers only allow audio after the player clicks or taps.
   * Calling unlock() inside a click handler wakes the audio system. */
  function unlock() {
    if (!audioContext) {
      const AudioCtor = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      audioContext = new AudioCtor();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    return audioContext;
  }

  /* Turning sound on does not create the AudioContext by itself.
   * The app calls unlock() from a click, which browsers allow. */
  function setEnabled(value) {
    enabled = Boolean(value);
  }

  function isEnabled() {
    return enabled;
  }

  /* Play one note. start is a delay in seconds from "now". */
  function tone(frequency, start, duration, type, volume, endFrequency) {
    const ctx = unlock();
    if (!ctx) {
      return;
    }
    const when = ctx.currentTime + start;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, when);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, when + duration);
    }

    // A quick fade in and a smooth fade out avoid harsh clicks.
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume || 0.08, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.03);
  }

  /* Each sound is a little recipe made of notes. */
  const RECIPES = {
    click: function () {
      tone(420, 0, 0.06, 'sine', 0.05, 300);
    },
    trap: function () {
      tone(430, 0, 0.09, 'triangle', 0.09, 620);
      tone(720, 0.06, 0.1, 'sine', 0.05);
    },
    untrap: function () {
      tone(460, 0, 0.09, 'triangle', 0.07, 280);
    },
    deny: function () {
      tone(150, 0, 0.1, 'square', 0.045);
      tone(120, 0.11, 0.14, 'square', 0.045);
    },
    launch: function () {
      tone(220, 0, 0.22, 'sawtooth', 0.04, 620);
      tone(660, 0.18, 0.12, 'triangle', 0.07);
    },
    catch: function () {
      tone(660, 0, 0.09, 'triangle', 0.09);
      tone(880, 0.07, 0.12, 'triangle', 0.09);
      tone(1320, 0.15, 0.16, 'sine', 0.06);
    },
    breach: function () {
      tone(240, 0, 0.18, 'sawtooth', 0.07, 110);
      tone(90, 0.1, 0.26, 'square', 0.045, 60);
    },
    tick: function () {
      tone(880, 0, 0.045, 'square', 0.025);
    },
    win: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0];
      notes.forEach(function (note, index) {
        tone(note, index * 0.11, 0.28, 'triangle', 0.085);
        tone(note / 2, index * 0.11, 0.28, 'sine', 0.05);
      });
      tone(1046.5, 0.72, 0.6, 'triangle', 0.07);
      tone(1318.5, 0.72, 0.6, 'sine', 0.05);
    },
    lose: function () {
      tone(392, 0, 0.24, 'triangle', 0.075, 330);
      tone(330, 0.22, 0.26, 'triangle', 0.075, 262);
      tone(262, 0.46, 0.45, 'sawtooth', 0.055, 130);
    }
  };

  function play(name) {
    if (!enabled) {
      return;
    }
    const recipe = RECIPES[name];
    if (recipe) {
      recipe();
    }
  }

  function stop() {
    // Reserved for future looping sounds. Short notes finish on their own.
  }

  root.SpideySound = {
    unlock: unlock,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    play: play,
    stop: stop
  };
})(typeof window !== 'undefined' ? window : globalThis);
