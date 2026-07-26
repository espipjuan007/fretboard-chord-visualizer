import test from "node:test";
import assert from "node:assert/strict";

import {
  FRET_COUNT,
  STANDARD_TUNING,
  buildFretboard,
  getFretPosition
} from "../js/music/fretboard-model.js";

test("standard tuning uses the expected open MIDI pitches", () => {
  assert.deepEqual(
    STANDARD_TUNING.map((string) => string.openMidi),
    [40, 45, 50, 55, 59, 64]
  );
});

test("the twelfth fret is exactly one octave above every open string", () => {
  STANDARD_TUNING.forEach((string) => {
    const open = getFretPosition(string.index, 0);
    const octave = getFretPosition(string.index, 12);
    assert.equal(octave.midi, open.midi + 12);
    assert.equal(octave.pitchClass, open.pitchClass);
  });
});

test("the model contains six strings from the nut through fret 22", () => {
  const fretboard = buildFretboard();
  assert.equal(fretboard.length, 6);
  fretboard.forEach((string) => assert.equal(string.length, FRET_COUNT + 1));
});

test("invalid coordinates fail clearly", () => {
  assert.throws(() => getFretPosition(-1, 0), RangeError);
  assert.throws(() => getFretPosition(0, 23), RangeError);
});
