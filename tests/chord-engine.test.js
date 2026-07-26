import test from "node:test";
import assert from "node:assert/strict";

import {
  createChord,
  getInversionName,
  getRequiredChordTones
} from "../js/music/chord-engine.js";

test("C sharp major uses theory-correct note spelling", () => {
  const chord = createChord("C-sharp", "maj");
  assert.equal(chord.longName, "C♯ Major");
  assert.deepEqual(
    chord.tones.map((tone) => tone.noteName),
    ["C♯", "E♯", "G♯"]
  );
});

test("F dominant seventh contains F, A, C, and E flat", () => {
  const chord = createChord("F", "7");
  assert.deepEqual(
    chord.tones.map((tone) => tone.noteName),
    ["F", "A", "C", "E♭"]
  );
  assert.deepEqual(
    chord.tones.map((tone) => tone.intervalFormula),
    ["1", "3", "5", "♭7"]
  );
});

test("all requested quality formulas are available", () => {
  const expectedToneCounts = {
    maj: 3,
    min: 3,
    "7": 4,
    maj7: 4,
    min7: 4,
    dim: 3,
    aug: 3
  };

  Object.entries(expectedToneCounts).forEach(([quality, toneCount]) => {
    assert.equal(createChord("C", quality).tones.length, toneCount);
  });
});

test("inversions are classified from the sounding bass", () => {
  const chord = createChord("C", "maj");
  assert.equal(getInversionName(chord, 0), "Root position");
  assert.equal(getInversionName(chord, 4), "1st inversion");
  assert.equal(getInversionName(chord, 7), "2nd inversion");
});

test("jazz-essential formulas use correct extensions and guitar omissions", () => {
  const expected = {
    "6": ["1", "3", "5", "6"],
    min6: ["1", "♭3", "5", "6"],
    minmaj7: ["1", "♭3", "5", "7"],
    m7b5: ["1", "♭3", "♭5", "♭7"],
    dim7: ["1", "♭3", "♭5", "♭♭7"],
    "9": ["1", "3", "5", "♭7", "9"],
    maj9: ["1", "3", "5", "7", "9"],
    min9: ["1", "♭3", "5", "♭7", "9"],
    "69": ["1", "3", "5", "6", "9"],
    "13": ["1", "3", "5", "♭7", "9", "11", "13"],
    "7b9": ["1", "3", "5", "♭7", "♭9"],
    "7sharp9": ["1", "3", "5", "♭7", "♯9"]
  };

  Object.entries(expected).forEach(([quality, formula]) => {
    const chord = createChord("C", quality);
    assert.deepEqual(
      chord.tones.map((tone) => tone.intervalFormula),
      formula
    );
    assert.equal(getRequiredChordTones(chord).length, 4);
  });
});
