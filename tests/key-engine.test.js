import test from "node:test";
import assert from "node:assert/strict";

import { CIRCLE_POSITIONS, PROGRESSION_PRESETS } from "../js/data/circle-of-fifths.js";
import { getRootNote, normalizePitchClass } from "../js/data/note-spellings.js";
import { createKey } from "../js/music/key-engine.js";

test("circle positions move clockwise by perfect fifths", () => {
  CIRCLE_POSITIONS.forEach((position, index) => {
    const next = CIRCLE_POSITIONS[(index + 1) % CIRCLE_POSITIONS.length];
    const currentPitchClass = getRootNote(position.major.id).pitchClass;
    const nextPitchClass = getRootNote(next.major.id).pitchClass;
    assert.equal(normalizePitchClass(nextPitchClass - currentPitchClass), 7);
  });
});

test("major and relative minor share each circle position's signature", () => {
  CIRCLE_POSITIONS.forEach((position) => {
    const major = createKey(position.major.id, "major");
    const minor = createKey(position.minor.id, "minor");
    assert.deepEqual(major.signature, minor.signature);
    assert.equal(major.relativeKey.id, position.minor.id);
  });
});

test("representative major scales use theory-correct spellings", () => {
  assert.deepEqual(
    createKey("C", "major").scale.map((tone) => tone.noteName),
    ["C", "D", "E", "F", "G", "A", "B"]
  );
  assert.deepEqual(
    createKey("F", "major").scale.map((tone) => tone.noteName),
    ["F", "G", "A", "B♭", "C", "D", "E"]
  );
  assert.deepEqual(
    createKey("F-sharp", "major").scale.map((tone) => tone.noteName),
    ["F♯", "G♯", "A♯", "B", "C♯", "D♯", "E♯"]
  );
  assert.deepEqual(
    createKey("D-flat", "major").scale.map((tone) => tone.noteName),
    ["D♭", "E♭", "F", "G♭", "A♭", "B♭", "C"]
  );
});

test("natural-minor scales and diatonic triads are generated correctly", () => {
  const aMinor = createKey("A", "minor");
  assert.deepEqual(
    aMinor.scale.map((tone) => tone.noteName),
    ["A", "B", "C", "D", "E", "F", "G"]
  );
  assert.deepEqual(
    aMinor.diatonicChords.map((item) => item.romanNumeral),
    ["i", "ii°", "III", "iv", "v", "VI", "VII"]
  );
  assert.deepEqual(
    aMinor.diatonicChords.map((item) => item.qualityId),
    ["min", "dim", "maj", "min", "min", "maj", "maj"]
  );

  assert.deepEqual(
    createKey("D-sharp", "minor").scale.map((tone) => tone.noteName),
    ["D♯", "E♯", "F♯", "G♯", "A♯", "B", "C♯"]
  );
});

test("major-key Roman numerals, functions, and presets stay key-independent", () => {
  const cMajor = createKey("C", "major");
  assert.deepEqual(
    cMajor.diatonicChords.map((item) => item.romanNumeral),
    ["I", "ii", "iii", "IV", "V", "vi", "vii°"]
  );
  assert.deepEqual(
    cMajor.diatonicChords.map((item) => item.function),
    ["tonic", "predominant", "tonic", "predominant", "dominant", "tonic", "dominant"]
  );
  assert.deepEqual(
    PROGRESSION_PRESETS.major.map((preset) => preset.degrees),
    [
      [1, 5, 6, 4],
      [1, 6, 4, 5],
      [2, 5, 1],
      [6, 2, 5, 1]
    ]
  );
});
